import { readFile, writeFile, mkdir, stat, rename } from "node:fs/promises";
import { join } from "node:path";
import { assertDiskSpace } from "./disk-space";
import { archiveEvidence, archiveExistingCache } from "./evidence";
import { recordFieldProvenance } from "../lib/provenance";
import { restoreSourceLocation } from "../lib/boat-location";
import { requireSourcePreviews } from "./source-preview-gate";
import { inspectSourceQuality } from "../lib/source-quality";
import {
  acceptInventoryBaseline,
  readInventoryBaseline,
  inventoryConfigHash,
  inventoryBaselinePath,
  failureReason,
  sourceWriteFingerprint,
  type InventoryOutcome,
} from "./inventory-outcome";
import {
  createCollectorProgress,
  type SourceProgress,
} from "./collector-progress";
import { scheduleSources, serialWriter } from "./collection-scheduler";
import { canonicalMake } from "../lib/make-alias";
import { SourceCoverage } from "./source-coverage";
import {
  readEnrichmentState,
  saveEnrichmentState,
  selectDetailWork,
  selectIncrementalWork,
  recordDetailAttempt,
} from "./enrichment-state";
import { watchJobCancellation } from "./job-control";
import { reconcileAbandonedReports } from "./operations";
import { createHash, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import robotsParser from "robots-parser";
import { z } from "zod";
import { requestPublic, publicUrl } from "./network";
import { sourceConfigSchema, type SourceConfig } from "./adapters/types";
import { adapters } from "./adapters";
import { db } from "./db";
import { acquireLock, releaseLock, upsertListing } from "./repository";
import { logger } from "./logger";
import { locateListing, readLocations } from "./locations";
import { listingSchema, type Listing } from "../lib/types";
import { startCollectorLease, isCollectionAbort } from "./lease";
import {
  persistCollectionReport,
  atomicJson,
  reportDirectory,
  type CollectionReport,
  type SourceMetrics,
} from "./refresh-report";
import {
  inventoryPages,
  verifiedEmptyRegionalPage,
} from "./adapters/pagination";
const configPath = () => process.env.SOURCE_CONFIG || "config/sources.json";
export async function readSources() {
  return z
    .array(sourceConfigSchema)
    .max(50)
    .parse(JSON.parse(await readFile(configPath(), "utf8")));
}
export async function writeSources(input: unknown) {
  const sources = z.array(sourceConfigSchema).max(50).parse(input);
  if (new Set(sources.map((s) => s.id)).size !== sources.length)
    throw new Error("Source IDs must be unique");
  await requireSourcePreviews(await readSources(), sources);
  for (const s of sources) for (const u of s.urls) await publicUrl(u);
  await writeFile(
    configPath() + ".tmp",
    JSON.stringify(sources, null, 2) + "\n",
  );
  await rename(configPath() + ".tmp", configPath());
  return sources;
}
const lastRequest = new Map<string, number>();
const cacheFile = (url: string) =>
  `${process.env.COLLECTION_CACHE_DIR || "data/cache"}/${createHash("sha256").update(url).digest("hex")}.html`;
async function observedAt(url: string, rendered = false) {
  return (
    await stat(
      rendered
        ? cacheFile(url).replace(/\.html$/, ".rendered.html")
        : cacheFile(url),
    )
  ).mtime.toISOString();
}
export function cacheAgeHours(
  value: unknown = process.env.COLLECTION_CACHE_HOURS ?? 24,
) {
  const hours = Number(value);
  if (!Number.isFinite(hours) || hours < 1 || hours > 720)
    throw new Error(
      "Cache age must be between 1 and 720 hours; crawl restrictions always apply",
    );
  return hours;
}
type RobotsCache = Map<
  string,
  { expiresAt: number; policy: ReturnType<typeof robotsParser> }
>;
type FetchOptions = {
  robots?: RobotsCache;
  signal?: AbortSignal;
  cacheMaxAgeHours?: number;
  metrics?: SourceMetrics;
  onWait?: (reason: string, milliseconds: number) => Promise<void>;
};
function assertNotAccessChallenge(html: string) {
  if (
    html.length < 100000 &&
    /captcha|verify you are human|access denied|cf-chl-|automated access prohibited/i.test(
      html,
    )
  )
    throw Object.assign(
      new Error("Source returned an access challenge; use manual import"),
      { code: "SOURCE_ACCESS_CHALLENGE" },
    );
}
// All requests on an origin share one queue, including browser subresources.
// Only a successfully parsed policy is reusable, scoped to a single pass.
const pendingRequests = new Map<string, Promise<void>>();
async function requestPage(url: string, options: FetchOptions) {
  const origin = new URL(url).origin;
  const prior = pendingRequests.get(origin) ?? Promise.resolve();
  const page = prior.then(() => fetchWithPolicy(url, origin, options));
  const pending = page.then(
    () => undefined,
    () => undefined,
  );
  pendingRequests.set(origin, pending);
  try {
    return await page;
  } finally {
    if (pendingRequests.get(origin) === pending) pendingRequests.delete(origin);
  }
}
async function fetchWithPolicy(
  url: string,
  origin: string,
  options: FetchOptions,
) {
  options.signal?.throwIfAborted();
  const sleep = async (ms: number, reason: string) => {
    if (ms <= 0) return;
    await options.onWait?.(reason, ms);
    try {
      await delay(ms, undefined, { signal: options.signal });
    } finally {
      await options.onWait?.("", 0);
    }
  };
  const wait = Math.max(
    0,
    (lastRequest.get(origin) ?? 0) + 2500 + Math.random() * 1500 - Date.now(),
  );
  await sleep(wait, "Polite per-origin request spacing");
  const start = Date.now();
  let cached = options.robots?.get(origin);
  if (!cached || cached.expiresAt <= start) {
    options.robots?.delete(origin);
    if (options.metrics)
      options.metrics.robotsChecks = (options.metrics.robotsChecks ?? 0) + 1;
    lastRequest.set(origin, start);
    const robots = await requestPublic(origin + "/robots.txt", {
      signal: options.signal,
    });
    if (robots.status !== 404 && robots.status !== 410 && robots.status !== 200)
      throw new Error(
        "Could not verify robots.txt (HTTP " + robots.status + ")",
      );
    cached = undefined;
    if (robots.status === 200) {
      if (/<html\b|<\!doctype html/i.test(robots.body))
        throw new Error("Invalid robots.txt response");
      if (!/^\s*user-agent\s*:/im.test(robots.body))
        assertNotAccessChallenge(robots.body);
      const policy = robotsParser(origin + "/robots.txt", robots.body);
      const control = String(robots.headers?.["cache-control"] ?? "");
      const ttl = Math.min(
        300,
        Number(control.match(/\bmax-age=(\d+)/i)?.[1] ?? 300),
      );
      cached = { expiresAt: start + 1000 * ttl, policy };
      if (!/no-store|no-cache/i.test(control))
        options.robots?.set(origin, cached);
    }
  } else if (options.metrics)
    options.metrics.robotsCacheHits =
      (options.metrics.robotsCacheHits ?? 0) + 1;
  if (cached) {
    if (cached.policy.isAllowed(url, "BoatScout") === false)
      throw new Error("Collection disallowed by robots.txt");
    const seconds = cached.policy.getCrawlDelay("BoatScout");
    if (seconds && seconds > 60)
      throw new Error(
        "Source requests a crawl delay above 60 seconds; use manual import",
      );
    if (seconds)
      await sleep(
        Math.max(0, seconds * 1000 - (Date.now() - start)),
        "Source robots.txt crawl delay",
      );
  }
  await sleep(2000, "Polite request delay");
  options.signal?.throwIfAborted();
  try {
    const response = await requestPublic(url, { signal: options.signal });
    options.signal?.throwIfAborted();
    return response;
  } finally {
    lastRequest.set(origin, Date.now());
  }
}

export async function politeFetch(url: string, options: FetchOptions = {}) {
  options.signal?.throwIfAborted();
  const cacheHours = cacheAgeHours(options.cacheMaxAgeHours);
  const file = cacheFile(url);
  try {
    const meta = await stat(file);
    if (Date.now() - meta.mtimeMs < cacheHours * 3600000) {
      const cached = await readFile(file, "utf8");
      assertNotAccessChallenge(cached);
      if (options.metrics) options.metrics.cacheHits++;
      return cached;
    }
  } catch (error) {
    if ((error as { code?: string }).code === "SOURCE_ACCESS_CHALLENGE")
      throw error;
    /* cache miss: verify robots rules before making a new page request */
  }
  await assertDiskSpace(file);
  await mkdir(process.env.COLLECTION_CACHE_DIR || "data/cache", {
    recursive: true,
  });
  const response = await requestPage(url, options);
  if (response.status !== 200)
    throw new Error(`Source returned HTTP ${response.status}`);
  assertNotAccessChallenge(response.body);
  await archiveExistingCache(url, file);
  await archiveEvidence(url, response.body, new Date().toISOString());
  const temporary = `${file}.${randomUUID()}.tmp`;
  await writeFile(temporary, response.body);
  await rename(temporary, file);
  if (options.metrics) options.metrics.fetchedPages++;
  return response.body;
}
async function renderAllowed(
  url: string,
  html: string,
  options: FetchOptions = {},
) {
  options.signal?.throwIfAborted();
  const cachedFile = cacheFile(url).replace(/\.html$/, ".rendered.html");
  try {
    const info = await stat(cachedFile);
    if (
      Date.now() - info.mtimeMs <
      cacheAgeHours(options.cacheMaxAgeHours) * 3600000
    ) {
      const cached = await readFile(cachedFile, "utf8");
      assertNotAccessChallenge(cached);
      return cached;
    }
  } catch (error) {
    if ((error as { code?: string }).code === "SOURCE_ACCESS_CHALLENGE")
      throw error;
    /* first render */
  }
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  const render = new AbortController();
  const signal = options.signal
    ? AbortSignal.any([options.signal, render.signal])
    : render.signal;
  const abortRender = () => {
    void browser.close().catch(() => {});
  };
  options.signal?.addEventListener("abort", abortRender, { once: true });
  try {
    const context = await browser.newContext({
      userAgent: "BoatScout/1.0",
      serviceWorkers: "block",
    });
    await context.route("**/*", async (route) => {
      try {
        const req = route.request();
        if (
          ["image", "media", "font"].includes(req.resourceType()) ||
          new URL(req.url()).origin !== new URL(url).origin ||
          req.method() !== "GET"
        )
          return await route.abort();
        if (req.isNavigationRequest() && req.url() === url) {
          await route.fulfill({
            status: 200,
            contentType: "text/html",
            body: html,
          });
        } else {
          // Fulfill via the DNS-pinned HTTP client, never direct browser networking.
          const response = await requestPage(req.url(), { ...options, signal });
          await route.fulfill({
            status: response.status,
            contentType: String(
              response.headers["content-type"] || "text/plain",
            ),
            body: response.body,
          });
        }
      } catch {
        await route.abort();
      }
    });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 });
    await page
      .waitForLoadState("networkidle", { timeout: 10000 })
      .catch(() => {});
    const result = await page.content();
    assertNotAccessChallenge(result);
    options.signal?.throwIfAborted();
    await archiveExistingCache(url, cachedFile, "rendered");
    await archiveEvidence(url, result, new Date().toISOString(), "rendered");
    const temporary = `${cachedFile}.${randomUUID()}.tmp`;
    await writeFile(temporary, result);
    await rename(temporary, cachedFile);
    return result;
  } finally {
    render.abort();
    options.signal?.removeEventListener("abort", abortRender);
    await browser.close();
  }
}

