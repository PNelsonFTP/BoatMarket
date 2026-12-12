import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { reportDirectory } from "./refresh-report";
import type { Listing } from "../lib/types";
import type { CardObservation, SourceConfig } from "./adapters/types";
import { canonicalMake } from "../lib/make-alias";
import { LAKE_HOLIDAY_FILTERS } from "../lib/lake-holiday";
import { matches } from "../lib/search";
import { normalizedHin, normalizedIdentity } from "./dedup";

const states = new Map([
  ["Illinois", "IL"],
  ["Wisconsin", "WI"],
  ["Michigan", "MI"],
  ["Indiana", "IN"],
  ["Iowa", "IA"],
]);

function yieldCounts(rows: Listing[]) {
  return {
    rows: rows.length,
    priced: rows.filter((l) => l.price != null && l.price > 0).length,
    length: rows.filter((l) => l.length != null).length,
    horsepower: rows.filter((l) => l.horsepower != null).length,
    cityState: rows.filter((l) => l.city && l.state).length,
    mapped: rows.filter((l) => l.lat != null && l.lng != null).length,
    states: [...new Set(rows.map((l) => l.state).filter(Boolean))].sort(),
  };
}

function pageSummary(url: string, parsed: Listing[], observedAt: string) {
  const page = new URL(url);
  const state = page.searchParams.get("state");
  const region = state && (states.get(state) || state.toUpperCase());
  const toLength = Number(page.searchParams.get("toLength"));
  return {
    url,
    observedAt,
    ...yieldCounts(parsed),
    expectedState: region,
    outsideState: region
      ? parsed.filter((l) => l.state && l.state.toUpperCase() !== region).length
      : 0,
    requestedMaxFeet: toLength > 0 ? toLength : null,
    overRequestedLength:
      toLength > 0
        ? parsed.filter((l) => l.length != null && l.length > toLength).length
        : 0,
  };
}

// Private quality diagnostics, separate from public Listing data and eligibility.
export class SourceCoverage {
  private readonly pages: ReturnType<typeof pageSummary>[] = [];
  private readonly rejected: Partial<
    Record<CardObservation["outcome"], number>
  > = {};
  private readonly unresolved = new Map<string, CardObservation>();
  private readonly matchedUrls = new Set<string>();
  private accepted = 0;
  constructor(private readonly config: SourceConfig) {}
  readonly onCard = (card: CardObservation) => {
    if (card.outcome === "accepted") {
      this.accepted++;
      if (card.url) this.matchedUrls.add(card.url);
      return;
    }
    this.rejected[card.outcome] = (this.rejected[card.outcome] || 0) + 1;
    if (
      card.url &&
      card.outcome !== "excluded" &&
      card.outcome !== "invalid-card" &&
      !this.unresolved.has(card.url)
    )
      this.unresolved.set(card.url, card);
  };
  addPage(url: string, parsed: Listing[], observedAt: string) {
    this.pages.push(pageSummary(url, parsed, observedAt));
  }
  summary(rows: Listing[]) {
    const missingSeeds = this.config.urls.filter(
      (url) => !this.pages.some((p) => p.url === url),
    );
    const overRequestedLength = this.pages.reduce(
      (n, p) => n + p.overRequestedLength,
      0,
    );
    const outsideState = this.pages.reduce((n, p) => n + p.outsideState, 0);
    const observations = new Map(this.pages.map((p) => [p.url, p.observedAt]));
    const queue = Array.from(this.unresolved.entries())
      .filter(([url]) => !this.matchedUrls.has(url))
      .map(([_, c]) => ({
        ...c,
        observedAt: observations.get(c.page) ?? null,
      }));
    const rejected = Object.values(this.rejected).reduce((n, c) => n + c, 0);
    return {
      sourceId: this.config.id,
      pages: this.pages,
      successfulPages: this.pages.length,
      missingSeeds,
      parsedBeforeDedup: this.pages.reduce((n, p) => n + p.rows, 0),
      unique: yieldCounts(rows),
      overRequestedLength,
      outsideState,
      warnings: [
        ...(missingSeeds.length
          ? [
              `${missingSeeds.length} configured inventory pages absent from this capture`,
            ]
          : []),
        ...(overRequestedLength
          ? [
              `${overRequestedLength} summaries exceed requested length. Keep local length screening.`,
            ]
          : []),
        ...(outsideState
          ? [
              `${outsideState} summaries have a different state from the request.`,
            ]
          : []),
      ],
      cards: {
        total: this.accepted + rejected,
        accepted: this.accepted,
        rejected: this.rejected,
        queue,
      },
    };
  }
}
export type SourceCoverageSummary = ReturnType<SourceCoverage["summary"]>;

