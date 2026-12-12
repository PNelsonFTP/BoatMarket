# BoatMarket engineering review · December 12, 2026

> Historical baseline taken before implementation. See the [December 12 delivery report](IMPLEMENTATION_2026-12-12.md) for results on items 1–12 and remaining work.

**Recommendation — fix missed boats and catalog capacity first.** The most useful immediate change is a shared make dictionary. Three spelling variants currently hide eight nearby 250 hp ads. The biggest threat to expansion is a growth test that predicts success while four more representative trials fail. For speed, remove unnecessary price calculations, avoid validating the same listings twice, and overlap collection across independent hosts.

This review covers application commit `cd27722` and documentation through `71f414d`. It uses the [December 11 inventory](LIVE_DATA.md) and retained captures. No new seller requests, source changes, data refresh, deployment or deletion took place. All proposed changes below remain unshipped.

## What the owner would see

| Lake Holiday search | Measured result | Interpretation |
|---|---:|---|
| Nearby picks | 71 | 40 lack horsepower, 10 lack price, 25 exceed $85,000. These counts overlap. |
| Nearby picks with known ≥150 hp and price ≤$85,000 | 14 | 11 are at or below $50,000. This is a subset of the 71. |
| Fishing preset, known ≥200 hp | 19 | Nine have a posted price within budget, seven have no price and three exceed budget. |
| Same fishing preset after three make aliases | 27 | Eight additional ads, all listed at 250 hp and all missing prices. This is a 42% increase in leads to research. |
| Fishing makes, known length ≤21 ft, 150–199 hp, within 150 miles | 6 | Five have a posted price within budget. Two of the five share 20 photos and may represent one boat. |
| MasterCraft and peers | 43 | 31 lack horsepower and 22 exceed budget. Five have known ≥150 hp and prices ≤$85,000. |

These are advertisements. The tests use the project's 21-foot screening rule and straight-line distances. They cannot establish actual manufacturer dimensions, registration eligibility, towing suitability, physical availability or vessel identity. No price was imputed. Searches overlap.

## Prioritized work

Effort is relative. **S** is a localized change with tests, **M** spans components, and **L** requires a format or workflow change. Priorities reflect search speed, additional plausible matches and the risk of presenting incorrect results.