// Pending and reserved labels should reflect the same observation as status.
function copyAvailability(result: Listing, observation: Listing) {
  for (const key of ["availability", "salePending", "sourceAvailability"]) {
    if (observation.specs[key] != null)
      result.specs[key] = observation.specs[key];
    else delete result.specs[key];
  }
}

/** Preserve a last successful detail observation until detail enrichment succeeds again. */
export function preserveEnrichedDetail(
  summary: Listing,
  previous: Listing | null,
  reason: string,
  attemptedAt: string | null = null,
): Listing {
  if (!previous?.specs.detailsCheckedAt)
    return {
      ...summary,
      specs: {
        ...summary.specs,
        detailEnrichmentStatus: reason,
        ...(attemptedAt ? { detailAttemptedAt: attemptedAt } : {}),
      },
    };
  const retained = [
    "description",
    "make",
    "model",
    "year",
    "length",
    "horsepower",
    "engineHours",
    "category",
    "propulsion",
    "engines",
    "photos",
  ] as const;
  const result = { ...summary };
  const kept: string[] = [];
  for (const field of retained) {
    const value = previous[field];
    if (
      value != null &&
      value !== "" &&
      (!Array.isArray(value) || value.length)
    ) {
      Object.assign(result, { [field]: value });
      kept.push(field);
    }
  }
  // Reusing a cached inventory during incremental scans must not roll back
  // a more recent detail price, sale or removal. A fresh summary wins ties.
  const summaryAt = summary.specs.summaryCheckedAt;
  const newer = (value: unknown) =>
    typeof value === "string" &&
    typeof summaryAt === "string" &&
    Date.parse(value) > Date.parse(summaryAt);
  const keepPrice = newer(previous.specs.priceObservedAt);
  const keepStatus = newer(previous.specs.availabilityObservedAt);
  const keepDetail = newer(previous.specs.detailsCheckedAt);
  if (keepDetail) {
    for (const field of [
      "title",
      "sellerType",
      "sellerName",
      "city",
      "state",
    ] as const) {
      const value = previous[field];
      if (value?.trim() && value !== summary[field]) {
        result[field] = value;
        kept.push(field);
      }
    }
    // Keep each coordinate pair together. The source location was restored
    // before enrichment, so reviewed private overrides cannot leak in here.
    for (const [lat, lng] of [
      ["lat", "lng"],
      ["sellerLat", "sellerLng"],
    ] as const) {
      if (previous[lat] != null && previous[lng] != null) {
        result[lat] = previous[lat];
        result[lng] = previous[lng];
        kept.push(lat, lng);
      }
    }
  }
  if (keepPrice) {
    result.price = previous.price;
    kept.push("price");
  }
  if (keepStatus) {
    result.status = previous.status;
    result.removedAt = previous.removedAt;
    kept.push("status");
  }
  result.specs = {
    ...previous.specs,
    ...summary.specs,
    detailsCheckedAt: previous.specs.detailsCheckedAt,
    detailEnrichmentStatus: reason,
    retainedDetailFields: kept.join(", "),
    retainedDetailObservedAt: previous.specs.detailsCheckedAt,
    ...(attemptedAt ? { detailAttemptedAt: attemptedAt } : {}),
  };
  if (typeof summaryAt === "string") {
    if (!keepPrice) result.specs.priceObservedAt = summaryAt;
    if (!keepStatus) result.specs.availabilityObservedAt = summaryAt;
  }
  const location =
    keepDetail &&
    (kept.includes("lat") || summary.lat == null || summary.lng == null)
      ? previous
      : summary;
  for (const key of [
    "locationPrecision",
    "locationSource",
    "locationObservedAt",
    "postalCode",
    "boatLocationUnknown",
  ]) {
    if (location.specs[key] != null) result.specs[key] = location.specs[key];
    else delete result.specs[key];
  }
  copyAvailability(result, keepStatus ? previous : summary);
  result.confidence = { ...previous.confidence, ...summary.confidence };
  for (const field of kept)
    if (previous.confidence[field] != null)
      result.confidence[field] = previous.confidence[field];
  return result;
}

