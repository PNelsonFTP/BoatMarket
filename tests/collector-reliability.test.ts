import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { listingSchema } from "../lib/types";
import { sourceConfigSchema } from "../server/adapters/types";

const mocks = vi.hoisted(() => ({
  acquire: vi.fn(),
  release: vi.fn(),
  upsert: vi.fn(),
  parse: vi.fn(),
  renew: vi.fn(),
  findListing: vi.fn(),
  findListings: vi.fn(),
  previousInventoryRun: vi.fn(),
  reconcile: vi.fn(),
  createRun: vi.fn(),
  updateRun: vi.fn(),
  stale: vi.fn(),
}));
vi.mock("../server/repository", () => ({
  acquireLock: mocks.acquire,
  releaseLock: mocks.release,
  upsertListing: mocks.upsert,
}));
vi.mock("../server/db", () => {
  const database = {
    jobLock: {
      updateMany: mocks.renew,
      findFirst: vi.fn(async () => ({ owner: "owner" })),
    },
    listing: {
      findUnique: mocks.findListing,
      findMany: async () => {
        const rows = await mocks.findListings();
        if (rows) return rows;
        const old = await mocks.findListing();
        return old ? [{ sourceListingId: "one", ...old }] : [];
      },
      updateMany: mocks.stale,
    },
    ingestRun: {
      findFirst: mocks.previousInventoryRun,
      updateMany: mocks.reconcile,
      create: mocks.createRun,
      update: mocks.updateRun,
    },
    $transaction: (callback: (tx: unknown) => unknown) => callback(database),
  };
  return { db: database };
});
vi.mock("../server/adapters", () => ({
  adapters: {
    dealer: { parse: mocks.parse },
    craigslist: { parse: mocks.parse },
  },
}));
vi.mock("../server/locations", () => ({
  readLocations: vi.fn(async () => []),
  locateListing: (listing: unknown) => listing,
}));
vi.mock("../server/network", () => ({
  requestPublic: vi.fn(async () => {
    throw new Error("Unexpected network request in fixture test");
  }),
  publicUrl: vi.fn(),
}));
vi.mock("../server/logger", () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
import {
  collect,
  preserveEnrichedDetail,
  cacheAgeHours,
  listingContentFingerprint,
  mergeDetailObservation,
} from "../server/collector";
import { startCollectorLease } from "../server/lease";
import { collectionExitCode } from "../server/refresh-report";
import { readInventoryBaseline } from "../server/inventory-outcome";
import { readCollectorProgress } from "../server/collector-progress";

let directory = "";
const inventoryUrl = "https://dealer.example/inventory";
const detailUrl = "https://dealer.example/boat/one";
const boat = (extra: object = {}) =>
  listingSchema.parse({
    id: "one",
    source: "Dealer",
    sourceListingId: "one",
    sourceUrl: detailUrl,
    title: "Lund Pro V",
    firstSeenAt: "2026-01-01T00:00:00.000Z",
    lastSeenAt: "2026-01-01T00:00:00.000Z",
    ...extra,
  });
const source = sourceConfigSchema.parse({
  id: "dealer",
  name: "Dealer",
  adapter: "dealer",
  enabled: true,
  urls: [inventoryUrl],
  followDetails: true,
});
async function cache(url: string, html: string) {
  await writeFile(
    join(
      directory,
      "cache",
      createHash("sha256").update(url).digest("hex") + ".html",
    ),
    html,
  );
}
beforeEach(async () => {
  vi.clearAllMocks();
  directory = await mkdtemp(join(tmpdir(), "boatscout-collection-"));
  await mkdir(join(directory, "cache"));
  vi.stubEnv("COLLECTION_CACHE_DIR", join(directory, "cache"));
  vi.stubEnv("REFRESH_REPORT_DIR", join(directory, "reports"));
  vi.stubEnv("EVIDENCE_ARCHIVE_DIR", join(directory, "evidence"));
  vi.stubEnv("ENRICHMENT_STATE_DIR", join(directory, "enrichment"));
  mocks.acquire.mockResolvedValue("owner");
  mocks.release.mockResolvedValue(undefined);
  mocks.renew.mockResolvedValue({ count: 1 });
  mocks.reconcile.mockResolvedValue({ count: 2 });
  mocks.createRun.mockResolvedValue({ id: "ingest-one" });
  mocks.updateRun.mockImplementation(async ({ data }) => ({
    id: "ingest-one",
    source: "Dealer",
    ...data,
  }));
  mocks.findListing.mockResolvedValue(null);
  mocks.findListings.mockResolvedValue(undefined);
  mocks.previousInventoryRun.mockResolvedValue(null);
  mocks.upsert.mockResolvedValue({ isNew: false, updated: true });
  mocks.stale.mockResolvedValue({ count: 0 });
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(directory, { recursive: true, force: true });
});

describe("collection outcome and detail provenance", () => {
  it("returns busy without reconciling or writing records", async () => {
    mocks.acquire.mockResolvedValue(null);
    const result = await collect([source]);
    expect(result.status).toBe("busy");
    expect(mocks.reconcile).not.toHaveBeenCalled();
    expect(mocks.upsert).not.toHaveBeenCalled();
    expect(JSON.parse(await readFile(result.reportPath, "utf8")).status).toBe(
      "busy",
    );
  });
  it("preserves an older successful detail observation when detail parsing fails", async () => {
    await cache(inventoryUrl, "summary");
    await cache(detailUrl, "invalid-detail");
    mocks.parse.mockImplementation((html) =>
      html === "summary" ? [boat({ price: 25000, length: 20 })] : [],
    );
    mocks.findListing.mockResolvedValue({
      data: boat({
        price: 30000,
        length: 20.75,
        horsepower: 250,
        engineHours: 180,
        photos: ["https://dealer.example/boat.jpg"],
        specs: {
          detailsCheckedAt: "2026-01-01T00:00:00.000Z",
          hin: "ABC12345A626",
        },
      }),
    });
    const result = await collect([source]);
    expect(result.status).toBe("partial");
    expect(result.reconciledRuns).toBe(2);
    expect(result.metrics[0]).toMatchObject({
      cacheHits: 2,
      fetchedPages: 0,
      detailPagesAttempted: 1,
      detailPagesFailed: 1,
    });
    const saved = mocks.upsert.mock.calls[0][0];
    expect(saved).toMatchObject({
      price: 25000,
      length: 20.75,
      horsepower: 250,
      engineHours: 180,
    });
    expect(saved.specs).toMatchObject({
      detailsCheckedAt: "2026-01-01T00:00:00.000Z",
      retainedDetailObservedAt: "2026-01-01T00:00:00.000Z",
      hin: "ABC12345A626",
    });
    expect(saved.specs.detailEnrichmentStatus).toContain("failed");
    expect(mocks.upsert.mock.calls[0][1]).toEqual({
      dedupe: true,
      collectorLease: { owner: "owner" },
    });
  });
  it("fails and aborts remaining writes immediately when its lease is lost", async () => {
    await cache(inventoryUrl, "summary");
    await cache(detailUrl, "detail");
    mocks.parse.mockImplementation((html) => {
      if (html === "detail") mocks.renew.mockResolvedValue({ count: 0 });
      return [boat()];
    });
    const result = await collect([
      source,
      { ...source, id: "other", name: "Other" },
    ]);
    expect(result.status).toBe("failed");
    expect(result.errors.join(" ")).toContain("lease lost");
    expect(mocks.createRun).toHaveBeenCalledTimes(1);
    expect(mocks.upsert).not.toHaveBeenCalled();
    expect(mocks.stale).not.toHaveBeenCalled();
  });
  it("distinguishes operator cancellation and does not start ingestion", async () => {
    const controller = new AbortController();
    controller.abort(new Error("Cancelled"));
    const result = await collect([source], { signal: controller.signal });
    expect(result.status).toBe("cancelled");
    expect(mocks.reconcile).not.toHaveBeenCalled();
    expect(mocks.createRun).not.toHaveBeenCalled();
  });
  it("labels skipped detail limits as incomplete and retains earlier details", async () => {
    await cache(inventoryUrl, "summary");
    await cache(detailUrl, "detail");
    mocks.parse.mockImplementation((html) =>
      html === "summary"
        ? [
            boat(),
            boat({
              id: "two",
              sourceListingId: "two",
              sourceUrl: "https://dealer.example/boat/two",
            }),
          ]
        : [boat({ horsepower: 250 })],
    );
    const result = await collect([{ ...source, maxDetailPages: 1 }]);
    expect(result.status).toBe("partial");
    expect(result.metrics[0]).toMatchObject({
      detailPagesEligible: 2,
      detailPagesSkippedLimit: 1,
    });
    expect(result.runs[0].errors).toContain(
      "Detail page limit reached or retry deferred; 1 eligible ads were not enriched.",
    );
  });
  it("retains reported zero horsepower and does not retain stale asking prices", () => {
    const result = preserveEnrichedDetail(
      boat({ price: 10000, status: "sold" }),
      boat({
        horsepower: 0,
        price: 30000,
        specs: { detailsCheckedAt: "2026-01-01T00:00:00.000Z" },
      }),
      "failed",
    );
    expect(result).toMatchObject({
      horsepower: 0,
      price: 10000,
      status: "sold",
    });
  });
});

it("renews throughout a long operation and rejects an expired owner's renewal", async () => {
  vi.useFakeTimers();
  const renew = vi
    .fn()
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(false);
  const lease = startCollectorLease("owner", { ttlMs: 90, renew });
  try {
    await vi.advanceTimersByTimeAsync(30);
    expect(renew).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(30);
    expect(lease.signal.aborted).toBe(true);
    await expect(lease.checkpoint()).rejects.toThrow("lease lost");
  } finally {
    await lease.stop();
    vi.useRealTimers();
  }
});

it("makes failure, partial, busy and cancellation distinguishable to schedulers", () => {
  expect(
    ["success", "partial", "busy", "failed", "cancelled"].map((status) =>
      collectionExitCode(status as never),
    ),
  ).toEqual([0, 2, 3, 1, 130]);
  expect(collectionExitCode("busy", true)).toBe(0);
  expect(cacheAgeHours(24)).toBe(24);
  expect(() => cacheAgeHours(0)).toThrow();
  expect(() => cacheAgeHours("nonsense")).toThrow();
});

it("distinguishes content changes from observation metadata", () => {
  const old = boat({
    price: 10000,
    specs: { detailsCheckedAt: "2026-01-01T00:00:00.000Z", deck: "carpet" },
  });
  const observed = boat({
    price: 10000,
    lastSeenAt: "2026-02-01T00:00:00.000Z",
    specs: {
      deck: "carpet",
      detailsCheckedAt: "2026-02-01T00:00:00.000Z",
      detailEnrichmentStatus: "success",
    },
  });
  expect(listingContentFingerprint(old)).toBe(
    listingContentFingerprint(observed),
  );
  expect(listingContentFingerprint(old)).not.toBe(
    listingContentFingerprint({ ...observed, price: 9000 }),
  );
});

it("preserves a newer price and sale when incremental work reuses an older summary, but accepts a fresh relisting", () => {
  const earlier = "2026-12-11T10:00:00.000Z";
  const later = "2026-12-11T11:00:00.000Z";
  const newest = "2026-12-11T12:00:00.000Z";
  const summary = boat({
    price: 56960,
    status: "active",
    specs: { summaryCheckedAt: earlier, salePending: true },
  });
  const detail = boat({
    price: 65460,
    title: "Detailed Lund Pro V",
    status: "sold",
    specs: { availability: "Sold" },
  });
  const previous = mergeDetailObservation(summary, detail, earlier, later);
  const retained = preserveEnrichedDetail(summary, previous, "incremental");
  expect(retained).toMatchObject({
    price: 65460,
    title: "Detailed Lund Pro V",
    status: "sold",
    specs: {
      priceObservedAt: later,
      availabilityObservedAt: later,
      availability: "Sold",
    },
  });
  expect(retained.specs.salePending).toBeUndefined();
  const reactivated = preserveEnrichedDetail(
    { ...summary, specs: { summaryCheckedAt: newest } },
    retained,
    "incremental",
  );
  expect(reactivated).toMatchObject({
    price: 56960,
    status: "active",
    specs: {
      priceObservedAt: newest,
      availabilityObservedAt: newest,
      detailsCheckedAt: later,
    },
  });
  expect(reactivated.specs.availability).toBeUndefined();
  expect(reactivated.specs.salePending).toBeUndefined();
});

it("uses newer source seller and paired coordinates without leaking stale precision labels after a move", () => {
  const earlier = "2026-12-11T10:00:00.000Z";
  const later = "2026-12-11T11:00:00.000Z";
  const newest = "2026-12-11T12:00:00.000Z";
  const oldFields = {
    city: "Chicago",
    state: "IL",
    lat: 41.8,
    lng: -87.7,
    sellerType: "dealer",
  };
  const currentFields = {
    city: "Madison",
    state: "WI",
    lat: 43.0,
    lng: -89.4,
    sellerType: "owner",
  };
  const summary = boat({
    ...oldFields,
    specs: {
      summaryCheckedAt: earlier,
      locationPrecision: "Approximate city center",
    },
  });
  const previous = boat({
    ...currentFields,
    specs: {
      detailsCheckedAt: later,
      locationPrecision: "Source pin",
      postalCode: "53701",
    },
  });
  const retained = preserveEnrichedDetail(summary, previous, "incremental");
  expect(retained).toMatchObject({
    ...currentFields,
    specs: { locationPrecision: "Source pin", postalCode: "53701" },
  });
  const moved = preserveEnrichedDetail(
    { ...summary, specs: { summaryCheckedAt: newest } },
    retained,
    "incremental",
  );
  expect(moved).toMatchObject(oldFields);
  expect(moved.specs.locationPrecision).toBeUndefined();
  expect(moved.specs.postalCode).toBeUndefined();
  const partial = preserveEnrichedDetail(
    summary,
    {
      ...previous,
      city: oldFields.city,
      state: oldFields.state,
      lng: null,
      sellerType: "  ",
    },
    "incremental",
  );
  expect(partial).toMatchObject({
    lat: oldFields.lat,
    lng: oldFields.lng,
    sellerType: oldFields.sellerType,
    specs: { locationPrecision: summary.specs.locationPrecision },
  });
});

it("never replaces fresh summary prices or sold status with older cached details", () => {
  const older = "2026-09-01T10:00:00.000Z",
    newer = "2026-09-01T12:00:00.000Z";
  const detail = boat({
    price: 30000,
    status: "active",
    horsepower: 250,
    specs: { availability: "For sale" },
  });
  const summary = boat({
    price: 25000,
    status: "sold",
    specs: { availability: "Sold" },
  });
  const merged = mergeDetailObservation(summary, detail, newer, older);
  expect(merged).toMatchObject({
    price: 25000,
    status: "sold",
    horsepower: 250,
  });
  expect(merged.specs).toMatchObject({
    availability: "Sold",
    detailsCheckedAt: older,
    priceObservedAt: newer,
    availabilityObservedAt: newer,
  });
  expect(
    mergeDetailObservation({ ...summary, price: null }, detail, newer, older)
      .price,
  ).toBeNull();
  expect(mergeDetailObservation(summary, detail, newer, newer).status).toBe(
    "sold",
  );
  expect(mergeDetailObservation(summary, detail, older, newer)).toMatchObject({
    price: 30000,
    status: "active",
  });
  expect(
    mergeDetailObservation(summary, { ...detail, price: null }, older, newer)
      .price,
  ).toBe(25000);
});

it("rotates a bounded detail budget across runs and distinguishes planned deferral from partial failure", async () => {
  const secondUrl = "https://dealer.example/boat/two";
  const first = boat(),
    second = boat({ id: "two", sourceListingId: "two", sourceUrl: secondUrl });
  await cache(inventoryUrl, "inventory");
  await cache(detailUrl, "detail-one");
  await cache(secondUrl, "detail-two");
  mocks.parse.mockImplementation((html) =>
    html === "inventory"
      ? [first, second]
      : html === "detail-one"
        ? [first]
        : [second],
  );
  const config = {
    ...source,
    maxDetailPages: 1,
    detailPolicy: "rotating" as const,
  };
  const a = await collect([config]);
  expect(a.status).toBe("success");
  expect(a.metrics[0]).toMatchObject({
    detailPagesAttempted: 1,
    detailPagesDeferred: 1,
    detailPagesSkippedLimit: 0,
  });
  const detailBefore = mocks.parse.mock.calls
    .filter((call) => call[0] !== "inventory")
    .map((call) => call[0]);
  expect(detailBefore).toEqual(["detail-one"]);
  const b = await collect([config]);
  expect(b.status).toBe("success");
  expect(
    mocks.parse.mock.calls
      .filter((call) => call[0] !== "inventory")
      .map((call) => call[0]),
  ).toEqual(["detail-one", "detail-two"]);
});
it("summary-only policy avoids detail requests and source quality gates reject all staged bad rows", async () => {
  await cache(inventoryUrl, "summary");
  mocks.parse.mockReturnValue([boat()]);
  const result = await collect([
    { ...source, detailPolicy: "summary-only", quality: { minRecords: 2 } },
  ]);
  expect(result.status).toBe("partial");
  expect(result.metrics[0]).toMatchObject({
    detailPagesAttempted: 0,
    detailPagesDeferred: 1,
    quality: { status: "failed" },
  });
  expect(mocks.upsert).not.toHaveBeenCalled();
});

describe("inventory count baseline", () => {
  const historical = () =>
    Array.from({ length: 10 }, (_, i) =>
      boat({
        id: `old-${i}`,
        sourceListingId: `old-${i}`,
        sourceUrl: `https://dealer.example/boat/${i}`,
        price: 20000,
        length: 20,
      }),
    );

  it.each([
    {
      name: "accepts a stable inventory despite archived ads",
      found: 3,
      baseline: 3,
      accepted: true,
    },
    {
      name: "still rejects a real inventory collapse",
      found: 1,
      baseline: 3,
      accepted: false,
    },
    {
      name: "keeps the retained-ad fallback without an accepted scan",
      found: 3,
      baseline: null,
      accepted: false,
    },
  ])("$name", async ({ found, baseline, accepted }) => {
    await cache(inventoryUrl, "inventory");
    const old = historical();
    mocks.findListings.mockResolvedValue(
      old.map((data) => ({
        sourceListingId: data.sourceListingId,
        data,
        status: data.status,
      })),
    );
    if (baseline != null)
      mocks.previousInventoryRun.mockResolvedValue({
        id: "accepted-scan",
        found: baseline,
        completedAt: new Date("2026-09-01T00:00:00Z"),
      });
    mocks.parse.mockReturnValue(old.slice(0, found));
    const result = await collect([
      {
        ...source,
        followDetails: false,
        quality: { minRecords: 1, maxRecordDropFraction: 0.5 },
      },
    ]);
    expect(result.metrics[0].quality?.status).toBe(
      accepted ? "passed" : "failed",
    );
    expect(mocks.upsert).toHaveBeenCalledTimes(accepted ? found : 0);
    const report = JSON.parse(
      await readFile(result.metrics[0].quality!.reportPath, "utf8"),
    );
    expect(report.counts).toMatchObject({
      previous: 10,
      previousInventory: baseline ?? 10,
    });
    expect(mocks.previousInventoryRun).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          source: "Dealer",
          status: "success",
          completedAt: { not: null },
        },
        orderBy: { completedAt: "desc" },
      }),
    );
  });

  it("retains historical field-regression checks with a smaller count baseline", async () => {
    await cache(inventoryUrl, "inventory");
    const old = historical();
    mocks.findListings.mockResolvedValue(
      old.map((data) => ({
        sourceListingId: data.sourceListingId,
        data,
        status: data.status,
      })),
    );
    mocks.previousInventoryRun.mockResolvedValue({
      id: "accepted-scan",
      found: 5,
      completedAt: new Date("2026-09-01T00:00:00Z"),
    });
    mocks.parse.mockReturnValue(
      old
        .slice(0, 5)
        .map((l) => ({ ...l, price: undefined, length: undefined })),
    );
    const result = await collect([
      {
        ...source,
        followDetails: false,
        quality: { maxRecordDropFraction: 0.5, maxFieldCoverageDrop: 0.5 },
      },
    ]);
    expect(result.metrics[0].quality?.issues.join(" ")).toMatch(
      /price coverage fell/,
    );
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("uses an accepted 722-ad inventory as the next baseline despite a failed detail", async () => {
    await cache(inventoryUrl, "inventory");
    await cache(detailUrl, "invalid-detail");
    const rows = Array.from({ length: 1000 }, (_, index) =>
      boat({
        id: `ad-${index}`,
        sourceListingId: `ad-${index}`,
        sourceUrl: index ? `https://dealer.example/boat/${index}` : detailUrl,
        make: index ? "Ranger" : "Lund",
      }),
    );
    mocks.findListings.mockResolvedValue(
      rows.map((data) => ({
        sourceListingId: data.sourceListingId,
        data,
        status: data.status,
      })),
    );
    mocks.previousInventoryRun.mockResolvedValue({
      id: "legacy-complete",
      found: 722,
      completedAt: new Date("2026-10-01T00:00:00Z"),
    });
    let found = 722;
    mocks.parse.mockImplementation((html) =>
      html === "inventory" ? rows.slice(0, found) : [],
    );
    const config = {
      ...source,
      detailMakes: ["Lund"],
      quality: { minRecords: 1, maxRecordDropFraction: 0.5 },
    };
    const first = await collect([config]);
    expect(first.status).toBe("partial");
    expect(first.metrics[0]).toMatchObject({
      detailPagesFailed: 1,
      inventory: { status: "accepted", accepted: true, count: 722 },
    });
    expect(await readInventoryBaseline(config)).toMatchObject({
      count: 722,
      runId: first.runId,
    });
    mocks.previousInventoryRun.mockResolvedValue({
      id: "old-success-with-historical-count",
      found: 1000,
      completedAt: new Date("2026-10-01T00:00:00Z"),
    });
    found = 400;
    const next = await collect([config]);
    expect(next.metrics[0]).toMatchObject({
      quality: { status: "passed" },
      inventory: {
        accepted: true,
        baseline: {
          kind: "accepted-inventory",
          count: 722,
          runId: first.runId,
        },
      },
    });
    expect(mocks.previousInventoryRun).toHaveBeenCalledTimes(1);
  });
  it("does not advance an accepted baseline from a capped or rejected inventory", async () => {
    await cache(inventoryUrl, "inventory");
    mocks.parse.mockReturnValue([boat()]);
    const config = {
      ...source,
      followDetails: false,
      maxInventoryPages: 1,
      autoPaginate: true,
    };
    const complete = await collect([config]);
    await cache(
      inventoryUrl,
      '<div class="v7list-results"><a href="?pg=2">Next page</a></div>',
    );
    const capped = await collect([config]);
    expect(capped.metrics[0].inventory).toMatchObject({
      accepted: false,
      status: "incomplete",
      reasons: ["inventory-cap"],
    });
    expect(await readInventoryBaseline(config)).toMatchObject({
      runId: complete.runId,
    });
    const rejectedConfig = { ...config, quality: { minRecords: 2 } };
    expect(
      (await collect([rejectedConfig])).metrics[0].inventory,
    ).toMatchObject({ accepted: false, status: "rejected" });
    expect(await readInventoryBaseline(rejectedConfig)).toBeNull();
  });
  it("accepts a narrowly verified empty Craigslist inventory without weakening configured drop/minimum guards", async () => {
    const url = "https://www.craigslist.org/search/area/decatur?cat=boo";
    const html = await readFile(
      "tests/fixtures/craigslist-empty-decatur.html",
      "utf8",
    );
    await cache(url, html);
    mocks.parse.mockReturnValue([]);
    const config = sourceConfigSchema.parse({
      ...source,
      id: "craigslist",
      name: "Craigslist",
      adapter: "craigslist",
      urls: [url],
      followDetails: false,
      quality: { minRecords: 0, maxRecordDropFraction: 0.5 },
    });
    const empty = await collect([config]);
    expect(empty.status).toBe("success");
    expect(empty.metrics[0].inventory).toMatchObject({
      status: "verified-empty",
      accepted: true,
      count: 0,
    });
    expect(await readInventoryBaseline(config)).toMatchObject({
      verifiedEmpty: true,
      count: 0,
    });
    const required = { ...config, quality: { minRecords: 1 } };
    expect((await collect([required])).metrics[0].inventory).toMatchObject({
      status: "rejected",
      accepted: false,
    });
    expect(await readInventoryBaseline(required)).toBeNull();
    await cache(url, html.replace("</body>", "Verify you are human</body>"));
    const challenged = await collect([config]);
    expect(challenged.metrics[0].inventory).toMatchObject({
      accepted: false,
      status: "incomplete",
    });
    expect(challenged.metrics[0].failures?.[0].reason).toBe("challenge");
    expect(await readInventoryBaseline(config)).toMatchObject({
      runId: empty.runId,
      count: 0,
    });
  });
});