// Deliberately conservative. Review candidate pairs, never merge by model.
// Restrict output to identifiers so previewing another source cannot expose notes.
type Identity = Pick<
  Listing,
  "id" | "make" | "model" | "year" | "title" | "specs"
>;
function keys(l: Identity) {
  const hin = normalizedHin(l.specs.hin);
  const model = normalizedIdentity(l.model);
  const make = normalizedIdentity(canonicalMake(l.make));
  const title = normalizedIdentity(l.title);
  return [
    ...(hin ? ["hin:" + hin] : []),
    ...(make && model && l.year ? [`model:${make}:${model}:${l.year}`] : []),
    ...(title.length >= 12 ? ["title:" + title] : []),
  ];
}
export function previewYield(rows: Listing[], existing: Identity[]) {
  const seen = new Set(existing.map((l) => l.id));
  const buckets = new Map<string, Identity[]>();
  const add = (l: Identity) => {
    for (const key of keys(l)) {
      const bucket = buckets.get(key) || [];
      bucket.push(l);
      buckets.set(key, bucket);
    }
  };
  existing.forEach(add);
  let newAds = 0,
    netNewInScope = 0,
    duplicateCandidates = 0,
    newInScope = 0;
  const examples: { id: string; possibleMatch: string; basis: string }[] = [];
  for (const l of rows) {
    if (seen.has(l.id)) continue;
    seen.add(l.id);
    newAds++;
    const hin = normalizedHin(l.specs.hin);
    const inScope = matches(l, LAKE_HOLIDAY_FILTERS);
    if (inScope) newInScope++;
    let possible = false;
    for (const key of keys(l)) {
      const other = buckets.get(key)?.find((row) => {
        const otherHin = normalizedHin(row.specs.hin);
        return !hin || !otherHin || hin === otherHin;
      });
      if (!other) continue;
      possible = true;
      duplicateCandidates++;
      if (examples.length < 25)
        examples.push({
          id: l.id,
          possibleMatch: other.id,
          basis: key.split(":")[0],
        });
      break;
    }
    if (inScope && !possible) netNewInScope++;
    add(l);
  }
  return { newAds, newInScope, netNewInScope, duplicateCandidates, examples };
}

// Only expose data from existing private quality reports. Older runs did not
// record coverage and must not be mistaken for an empty current queue.
export async function readSourceCoverage(sourceId: string) {
  if (!/^[a-z0-9-]{1,80}$/.test(sourceId)) throw new Error("Invalid source ID");
  const directory = reportDirectory();
  let files;
  try {
    files = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  const recent = await Promise.all(
    files
      .filter(
        (f) => f.isFile() && f.name.endsWith("-" + sourceId + "-quality.json"),
      )
      .map(async (f) => {
        const path = join(directory, f.name);
        return { path, time: (await stat(path)).mtimeMs };
      }),
  );
  for (const { path } of recent.sort((a, b) => b.time - a.time)) {
    const data = JSON.parse(await readFile(path, "utf8"));
    if (data.sourceId !== sourceId) continue;
    if (!data.diagnostics?.cards || data.diagnostics.sourceId !== sourceId)
      return null;
    return {
      runId: data.runId as string,
      generatedAt: data.generatedAt as string,
      status: data.status as string,
      coverage: data.diagnostics as SourceCoverageSummary,
    };
  }
  return null;
}