| Rank | Change | Effort | Evidence and acceptance test |
|---:|---|:---:|---|
| 1 | Share canonical make aliases across collection, search and duplicate review | S | Map Ranger Boats → Ranger, Phoenix Bass Boats → Phoenix and Bass Cat Boats → Bass Cat. In a read-only replay the fishing preset grew from 19 to 27 and nearby picks from 71 to 79. Keep reported makes, IDs and conflict evidence intact. Test strict filters and enrichment with the same aliases. |
| 2 | Correct the growth benchmark and shrink the first download | M | The 25% test passes by shortening IDs and clearing relationships. Four realistic trials failed. Move secondary photo URLs into verified detail files, preserve photo count, first image and exports, and round-trip identical source IDs. Require realistic growth to fit before expanding coverage. |
| 3 | Calculate price history only for drop filters | S | The measured prototype cut nearby search from 3.63 to 1.54 ms and price-per-foot sorting from 14.34 to 5.82 ms. Require identical sorted records, group links and drop values for fixed dates and randomized histories. |
| 4 | Add an opt-in Lake Holiday buying profile | M | Keep existing presets. Offer a 150 hp floor, preferred 200–250 hp outboards, $50k target and $85k ceiling. Score fishing utility first, towing second, with a separate MasterCraft/peer path. Show known matches, missing facts and over-budget results separately. Test all six 150–199 hp leads and preserve customized searches. |
| 5 | Stop false matches from category and dimension conflicts | M | The nearby results contain a $300 aluminum canoe, a skiff classified as ski/wake and a Lund whose title says 14 ft while detail says 18. Add explicit non-target types, word boundaries, conflict checks and an unverified section. Require all three to leave the high-confidence list without dropping their records. |
| 6 | Validate once and reduce repeated UI work | S–M | The second validation took about 29–30 ms in Chromium. Accept typed output only from a successful verified parse. Keep validation at every untrusted entry. Compute matching-ad counts only when needed, reuse group membership and normalized text, and defer similar-boat work until detail opens. Test favorites, hydration, comparisons and Market counts. |
| 7 | Fetch independent sources concurrently | L | The latest scan took 41m 40s. OnlyInboards, Bedford and Craigslist used about 77% of that time. Start with two distinct origins, a shared per-origin scheduler and one serialized database writer. Replay the same responses and delays, targeting under 30 minutes with identical results, request limits and evidence. Validate this target against replay and live timings. |
| 8 | Add an incremental refresh and a source-wide challenge pause | M | 266 of 270 successful details were existing ads with unchanged core fields. Prioritize new, changed, incomplete and high-interest ads, then rotate older details. Keep full scans available. Pause after repeated challenges and record skipped work. Simulate Miller’s 20 challenges, retain all 20 summaries and make no more than two challenged detail requests under the proposed policy. |
| 9 | Recover unmatched Craigslist cards safely | M | Replay found 563 distinct card URLs, 510 structured entries and 490 accepted ads. Of 73 omitted URLs, 49 lacked an exact trimmed title match. Add a separate review queue using the card’s own URL and fields. Reconcile counts by rejection reason and test that a nearby card never inherits another ad’s price, photo or map pin. |
| 10 | Improve installed-power, length and price coverage | M | 1,097 of 1,387 active ads lack HP and 535 lack length. Prioritize precise engine statements, model-year dimensions with evidence, and dealer quote tracking. Test alternatives, maximum ratings, kickers, incomplete inches and inconsistent fields. Keep uncertain values out of strict filters. |
| 11 | Add source-specific coverage checks and recover dealers | M–L | Reconcile page counts, region, useful field yield and advertised filters per source. Restore Gordy’s through a tested canonical adapter, then evaluate approved dealer feeds and the existing wider-region adapters. Require a preview with net new in-scope boats, duplicate candidates and location quality before enabling a source. |
| 12 | Normalize keyword search and rank by relevance | M | Across active ads, “MasterCraft” returned 193 while “master craft” returned zero. “Lund 1875” returned four and “1875 Lund” zero. Normalize whitespace, punctuation and known make aliases. Support unordered whole tokens and exact phrases. Rank exact make/model matches ahead of description mentions. Preserve strict numeric filters and negative terms. |
| 13 | Present one buying opportunity across reposts | M | Three of four price cuts were Madison Bluewater ads with identical descriptions, a shared photo and the same $34,900 → $29,900 move. Prioritize overlapping shortlist or price-change pairs for review. Group alerts and show both ad and vessel counts after confirmation. Preserve prior decisions and distinguish fleet stock from duplicates. |
| 14 | Speed up local API reads and keep public and connected search aligned | M | The ID endpoint loads all 3,124 ads. Warm median full load was 531 ms versus about 1 ms for a direct relational lookup. Fetch by indexed ID with the same sample exclusion, validation, grouping and overrides. Serve a compact live search projection with pagination after grouping. Check IDs, counts, sorting and all source links against the shared search engine. |
| 15 | Align the map, radius and driving filters | M | All 54 active ads missing coordinates have city and state. No active row has seller coordinates. Seller-target searches can filter by one location while the map always plots boat coordinates. Resolve reviewed city/ZIP entries, expose missing coverage, use the selected target consistently and retain an explicit unknown-distance queue. Test a seller and boat in different states. |
| 16 | Keep fresh matches visible during partial collection | M | The last five reviewed sessions were partial. The scheduled worker only evaluates new matches on overall success. Allow opt-in positive events from accepted, freshly observed scopes. Freeze uncertain baselines, suppress inferred removals, and deduplicate recovery notifications. Keep delivery disabled unless separately configured. |

## Engineering evidence

### Website and local search