it("writes live progress while a slow source is still being processed", async () => {
  await cache(inventoryUrl, "inventory");
  mocks.parse.mockReturnValue([boat()]);
  let releaseWrite!: () => void;
  const blockedWrite = new Promise<void>((resolve) => {
    releaseWrite = resolve;
  });
  mocks.upsert.mockImplementation(async () => {
    await blockedWrite;
    return { isNew: false, updated: true };
  });
  const runId = "slow-progress";
  const collecting = collect([{ ...source, followDetails: false }], { runId });
  try {
    let progress;
    for (let attempt = 0; attempt < 70; attempt++) {
      progress = await readCollectorProgress(runId);
      if (progress?.phase === "writing") break;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    expect(progress).toMatchObject({
      status: "running",
      phase: "writing",
      metrics: { inventoryPagesSucceeded: 1, inventoryPagesAttempted: 1 },
    });
    expect(progress?.metrics).not.toHaveProperty("inventoryIds");
  } finally {
    releaseWrite();
    await collecting;
  }
  expect(await readCollectorProgress(runId)).toMatchObject({
    status: "success",
    phase: "complete",
  });
}, 10000);

it("honors an operator cancellation marker before any source request", async () => {
  await mkdir(join(directory, "reports"), { recursive: true });
  await writeFile(
    join(directory, "reports", "cancel-test-cancel.json"),
    JSON.stringify({ runId: "test-cancel" }),
  );
  const result = await collect([source], { runId: "test-cancel" });
  expect(result.status).toBe("cancelled");
  expect(mocks.parse).not.toHaveBeenCalled();
});

it("enriches exactly the configured maximum length and excludes boats above it", async () => {
  await cache(inventoryUrl, "summary");
  await cache(detailUrl, "detail");
  mocks.parse.mockImplementation((html) =>
    html === "summary"
      ? [
          boat({ length: 21 }),
          boat({
            id: "over",
            sourceListingId: "over",
            sourceUrl: "https://dealer.example/boat/over",
            length: 21.1,
          }),
        ]
      : [boat({ length: 21, horsepower: 350 })],
  );
  const result = await collect([{ ...source, detailMaxLength: 21 }]);
  expect(result.status).toBe("success");
  expect(result.metrics[0]).toMatchObject({
    detailPagesEligible: 1,
    detailPagesSucceeded: 1,
  });
  expect(
    mocks.upsert.mock.calls.find(([listing]) => listing.id === "one")?.[0]
      .horsepower,
  ).toBe(350);
});

it("pauses detail work after two access challenges while preserving all twenty accepted summaries", async () => {
  const list = Array.from({ length: 20 }, (_, i) =>
    boat({
      id: String(i),
      sourceListingId: String(i),
      sourceUrl: detailUrl + i,
    }),
  );
  await cache(inventoryUrl, "all-summary");
  await Promise.all(
    list.map((item) => cache(item.sourceUrl, "CAPTCHA Verify you are human")),
  );
  mocks.parse.mockImplementation((html) =>
    html === "all-summary" ? list : [],
  );
  const first = await collect([{ ...source, detailPolicy: "rotating" }]);
  expect(first.status).toBe("partial");
  expect(first.metrics[0]).toMatchObject({
    inventory: { accepted: true, count: 20 },
    detailPagesAttempted: 2,
    detailPagesFailed: 2,
    detailPagesPaused: 18,
    detailPause: { reason: "challenge" },
  });
  expect(
    first.metrics[0].detailResults?.filter((x) => x.status === "paused"),
  ).toHaveLength(18);
  expect(mocks.upsert).toHaveBeenCalledTimes(20);
  const next = await collect([source]);
  expect(next.status).toBe("partial");
  expect(next.metrics[0]).toMatchObject({
    inventory: { accepted: true, count: 20 },
    detailPagesAttempted: 0,
    detailPagesBackoff: 2,
    detailPagesPaused: 18,
    detailPause: { reason: "challenge" },
  });
  expect(mocks.upsert).toHaveBeenCalledTimes(40);
});

it("accepts hull aliases for enrichment and preserves reported make and source identity", async () => {
  await cache(inventoryUrl, "summary");
  await cache(detailUrl, "detail");
  mocks.parse.mockImplementation(() => [
    boat({ make: "Phoenix Bass Boats", horsepower: 250 }),
  ]);
  const result = await collect([{ ...source, detailMakes: ["Phoenix"] }]);
  expect(result.metrics[0].detailPagesSucceeded).toBe(1);
  expect(mocks.upsert.mock.calls[0][0]).toMatchObject({
    id: "one",
    make: "Phoenix Bass Boats",
    sourceListingId: "one",
  });
});

it("rotates unchanged incremental details with original capture dates and keeps full mode available", async () => {
  const previousAt = "2026-12-10T10:00:00.000Z";
  const list = Array.from({ length: 10 }, (_, i) =>
    boat({
      id: String(i),
      sourceListingId: String(i),
      sourceUrl: detailUrl + i,
      price: 42000,
      length: 20,
      horsepower: 200,
    }),
  );
  await cache(inventoryUrl, "all-summary");
  await Promise.all(list.map((item) => cache(item.sourceUrl, "detail")));
  mocks.findListings.mockResolvedValue(
    list.map((l) => ({
      sourceListingId: l.sourceListingId,
      status: "active",
      data: { ...l, specs: { detailsCheckedAt: previousAt } },
    })),
  );
  mocks.parse.mockImplementation((html, url) =>
    html === "all-summary" ? list : list.filter((l) => l.sourceUrl === url),
  );
  const first = await collect([{ ...source, detailPolicy: "rotating" }], {
    incremental: true,
  });
  expect(first.status).toBe("partial");
  expect(first.metrics[0]).toMatchObject({
    inventory: { accepted: true, count: 10 },
    detailPagesSucceeded: 2,
    detailPagesRetained: 8,
  });
  const retained = mocks.upsert.mock.calls.filter(
    ([l]) => l.specs.retainedDetailObservedAt === previousAt,
  );
  expect(retained).toHaveLength(8);
  expect(retained.every(([l]) => l.specs.detailsCheckedAt === previousAt)).toBe(
    true,
  );
  const full = await collect([source]);
  expect(full.status).toBe("success");
  expect(full.metrics[0]).toMatchObject({
    incremental: false,
    detailPagesSucceeded: 10,
    detailPagesRetained: 0,
  });
});

it("keeps both sources visible while writes share a single writer", async () => {
  const otherUrl = "https://other.example/inventory";
  await Promise.all([cache(inventoryUrl, "summary"), cache(otherUrl, "other")]);
  mocks.parse.mockImplementation((html) => [
    boat({
      id: html,
      source: html === "other" ? "Other" : "Dealer",
      sourceListingId: html,
    }),
  ]);
  let running = 0,
    peak = 0;
  mocks.upsert.mockImplementation(async () => {
    running++;
    peak = Math.max(peak, running);
    await new Promise((resolve) => setTimeout(resolve, 10));
    running--;
    return { isNew: true, updated: false };
  });
  const result = await collect([
    { ...source, followDetails: false },
    {
      ...source,
      id: "other",
      name: "Other",
      urls: [otherUrl],
      followDetails: false,
    },
  ]);
  expect(result.status).toBe("success");
  expect(result.metrics.map((x) => x.sourceId)).toEqual(["dealer", "other"]);
  expect(mocks.upsert).toHaveBeenCalledTimes(2);
  expect(peak).toBe(1);
  expect((await readCollectorProgress(result.runId))?.activeSources).toEqual(
    [],
  );
});
