import { afterEach, expect, it, vi } from "vitest";
import { sourceConfigSchema } from "../server/adapters/types";
import { scheduleSources, serialWriter } from "../server/collection-scheduler";
import {
  recordDetailAttempt,
  selectIncrementalWork,
  type EnrichmentState,
} from "../server/enrichment-state";
import { listingSchema } from "../lib/types";

const fixture = (id: string, origin = id) =>
  sourceConfigSchema.parse({
    id,
    name: id,
    adapter: "dealer",
    enabled: true,
    urls: ["https://" + origin + ".example/"],
  });
afterEach(() => vi.useRealTimers());

it("runs at most two distinct origins, avoiding head-of-line blocking", async () => {
  const calls: string[] = [];
  await scheduleSources(
    [fixture("a"), fixture("b", "a"), fixture("c")],
    async (source) => {
      calls.push(source.id);
      await Promise.resolve();
      calls.push("done-" + source.id);
    },
    new AbortController(),
  );
  expect(calls).toEqual(["a", "c", "done-a", "done-c", "b", "done-b"]);
});

it("drains in-flight jobs on failure and never starts pending work", async () => {
  const stop = new AbortController(),
    events: string[] = [];
  await expect(
    scheduleSources(
      ["a", "b", "c"].map((id) => fixture(id)),
      async (source) => {
        events.push(source.id);
        if (source.id === "a") throw new Error("lease lost");
        await new Promise<void>((resolve) =>
          stop.signal.addEventListener("abort", () => resolve(), {
            once: true,
          }),
        );
        await Promise.resolve();
        events.push("drained");
      },
      stop,
    ),
  ).rejects.toThrow("lease lost");
  expect(events).toEqual(["a", "b", "drained"]);
});

it("serializes mutations even when a previous write rejects", async () => {
  const write = serialWriter(),
    events: number[] = [];
  const a = write(async () => {
    events.push(1);
    await Promise.resolve();
    events.push(2);
    throw new Error("conflict");
  });
  const b = write(async () => {
    events.push(3);
    return 4;
  });
  await expect(a).rejects.toThrow("conflict");
  expect(await b).toBe(4);
  expect(events).toEqual([1, 2, 3]);
});

it("replays December 11 source durations with both passes and every origin preserved", async () => {
  // Recorded ingestion durations only. This is a schedule simulation, not live traffic.
  vi.useFakeTimers();
  const start = Date.now(),
    durations = [
      410265, 454311, 645616, 117924, 2446, 124324, 67658, 54154, 512, 163316,
      17029, 2688,
    ];
  const finished: number[] = [];
  const run = scheduleSources(
    durations.map((_, i) => fixture("s" + i)),
    async (_, index) => {
      await new Promise((resolve) => setTimeout(resolve, durations[index]));
      finished.push(index);
    },
    new AbortController(),
  );
  await vi.runAllTimersAsync();
  await run;
  const continuation = 419067;
  expect(finished.sort((a, b) => a - b)).toEqual(durations.map((_, i) => i));
  expect(Date.now() - start + continuation).toBeLessThan(30 * 60000);
});

it("keeps incremental work within budget and prioritizes new, changed, incomplete and high-interest ads while rotating the oldest", () => {
  const now = Date.parse("2026-12-12T10:00:00Z");
  const state: EnrichmentState = {
    version: 1,
    sourceId: "dealer",
    entries: {},
  };
  const cases = Array.from({ length: 16 }, (_, i) => {
    const listing = listingSchema.parse({
      id: String(i),
      title: "Test",
      source: "dealer",
      sourceListingId: String(i),
      sourceUrl: "https://dealer.example/" + i,
      horsepower: i === 13 ? 200 : 100,
      length: 20,
      price: i === 12 ? null : 42000,
      firstSeenAt: new Date(now).toISOString(),
      lastSeenAt: new Date(now).toISOString(),
      specs: { detailsCheckedAt: new Date(now - 30000 + i).toISOString() },
    });
    if (i < 15)
      recordDetailAttempt(
        state,
        listing.sourceUrl,
        true,
        new Date(now - 30000 + i),
        undefined,
        "a".repeat(64),
      );
    return {
      listing,
      previous: i === 15 ? undefined : listing,
      summaryHash: (i === 14 ? "b" : "a").repeat(64),
    };
  });
  const result = selectIncrementalWork(cases, state, 12, now);
  expect([...result.selected]).toEqual(
    [15, 14, 12, 13, 0].map((i) => cases[i].listing.sourceUrl),
  );
  expect(result.retained.size).toBe(11);
  const capped = selectIncrementalWork(cases, state, 1, now);
  expect(capped.selected.size).toBe(1);
  expect(capped.deferred).toBe(1);
  recordDetailAttempt(
    state,
    cases[15].listing.sourceUrl,
    false,
    new Date(now),
    "transient-network",
  );
  expect(
    selectIncrementalWork(cases, state, 1, now).selected.has(
      cases[15].listing.sourceUrl,
    ),
  ).toBe(false);
});