[Search implementation](lib/search.ts) calls `priceDrop` at the start of `fieldValue`, even for status, length and distance. The formula filters, sorts and parses history dates. An isolated copy guarded that call for the three drop-related fields only. All 12 cases produced deeply equal outputs, including order and grouping.

| Search | Current median / p95, ms | Guarded median / p95, ms |
|---|---:|---:|
| Nearby picks | 3.63 / 4.33 | 1.54 / 1.87 |
| Fishing 200+ | 2.72 / 3.40 | 1.07 / 1.54 |
| MasterCraft and peers | 2.84 / 3.40 | 1.07 / 1.55 |
| All active | 7.37 / 8.09 | 5.52 / 5.95 |
| Price per foot | 14.34 / 15.45 | 5.82 / 7.31 |
| Price drop | 2.61 / 2.95 | 2.40 / 2.94 |

Node 26.7.0, decoded production catalog, fixed snapshot time, four warmups and 30 alternating paired runs per case. These are CPU measurements. Local Chromium on the existing production build showed the default 71 results in a median 246 ms desktop and 240 ms mobile emulation over four fresh contexts each. External requests were blocked. Forty input-to-second-animation-frame samples per viewport gave p95 near 31 ms. This proxy includes frame scheduling and excludes a real phone’s CPU and public transfer delays.

[Client loading](lib/client.ts) validates the catalog and then parses every listing again inside `setData`. [The page](app/page.tsx) also computes an all-record view, rechecks visible matches for Market and scans similar results with the detail dialog closed. [Saved searches](components/saved-searches.tsx) perform a full sorted search per count. Share one query context per inventory revision. Include filter, location target, favorites and time-sensitive expiry in invalidation. Fix equal-null ordering for year and descending price, then add a stable ID tie-breaker before paging. Profile again before investing in a web worker.

[The local API](server/app.ts) uses [allListings](server/repository.ts) for list, search and individual reads. Seven warm paired queries after one cold run measured the database and projection paths, excluding HTTP. The single-record probe included prices, engines and group metadata but omitted final response mapping. The raw serialized live listing array was 23,976,934 bytes. Public Pages searches run in the browser, so API changes benefit connected mode only.

### Capacity and publication

- The [Node benchmark](scripts/benchmark-snapshot.ts) replaces identifiers for every row and nulls group and vessel links. The [browser benchmark](tests/production/built-site.spec.ts) also shortens IDs. The official 3,905-row synthetic catalog is 8,075,377 bytes against 8,388,608 allowed.
- I kept the real 3,124 rows, appended 781 synthetic rows with preserved ID lengths and populated relationship fields where present, and invoked the unchanged [catalog builder](server/snapshot-catalog.ts). First, evenly sampled, last and active subsets all hit the hard rejection. A separate size model estimated 8.61–8.77 million bytes. Only the rejection is authoritative. Future inventory composition may differ.
- The current catalog is 6,928,024 bytes. URLs after the first image account for 1,975,844 bytes, or 28.5%, before replacement metadata. [Cards](components/boat-card.tsx) show only the first photo. In 2,766 rows the source ID equals the source URL. Reconstruct that value only on exact equality. Verify complete photo galleries, counts, import/export and duplicate evidence after hydration.
- Active rows alone occupy 3,168,815 serialized bytes before the manifest. If growth still warrants partitioning, load active records first and add older records on demand. Keep a lightweight all-status group/link index. Never report complete counts, historical charts or all-status results until required partitions have loaded.
- The local export contains 751,598,764 bytes. The current immutable snapshot, catalog and detail files account for 55,952,252 bytes. This affects artifact handling separately from first-page transfer. [Pages](.github/workflows/pages.yml) uploads the full export. Measure a deployment containing the current generation plus a defined rollback and cache-grace window. Preserve older evidence and recovery copies separately. Verify older open tabs can still retrieve their detail files.

### Collection and result integrity

The December 11 session took 2,500 seconds. [Collector](server/collector.ts) and database run records show 1,065 seconds on OnlyInboards across both passes, 454 on Bedford and 410 on Craigslist. Each uncached request checks robots rules. Cache a successfully verified policy briefly per origin within a session, evaluate every URL against it and fail closed when renewal fails. Preserve host spacing, delays, cancellation, the collector lease and bounded continuation. Per-source progress must survive a crash without double-writing. Never run competing workers on the same database.

