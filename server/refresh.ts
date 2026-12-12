import {
  chmod,
  copyFile,
  mkdir,
  readFile,
  readdir,
  lstat,
} from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { hostname } from "node:os";
import { watchJobCancellation } from "./job-control";
import { reconcileAbandonedReports } from "./operations";
import type { SourceConfig } from "./adapters/types";
import { collect } from "./collector";
import { db, createDatabaseClient } from "./db";
import { acquireLock, releaseLock } from "./repository";
import { startCollectorLease } from "./lease";
import {
  atomicJson,
  reportDirectory,
  type CollectionReport,
  type CollectionStatus,
} from "./refresh-report";
import { exportSnapshot } from "../scripts/export-snapshot";
import { readSnapshotActivation } from "./publication";
import { assertDiskSpace } from "./disk-space";
import { verifiedCatalogFiles } from "./snapshot-catalog";

export type RefreshOptions = {
  runId?: string;
  sources?: SourceConfig[];
  signal?: AbortSignal;
  cacheMaxAgeHours?: number;
  incremental?: boolean;
  geocode?: boolean;
  allowPartial?: boolean;
  target?: string;
  deferExport?: boolean;
  sessionId?: string;
  detailUrlsBySource?: Record<string, string[]>;
};
export type RefreshReport = {
  version: 1;
  runId: string;
  status: CollectionStatus | "running";
  startedAt: string;
  completedAt: string | null;
  stage: "backup" | "collection" | "geocode" | "export" | "review" | "complete";
  allowPartial: boolean;
  backupDirectory: string | null;
  collection: CollectionReport | null;
  geocode: "not-requested" | "pending" | "success" | "failed";
  snapshot: Awaited<ReturnType<typeof exportSnapshot>> | null;
  errors: string[];
  reportPath: string;
  leaseOwner?: string;
  host?: string;
  pid?: number;
  sessionId?: string;
  publicationDeferred?: boolean;
};

