import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { contentHash } from "./evidence";
import type { SourceConfig } from "./adapters/types";
export const reviewDirectory = () =>
  process.env.SOURCE_REVIEW_DIR || "data/source-reviews";
export const previewReceiptPath = (sourceId: string) =>
  join(reviewDirectory(), sourceId + "-preview.json");
export async function parserHash(options: { read?: typeof readFile } = {}) {
  const adapterFiles = (await readdir("server/adapters"))
    .filter((name) => name.endsWith(".ts"))
    .map((name) => join("server/adapters", name));
  const libraryFiles = (await readdir("lib"))
    .filter((name) => name.endsWith(".ts"))
    .map((name) => join("lib", name));
  const files = [
    ...adapterFiles,
    ...libraryFiles,
    "server/source-tools.ts",
    "server/source-preview-gate.ts",
    "server/source-coverage.ts",
    "server/locations.ts",
    "server/repository.ts",
    "package-lock.json",
  ].sort();
  const chunks = await Promise.all(
    files.map(async (name) => [
      name.replaceAll("\\", "/"),
      contentHash(await (options.read ?? readFile)(name)),
    ]),
  );
  return contentHash(JSON.stringify(chunks));
}

// Enabling via Settings requires a successful preview of a configured seed.
// Save new or changed sources disabled first. No request to a dealer is made here.
export async function requireSourcePreviews(
  before: SourceConfig[],
  after: SourceConfig[],
) {
  for (const source of after) {
    if (!source.enabled) continue;
    const current = before.find((s) => s.id === source.id);
    if (
      current?.enabled &&
      current.name === source.name &&
      current.adapter === source.adapter &&
      source.urls.every((u) => current.urls.includes(u))
    )
      continue;
    const disabledHash = contentHash(
      JSON.stringify({ ...source, enabled: false }),
    );
    const fail = () =>
      Object.assign(
        new Error(
          "Save " +
            source.id +
            " disabled, preview a permitted inventory capture from a configured URL in Parser maintenance, then enable the unchanged source within 24 hours.",
        ),
        { statusCode: 409 },
      );
    if (
      !current ||
      current.enabled ||
      contentHash(JSON.stringify(current)) !== disabledHash
    )
      throw fail();
    try {
      const { reviewHash } = JSON.parse(
        await readFile(previewReceiptPath(source.id), "utf8"),
      );
      if (typeof reviewHash !== "string" || !/^[a-f0-9]{64}$/.test(reviewHash))
        throw fail();
      const preview = JSON.parse(
        await readFile(join(reviewDirectory(), reviewHash + ".json"), "utf8"),
      );
      if (
        contentHash(JSON.stringify(preview)) !== reviewHash ||
        preview.sourceId !== source.id ||
        preview.configHash !== disabledHash ||
        !source.urls.includes(preview.url) ||
        preview.parserHash !== (await parserHash()) ||
        preview.quality.status !== "passed" ||
        !preview.impact ||
        !preview.coverage ||
        !(Date.parse(preview.expiresAt) > Date.now())
      )
        throw fail();
    } catch {
      throw fail();
    }
  }
}
