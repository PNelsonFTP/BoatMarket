# Live inventory — December 31, 2026

The December 31 scan observed **1,026 ads**. The catalog contains **3,303 ads** with **1,132 active**, 23 sold and 2,148 stale. Compared with December 28, the collectors indexed **12 new ad IDs** and recorded **7 price decreases**.

**Partial coverage.** 7 of 12 inventories passed review. 6 sources completed all planned checks. The collector verified 244 of 266 eligible detail pages. Miller’s Sport Center supplied 22 summaries. After 2 challenges the collector paused the remaining 20 detail requests. Gordy’s fell below the 95% location requirement with 55 of 58 branch locations reported (94.83%). The 55 overlapping ads matched on price, status, length and identity. Three additional Cobalts lacked locations. The 25 ft Harris Grand Mariner was missing from this capture. All four exceed the 21 ft screen. The batch was withheld. Huber’s Marine, Fox Lake Harbor, Lake County Watersports and Ted’s Boatarama returned HTTP 403. Earlier observations retain their original dates.

Of the active ads, 1,009 were seen during this scan and 123 retain earlier observation dates. A fresh summary may include older detail fields. The number of new ads includes potential reposts and cross-listings.

## Current inventory

1,132 ads are marked active. Of those, 992 have a price, 655 are mapped within 150 straight-line miles of Lake Holiday, IL, and 61 lack coordinates. The catalog excludes 52 sample boats and private workspace data.

| Source | Observed | New IDs | Total | Active | Active within 150 mi |
|---|---:|---:|---:|---:|---:|
| Bass Boat Central | 52 | 1 | 73 | 55 | 13 |
| Bedford Sales & Outdoors | 28 | 0 | 34 | 28 | 28 |
| Craigslist | 401 | 10 | 2083 | 461 | 395 |
| Fox Lake Harbor | 0 | 0 | 68 | 0 | 0 |
| Gordy’s Marine | 0 | 0 | 92 | 56 | 56 |
| Huber’s Marine | 0 | 0 | 35 | 0 | 0 |
| Lake County Watersports | 0 | 0 | 33 | 0 | 0 |
| Miller’s Sport Center | 22 | 0 | 30 | 18 | 18 |
| OnlyInboards | 486 | 1 | 740 | 490 | 121 |
| Quest Watersports | 7 | 0 | 8 | 7 | 7 |
| Starved Rock Marina | 30 | 0 | 32 | 17 | 17 |
| Ted’s Boatarama | 0 | 0 | 75 | 0 | 0 |

The full catalog has 30 multi-ad groups covering 63 ads and 3,270 grouped records overall. 16 price fields changed. 86 ads moved from active to stale. Ads become stale after 14 days without a fresh observation. Availability then needs confirmation.

## Lake Holiday searches

Counts reflect grouped results under the same search rules on both dates. Entered and left refer to matching representative ad IDs. Searches overlap.

| Search | Dec 28 | Dec 31 | Entered | Left |
|---|---:|---:|---:|---:|
| Lake Holiday · nearby picks | 69 | 68 | 0 | 1 |
| Fishing · 200+ hp · nearby | 22 | 22 | 0 | 0 |
| MasterCraft & peers · up to 21 ft | 43 | 42 | 0 | 1 |
| Wider search · within 250 mi | 94 | 93 | 0 | 1 |
| Include unknown lengths · verify first | 87 | 86 | 0 | 1 |
| All nearby ads · no lake screen | 709 | 655 | 9 | 63 |
| Fishing · within budget | 8 | 8 | 0 | 0 |
| Fishing · verify details | 46 | 44 | 0 | 2 |
| Fishing · over $85k | 2 | 2 | 0 | 0 |
| MasterCraft & peers · within budget | 5 | 5 | 0 | 0 |
| MasterCraft & peers · verify details | 12 | 11 | 0 | 1 |
| MasterCraft & peers · over $85k | 27 | 27 | 0 | 0 |

The scan observed 60 of 68 nearby picks, 8 of 8 within-budget fishing matches and 4 of 5 within-budget ski matches.

The buyer profile separates within-budget matches, leads needing verification and ads over $85,000. Verify prices, actual lengths, horsepower, towing suitability and availability with the seller. See [the search and collection report](IMPLEMENTATION_2026-12-12.md).

## Full-scan evidence

Session `dcef63b0-ddcd-4160-84e2-269732a7a1aa` ran from 2026-12-31T21:36:07.441Z to 2026-12-31T22:00:50.101Z. Full mode used a one-hour cache. The collector made 307 successful fresh fetches and 12 cache reads across 2 passes. No eligible continuation remained.

| Source | Outcome | Details checked / eligible |
|---|---|---:|
| Craigslist | Complete | 46 / 46 |
| Bedford Sales & Outdoors | Complete | 28 / 28 |
| OnlyInboards | Complete | 170 / 170 |
| Miller’s Sport Center | Detail pause | 0 / 22 |
| Huber’s Marine | Access denied | — |
| Fox Lake Harbor | Access denied | — |
| Lake County Watersports | Access denied | — |
| Ted’s Boatarama | Access denied | — |
| Gordy’s Marine | Location coverage below threshold | — |
| Bass Boat Central | Complete | 0 / 0 |
| Starved Rock Marina | Complete | 0 / 0 |
| Quest Watersports | Complete | 0 / 0 |

Craigslist accepted 401 cards, excluded 15 and held 54 for private review. The queue includes 45 unmatched titles, 8 ambiguous cards and 1 price mismatch. Disabled sources remain outside the scope of this scan.

## Reviewed publication

Snapshot generated 2026-12-31T22:00:52.905Z with SHA-256 `8b455c7015159951dbd6542875fb7d99e41f5eb07138135294d6122769cd6ba7`. Review `8723a5994bfbdafb134e3937b7f5c4f5d2e1fd3cb0a007e1381f20cd70187467` found no blocking issues. The partial run, older observations and 157 possible source-published contact flags were reviewed.

See [validation evidence](VALIDATION.md) and the [public site](https://pnelsonftp.github.io/BoatMarket/). Private receipts remain under `data/refresh-2026-12-31/`. The activation uses the verified v2 catalog and additional gallery and provenance files.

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
