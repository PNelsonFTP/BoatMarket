import { describe, it, expect } from "vitest";
import {
  searchListings,
  matches,
  fieldValue,
  groupIndex,
  countGroups,
  priceDrop,
  DAY,
} from "../lib/search";
import {
  LAKE_SEARCHES,
  LAKE_HOLIDAY_FILTERS,
  buyingFilters,
} from "../lib/lake-holiday";
import { DEFAULT_FILTERS, filtersSchema, listingSchema } from "../lib/types";
import {
  normalizeListing,
  parseLengthFeet,
} from "../server/adapters/normalize";
import { enginePower } from "../server/adapters/regional";
import { modelDimension } from "../lib/model-dimensions";
import { duplicateEvidence } from "../server/dedup";
import { adapters } from "../server/adapters";
import { sourceConfigSchema } from "../server/adapters/types";
const now = Date.UTC(2026, 11, 12);
const base = listingSchema.parse({
  id: "1",
  source: "Dealer",
  sourceListingId: "1",
  sourceUrl: "https://example.org/1",
  title: "2023 Ranger 620 FS",
  make: "Ranger",
  model: "620 FS",
  category: "Deep-V / multi-species",
  length: 20,
  price: 45000,
  horsepower: 225,
  propulsion: "Outboard",
  year: 2023,
  lat: 41.62,
  lng: -88.66,
  city: "Morris",
  state: "IL",
  firstSeenAt: new Date(now).toISOString(),
  lastSeenAt: new Date(now).toISOString(),
});
describe("shared hull names and keyword search", () => {
  it.each([
    ["Ranger Boats", "Ranger"],
    ["Phoenix Bass Boats", "Phoenix"],
    ["Bass Cat Boats", "Bass Cat"],
  ])("matches %s, keeping evidence", (name, canonical) => {
    const row = normalizeListing(
      { ...base, title: name + " 620", make: name, url: base.sourceUrl },
      base.source,
      base.sourceUrl,
    );
    expect(row.specs.makeReported).toBe(name);
    expect(row.specs.makeConflict).toBeUndefined();
    expect(row.make).toBe(canonical);
    expect(row.sourceListingId).toBe(base.id);
    const legacy = {
      ...base,
      make: name,
      specs: {
        makeConflict: true,
        makeReported: name,
        makeTitleCandidates: canonical,
      },
    };
    expect(matches(legacy, LAKE_SEARCHES[1].filters)).toBe(true);
    expect(
      matches(
        {
          ...legacy,
          specs: {
            ...legacy.specs,
            makeTitleCandidates: canonical + " | Lund",
          },
        },
        LAKE_SEARCHES[1].filters,
      ),
    ).toBe(false);
    expect(
      matches(
        { ...base, make: canonical },
        filtersSchema.parse({ criteria: { make: { values: [name] } } }),
      ),
    ).toBe(true);
    expect(
      duplicateEvidence(
        { ...base, make: name },
        { ...base, id: "b", make: canonical },
      )?.conflicts,
    ).not.toContain("Reported makes differ");
  });
  it("accepts whole words and phrases, keeps exclusions, accents and ordering", () => {
    const primary = {
      ...base,
      make: "MasterCraft",
      model: "NXT20",
      title: "MasterCraft NXT20",
    };
    const secondary = {
      ...base,
      id: "2",
      description: "Similar to Master Craft NXT20. Tigé test.",
    };
    const run = (q: string) =>
      searchListings([secondary, primary], { ...DEFAULT_FILTERS, q }).map(
        (x) => x.id,
      );
    expect(run("nxt20 MASTER  craft")).toEqual(["1", "2"]);
    expect(run('"Master Craft NXT20" -similar')).toEqual(["1"]);
    expect(run('"NXT20 MasterCraft"')).toEqual([]);
    expect(run('tige -"Ranger 620"')).toEqual([]);
    expect(run("tige")).toEqual(["2"]);
    expect(run("NX")).toEqual([]);
    expect(run("620-fs")).toEqual(["2"]);
    expect(
      matches(primary, {
        ...DEFAULT_FILTERS,
        q: "mastercraft",
        criteria: { price: { max: 1 } },
      }),
    ).toBe(false);
  });
  it("does not evaluate history on unrelated fields, and matches independent baselines", () => {
    const blocked = {
      ...base,
      priceHistory: new Proxy(base.priceHistory, {
        get() {
          throw new Error("history was evaluated");
        },
      }),
    };
    expect(fieldValue(blocked, "horsepower", DEFAULT_FILTERS)).toBe(225);
    expect(searchListings([blocked], DEFAULT_FILTERS)).toHaveLength(1);
    let seed = 91;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 100; i++) {
      const history = Array.from({ length: 14 }, () => ({
        at: new Date(now - Math.round(random() * 140 - 10) * DAY).toISOString(),
        price: Math.round(random() * 100000),
      }));
      const l = { ...base, priceHistory: history };
      const sorted = history
        .filter((x) => Date.parse(x.at) <= now)
        .sort((a, b) => a.at.localeCompare(b.at));
      const ref =
        sorted.filter((x) => Date.parse(x.at) <= now - 90 * DAY).at(-1) ??
        sorted[0];
      const drop = Math.max(0, ref.price - l.price!);
      expect(priceDrop(l, 90, now)?.amount).toBe(drop);
      expect(fieldValue(l, "reduced", DEFAULT_FILTERS, now)).toBe(drop > 0);
      expect(fieldValue(l, "priceDrop", DEFAULT_FILTERS, now)).toBe(drop);
      expect(
        fieldValue(l, "priceDropPercent", DEFAULT_FILTERS, now),
      ).toBeCloseTo(ref.price ? (drop / ref.price) * 100 : 0);
    }
  });
  it("shares membership across filters while retaining all source links", () => {
    const rows = [
      { ...base, groupId: "g" },
      { ...base, id: "2", price: 1, groupId: "g", status: "sold" as const },
    ];
    const idx = groupIndex(rows);
    const result = searchListings(rows, DEFAULT_FILTERS, now, idx);
    expect(result[0].price).toBe(45000);
    expect(result[0].sourceLinks).toHaveLength(2);
    expect(countGroups(rows, DEFAULT_FILTERS)).toBe(1);
    expect(
      searchListings(rows, { ...DEFAULT_FILTERS, criteria: {} }, now, idx)[0]
        .price,
    ).toBe(1);
  });
});
describe("Lake Holiday buying profile", () => {
  const fish = buyingFilters("fishing");
  const review = buyingFilters("fishing", "review");
  it("separates target, incomplete and over-budget ads and preserves saved filters", () => {
    const original = JSON.stringify(LAKE_SEARCHES);
    expect(filtersSchema.parse(fish)).toEqual(fish);
    for (const hp of [150, 155, 175, 180, 190, 199])
      expect(matches({ ...base, horsepower: hp }, fish)).toBe(true);
    expect(matches({ ...base, horsepower: 149 }, fish)).toBe(false);
    expect(matches({ ...base, price: 85000 }, fish)).toBe(true);
    expect(
      matches({ ...base, price: 85001 }, buyingFilters("fishing", "over")),
    ).toBe(true);
    for (const change of [
      { price: null },
      { length: null },
      { length: 21 },
      { horsepower: null },
      { specs: { powerWarning: "Conflicting values" } },
    ]) {
      expect(matches({ ...base, ...change }, fish)).toBe(false);
      expect(matches({ ...base, ...change }, review)).toBe(true);
    }
    expect(matches({ ...base, length: 21.01 }, review)).toBe(false);
    expect(
      matches(
        {
          ...base,
          make: "MasterCraft",
          category: "Ski / wake / surf",
          horsepower: 350,
        },
        buyingFilters("ski"),
      ),
    ).toBe(true);
    expect(
      searchListings([{ ...base, id: "low", horsepower: 150 }, base], fish)[0]
        .id,
    ).toBe("1");
    expect(JSON.stringify(LAKE_SEARCHES)).toBe(original);
  });
  it.each([
    "Alumacraft 18' Aluminum Canoe",
    "1982 Alumacraft Run-a-bout Skiff 18 Foot",
    "14ft Lund boat and motor",
  ])("keeps %s for review", (title) => {
    const l = {
      ...base,
      title,
      length: 18,
      category: title.includes("Skiff") ? "Ski / wake / surf" : base.category,
    };
    expect(matches(l, LAKE_HOLIDAY_FILTERS)).toBe(false);
    expect(matches(l, fish)).toBe(false);
    expect(matches(l, review)).toBe(true);
    expect(matches(l, DEFAULT_FILTERS)).toBe(true);
  });
  it("uses an exact reference year and trim without filling missing length", () => {
    const a = {
      ...base,
      make: "Phoenix Bass Boats",
      model: "721 ProXP",
      length: null,
    };
    expect(modelDimension(a)?.inches).toBe(251);
    expect(modelDimension({ ...a, year: 2024 })).toBeUndefined();
    expect(modelDimension({ ...a, model: "721 Pro XP Elite" })).toBeUndefined();
    expect(matches(a, fish)).toBe(false);
  });
  it("rejects ambiguous dimensions, optional or accessory power and monthly payments", () => {
    for (const v of ["21 ft 6", "21′ 6", "21-6", "21 ft 13 in"])
      expect(parseLengthFeet(v)).toBeNull();
    expect(parseLengthFeet("21 ft 6 in")).toBe(21.5);
    expect(enginePower("Ilmor 5.7L", "Powered by a 320HP Ilmor 5.7L")).toBe(
      320,
    );
    for (const v of [
      "Max 350 HP",
      "150 HP or greater engine",
      "250 HP or 300 HP",
      "Honda 15 HP kicker",
      "200-250 HP engine",
      "trolling motor 15hp",
      "PCM 409",
    ]) {
      expect(enginePower(v)).toBeNull();
      expect(enginePower("", v)).toBeNull();
    }
    expect(
      normalizeListing(
        { price: "$620/month", title: "Test" },
        "Test",
        base.sourceUrl,
      ).price,
    ).toBeNull();
    const cfg = sourceConfigSchema.parse({
      id: "c",
      name: "Test",
      adapter: "craigslist",
    });
    expect(enginePower("Yamaha F200 (250 hp)")).toBeNull();
    const motor = (body: string) =>
      adapters.craigslist.parse(
        '<span id="titletextonly">Fishing boat</span><div id="postingbody">' +
          body +
          "</div>",
        base.sourceUrl,
        cfg,
      )[0].horsepower;
    expect(
      motor(
        "Propulsion & Trolling: Primary: Honda 225HP EFI. Kicker: Honda 9.9HP.",
      ),
    ).toBe(225);
    expect(
      motor("250 HP Mercury Optimax Pro 9.9 HP Mercury kicker motor"),
    ).toBe(250);
    expect(motor("150 HP Mercury. Yamaha 250 HP.")).toBeNull();
    expect(motor("Mercury 250 HP or Yamaha 225 HP")).toBeNull();
    const corroborated = adapters.craigslist.parse(
      '<span id="titletextonly">Nitro w/ 250 h.p. Mercury</span><div id="postingbody">Trolling motor and other features included in this boat package. 250 HP Mercury Optimax 9.9 HP Mercury kicker</div>',
      base.sourceUrl,
      cfg,
    )[0];
    expect(corroborated.horsepower).toBe(250);
    const type = (name: string) =>
      adapters.craigslist.parse(
        '<span id="titletextonly">' +
          name +
          '</span><div id="postingbody">boat</div>',
        base.sourceUrl,
        cfg,
      )[0].category;
    expect(type("Alumacraft skiff")).toBe("Skiff");
    expect(type("Alumacraft canoe")).toBe("Paddle craft");
  });
});