function recordObservation(metrics: SourceMetrics, at: string) {
  if (!metrics.oldestObservationAt || at < metrics.oldestObservationAt)
    metrics.oldestObservationAt = at;
  if (!metrics.newestObservationAt || at > metrics.newestObservationAt)
    metrics.newestObservationAt = at;
}

export function mergeDetailObservation(
  summary: Listing,
  detail: Listing,
  summaryObservedAt: string,
  detailObservedAt: string,
): Listing {
  const useDetailPrice =
    detailObservedAt >= summaryObservedAt && detail.price != null;
  const terminalSummary =
    summary.status === "sold" || summary.status === "removed";
  const useDetailStatus =
    detailObservedAt > summaryObservedAt ||
    (detailObservedAt === summaryObservedAt && !terminalSummary);
  const result: Listing = {
    ...summary,
    ...Object.fromEntries(
      Object.entries(detail).filter(
        ([, value]) => value !== null && value !== undefined && value !== "",
      ),
    ),
    // A cached detail must never resurrect a freshly sold summary or restore an older asking price.
    price: useDetailPrice ? detail.price : summary.price,
    status: useDetailStatus ? detail.status : summary.status,
    removedAt: useDetailStatus ? detail.removedAt : summary.removedAt,
    photos: detail.photos.length
      ? [...new Set([...summary.photos, ...detail.photos])].slice(0, 100)
      : summary.photos,
    specs: {
      ...summary.specs,
      ...detail.specs,
      summaryCheckedAt: summaryObservedAt,
      detailsCheckedAt: detailObservedAt,
      priceObservedAt: useDetailPrice ? detailObservedAt : summaryObservedAt,
      availabilityObservedAt: useDetailStatus
        ? detailObservedAt
        : summaryObservedAt,
      detailEnrichmentStatus: "success",
    },
    rawPayload: { summary: summary.rawPayload, detail: detail.rawPayload },
  };
  copyAvailability(result, useDetailStatus ? detail : summary);
  return result;
}

