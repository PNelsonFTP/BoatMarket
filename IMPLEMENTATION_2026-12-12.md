# BoatScout implementation report · December 12, 2026

**The same inventory now yields 27 nearby fishing ads at 200+ hp, up from 19.** The eight additions list 250 hp and need price quotes. The initial catalog shrank 31.5%. In a repeat scan of unchanged captures, incremental mode reused 213 of 270 successful detail pages.

The [review](IMPROVEMENT_REVIEW_2026-12-12.md) records the baseline. Implementation followed its two work groups, search and catalog first, then collection, with independent work in parallel. [Source commit 19e59f9](https://github.com/PNelsonFTP/BoatMarket/commit/19e59f99dc49baf321ab59ad006943b54ef72717) and the [reviewed release manifest](public/release-manifest.json) use the unchanged [December 11 inventory](LIVE_DATA.md). The release is staged for separate manual deployment. No all-source live refresh, data migration or dependency change was performed.

## Changes and evidence

| # | Implementation | Verified behavior |
|---|---|---|
| 1 | [Shared hull names](lib/make-alias.ts) for collection, search and duplicate review | Ranger Boats, Phoenix Bass Boats and Bass Cat Boats match their short names. Original makes, IDs and conflict evidence survive. Historical conflicts are excused only when reported and candidate makes agree through known aliases. |
| 2 | [Catalog v2](lib/snapshot-catalog.ts) and [growth samples](scripts/snapshot-growth.ts) | First image and total count stay searchable. Additional photos and provenance load from 63 verified files on demand. Round trips, export, legacy compatibility, 17 search cases and four growth samples passed. |
| 3 | [Search calculations](lib/search.ts) | Price history runs only for reduction fields. Randomized histories and fixed-time tests check amounts, percent drops and filters. Ties use a stable ID and missing values sort last. |
| 4 | [Buying profile](components/buying-profile.tsx) and [private quotes](components/listing-detail.tsx) | Fishing and ski paths cover 150+ hp, favor 200–250 hp outboards and use a $50k target and $85k ceiling. Ranking rewards fishing and towing evidence. A dated quote stays in private notes without changing posted prices. |
| 5 | [Conflict checks](lib/boat-screen.ts) and explicit boat types | The canoe, skiff and Lund with contradictory lengths leave nearby picks and appear under Verify details. Nearby moves from 71 to 76 after eight additions and three exclusions. |
| 6 | [Validated loading](lib/client.ts) and [UI work](app/page.tsx) | Validate each input boundary once. Share group membership, count saved searches without sorting, and defer Market counts and similar boats. Favorites, comparison, display, import and exports passed. |
| 7 | [Two-source scheduling](server/collection-scheduler.ts) | Shared-origin work stays serialized under one collector lease. Writes use one queue. A delay model using previous source durations estimated 24m 35s against 41m 19s of summed serial work. |
| 8 | [Incremental selection](server/enrichment-state.ts) and [source pauses](server/collector.ts) | Full mode remains the default. Miller’s replay retained 20 summaries after two challenges. Rechecks preserved newer prices, sale flags, sellers and map pins when cached summaries were older. |
| 9 | [Craigslist card reconciliation](server/adapters/craigslist-cards.ts) | 563 cards reconciled to 488 accepted, 25 excluded and 50 unresolved leads for private review. Two formerly accepted ads were ambiguous. |
| 10 | [Power evidence](server/adapters/installed-power.ts), [dimensions](lib/model-dimensions.ts) and quote tracking | Reject ambiguous ratings, accessory motors, incomplete inch values and monthly-payment prices on tested paths. Four primary motors survived mixed accessory descriptions. Exact reference dimensions remain advisory. |
| 11 | [Source diagnostics](server/source-coverage.ts), [preview gate](server/source-preview-gate.ts) and [Gordy’s](server/adapters/gordys.ts) | Three permitted live dealer previews. Gordy’s canonical page yielded 54 cards with 36 possible overlaps. Boat Works and The Boat Center remain disabled. See [coverage decisions](SOURCE_COVERAGE.md). |
| 12 | [Keyword matching](lib/keywords.ts) | Both MasterCraft spellings returned 193 active results. Lund 1875 and 1875 Lund each returned four. Whole terms, quoted phrases, exclusions, accents, make/model priority and explicit sort choices are supported. |

## Buyer results on December 11 observations

The buyer profile starts within 150 straight-line miles of Lake Holiday, IL. It uses the project’s 21 ft screening rule. These are search results, without independent confirmation of availability, dimensions, eligibility, towing equipment or vessel identity. Above-budget ads go to their own view even with missing facts.

| Focus | Within budget | Verify details | Above $85k |
|---|---:|---:|---:|
| Fishing & towing | 9 | 58 | 4 |
| MasterCraft & peers | 3 | 18 | 23 |

All six previously identified fishing leads at 150–199 hp remain accessible. Alias matching added a seventh, a Phoenix 818 Pro. Three qualify on posted facts. Two Crestliner ads at exactly 21 ft need dimension and duplicate checks, and two ads need a price. Verify molded platforms, seating, tow hardware and the actual motor before committing to a purchase.

Initial dimension references are limited to the [2023 Phoenix 721 Pro XP](https://www.phoenixbassboats.com/wp-content/uploads/2025/07/phoenix-catalog-2023.pdf#page=49), [2025 Phoenix 819 ZXL](https://www.phoenixbassboats.com/wp-content/uploads/2025/07/phoenix-catalog-2025.pdf#page=53) and [2016 Nitro Z20](https://boattest.com/boats/nitro/z20-2016). Missing seller values remain unknown. Model-year evidence cannot establish the configuration of a particular boat.

## Performance and collection integrity

| Local search | Previous median | Updated median | Updated p95 |
|---|---:|---:|---:|
| Nearby picks | 3.63 ms | 1.05 ms | 1.36 ms |
| Fishing 200+ | 2.72 ms | 0.51 ms | 0.79 ms |
| MasterCraft and peers | 2.84 ms | 0.67 ms | 0.80 ms |
| Price per foot | 14.34 ms | 1.37 ms | 1.88 ms |

These are separate 30-run observations on decoded catalogs in Node 26.7.0 with a fixed inventory timestamp. The updated run reused group membership. Filters and result counts changed as described above. Browser rendering, network time and seller latency are outside this comparison.

The initial uncompressed search catalog fell from 6,928,024 to 4,744,488 bytes. With 25% additional ads, even, first, last and active samples reached 5,932,146, 5,894,849, 6,000,374 and 5,959,705 bytes respectively. Each passed the unchanged 8 MiB gate. The 10,000-record trial correctly refused publication. More partitioning will be needed at that scale.

The offline replay used an empty temporary database, 343 verified inventory and detail captures, the 12 December 11 source configurations and simulated failures for restricted pages. It reproduced 1,240 of 1,242 prior ad IDs. Prices and statuses agreed for all retained IDs. The two ambiguous Craigslist cards were held for review. Historical detail facts such as 17 prior Miller’s horsepower values were unavailable from the empty start.

Across ten accepted sources the unchanged-input incremental pass requested 57 details, down 78.9% from 270 successes. Core fields, prices, history, photos, seller and location information, groups and ordered results for 12 presets were preserved. Real changes will affect this ratio. The 24m 35s estimate uses historical timings and a two-origin limit. The previous scan took 41m 40s end to end. A comparable new full live timing remains outstanding.

## Release and remaining work

See [validation](VALIDATION.md), [collection steps](OPERATIONS.md), [SBOM and open advisories](SBOM.md#fresh-vulnerability-checks) and [next priorities](FUTURE_IMPROVEMENTS.md). The underlying inventory retains its partial-coverage notice and original dates. Private coverage reports, review links, buyer quotes, replay fixtures and credentials stay outside the public release. Items 13–16 remain open.
