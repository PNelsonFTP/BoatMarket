# Live inventory — December 23, 2026

The December 23 scan observed **1,123 ads**. The catalog contains **3,278 ads** with **1,379 active**, 23 sold and 1,876 stale. Compared with December 16, the collectors indexed **54 new ad IDs** and recorded **12 price decreases**.

**Partial coverage.** Eight of 12 inventories passed review. Seven sources completed all planned checks. The collector verified 251 of 273 eligible detail pages. Miller’s supplied 22 summaries. After two challenges the collector paused the other 20 detail requests. Huber’s Marine, Fox Lake Harbor, Lake County Watersports and Ted’s Boatarama returned HTTP 403. Their earlier observations keep their original dates.

Of the active ads, 1,106 were seen during this scan and 273 retain earlier observation dates. A fresh summary may include older detail fields. The number of new ads includes potential reposts and cross-listings.

## Current inventory

1,379 ads are marked active. Of those, 1,217 have a price, 871 are mapped within 150 straight-line miles of Lake Holiday, IL, and 60 lack coordinates. The catalog excludes 52 sample boats and private workspace data.

| Source | Observed | New IDs | Total | Active | Active within 150 mi |
|---|---:|---:|---:|---:|---:|
| Bass Boat Central | 54 | 0 | 72 | 54 | 13 |
| Bedford Sales & Outdoors | 28 | 0 | 34 | 28 | 28 |
| Craigslist | 438 | 39 | 2060 | 563 | 473 |
| Fox Lake Harbor | 0 | 0 | 68 | 52 | 52 |
| Gordy’s Marine | 56 | 3 | 92 | 57 | 57 |
| Huber’s Marine | 0 | 0 | 35 | 0 | 0 |
| Lake County Watersports | 0 | 0 | 33 | 26 | 26 |
| Miller’s Sport Center | 22 | 2 | 30 | 18 | 18 |
| OnlyInboards | 488 | 10 | 739 | 498 | 121 |
| Quest Watersports | 7 | 0 | 8 | 7 | 7 |
| Starved Rock Marina | 30 | 0 | 32 | 17 | 17 |
| Ted’s Boatarama | 0 | 0 | 75 | 59 | 59 |

The full catalog has 30 multi-ad groups covering 63 ads and 3,245 grouped records overall. 14 price fields changed. Status transitions were 1 active → sold, 46 active → stale. The stale threshold is 14 days.

## Lake Holiday searches

Counts reflect grouped results under the same search rules on both dates. Entered and left refer to matching representative ad IDs. Searches overlap.

| Search | Dec 16 | Dec 23 | Entered | Left |
|---|---:|---:|---:|---:|
| Lake Holiday · nearby picks | 75 | 75 | 0 | 0 |
| Fishing · 200+ hp · nearby | 26 | 26 | 0 | 0 |
| MasterCraft & peers · up to 21 ft | 44 | 44 | 0 | 0 |
| Wider search · within 250 mi | 100 | 100 | 0 | 0 |
| Include unknown lengths · verify first | 93 | 94 | 2 | 1 |
| All nearby ads · no lake screen | 865 | 871 | 34 | 28 |
| Fishing · within budget | 11 | 10 | 0 | 1 |
| Fishing · verify details | 54 | 53 | 2 | 3 |
| Fishing · over $85k | 4 | 4 | 0 | 0 |
| MasterCraft & peers · within budget | 5 | 5 | 0 | 0 |
| MasterCraft & peers · verify details | 13 | 13 | 0 | 0 |
| MasterCraft & peers · over $85k | 27 | 27 | 0 | 0 |

The scan observed 68 of 75 nearby picks, eight of 10 within-budget fishing matches and all five within-budget ski matches. One Nitro Z18 last seen on December 8 reached the 14-day stale threshold and left the fishing matches.

The buyer profile separates within-budget matches, leads needing verification and ads over $85,000. Verify prices, actual lengths, horsepower, towing suitability and availability with the seller. See [the search and collection report](IMPLEMENTATION_2026-12-12.md).

