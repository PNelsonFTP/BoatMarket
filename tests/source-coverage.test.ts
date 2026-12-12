import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import {
  SourceCoverage,
  previewYield,
  readSourceCoverage,
} from "../server/source-coverage";
import { adapters } from "../server/adapters";
import { inventoryPages } from "../server/adapters/pagination";
import { normalizeListing } from "../server/adapters/normalize";
import { sourceConfigSchema } from "../server/adapters/types";

const url = "https://www.craigslist.org/search/area/chicago?cat=boo";
const at = "2026-12-11T23:59:00.000Z";
const config = sourceConfigSchema.parse({
  name: "Craigslist",
  id: "craigslist",
  adapter: "craigslist",
  urls: [url],
});
const ad = (title: string, id: string, price: number, city = "Morris") =>
  `<li class="cl-static-search-result"><a href="${id}"><span class="title">${title}</span><span class="price">$${price}</span><span class="location">${city}</span></a></li>`;
const structured = (title: string, price: number) => ({
  item: {
    name: title,
    image: ["https://example.org/neighbor.jpg"],
    description: "adjacent card",
    offers: {
      price,
      availableAtOrFrom: {
        address: { addressLocality: "Morris", addressRegion: "IL" },
        geo: { latitude: 41.5, longitude: -88.4 },
      },
    },
  },
});
const fixture = (items: unknown[]) =>
  `<script id="ld_searchpage_results">${JSON.stringify({ itemListElement: items })}</script>`;

it("reconciles every card, isolates card-only leads, and excludes unsafe URLs and non-boats", () => {
  const coverage = new SourceCoverage(config);
  const html =
    fixture([structured("Lund Pro V", 39900), structured("Ranger", 15000)]) +
    ad("Ranger", "/view/ranger", 12000, "Ottawa") +
    ad("Lund Pro V", "/view/lund", 39900) +
    ad("New title", "/view/candidate", 9999) +
    ad("Boat lift", "/view/non-boat", 3000) +
    ad("Bogus", "https://dealer.example/view/x", 1) +
    ad("Bogus", "javascript:alert(1)", 1);
  const rows = adapters.craigslist.parse(html, url, config, coverage.onCard);
  coverage.addPage(url, rows, at);
  expect(rows.map((l) => l.title)).toEqual(["Lund Pro V"]);
  const { cards } = coverage.summary(rows);
  expect(cards).toMatchObject({
    total: 6,
    accepted: 1,
    rejected: {
      "price-mismatch": 1,
      "unmatched-title": 1,
      excluded: 1,
      "invalid-card": 2,
    },
  });
  expect(cards.queue).toHaveLength(2);
  expect(cards.queue[0]).toEqual({
    page: url,
    url: "https://www.craigslist.org/view/ranger",
    title: "Ranger",
    locality: "Ottawa",
    price: 12000,
    outcome: "price-mismatch",
    observedAt: at,
  });
  expect(JSON.stringify(cards.queue)).not.toMatch(
    /neighbor|adjacent card|geo|41\.5/,
  );
});
it("does not transfer a pin between indistinguishable twins and de-queues separately confirmed links", () => {
  const c = new SourceCoverage(config);
  const twin = structured("Twin", 40000);
  const html =
    fixture([twin, twin]) +
    ad("Twin", "/view/first", 40000) +
    ad("Twin", "/view/second", 40000);
  expect(adapters.craigslist.parse(html, url, config, c.onCard)).toHaveLength(
    0,
  );
  expect(c.summary([]).cards.rejected.ambiguous).toBe(2);
  const confirmed = adapters.craigslist.parse(
    fixture([twin]) + ad("Twin", "/view/first", 40000),
    url,
    config,
    c.onCard,
  );
  expect(c.summary(confirmed).cards.queue.map((c) => c.url)).toEqual([
    "https://www.craigslist.org/view/second",
  ]);
});
it("retains mismatched pages as diagnostics without changing ads or accepting bad state or length claims", () => {
  const url =
    "https://onlyinboards.com/locationwise?state=Illinois&toLength=21";
  const c = new SourceCoverage({ ...config, urls: [url, url + "&page=2"] });
  const l = normalizeListing(
    {
      title: "2026 Nautique 23",
      state: "WI",
      city: "Fontana",
      length: 23,
      price: 95000,
    },
    "Example",
    url,
  );
  c.addPage(url, [l], at);
  expect(c.summary([l])).toMatchObject({
    successfulPages: 1,
    missingSeeds: [url + "&page=2"],
    outsideState: 1,
    overRequestedLength: 1,
    unique: { rows: 1, length: 1, horsepower: 0, cityState: 1, mapped: 0 },
  });
  expect(l.length).toBe(23);
});
it("previews nearby yield after checking retained ads, HINs and make aliases", () => {
  const boat = (id: string, make: string, hin: string) =>
    normalizeListing(
      {
        title: "2025 Ranger 619",
        make,
        model: "619",
        year: 2025,
        horsepower: 200,
        length: 20,
        lat: 41.6,
        lng: -88.6,
        specs: { hin },
      },
      "Dealer",
      "https://example.org/" + id,
    );
  const old = boat("one", "Ranger Boats", "ABC12345A222");
  expect(
    previewYield(
      [
        old,
        boat("two", "Ranger", "ABC12345A222"),
        boat("three", "Ranger", "ABC12346A222"),
      ],
      [old],
    ),
  ).toMatchObject({
    newAds: 2,
    duplicateCandidates: 1,
    newInScope: 2,
    netNewInScope: 1,
    examples: [{ basis: "hin" }],
  });
  expect(
    previewYield([boat("four", "Ranger", "")], [old]).duplicateCandidates,
  ).toBe(1);
});
it("recognizes published canonical dealer cards, separate WordPress IDs, exact sale status and local pagination", () => {
  const html = readFileSync("tests/fixtures/gordys-canonical.html", "utf8");
  const u = "https://gordysboats.com/boats/";
  const source = sourceConfigSchema.parse(
    JSON.parse(readFileSync("config/sources.json", "utf8")).find(
      (s: { id: string }) => s.id === "gordys",
    ),
  );
  expect(source.urls).toEqual([u]);
  const rows = adapters.dealer.parse(html, u, source);
  expect(rows).toHaveLength(3);
  expect(rows[0]).toMatchObject({
    sourceListingId: "wp-684",
    make: "Axis",
    model: "A20",
    length: 20,
    price: 59990,
    horsepower: null,
    year: 2022,
    category: "Ski / wake / surf",
    specs: { hin: "ABC12345A222" },
    city: "Fox Lake",
    state: "IL",
    photos: ["https://gordysboats.com/images/a20.jpg"],
  });
  expect(rows[1]).toMatchObject({
    make: "Sea Ray",
    length: null,
    price: null,
    city: "Fontana",
    state: "WI",
    specs: { salePending: true },
  });
  expect(rows[2]).toMatchObject({ status: "sold", city: null, state: null });
  expect(inventoryPages(html, u)).toEqual([
    u + "page/2/",
    u + "?e-page-af288de=3",
  ]);
});
it("rejects directory traversal when reading a private review queue", async () => {
  await expect(readSourceCoverage("../other")).rejects.toThrow(
    "Invalid source ID",
  );
});