export async function readLatestRefreshReport(): Promise<RefreshReport | null> {
  try {
    return JSON.parse(
      await readFile(join(reportDirectory(), "latest-refresh.json"), "utf8"),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export function shouldExportCollection(
  status: CollectionStatus,
  allowPartial = false,
) {
  return status === "success" || (status === "partial" && allowPartial);
}

/** SQLite creates a consistent database backup while other connections remain open. */
export async function backupBeforeRefresh(
  directory: string,
  target: string,
  options: {
    database?: Pick<PrismaClient, "$executeRawUnsafe" | "$queryRawUnsafe">;
    publicDirectory?: string;
  } = {},
) {
  for (const publicDirectory of ["public", "out", ".git"]) {
    const forbidden = resolve(publicDirectory);
    const fromForbidden = relative(forbidden, resolve(directory));
    if (
      fromForbidden === "" ||
      (!isAbsolute(fromForbidden) &&
        fromForbidden !== ".." &&
        !fromForbidden.startsWith(`..${sep}`))
    )
      throw new Error(
        "Backups contain private workspace data and must stay outside public/, out/ and .git/",
      );
  }
  const database = options.database ?? db;
  const [pageCount, pageSize] = await Promise.all([
    database.$queryRawUnsafe<{ page_count: bigint }[]>("PRAGMA page_count"),
    database.$queryRawUnsafe<{ page_size: bigint }[]>("PRAGMA page_size"),
  ]);
  await assertDiskSpace(directory, {
    requiredBytes:
      Number(pageCount[0].page_count) * Number(pageSize[0].page_size),
  });
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const backup = resolve(directory, "boatscout.db");
  // The destination is generated locally, with SQL quoting retained for spaces/apostrophes in cwd.
  await (options.database ?? db).$executeRawUnsafe(
    `VACUUM INTO '${backup.replaceAll("'", "''")}'`,
  );
  await chmod(backup, 0o600);
  const restored = createDatabaseClient({
    datasources: { db: { url: `file:${backup}` } },
  });
  try {
    const check =
      await restored.$queryRawUnsafe<{ quick_check: string }[]>(
        "PRAGMA quick_check",
      );
    if (check.length !== 1 || check[0]?.quick_check !== "ok")
      throw new Error("Backup integrity validation failed");
  } finally {
    await restored.$disconnect();
  }
  const files = ["boatscout.db"];
  for (const [source, filename] of [
    [target, "snapshot.json"],
    [process.env.SOURCE_CONFIG || "config/sources.json", "sources.json"],
    [process.env.LOCATION_CONFIG || "config/locations.json", "locations.json"],
    [
      process.env.LOCATION_REVIEW_FILE || "data/location-review.json",
      "location-review.json",
    ],
    ["config/source-access.json", "source-access.json"],
    [
      join(options.publicDirectory || "public", "data-mode.json"),
      "data-mode.json",
    ],
    [
      process.env.IMAGE_EVIDENCE_FILE || "data/image-evidence.json",
      "image-evidence.json",
    ],
  ]) {
    try {
      await copyFile(source, join(directory, filename));
      files.push(filename);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  const enrichmentDirectory =
    process.env.ENRICHMENT_STATE_DIR || "data/enrichment";
  let enrichmentFiles: string[] = [];
  try {
    enrichmentFiles = await readdir(enrichmentDirectory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  for (const filename of enrichmentFiles.filter((name) =>
    /^[a-z0-9-]+\.json$/.test(name),
  )) {
    if (!(await lstat(join(enrichmentDirectory, filename))).isFile())
      throw new Error("Enrichment backup refuses non-regular files");
    const name = `enrichment/${filename}`;
    await mkdir(dirname(join(directory, name)), { recursive: true });
    await copyFile(join(enrichmentDirectory, filename), join(directory, name));
    files.push(name);
  }
  // These small private manifests carry accepted inventory baselines and the
  // component reports needed to resume a multi-pass session after restore.
  const copyRefreshMetadata = async (source: string, name: string) => {
    let entries;
    try {
      if (!(await lstat(source)).isDirectory())
        throw new Error("Refresh metadata backup requires real directories");
      entries = await readdir(source, { withFileTypes: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
      throw error;
    }
    for (const entry of entries) {
      if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(entry.name))
        throw new Error("Unsafe refresh metadata name");
      if (entry.isSymbolicLink())
        throw new Error("Refresh metadata backup refuses symlinks");
      const childName = `${name}/${entry.name}`,
        childSource = join(source, entry.name);
      if (entry.isDirectory())
        await copyRefreshMetadata(childSource, childName);
      else if (entry.isFile() && entry.name.endsWith(".json")) {
        await mkdir(dirname(join(directory, childName)), { recursive: true });
        await copyFile(childSource, join(directory, childName));
        files.push(childName);
      }
    }
  };
  for (const root of ["inventory-baselines", "sessions", "progress"])
    await copyRefreshMetadata(
      join(reportDirectory(), root),
      `refresh-metadata/${root}`,
    );
  const activation = await readSnapshotActivation(
    undefined,
    options.publicDirectory || "public",
  );
  if (activation) {
    const name = `public/${activation.path}`;
    await mkdir(dirname(join(directory, name)), { recursive: true });
    await copyFile(
      join(options.publicDirectory || "public", activation.path),
      join(directory, name),
    );
    if (
      createHash("sha256")
        .update(await readFile(join(directory, name)))
        .digest("hex") !== activation.sha256
    )
      throw new Error("Snapshot generation changed during backup");
    // A cloned public snapshot is backed up without inventing local activation evidence.
    if (activation.state === "committed") {
      const markerName = `publication/${activation.id}.json`;
      await atomicJson(join(directory, markerName), activation);
      files.push(markerName);
    }
    await atomicJson(join(directory, "data-mode.json"), {
      snapshot: true,
      path: activation.path,
      sha256: activation.sha256,
      ...(activation.id ? { activationId: activation.id } : {}),
    });
    if (!files.includes("data-mode.json")) files.push("data-mode.json");
    files.push(name);
    const catalog = (activation as typeof activation & { catalog?: unknown })
      .catalog;
    // The committed pointer may carry a catalog even when the activation journal
    // predates catalog support. Read its public pointer, then verify every shard.
    let catalogReference = catalog;
    if (!catalogReference) {
      try {
        const pointer = JSON.parse(
          await readFile(
            join(options.publicDirectory || "public", "data-mode.json"),
            "utf8",
          ),
        );
        if (pointer.sha256 === activation.sha256)
          catalogReference = pointer.catalog;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    for (const catalogFile of await verifiedCatalogFiles(
      options.publicDirectory || "public",
      catalogReference,
      await readFile(join(directory, name), "utf8"),
    )) {
      const catalogName = `public/${catalogFile.path}`;
      await mkdir(dirname(join(directory, catalogName)), { recursive: true });
      await copyFile(
        join(options.publicDirectory || "public", catalogFile.path),
        join(directory, catalogName),
      );
      if (
        createHash("sha256")
          .update(await readFile(join(directory, catalogName)))
          .digest("hex") !== catalogFile.sha256
      )
        throw new Error("Catalog changed during backup");
      files.push(catalogName);
    }
    if (catalogReference) {
      const pointer = JSON.parse(
        await readFile(join(directory, "data-mode.json"), "utf8"),
      );
      await atomicJson(join(directory, "data-mode.json"), {
        ...pointer,
        catalog: catalogReference,
      });
    }
  }
  const manifest = {
    version: 1,
    createdAt: new Date().toISOString(),
    databaseIntegrity: "ok",
    files: await Promise.all(
      files.map(async (name) => ({
        name,
        sha256: createHash("sha256")
          .update(await readFile(join(directory, name)))
          .digest("hex"),
      })),
    ),
    note: "Local backup contains private workspace data. Keep outside public/ and Git. Environment secrets are intentionally excluded.",
  };
  await atomicJson(join(directory, "manifest.json"), manifest);
  return { directory: resolve(directory), database: backup, ...manifest };
}

export async function verifyBackup(directory: string) {
  const manifest = z
    .object({
      version: z.literal(1),
      files: z
        .array(
          z.object({
            name: z
              .string()
              .regex(
                /^(?:[a-zA-Z0-9][a-zA-Z0-9_-]*\/)*[a-zA-Z0-9][a-zA-Z0-9._-]*$/,
              )
              .refine((name) => !name.split("/").includes("..")),
            sha256: z.string().regex(/^[a-f0-9]{64}$/),
          }),
        )
        .min(1)
        .max(10000),
    })
    .parse(
      JSON.parse(await readFile(join(directory, "manifest.json"), "utf8")),
    );
  if (!manifest.files.some((file) => file.name === "boatscout.db"))
    throw new Error("Backup manifest is missing boatscout.db");
  if (
    new Set(manifest.files.map((file) => file.name)).size !==
    manifest.files.length
  )
    throw new Error("Duplicate backup manifest files");
  for (const file of manifest.files) {
    let current = resolve(directory);
    for (const part of file.name.split("/")) {
      current = join(current, part);
      if ((await lstat(current)).isSymbolicLink())
        throw new Error("Backup verification refuses symlinks");
    }
    if (
      createHash("sha256")
        .update(await readFile(join(directory, file.name)))
        .digest("hex") !== file.sha256
    )
      throw new Error(`Backup hash mismatch: ${file.name}`);
  }
  // Catalog-bearing backups must contain the complete immutable graph, not
  // merely a self-consistent subset of member hashes. Otherwise restore could
  // report success while its public pointer references omitted files.
  let mode: unknown;
  try {
    const pointerPath = join(directory, "data-mode.json");
    if ((await lstat(pointerPath)).isSymbolicLink())
      throw new Error("Backup verification refuses symlinked public pointers");
    mode = JSON.parse(await readFile(pointerPath, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if (
    mode &&
    typeof mode === "object" &&
    "catalog" in mode &&
    mode.catalog != null
  ) {
    const pointer = z
      .object({
        snapshot: z.literal(true),
        path: z.string().regex(/^snapshots\/[a-f0-9]{64}\.json$/),
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
        catalog: z.unknown(),
      })
      .passthrough()
      .parse(mode);
    if (pointer.path !== `snapshots/${pointer.sha256}.json`)
      throw new Error("Backup public pointer path/hash mismatch");
    const declared = new Set(manifest.files.map((file) => file.name));
    const canonicalName = `public/${pointer.path}`;
    for (const name of ["data-mode.json", canonicalName])
      if (!declared.has(name))
        throw new Error(
          `Backup catalog graph member missing from manifest: ${name}`,
        );
    const canonicalBody = await readFile(
      join(directory, canonicalName),
      "utf8",
    );
    if (
      createHash("sha256").update(canonicalBody).digest("hex") !==
      pointer.sha256
    )
      throw new Error("Backup public generation does not match its pointer");
    const graph = await verifiedCatalogFiles(
      join(directory, "public"),
      pointer.catalog,
      canonicalBody,
    );
    for (const file of graph)
      if (!declared.has(`public/${file.path}`))
        throw new Error(
          `Backup catalog graph member missing from manifest: public/${file.path}`,
        );
  }
  const restored = createDatabaseClient({
    datasources: { db: { url: `file:${resolve(directory, "boatscout.db")}` } },
  });
  try {
    const check =
      await restored.$queryRawUnsafe<{ quick_check: string }[]>(
        "PRAGMA quick_check",
      );
    if (check.length !== 1 || check[0]?.quick_check !== "ok")
      throw new Error("Backup integrity validation failed");
    const tableNames = await restored.$queryRawUnsafe<{ name: string }[]>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
    );
    const tables: Record<string, number> = {};
    for (const { name } of tableNames) {
      const count = await restored.$queryRawUnsafe<{ count: bigint }[]>(
        `SELECT COUNT(*) AS count FROM "${name.replaceAll('"', '""')}"`,
      );
      tables[name] = Number(count[0].count);
    }
    return {
      directory: resolve(directory),
      databaseIntegrity: "ok",
      hashesVerified: manifest.files.length,
      tables,
    };
  } finally {
    await restored.$disconnect();
  }
}

function runGeocode(signal?: AbortSignal, owner?: string) {
  return new Promise<void>((resolveJob, reject) => {
    const child = spawn(
      process.execPath,
      ["--import", "tsx", "scripts/geocode-collected.ts"],
      {
        stdio: "inherit",
        signal,
        env: { ...process.env, GEOCODE_COLLECTOR_OWNER: owner ?? "" },
      },
    );
    child.once("error", reject);
    child.once("exit", (code, exitSignal) =>
      code === 0
        ? resolveJob()
        : reject(new Error(`Geocoding exited ${code ?? exitSignal}`)),
    );
  });
}

export async function runRefresh(
  options: RefreshOptions = {},
  dependencies: {
    collect?: typeof collect;
    backup?: typeof backupBeforeRefresh;
    geocode?: typeof runGeocode;
    export?: typeof exportSnapshot;
    validateCollection?: (collection: CollectionReport) => Promise<void>;
  } = {},
): Promise<RefreshReport> {
  const runId = options.runId ?? randomUUID();
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(runId))
    throw new Error("Invalid refresh run ID");
  const report: RefreshReport = {
    version: 1,
    runId,
    status: "running",
    startedAt: new Date().toISOString(),
    completedAt: null,
    stage: "backup",
    allowPartial: options.allowPartial ?? false,
    backupDirectory: null,
    collection: null,
    geocode: options.geocode ? "pending" : "not-requested",
    snapshot: null,
    errors: [],
    reportPath: join(reportDirectory(), `${runId}-refresh.json`),
    ...(options.sessionId ? { sessionId: options.sessionId } : {}),
    ...(options.deferExport ? { publicationDeferred: true } : {}),
  };
  const save = async () => {
    await atomicJson(report.reportPath, report);
    await atomicJson(join(reportDirectory(), "latest-refresh.json"), report);
  };
  const owner = await acquireLock("refresh-pipeline", 3600000);
  if (!owner) {
    report.status = "busy";
    report.completedAt = new Date().toISOString();
    report.errors.push(
      "Another complete refresh is running; snapshot unchanged",
    );
    await save();
    return report;
  }
  const cancellation = watchJobCancellation(runId, options.signal);
  report.leaseOwner = owner;
  report.host = hostname();
  report.pid = process.pid;
  const lease = startCollectorLease(owner, {
    key: "refresh-pipeline",
    signal: cancellation.signal,
  });
  let exportOwner: string | null = null;
  let exportLease: ReturnType<typeof startCollectorLease> | null = null;
  try {
    await cancellation.check();
    await lease.checkpoint();
    await reconcileAbandonedReports({
      key: "refresh-pipeline",
      owner,
      excludeRunId: runId,
    });
    await save();
    await lease.checkpoint();
    report.backupDirectory = join(
      process.env.REFRESH_BACKUP_DIR || "data/backups/refresh",
      runId,
    );
    await (dependencies.backup ?? backupBeforeRefresh)(
      report.backupDirectory,
      options.target ?? "public/snapshot.json",
    );
    await lease.checkpoint();
    report.stage = "collection";
    await save();
    report.collection = await (dependencies.collect ?? collect)(
      options.sources,
      {
        signal: lease.signal,
        cacheMaxAgeHours: options.cacheMaxAgeHours,
        incremental: options.incremental,
        runId,
        sessionId: options.sessionId,
        detailUrlsBySource: options.detailUrlsBySource,
      },
    );
    if (options.deferExport) {
      report.status = report.collection.status;
      report.stage = "review";
      return report;
    }
    if (
      !shouldExportCollection(report.collection.status, options.allowPartial)
    ) {
      report.status = report.collection.status;
      report.errors.push(
        `Collection ${report.collection.status}; existing website snapshot preserved${report.collection.status === "partial" ? ". Inspect source errors before using --allow-partial" : ""}`,
      );
      return report;
    }
    await lease.checkpoint();
    // Reserve collection ownership through optional enrichment and export, preventing a concurrent collector changing this outcome.
    exportOwner = await acquireLock("collector", 3600000);
    if (!exportOwner) {
      report.status = "busy";
      report.errors.push(
        "Another collection started before export; existing website snapshot preserved",
      );
      return report;
    }
    exportLease = startCollectorLease(exportOwner, { signal: lease.signal });
    await exportLease.checkpoint();
    await dependencies.validateCollection?.(report.collection);
    if (options.geocode) {
      report.stage = "geocode";
      await save();
      try {
        await (dependencies.geocode ?? runGeocode)(
          exportLease.signal,
          exportOwner,
        );
        report.geocode = "success";
      } catch (error) {
        report.geocode = "failed";
        throw error;
      }
    }
    await exportLease.checkpoint();
    report.stage = "export";
    await save();
    report.snapshot = await (dependencies.export ?? exportSnapshot)({
      target: options.target,
      signal: exportLease.signal,
      beforeCommit: () => exportLease!.checkpoint(),
      backupDirectory: report.backupDirectory,
      provenance: {
        runId,
        status: report.collection.status,
        partial: report.collection.status === "partial",
        collectionStartedAt: report.collection.startedAt,
        collectionCompletedAt: report.collection.completedAt,
      },
    });
    report.status = report.collection.status;
    report.stage = "complete";
    return report;
  } catch (error) {
    report.status = cancellation.signal.aborted ? "cancelled" : "failed";
    report.errors.push(error instanceof Error ? error.message : String(error));
    return report;
  } finally {
    report.completedAt = new Date().toISOString();
    await exportLease?.stop();
    if (exportOwner) await releaseLock("collector", exportOwner);
    await lease.stop();
    cancellation.stop();
    await releaseLock("refresh-pipeline", owner);
    await save();
  }
}