Of 270 successful detail URLs, 266 matched existing ads with no net change in title, make, model, length, category, year, power, hours, price, status, city, state or coordinates. Four were new. This comparison excludes changes in photos, descriptions, equipment and other evidence. It supports an incremental refresh trial. Some unchanged ads still require periodic verification. Test several full scans against incremental selections before setting refresh intervals. [Enrichment state](server/enrichment-state.ts) already supports rotation and backoff.

- **Classifieds.** The [Craigslist adapter](server/adapters/expanded.ts) joins cards to structured records by title, price and locality. Examples omitted from the snapshot include a 17-foot Ranger mentioning a 150 Evinrude and an Alumacraft Trophy. All 49 need review before counting them as new boats. Extras may be out of region, irrelevant or repeated.
- **OnlyInboards.** On 11 captured pages requesting `toLength=21.0`, 300 of 462 summaries showed lengths over 21 feet and 37 lacked length. Verify how the source handles that parameter and count distinct eligible IDs by page. Keep the local screen and a separate broader inventory. The collector already limits detail selection by length.
- **Evidence quality.** Ten of the 40 nearby picks without horsepower mention a 150–499 hp value in prose. A MasterCraft NXT20 explicitly describes a 320 hp engine, while a Lund description uses “150 HP or greater” for equipment compatibility. Test both. The [length parser](server/adapters/normalize.ts) returns 21 for `21 ft 6` and 21.5 for `21 ft 6 in`. Flag incomplete units. All 43 ski matches have whole-foot lengths, including 14 at exactly 21. Show boundary uncertainty in results, building on [existing field evidence](components/field-evidence.tsx).
- **Duplicate review.** [Current candidate ranking](server/duplicates.ts) found 293 active pairs before decisions and without optional audited image evidence. Only one was cross-source. The two $64,000 Crestliner 2050 Commander ads already score 86. Improve review ordering and feedback before adding new fuzzy rules. Do not merge automatically on shared stock photos.
- **Access and geography.** The [coverage register](SOURCE_COVERAGE.md) records older permitted tests of Boat Works and The Boat Center. Recheck access and branch locations before a preview. December 8 diagnostics found 54 Gordy’s detail links. Their listing status is unverified. Use approved import/feed paths for Huber’s and restricted marketplaces. Noblesville, Green Bay and Pendleton account for 38 of the 54 missing coordinates. Preserve approximate labels and private location corrections. [Routing](lib/routing.ts) already checks expiry and destination.
- **Freshness.** Of 1,387 active ads, 161 were retained from prior dates. Label last observation and failed checks separately. [Worker](server/worker.ts) alert behavior concerns scheduled collection only. It does not establish missed notifications in this workspace.

## Delivery sequence and safeguards

1. **First release** — #1–6 and #12. Add regression fixtures first. Land the realistic capacity test with the payload fix so the release gate stays usable. Record exact additional and removed matches for review.
2. **Collection release** — #7–11. Replay all sources under controlled delays, then compare a permitted live run with the measured baseline. Track time to first usable results, total requests, newly qualified ads, unresolved details and conflicts by source.
3. **Connected workflow** — #13–16. Test saved searches, alerts, map parity, imports and rollback. Track confirmed additions separately from review candidates. Preserve the existing private/public boundary, authenticated API and exact-hash release approvals.

Type checking passed. Vitest passed 319 tests across 45 files with one platform skip. Offline replay of 73 distinct successful inventory pages reproduced all 1,242 observed ad IDs exactly. The two unavailable inventories remain outside that replay. The targeted browser and database probes supplemented the prior [release verification](VALIDATION.md). No fresh dependency advisory scan or live access retest was performed. Local diagnostic scripts and results remain under ignored `data/review-2026-12-12/`. No production code, dependency, SBOM, inventory or deployment changes were made.