export function listingContentFingerprint(listing: Listing) {
  const {
    id,
    rawPayload,
    firstSeenAt,
    lastSeenAt,
    groupId,
    vesselId,
    fieldProvenance,
    locationOverride,
    sourceLocation,
    routeEstimate,
    priceHistory,
    confidence,
    ...content
  } = listing;
  content.specs = Object.fromEntries(
    Object.entries(content.specs).filter(
      ([key]) =>
        !/^(?:summaryCheckedAt|detailsCheckedAt|priceObservedAt|availabilityObservedAt|detailAttemptedAt|detailEnrichmentStatus|detailEnrichmentError|retainedDetailFields|retainedDetailObservedAt)$/.test(
          key,
        ),
    ),
  );
  const sorted = (value: unknown): unknown =>
    Array.isArray(value)
      ? value.map(sorted)
      : value && typeof value === "object"
        ? Object.fromEntries(
            Object.entries(value)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([key, item]) => [key, sorted(item)]),
          )
        : value;
  return JSON.stringify(sorted(content));
}

export async function collect(
  sources?: SourceConfig[],
  options: {
    signal?: AbortSignal;
    cacheMaxAgeHours?: number;
    runId?: string;
    sessionId?: string;
    incremental?: boolean;
    detailUrlsBySource?: Record<string, string[]>;
  } = {},
): Promise<CollectionReport> {
  const report: CollectionReport = {
    version: 1,
    runId: options.runId ?? randomUUID(),
    status: "failed",
    busy: false,
    startedAt: new Date().toISOString(),
    completedAt: "",
    runs: [],
    metrics: [],
    reconciledRuns: 0,
    errors: [],
    reportPath: "",
    ...(options.sessionId ? { sessionId: options.sessionId } : {}),
  };
  if (!/^[a-zA-Z0-9-]{1,100}$/.test(report.runId))
    throw new Error("Invalid collection run ID");
  const finish = async () => {
    report.completedAt = new Date().toISOString();
    return persistCollectionReport(report);
  };
  const control = watchJobCancellation(report.runId, options.signal);
  const owner = await acquireLock("collector", 3600000);
  if (!owner) {
    control.stop();
    report.busy = true;
    report.status = "busy";
    report.errors.push(
      "Another collector holds the lease; no sources were refreshed",
    );
    return finish();
  }
  const writer = serialWriter();
  const stop = new AbortController();
  const lease = startCollectorLease(owner, {
    signal: AbortSignal.any([control.signal, stop.signal]),
    serializeWrite: writer,
  });
  const write = <T>(work: () => Promise<T>) =>
    writer(() => {
      lease.signal.throwIfAborted();
      return work();
    });
  const progress = createCollectorProgress(report.runId, owner);
  report.progressPath = progress.value.reportPath;
  const onCancel = () => {
    void progress
      .checkpoint({ cancellationPending: true }, true)
      .catch(() => {});
  };
  control.signal.addEventListener("abort", onCancel, { once: true });
  const active = new Map<string, SourceProgress>();
  const robots: RobotsCache = new Map();
  try {
    await progress.checkpoint({}, true);
    await control.check();
    await lease.checkpoint();
    await reconcileAbandonedReports({
      key: "collector",
      owner,
      excludeRunId: report.runId,
    });
    const abandoned = await write(() =>
      db.ingestRun.updateMany({
        where: { status: "running", completedAt: null },
        data: {
          status: "interrupted",
          completedAt: new Date(),
          errors: [
            "Previous collection ended without completion; reconciled after acquiring the collector lease",
          ],
        },
      }),
    );
    report.reconciledRuns = abandoned.count;
    const locations = await readLocations();
    const selected = (sources ?? (await readSources())).filter(
      (config) => config.enabled,
    );
    if (!selected.length)
      throw new Error("No enabled sources; collection did not run");
    if (
      new Set(selected.map((config) => config.id)).size !== selected.length ||
      new Set(selected.map((config) => config.name)).size !== selected.length
    )
      throw new Error("Enabled source IDs and names must be unique");
    await progress.checkpoint({ sourceCount: selected.length });
    const collectSource = async (config: SourceConfig, index: number) => {
      await lease.checkpoint();
      const run = await write(() =>
        db.ingestRun.create({
          data: { source: config.name, area: config.area },
        }),
      );
      const coverage = new SourceCoverage(config);
      const stats = { found: 0, new: 0, updated: 0, removed: 0 },
        errors: string[] = [];
      const policy = config.detailPolicy ?? "complete";
      const metrics: SourceMetrics = {
        sourceId: config.id,
        source: config.name,
        ingestRunId: run.id,
        inventoryPagesConfigured: new Set(config.urls).size,
        inventoryPagesDiscovered: 0,
        inventoryPagesAttempted: 0,
        inventoryPagesSucceeded: 0,
        inventoryPageLimitReached: false,
        detailPagesEligible: 0,
        detailPagesAttempted: 0,
        detailPagesSucceeded: 0,
        detailPagesFailed: 0,
        detailPagesSkippedLimit: 0,
        detailPolicy: policy,
        incremental: !!options.incremental,
        detailPagesPaused: 0,
        detailPagesRetained: 0,
        detailPagesDeferred: 0,
        detailPagesBackoff: 0,
        duplicateAdsSkipped: 0,
        contentChanged: 0,
        metadataOnlyUpdated: 0,
        priceChanges: 0,
        priceDrops: 0,
        cacheHits: 0,
        fetchedPages: 0,
        cacheMaxAgeHours: cacheAgeHours(
          options.cacheMaxAgeHours ?? config.cacheMaxAgeHours,
        ),
        oldestObservationAt: null,
        newestObservationAt: null,
        failures: [],
        inventoryIds: [],
        eligibleDetailUrls: [],
        detailResults: [],
        observations: [],
        inventory: {
          status: "incomplete",
          accepted: false,
          count: 0,
          configHash: inventoryConfigHash(config),
          capturedAt: null,
          reasons: [],
          baseline: { kind: "retained-ads", count: 0 },
        },
      };
      report.metrics.push(metrics);
      const current: SourceProgress = {
        sourceId: config.id,
        source: config.name,
        ingestRunId: run.id,
        sourceIndex: index + 1,
        phase: "inventory",
        currentUrl: null,
        wait: null,
        lastSuccessfulCheckpointAt: null,
        metrics,
      };
      active.set(config.id, current);
      const checkpoint = (
        patch: Partial<SourceProgress> = {},
        force = false,
      ) => {
        Object.assign(current, patch);
        return progress.checkpoint(
          { ...current, activeSources: [...active.values()] },
          force,
        );
      };
      await checkpoint({}, true);
      const fetchOptions = {
        robots,
        signal: lease.signal,
        cacheMaxAgeHours: metrics.cacheMaxAgeHours,
        metrics,
        onWait: (reason: string, milliseconds: number) =>
          checkpoint({
            wait: milliseconds
              ? {
                  reason,
                  until: new Date(Date.now() + milliseconds).toISOString(),
                }
              : null,
          }),
      };
      let allPagesVerifiedEmpty = true;
      const inventoryObservations: string[] = [];
      try {
        if (!config.urls.length)
          throw new Error("Add one or more inventory URLs");
        const oldRows = await db.listing.findMany({
          where: { source: config.name, isSample: false },
        });
        const previousBySourceId = new Map(
          oldRows.map((row) => [
            row.sourceListingId,
            restoreSourceLocation(
              listingSchema.parse({
                ...(row.data as object),
                status: row.status,
                vesselId: row.vesselId,
                groupId: row.groupId,
              }),
            ),
          ]),
        );
        const acceptedBaseline = await readInventoryBaseline(config);
        const previousInventoryRun = acceptedBaseline
          ? null
          : await db.ingestRun.findFirst({
              where: {
                source: config.name,
                status: "success",
                completedAt: { not: null },
              },
              orderBy: { completedAt: "desc" },
              select: { id: true, found: true, completedAt: true },
            });
        const baseline: InventoryOutcome["baseline"] = acceptedBaseline
          ? {
              kind: "accepted-inventory",
              count: acceptedBaseline.count,
              runId: acceptedBaseline.runId,
              capturedAt: acceptedBaseline.capturedAt,
              configHash: acceptedBaseline.configHash,
            }
          : previousInventoryRun
            ? {
                kind: "successful-ingestion",
                count: previousInventoryRun.found,
                runId: previousInventoryRun.id,
                capturedAt: previousInventoryRun.completedAt!.toISOString(),
              }
            : { kind: "retained-ads", count: previousBySourceId.size };
        metrics.inventory = {
          status: "incomplete",
          accepted: false,
          count: 0,
          configHash: inventoryConfigHash(config),
          capturedAt: null,
          reasons: [],
          baseline,
        };
        const pages = [...new Set(config.urls)].slice(
          0,
          config.maxInventoryPages,
        );
        if (new Set(config.urls).size > pages.length)
          metrics.inventoryPageLimitReached = true;
        const summaries: {
            listing: Listing;
            url: string;
            observedAt: string;
            evidenceHash: string;
          }[] = [],
          seen = new Set<string>();
        // Discover the inventory before choosing detail work, so each run can resume where earlier runs stopped.
        for (const url of pages) {
          try {
            await lease.checkpoint();
            metrics.inventoryPagesAttempted++;
            await checkpoint({ phase: "inventory", currentUrl: url });
            const fetchedBefore = metrics.fetchedPages;
            let html = await politeFetch(url, fetchOptions);
            if (config.render)
              html = await renderAllowed(url, html, fetchOptions);
            await lease.checkpoint();
            if (config.autoPaginate)
              for (const next of inventoryPages(html, url)) {
                if (pages.includes(next)) continue;
                if (pages.length >= config.maxInventoryPages) {
                  metrics.inventoryPageLimitReached = true;
                  break;
                }
                pages.push(next);
                metrics.inventoryPagesDiscovered++;
              }
            const parsed = adapters[config.adapter].parse(
              html,
              url,
              config,
              coverage.onCard,
            );
            const verifiedEmpty =
              !parsed.length && verifiedEmptyRegionalPage(html, url);
            if (!parsed.length && !verifiedEmpty)
              throw new Error(
                "No listing records parsed. Check source markup or selectors; existing records are preserved.",
              );
            if (parsed.length) allPagesVerifiedEmpty = false;
            metrics.inventoryPagesSucceeded++;
            const at = await observedAt(url, config.render);
            inventoryObservations.push(at);
            coverage.addPage(url, parsed, at);
            metrics.observations!.push({
              url,
              observedAt: at,
              retrieval:
                metrics.fetchedPages > fetchedBefore ? "fetched" : "cache",
              phase: "inventory",
            });
            recordObservation(metrics, at);
            const evidence = await archiveEvidence(
              url,
              html,
              at,
              config.render ? "rendered" : "html",
            );
            for (const input of parsed) {
              if (seen.has(input.sourceListingId)) {
                metrics.duplicateAdsSkipped++;
                continue;
              }
              seen.add(input.sourceListingId);
              summaries.push({
                listing: input,
                url,
                observedAt: at,
                evidenceHash: evidence.sha256,
              });
            }
            await checkpoint({
              lastSuccessfulCheckpointAt: new Date().toISOString(),
            });
          } catch (error) {
            if (isCollectionAbort(error, lease.signal)) throw error;
            errors.push(
              `${url}: ${error instanceof Error ? error.message : String(error)}`,
            );
            metrics.failures!.push({
              phase: "inventory",
              reason: failureReason(error),
              url,
              message: error instanceof Error ? error.message : String(error),
            });
            await checkpoint();
          }
        }
        stats.found = summaries.length;
        metrics.inventoryIds = summaries.map(
          ({ listing }) => listing.sourceListingId,
        );
        const makes = new Set(
          config.detailMakes?.map((make) => canonicalMake(make).toLowerCase()),
        );
        const eligible = (listing: Listing, url: string) =>
          config.followDetails &&
          listing.sourceUrl !== url &&
          (!makes.size ||
            makes.has(canonicalMake(listing.make).toLowerCase())) &&
          (config.detailMaxLength == null ||
            listing.length == null ||
            listing.length <= config.detailMaxLength);
        const candidates = summaries
          .filter(({ listing, url }) => eligible(listing, url))
          .map(({ listing }) => ({
            listing,
            previous: previousBySourceId.get(listing.sourceListingId),
            summaryHash: createHash("sha256")
              .update(listingContentFingerprint(listing))
              .digest("hex"),
          }));
        const summaryHashes = new Map(
          candidates.map((item) => [item.listing.sourceUrl, item.summaryHash]),
        );
        const eligibleUrls = [...summaryHashes.keys()];
        metrics.detailPagesEligible = eligibleUrls.length;
        metrics.eligibleDetailUrls = eligibleUrls;
        const state = await readEnrichmentState(config.id);
        const requested = options.detailUrlsBySource?.[config.id];
        const requestedDetails = requested ? new Set(requested) : undefined;
        const workUrls = requestedDetails
          ? eligibleUrls.filter((url) => requestedDetails.has(url))
          : eligibleUrls;
        const work =
          options.incremental && !requestedDetails && policy !== "summary-only"
            ? selectIncrementalWork(candidates, state, config.maxDetailPages)
            : {
                ...selectDetailWork(
                  workUrls,
                  state,
                  policy === "summary-only" ? 0 : config.maxDetailPages,
                ),
                retained: new Set<string>(),
              };
        metrics.detailPagesRetained = work.retained.size;
        if (
          state.detailPause &&
          Date.parse(state.detailPause.until) <= Date.now()
        )
          delete state.detailPause;
        let denials = 0;
        metrics.detailPagesBackoff =
          policy === "summary-only" ? 0 : work.backoff;
        metrics.detailPagesDeferred =
          policy === "summary-only" ? workUrls.length : work.deferred;
        if (policy === "complete")
          metrics.detailPagesSkippedLimit = work.deferred + work.backoff;
        metrics.detailResults = eligibleUrls.map((url) => ({
          url,
          status:
            policy === "summary-only" ||
            (requestedDetails && !requestedDetails.has(url))
              ? ("not-requested" as const)
              : work.retained.has(url)
                ? ("retained" as const)
                : state.entries[url]?.nextAttemptAt &&
                    Date.parse(state.entries[url].nextAttemptAt!) > Date.now()
                  ? ("backoff" as const)
                  : ("deferred" as const),
          ...(state.entries[url]?.nextAttemptAt
            ? { nextAttemptAt: state.entries[url].nextAttemptAt }
            : {}),
          ...(state.entries[url]?.failures
            ? {
                reason:
                  state.entries[url].lastFailureReason ?? ("other" as const),
              }
            : {}),
        }));
        const outcomes = new Map(
          metrics.detailResults.map((result) => [result.url, result]),
        );
        const pausePending = () => {
          if (!state.detailPause || policy === "summary-only") return;
          metrics.detailPause = state.detailPause;
          for (const result of metrics.detailResults!) {
            if (result.status !== "deferred") continue;
            result.status = "paused";
            result.reason = state.detailPause.reason;
            result.nextAttemptAt = state.detailPause.until;
            metrics.detailPagesPaused!++;
          }
          // A later operator can inspect the pause, but session continuation
          // must never treat these ads as ordinary detail budget spillover.
          metrics.detailPagesDeferred = 0;
          metrics.detailPagesSkippedLimit =
            policy === "complete" ? work.backoff : 0;
        };
        pausePending();
        await checkpoint({ phase: "details", currentUrl: null });
        const detailed = new Set<string>(),
          staged: { listing: Listing; previous: Listing | null }[] = [];
        for (const summary of summaries) {
          await lease.checkpoint();
          const { url, observedAt: summaryAt } = summary;
          const previous =
            previousBySourceId.get(summary.listing.sourceListingId) || null;
          let listing = recordFieldProvenance(
            {
              ...summary.listing,
              specs: {
                ...summary.listing.specs,
                summaryCheckedAt: summaryAt,
              },
            },
            previous,
            { method: "source", sourceUrl: url, observedAt: summaryAt },
          );
          let seenAt =
              previous && previous.lastSeenAt > summaryAt
                ? previous.lastSeenAt
                : summaryAt,
            detailHash: string | undefined;
          const selectedDetail =
            !state.detailPause &&
            policy !== "summary-only" &&
            eligible(listing, url) &&
            work.selected.has(listing.sourceUrl) &&
            !detailed.has(listing.sourceUrl);
          if (selectedDetail) {
            detailed.add(listing.sourceUrl);
            metrics.detailPagesAttempted++;
            await checkpoint({
              phase: "details",
              currentUrl: listing.sourceUrl,
            });
            const attempted = new Date();
            let success = false;
            let detailObservedAt: string | undefined;
            let failedReason: ReturnType<typeof failureReason> | undefined;
            try {
              if (new URL(listing.sourceUrl).origin !== new URL(url).origin)
                throw new Error("Detail URL must stay on the inventory origin");
              const fetchedBefore = metrics.fetchedPages;
              const html = await politeFetch(listing.sourceUrl, fetchOptions);
              await lease.checkpoint();
              const detail = adapters[config.adapter]
                .parse(html, listing.sourceUrl, config)
                .find((l) => l.sourceUrl === listing.sourceUrl);
              if (!detail) throw new Error("No matching detail record parsed");
              const at = await observedAt(listing.sourceUrl);
              detailObservedAt = at;
              metrics.observations!.push({
                url: listing.sourceUrl,
                observedAt: at,
                retrieval:
                  metrics.fetchedPages > fetchedBefore ? "fetched" : "cache",
                phase: "detail",
              });
              recordObservation(metrics, at);
              seenAt = at > seenAt ? at : seenAt;
              detailHash = (await archiveEvidence(listing.sourceUrl, html, at))
                .sha256;
              listing = mergeDetailObservation(
                listing,
                recordFieldProvenance(detail, listing, {
                  method: "detail",
                  sourceUrl: listing.sourceUrl,
                  observedAt: at,
                }),
                summaryAt,
                at,
              );
              metrics.detailPagesSucceeded++;
              success = true;
              await checkpoint({
                lastSuccessfulCheckpointAt: new Date().toISOString(),
              });
            } catch (error) {
              if (isCollectionAbort(error, lease.signal)) throw error;
              metrics.detailPagesFailed++;
              const message =
                error instanceof Error ? error.message : String(error);
              failedReason = failureReason(error);
              if (
                failedReason === "access-denied" ||
                failedReason === "challenge"
              )
                denials++;
              if (
                denials >= 2 ||
                failedReason === "rate-limited" ||
                failedReason === "robots-policy"
              ) {
                state.detailPause = {
                  reason: failedReason,
                  until: new Date(Date.now() + 86400000).toISOString(),
                };
              }
              metrics.failures!.push({
                phase: "detail",
                reason: failedReason,
                url: listing.sourceUrl,
                message,
              });
              errors.push(`${listing.sourceUrl}: ${message}`);
              listing = preserveEnrichedDetail(
                listing,
                previous,
                "failed; previous detail fields retained when available",
                attempted.toISOString(),
              );
              listing.specs.detailEnrichmentError = message;
            }
            recordDetailAttempt(
              state,
              listing.sourceUrl,
              success,
              attempted,
              failedReason,
              summaryHashes.get(listing.sourceUrl),
            );
            const detailResult = outcomes.get(listing.sourceUrl)!;
            Object.assign(detailResult, {
              status: success ? "succeeded" : "failed",
              attemptedAt: attempted.toISOString(),
              ...(detailObservedAt ? { observedAt: detailObservedAt } : {}),
              ...(failedReason ? { reason: failedReason } : {}),
              nextAttemptAt: state.entries[listing.sourceUrl].nextAttemptAt,
            });
            pausePending();
            await lease.checkpoint();
            await saveEnrichmentState(state);
            await checkpoint();
          } else {
            listing = preserveEnrichedDetail(
              listing,
              previous,
              policy === "summary-only"
                ? "summary-only policy; no detail refresh requested"
                : work.retained.has(listing.sourceUrl)
                  ? "incremental scan; previous details retained"
                  : state.detailPause && eligible(listing, url)
                    ? "access pause; previous details retained when available"
                    : eligible(listing, url)
                      ? "deferred by detail budget or retry backoff"
                      : "not selected for detail enrichment",
            );
          }
          listing = recordFieldProvenance(listing, previous);
          listing = locateListing(
            { ...listing, firstSeenAt: seenAt, lastSeenAt: seenAt },
            locations,
          );
          listing.rawPayload = {
            url,
            cachedPage: cacheFile(url),
            summaryEvidenceHash: summary.evidenceHash,
            ...(detailHash
              ? {
                  detailPage: cacheFile(listing.sourceUrl),
                  detailEvidenceHash: detailHash,
                }
              : {}),
            normalized: listing.rawPayload,
          };
          staged.push({ listing, previous });
        }
        if (metrics.detailPause && workUrls.length) {
          const message = `Detail work paused until ${metrics.detailPause.until} (${metrics.detailPause.reason}). Skipped ${metrics.detailPagesPaused} unattempted detail pages.`;
          errors.push(message);
          if (!denials && !metrics.detailPagesFailed)
            metrics.failures!.push({
              phase: "detail",
              reason: metrics.detailPause.reason,
              message,
            });
        }
        if (
          options.incremental &&
          policy !== "summary-only" &&
          (metrics.detailPagesRetained || work.deferred || work.backoff)
        )
          errors.push(
            "Incremental coverage. " +
              metrics.detailPagesRetained +
              " details retained, " +
              metrics.detailPagesDeferred +
              " deferred, " +
              work.backoff +
              " in backoff.",
          );
        // Retained ads include historical listings absent from recent inventories.
        // Compare inventory size with an accepted scan, while retaining every old
        // ad for field-regression checks and change reporting.
        await checkpoint({ phase: "quality", currentUrl: null });
        const quality = inspectSourceQuality(
          staged.map((s) => s.listing),
          [...previousBySourceId.values()],
          config.quality,
          baseline.count,
        );
        const qualityPath = join(
          reportDirectory(),
          `${report.runId}-${config.id}-quality.json`,
        );
        await atomicJson(qualityPath, {
          ...quality,
          diagnostics: coverage.summary(staged.map((item) => item.listing)),
          sourceId: config.id,
          runId: report.runId,
          generatedAt: new Date().toISOString(),
          inventoryBaseline: baseline,
        });
        metrics.quality = {
          status: quality.status,
          issues: quality.issues,
          reportPath: qualityPath,
        };
        if (quality.status === "failed") {
          metrics.failures!.push(
            ...quality.issues.map((message) => ({
              phase: "quality" as const,
              reason: "quality" as const,
              message,
            })),
          );
          errors.push(
            ...quality.issues.map((issue) => `Quality gate: ${issue}`),
          );
        } else {
          await checkpoint({ phase: "writing", currentUrl: null });
          for (const { listing, previous } of staged) {
            await lease.checkpoint();
            const result = await write(() =>
              upsertListing(listing, {
                dedupe: true,
                collectorLease: { owner },
              }),
            );
            if (result.isNew) stats.new++;
            else if (result.updated) {
              stats.updated++;
              if (
                !previous ||
                listingContentFingerprint(previous) !==
                  listingContentFingerprint(listing)
              )
                metrics.contentChanged++;
              else metrics.metadataOnlyUpdated++;
              if (
                previous?.price != null &&
                listing.price != null &&
                previous.price !== listing.price
              ) {
                metrics.priceChanges++;
                if (listing.price < previous.price) metrics.priceDrops++;
              }
            }
            if (listing.status === "removed") stats.removed++;
            await checkpoint();
          }
        }
        const completeInventory =
          metrics.inventoryPagesAttempted > 0 &&
          metrics.inventoryPagesSucceeded === pages.length &&
          !metrics.inventoryPageLimitReached &&
          !metrics.failures!.some((failure) => failure.phase === "inventory");
        metrics.inventory.count = stats.found;
        metrics.inventory.capturedAt =
          inventoryObservations.sort().at(-1) ?? null;
        metrics.inventory.reasons = [
          ...new Set(
            metrics
              .failures!.filter((failure) => failure.phase !== "detail")
              .map((failure) => failure.reason),
          ),
        ];
        if (metrics.inventoryPageLimitReached)
          metrics.inventory.reasons.push("inventory-cap");
        metrics.inventory.status =
          quality.status === "failed" ? "rejected" : "incomplete";
        if (completeInventory && quality.status === "passed") {
          await lease.checkpoint();
          await acceptInventoryBaseline(config, {
            runId: report.runId,
            ingestRunId: run.id,
            count: stats.found,
            capturedAt: metrics.inventory.capturedAt!,
            acceptedAt: new Date().toISOString(),
            oldestObservationAt: inventoryObservations[0] ?? null,
            newestObservationAt: metrics.inventory.capturedAt,
            verifiedEmpty: stats.found === 0 && allPagesVerifiedEmpty,
            qualityReportPath: qualityPath,
            collectionReportPath: join(
              reportDirectory(),
              `${report.runId}.json`,
            ),
          });
          metrics.inventory.accepted = true;
          metrics.inventory.status =
            stats.found === 0 && allPagesVerifiedEmpty
              ? "verified-empty"
              : "accepted";
          metrics.inventory.observationPath = inventoryBaselinePath(config);
        }
      } catch (error) {
        if (isCollectionAbort(error, lease.signal)) throw error;
        errors.push(error instanceof Error ? error.message : String(error));
        metrics.failures!.push({
          phase: current.phase === "writing" ? "write" : "inventory",
          reason: failureReason(error),
          message: error instanceof Error ? error.message : String(error),
        });
        if (metrics.inventory) {
          metrics.inventory.accepted = false;
          metrics.inventory.status = "incomplete";
          metrics.inventory.reasons = [
            ...new Set([...metrics.inventory.reasons, failureReason(error)]),
          ];
        }
      }
      if (metrics.inventoryPageLimitReached)
        errors.push(
          "Inventory page limit reached; source coverage is incomplete.",
        );
      if (metrics.detailPagesSkippedLimit)
        errors.push(
          `Detail page limit reached or retry deferred; ${metrics.detailPagesSkippedLimit} eligible ads were not enriched.`,
        );
      await lease.checkpoint();
      const result = await write(() =>
        db.ingestRun.update({
          where: { id: run.id },
          data: {
            ...stats,
            errors,
            status: errors.length ? "error" : "success",
            completedAt: new Date(),
          },
        }),
      );
      active.delete(config.id);
      const {
        inventoryIds,
        eligibleDetailUrls,
        detailResults,
        observations,
        ...summaryMetrics
      } = metrics;
      logger.info(
        {
          source: config.name,
          ...stats,
          errors: errors.slice(0, 20),
          errorCount: errors.length,
          metrics: summaryMetrics,
        },
        "Ingestion completed",
      );
      report.runs.push(result);
      const remaining = active.values().next().value;
      await progress.checkpoint(
        {
          ...(remaining ?? { ...current, currentUrl: null, wait: null }),
          activeSources: [...active.values()],
        },
        true,
      );
    };
    await scheduleSources(selected, collectSource, stop);
    // Keep report ordering stable despite concurrent network reads.
    const order = new Map(
      selected.map((source, index) => [source.name, index]),
    );
    report.runs.sort((a, b) => order.get(a.source)! - order.get(b.source)!);
    report.metrics.sort((a, b) => order.get(a.source)! - order.get(b.source)!);
    await lease.checkpoint();
    await write(() =>
      db.$transaction(async (tx) => {
        const held = await tx.jobLock.findFirst({
          where: { key: "collector", owner, expiresAt: { gt: new Date() } },
        });
        if (!held)
          throw Object.assign(
            new Error("Collector lease lost before stale status update"),
            { code: "COLLECTOR_LEASE_LOST" },
          );
        await tx.listing.updateMany({
          where: {
            isSample: false,
            status: "active",
            lastSeenAt: { lt: new Date(Date.now() - 14 * 86400000) },
          },
          data: { status: "stale" },
        });
      }),
    );
    report.status = report.runs.every((run) => run.status === "success")
      ? "success"
      : report.metrics.some((m) => m.inventoryPagesSucceeded > 0)
        ? "partial"
        : "failed";
  } catch (error) {
    report.status = control.signal.aborted ? "cancelled" : "failed";
    report.errors.push(error instanceof Error ? error.message : String(error));
    // A lost lease cannot close a successor's jobs. Reconciliation marks
    // interrupted ingestion rows on the next exclusive run.
    for (const current of active.values()) {
      const metrics = current.metrics!;
      const reason = control.signal.aborted
        ? "cancelled"
        : failureReason(error);
      metrics.failures?.push({
        phase:
          current.phase === "details"
            ? "detail"
            : current.phase === "writing"
              ? "write"
              : "inventory",
        reason,
        message: error instanceof Error ? error.message : String(error),
      });
      if (metrics.inventory && !metrics.inventory.accepted)
        metrics.inventory.reasons = [
          ...new Set([...metrics.inventory.reasons, reason]),
        ];
    }
  } finally {
    control.signal.removeEventListener("abort", onCancel);
    try {
      try {
        if (
          await db.jobLock.findFirst({
            where: { key: "collector", owner, expiresAt: { gt: new Date() } },
          })
        )
          for (const metric of report.metrics)
            metric.writeFingerprint = await sourceWriteFingerprint(
              metric.source,
            );
        else if (report.status !== "cancelled") {
          report.status = "failed";
          report.errors.push(
            "Collector lease lost before source write checkpoints; website export must be reviewed",
          );
        }
      } catch (error) {
        report.status = "failed";
        report.errors.push(
          `Source write checkpoint failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
      await progress.finish(report.status, report.errors.at(-1) ?? null);
    } finally {
      control.stop();
      await lease.stop();
      await releaseLock("collector", owner);
    }
  }
  return finish();
}
