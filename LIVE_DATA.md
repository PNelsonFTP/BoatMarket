# Live inventory — December 28, 2026

The December 28 scan observed **1,041 ads**. The catalog contains **3,291 ads** with **1,206 active**, 23 sold and 2,062 stale. Compared with December 23, the collectors indexed **13 new ad IDs** and recorded **10 price decreases**.

**Partial coverage.** Seven of 12 inventories passed review. Six sources completed all planned checks. The collector verified 247 of 269 eligible detail pages. Miller’s Sport Center supplied 22 summaries. After two challenges the collector paused the remaining 20 detail requests. Gordy’s fell below the 95% location requirement with branch locations for 56 of 59 ads (94.92%). The 56 earlier ads matched the captured inventory on price, status, dimensions and core identity fields. Three new Cobalts lacked branch locations and were 24–35 ft long. The batch was withheld. Huber’s Marine, Fox Lake Harbor, Lake County Watersports and Ted’s Boatarama returned HTTP 403. Earlier observations retain their original dates.

Of the active ads, 1,024 were seen during this scan and 182 retain earlier observation dates. A fresh summary may include older detail fields. The number of new ads includes potential reposts and cross-listings.

## Current inventory

1,206 ads are marked active. Of those, 1,057 have a price, 709 are mapped within 150 straight-line miles of Lake Holiday, IL, and 59 lack coordinates. The catalog excludes 52 sample boats and private workspace data.

| Source | Observed | New IDs | Total | Active | Active within 150 mi |
|---|---:|---:|---:|---:|---:|
| Bass Boat Central | 51 | 0 | 72 | 54 | 13 |
| Bedford Sales & Outdoors | 28 | 0 | 34 | 28 | 28 |
| Craigslist | 417 | 13 | 2073 | 531 | 448 |
| Fox Lake Harbor | 0 | 0 | 68 | 0 | 0 |
| Gordy’s Marine | 0 | 0 | 92 | 57 | 57 |
| Huber’s Marine | 0 | 0 | 35 | 0 | 0 |
| Lake County Watersports | 0 | 0 | 33 | 0 | 0 |
| Miller’s Sport Center | 22 | 0 | 30 | 18 | 18 |
| OnlyInboards | 486 | 0 | 739 | 494 | 121 |
| Quest Watersports | 7 | 0 | 8 | 7 | 7 |
| Starved Rock Marina | 30 | 0 | 32 | 17 | 17 |
| Ted’s Boatarama | 0 | 0 | 75 | 0 | 0 |

The full catalog has 30 multi-ad groups covering 63 ads and 3,258 grouped records overall. 10 price fields changed. Status transitions were 187 active → stale, 1 stale → active. Of the 187 ads that aged past the 14-day threshold, 137 came from three blocked dealers. Stale status means the ad needs a fresh observation. It does not confirm a sale.

## Lake Holiday searches

Counts reflect grouped results under the same search rules on both dates. Entered and left refer to matching representative ad IDs. Searches overlap.

| Search | Dec 23 | Dec 28 | Entered | Left |
|---|---:|---:|---:|---:|
| Lake Holiday · nearby picks | 75 | 69 | 0 | 6 |
| Fishing · 200+ hp · nearby | 26 | 22 | 0 | 4 |
| MasterCraft & peers · up to 21 ft | 44 | 43 | 0 | 1 |
| Wider search · within 250 mi | 100 | 94 | 0 | 6 |
| Include unknown lengths · verify first | 94 | 87 | 0 | 7 |
| All nearby ads · no lake screen | 871 | 709 | 12 | 174 |
| Fishing · within budget | 10 | 8 | 0 | 2 |
| Fishing · verify details | 53 | 46 | 0 | 7 |
| Fishing · over $85k | 4 | 2 | 0 | 2 |
| MasterCraft & peers · within budget | 5 | 5 | 0 | 0 |
| MasterCraft & peers · verify details | 13 | 12 | 0 | 1 |
| MasterCraft & peers · over $85k | 27 | 27 | 0 | 0 |

The scan observed 61 of 69 nearby picks, 8 of 8 within-budget fishing matches and 5 of 5 within-budget ski matches.

The two fishing matches that aged out were the 2024 Nitro Z20 Pro and 2027 Lund 1875 Impact XS Sport at Fox Lake Harbor.

The buyer profile separates within-budget matches, leads needing verification and ads over $85,000. Verify prices, actual lengths, horsepower, towing suitability and availability with the seller. See [the search and collection report](IMPLEMENTATION_2026-12-12.md).

## Full-scan evidence

Session `72bc8ffc-530f-4e2c-a3b9-55a1c414c4ef` ran from 2026-12-28T17:19:13.325Z to 2026-12-28T17:43:49.682Z. Full mode used a one-hour cache. The collector made 309 successful fresh fetches and 12 cache reads across two passes. No eligible continuation remained.

| Source | Outcome | Details checked / eligible |
|---|---|---:|
| Craigslist | Complete | 48 / 48 |
| Bedford Sales & Outdoors | Complete | 28 / 28 |
| OnlyInboards | Complete | 171 / 171 |
| Miller’s Sport Center | Detail pause | 0 / 22 |
| Huber’s Marine | Access denied | — |
| Fox Lake Harbor | Access denied | — |
| Lake County Watersports | Access denied | — |
| Ted’s Boatarama | Access denied | — |
| Gordy’s Marine | Location coverage below threshold | — |
| Bass Boat Central | Complete | 0 / 0 |
| Starved Rock Marina | Complete | 0 / 0 |
| Quest Watersports | Complete | 0 / 0 |

Craigslist accepted 417 cards, excluded 17 and held 54 for private review. The queue includes 45 unmatched titles, 8 ambiguous cards and 1 price mismatches. Disabled sources remain outside the scope of this scan.

## Reviewed publication

Snapshot generated 2026-12-28T17:43:52.291Z with SHA-256 `828475f3c8b711260f4ba0505474de3a545310338c7237893fcefbc138215ffd`. Review `159f63c29deab6b229124168a84d4bf2ace2db095050779d359537a0c1085254` found no blocking issues. The partial run, older observations and 156 possible source-published contact flags were reviewed.

See [validation evidence](VALIDATION.md) and the [public site](https://pnelsonftp.github.io/BoatMarket/). Private receipts remain under `data/refresh-2026-12-28/`. The activation uses the verified v2 catalog and additional gallery and provenance files.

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
