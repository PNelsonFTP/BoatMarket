import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { atomicJson } from "./refresh-report";
import { failureReasonSchema, type FailureReason } from "./inventory-outcome";
import type { Listing } from "../lib/types";
const detailPauseSchema = z.object({
  reason: failureReasonSchema,
  until: z.string().datetime(),
});
const entrySchema = z.object({
  summaryHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  lastAttemptAt: z.string().datetime().nullable(),
  lastSuccessAt: z.string().datetime().nullable(),
  failures: z.number().int().nonnegative(),
  nextAttemptAt: z.string().datetime().nullable(),
  lastFailureReason: failureReasonSchema.nullable().optional(),
});
export type EnrichmentEntry = z.infer<typeof entrySchema>;
export type EnrichmentState = {
  version: 1;
  sourceId: string;
  entries: Record<string, EnrichmentEntry>;
  detailPause?: z.infer<typeof detailPauseSchema>;
};
const directory = () => process.env.ENRICHMENT_STATE_DIR || "data/enrichment";
const file = (id: string) => {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error("Invalid source ID");
  return join(directory(), id + ".json");
};
export async function readEnrichmentState(
  sourceId: string,
): Promise<EnrichmentState> {
  try {
    return z
      .object({
        version: z.literal(1),
        sourceId: z.literal(sourceId),
        entries: z.record(entrySchema),
        detailPause: detailPauseSchema.optional(),
      })
      .parse(JSON.parse(await readFile(file(sourceId), "utf8")));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT")
      return { version: 1, sourceId, entries: {} };
    throw e;
  }
}
export async function saveEnrichmentState(state: EnrichmentState) {
  await atomicJson(file(state.sourceId), state);
}
export function selectDetailWork(
  urls: string[],
  state: EnrichmentState,
  budget: number,
  now = Date.now(),
) {
  const unique = [...new Set(urls)];
  const due = unique.filter(
    (url) =>
      !state.entries[url]?.nextAttemptAt ||
      Date.parse(state.entries[url].nextAttemptAt!) <= now,
  );
  due.sort(
    (a, b) =>
      (Date.parse(state.entries[a]?.lastSuccessAt || "") || 0) -
        (Date.parse(state.entries[b]?.lastSuccessAt || "") || 0) ||
      (Date.parse(state.entries[a]?.lastAttemptAt || "") || 0) -
        (Date.parse(state.entries[b]?.lastAttemptAt || "") || 0) ||
      a.localeCompare(b),
  );
  return {
    selected: new Set(due.slice(0, budget)),
    deferred: Math.max(0, due.length - budget),
    backoff: unique.length - due.length,
  };
}
/** Incremental scans still read the entire inventory. All new or changed
 * ads compete for the normal detail budget. Rotate one fifth of the remaining
 * pool, reserving room for older complete ads so unchanged rows cannot starve. */
export function selectIncrementalWork(
  candidates: { listing: Listing; previous?: Listing; summaryHash: string }[],
  state: EnrichmentState,
  budget: number,
  now = Date.now(),
) {
  const byUrl = new Map(
    candidates.map((item) => [item.listing.sourceUrl, item]),
  );
  const due = selectDetailWork([...byUrl.keys()], state, byUrl.size, now);
  const urgent: string[] = [],
    priority: string[] = [],
    routine: string[] = [];
  for (const url of due.selected) {
    const { listing, previous, summaryHash } = byUrl.get(url)!;
    const last = state.entries[url];
    // Legacy entries predate summary digests. Compare explicit summary values
    // while avoiding a comparison between a teaser and full description.
    const changed =
      !previous ||
      !previous.specs.detailsCheckedAt ||
      (last?.summaryHash
        ? last.summaryHash !== summaryHash
        : (
            [
              "title",
              "year",
              "make",
              "model",
              "length",
              "horsepower",
              "engineHours",
              "price",
              "status",
              "city",
              "state",
            ] as const
          ).some(
            (key) => listing[key] != null && listing[key] !== previous[key],
          ));
    if (changed) urgent.push(url);
    else if (
      last?.failures ||
      previous.length == null ||
      previous.horsepower == null ||
      previous.price == null ||
      (previous.horsepower >= 150 &&
        previous.length <= 21 &&
        previous.price <= 85000)
    )
      priority.push(url);
    else routine.push(url);
  }
  const selected = new Set(urgent.slice(0, budget));
  const slots = Math.min(
    budget - selected.size,
    Math.ceil((priority.length + routine.length) / 5),
  );
  const prioritySlots = Math.floor(slots * 0.75);
  for (const url of priority.slice(0, prioritySlots)) selected.add(url);
  for (const url of due.selected) {
    if (selected.size >= urgent.length + slots || selected.size >= budget)
      break;
    selected.add(url);
  }
  const retained = new Set(
    [...priority, ...routine].filter((url) => !selected.has(url)),
  );
  return {
    selected,
    deferred: Math.max(0, urgent.length - budget),
    backoff: due.backoff,
    retained,
  };
}

export function recordDetailAttempt(
  state: EnrichmentState,
  url: string,
  success: boolean,
  now = new Date(),
  reason?: FailureReason,
  summaryHash?: string,
) {
  const previous = state.entries[url],
    failures = success ? 0 : (previous?.failures || 0) + 1;
  state.entries[url] = {
    summaryHash: success ? summaryHash : previous?.summaryHash,
    lastAttemptAt: now.toISOString(),
    lastSuccessAt: success
      ? now.toISOString()
      : previous?.lastSuccessAt || null,
    failures,
    lastFailureReason: success ? null : (reason ?? "other"),
    nextAttemptAt: success
      ? null
      : new Date(
          now.getTime() +
            Math.min(24 * 3600000, 5 * 60000 * 2 ** Math.min(failures - 1, 10)),
        ).toISOString(),
  };
}