## Full-scan evidence

Session `574d5cb5-aa0f-4d40-b8a4-c89819c3a07d` ran from 2026-12-23T17:32:29.731Z to 2026-12-23T17:57:19.022Z. Full mode used a one-hour cache. The collector made 314 successful fresh fetches and 12 cache reads across 2 passes. No eligible continuation remained.

| Source | Outcome | Details checked / eligible |
|---|---|---:|
| Craigslist | Complete | 51 / 51 |
| Bedford Sales & Outdoors | Complete | 28 / 28 |
| OnlyInboards | Complete | 172 / 172 |
| Miller’s Sport Center | Detail pause | 0 / 22 |
| Huber’s Marine | Access denied | — |
| Fox Lake Harbor | Access denied | — |
| Lake County Watersports | Access denied | — |
| Ted’s Boatarama | Access denied | — |
| Gordy’s Marine | Complete | 0 / 0 |
| Bass Boat Central | Complete | 0 / 0 |
| Starved Rock Marina | Complete | 0 / 0 |
| Quest Watersports | Complete | 0 / 0 |

Craigslist accepted 438 ads, excluded 18 cards and held 54 for private review. The queue includes 49 unmatched titles, four ambiguous cards and one price mismatch. Disabled sources remain outside the scope of this scan.

## Reviewed publication

Snapshot generated 2026-12-23T17:57:21.608Z with SHA-256 `c316278d03bc12e7e59035833bc1bec9ab1f314ceb3d16e7e1d5bcd5e804eb9f`. Review `d2bbf6f505aa5fcae03fd3e35f4361b780706381dc846f2d88da925ddab1c462` found no blocking issues. The partial run, older observations and 156 possible source-published contact flags were reviewed.

See [validation evidence](VALIDATION.md) and the [public site](https://pnelsonftp.github.io/BoatMarket/). Private receipts remain under `data/refresh-2026-12-23/`. The activation uses the verified v2 catalog and additional gallery and provenance files.

## Lake rules


The association's publicly linked [December 2, 2025 rulebook](https://engage.goenumerate.com/s/lakeholiday/files/4219/dyn139681/Rules%20and%20Reg%2012_2_2025%20revised.pdf) was reviewed September 8, 2026. Section 4.15 permits hulled boats **up to 21.0 ft inclusive**, using manufacturer US specifications and counting molded platforms. Bolt-on platforms are accessories; pontoons have a separate 28-ft limit. Installed power cannot exceed the capacity plate. Wake-enhancer use and wakesurfing remain prohibited.

The document hash, reviewed sections/date and verification scope are recorded in `lib/lake-verification.ts`. This supersedes the earlier 2024 under-21 reference used in the initial build. Advertised rounded lengths, molded platforms and association registration still require confirmation. Source listings do not establish lake approval.

## Refresh and review

For another refresh from Cursor or a terminal in this folder:

```bash
npm run refresh -- --cache-hours=1
```

Inspect the run report and Source health. A successful pipeline backs up, collects, validates and activates a local snapshot. Partial/failed results preserve the prior website snapshot unless the operator explicitly reviews and permits an accepted partial export. Exporting separately must preserve the original run’s partial status and observation dates.

Before building a reviewed snapshot, prepare and approve its exact release hash using the procedure in [OPERATIONS.md](OPERATIONS.md), then run `npm run build` and `npm start`. The standalone website serves the rebuilt snapshot; an already running backend should be restarted only when its code changes. The source collection command does not commit or publish.

No recurring worker, service or notification destination was enabled by this refresh. `WORKER_INTERVAL_MINUTES=1440` is daily and `10080` is weekly while the worker/machine runs; the existing default remains 30 minutes. `WORKER_AUTO_EXPORT=true` enables local snapshot export, with build/deployment still separate. Raw captures and private workspace data remain local. Source photos remain hosted by their source sites; map/city data use [OpenStreetMap attribution](https://www.openstreetmap.org/copyright).
