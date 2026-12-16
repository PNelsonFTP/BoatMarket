# Live inventory — December 16, 2026

The December 16 full scan observed **1,154 ads**. The catalog retains **3,224 ads** with **1,372 active**, 22 sold and 1,830 stale. Compared with December 11, 100 ad IDs were added and 8 posted prices fell.

**Partial coverage.** Eight of twelve inventories passed review. Seven sources completed all planned checks. The collector verified 258 of 278 eligible details, including 172 OnlyInboards pages across two passes. Miller’s retained 20 summaries after two challenges and paused the other 18 detail requests. Huber’s Marine, Fox Lake Harbor, Lake County Watersports and Ted’s Boatarama returned HTTP 403. Their prior ads retain their original dates.

Gordy’s canonical inventory contributed 54 newly indexed ads. Of these, 24 were grouped with older Gordy’s listings by matching hull identifiers. Further overlap is possible. Counts of new ads can include relistings. Of the 1,372 active ads, 1,138 were seen during this scan and 234 retain older observations. A fresh summary does not refresh every previously captured detail.

## Current inventory

1,214 active ads have a price. 865 are mapped within 150 straight-line miles of Lake Holiday, IL. 55 active ads lack coordinates. The catalog excludes 52 sample boats and private workspace information.

| Source | Observed | New IDs | Total | Active | Active within 150 mi |
|---|---:|---:|---:|---:|---:|
| Bass Boat Central | 54 | 0 | 72 | 55 | 14 |
| Bedford Sales & Outdoors | 28 | 0 | 34 | 28 | 28 |
| Craigslist | 478 | 34 | 2021 | 563 | 471 |
| Fox Lake Harbor | 0 | 0 | 68 | 52 | 52 |
| Gordy’s Marine | 54 | 54 | 89 | 54 | 54 |
| Huber’s Marine | 0 | 0 | 35 | 0 | 0 |
| Lake County Watersports | 0 | 0 | 33 | 26 | 26 |
| Miller’s Sport Center | 20 | 0 | 28 | 17 | 17 |
| OnlyInboards | 483 | 12 | 729 | 494 | 120 |
| Quest Watersports | 7 | 0 | 8 | 7 | 7 |
| Starved Rock Marina | 30 | 0 | 32 | 17 | 17 |
| Ted’s Boatarama | 0 | 0 | 75 | 59 | 59 |

There are 30 multi-ad groups covering 63 ads and 3,191 grouped research records overall. All eight price changes were decreases. These include a trailer and a kayak in the broader inventory. The 115 status changes were active ads becoming stale. The stale threshold is 14 days.

## Lake Holiday searches

Both columns below use the December 12 search engine so the comparison isolates inventory changes. The December 11 website used older filters. Counts are grouped results. Additions and removals reflect changes in the matching representative ad IDs. Searches overlap.

| Search | Dec 11 | Dec 16 | Entered | Left |
|---|---:|---:|---:|---:|
| Lake Holiday · nearby picks | 76 | 75 | 7 | 8 |
| Fishing · 200+ hp · nearby | 27 | 26 | 2 | 3 |
| MasterCraft & peers · up to 21 ft | 43 | 44 | 5 | 4 |
| Wider search · within 250 mi | 104 | 100 | 8 | 12 |
| Include unknown lengths · verify first | 95 | 93 | 7 | 9 |
| All nearby ads · no lake screen | 872 | 865 | 85 | 92 |
| Fishing · within budget | 9 | 11 | 2 | 0 |
| Fishing · verify details | 58 | 54 | 1 | 5 |
| Fishing · over $85k | 4 | 4 | 0 | 0 |
| MasterCraft & peers · within budget | 3 | 5 | 2 | 0 |
| MasterCraft & peers · verify details | 18 | 13 | 0 | 5 |
| MasterCraft & peers · over $85k | 23 | 27 | 5 | 1 |

The buyer profile separates within-budget matches, leads needing verification and ads over $85,000. The ski path covers MasterCraft and peers. Verify prices, actual lengths, horsepower and availability. Distances use straight lines. See [the search and collection report](IMPLEMENTATION_2026-12-12.md).

## Full-scan evidence

Session `86a0e24b-c36f-4eac-9b8d-1faaa1ecbc6f` started at 2026-12-16T13:48:12.788Z and finalized at 2026-12-16T14:13:53.629Z. Full mode used a one-hour cache. The collector made 321 successful fresh fetches and 12 cache reads. Original observation times were preserved. No eligible continuation remained.

| Source | Outcome | Details checked / eligible |
|---|---|---:|
| Craigslist | Complete | 58 / 58 |
| Bedford Sales & Outdoors | Complete | 28 / 28 |
| OnlyInboards | Complete | 172 / 172 |
| Miller’s Sport Center | Detail pause | 0 / 20 |
| Huber’s Marine | Access denied | 0 / 0 |
| Fox Lake Harbor | Access denied | 0 / 0 |
| Lake County Watersports | Access denied | 0 / 0 |
| Ted’s Boatarama | Access denied | 0 / 0 |
| Gordy’s Marine | Complete | 0 / 0 |
| Bass Boat Central | Complete | 0 / 0 |
| Starved Rock Marina | Complete | 0 / 0 |
| Quest Watersports | Complete | 0 / 0 |

The Craigslist collector held 45 unresolved cards for private review and excluded 24. A denied source provides no new evidence about stock. Disabled sources remain outside the scope of this scan.

## Reviewed publication

Snapshot generated 2026-12-16T14:13:56.231Z with SHA-256 `90a8212a52cadd952b729a00d5a9a866551992ef1b08cc485b8d55f43bccff3d`. Review `7b8198cf912f17fa21977ab0d7532d9057c8a1055a570847685ac7fea70497f5` found no blocking issues. The partial run, older observations and 154 possible source-published contact flags were reviewed. Both collection backups passed integrity and hash checks.

See [validation evidence](VALIDATION.md) and the [public site](https://pnelsonftp.github.io/BoatMarket/). Private receipts remain under `data/refresh-2026-12-16/`. The activation uses the verified v2 catalog and additional gallery and provenance files.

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
