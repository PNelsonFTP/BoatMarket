# Live inventory — December 8, 2026

The refresh retained **3,101 real ads: 1,431 active, 22 sold and 1,648 stale**, with **98 newly indexed ads**, **39 price changes (31 decreases)** and **40 status changes** compared with the preceding November 30 inventory. Status transitions: active → stale: 39; active → sold: 1. Age-based staleness is not evidence of a sale. **1,265 ads were observed during this session; 1,836 retain earlier observation dates.** Counts describe advertisements, not independently verified available boats; newly indexed ads can be reposts or cross-listings.

The reviewed snapshot is live on the [public website](https://pnelsonftp.github.io/BoatMarket/). Deployment succeeded and public hash/catalog/build verification completed at **2026-12-08T21:13:57.639Z**. Desktop/mobile website checks are recorded in [VALIDATION.md](VALIDATION.md).

Verified backups protect the earlier data and every collection pass. The snapshot preserves the original partial outcome and capture dates. Lake Holiday search presets, source access policies, duplicate-review decisions, application source, dependency versions and all three approved source SBOM hashes are unchanged. The existing compact catalog omits only top-level null values restored by schema defaults, preserving zero values, nested evidence, canonical snapshots and historical catalog verification. The unchanged 8 MiB publication limit and the 25% growth benchmark are checked separately before publication; search partitioning remains future work. The site includes the October 21 engineering improvements, including the smaller search catalog, on-demand evidence, import fixes and grouping-basis counts.

## Current inventory

1,271 active ads have a price; 915 active ads have source coordinates within 150 straight-line miles of Lake Holiday. 55 active ads have unknown coordinates. The 52 fictional samples remain separate and excluded from publication.

| Source | Retained ads | Observed this session | Active ads | Active within 150 mi |
|---|---:|---:|---:|---:|
| Bass Boat Central | 72 | 55 | 56 | 14 |
| Bedford Sales & Outdoors | 34 | 28 | 30 | 30 |
| Craigslist | 1968 | 510 | 638 | 542 |
| Fox Lake Harbor | 68 | 52 | 52 | 52 |
| Gordy’s Marine | 35 | 0 | 0 | 0 |
| Huber’s Marine | 35 | 0 | 0 | 0 |
| Lake County Watersports | 33 | 26 | 26 | 26 |
| Miller’s Sport Center | 28 | 20 | 18 | 18 |
| OnlyInboards | 713 | 478 | 527 | 149 |
| Quest Watersports | 8 | 7 | 7 | 7 |
| Starved Rock Marina | 32 | 30 | 17 | 17 |
| Ted’s Boatarama | 75 | 59 | 60 | 60 |
| **Total** | **3101** | **1265** | **1431** | **915** |

Ads absent from this session retain their original dates. The unchanged 14-day threshold marks older active records stale. A fresh summary does not establish that every detail field was reverified.

## Lake Holiday searches

Home remains **41.6180404, -88.6682705**. Factory presets are unchanged, including the fishing preset's 200+ hp minimum. Presets overlap; do not add their counts together.

| Quick search | Matching ads | Grouped research records |
|---|---:|---:|
| Lake Holiday · nearby picks | 72 | 72 |
| Fishing · 200+ hp · nearby | 20 | 20 |
| MasterCraft & peers · up to 21 ft | 43 | 43 |
| Wider search · within 250 mi | 100 | 100 |
| Include unknown lengths · verify first | 88 | 88 |
| All nearby ads · no lake screen | 915 | 915 |

Distances are straight-line estimates, not driving times. No routing or public geocoding provider was enabled. There are 6 multi-ad groups containing 15 ads and 3092 research records in the full pool. Existing duplicate decisions were preserved; unresolved cross-listings can remain.

## Full-scan evidence

Reviewable session **7e5778ac-2b51-49aa-9fe1-27616d8d417b** ran **2026-12-08T18:31:04.305Z–2026-12-08T19:19:41.262Z**, with 2 bounded collection passes followed by explicit reviewed finalization. Outcome: **partial**; **10/12** inventory outcomes accepted and **9/12** source scopes complete. Accepted-inventory sources cover **274/294** eligible details, with **20** remaining in that scope. **0 successful detail attempts from unaccepted inventories are counted separately** and do not increase accepted-scope completeness. Across all source attempts, **20** detail requests failed; the attempts remain explicitly documented below and in the original reports. Failed details within accepted inventories remain unresolved in that scope; detail attempts from unaccepted inventories are tracked separately. All component reports and original capture times are retained; cached observations are not relabeled fresh.

Collection-attempt totals: **347 fresh fetches**, **12 cache hits**, **85 successful inventory-page operations**, and **274 successful detail-page operations**. Repeated operations across passes are not additional distinct ads or pages. Session reports separately reconcile unique URL/capture observations. The supported one-hour cache policy is used throughout; previous multi-day captures were refreshed, while any same-session reuse preserves its original timestamp. Permanent source limits and quality thresholds were not changed.

| Source | Outcome | Parsed ads (including incomplete inventory) | Newly indexed | Accepted-scope details succeeded / eligible |
|---|---|---:|---:|---:|
| Craigslist | complete | 510 | 64 | 61/61 |
| Bedford Sales & Outdoors | complete | 28 | 5 | 28/28 |
| OnlyInboards | complete | 478 | 22 | 164/164 |
| Miller’s Sport Center | inventory accepted / detail gap | 20 | 3 | 0/20 |
| Huber’s Marine | partial / restricted | 0 | 0 | 0/0 |
| Fox Lake Harbor | complete | 52 | 0 | 11/11 |
| Lake County Watersports | complete | 26 | 3 | 7/7 |
| Ted’s Boatarama | complete | 59 | 0 | 3/3 |
| Gordy’s Marine | partial / restricted | 0 | 0 | 0/0 |
| Bass Boat Central | complete | 55 | 1 | 0/0 |
| Starved Rock Marina | complete | 30 | 0 | 0/0 |
| Quest Watersports | complete | 7 | 0 | 0/0 |

Remaining coverage gaps:

- **Miller’s Sport Center:** inventory accepted; 20 unresolved accepted-inventory details, plus 0 failed and 0 successful detail attempts from unaccepted inventories. Recorded reasons: challenge. Request failures: detail: Source returned an access challenge; use manual import (20 requests) ([example source URL](https://www.millerssport.com/in-stock-inventory-c-62.html?invid=2007)). Accepted inventory summaries retain their actual capture times. Inventory acceptance does not establish fresh detail evidence; failed, challenged or retained detail fields keep their original evidence dates. Full request evidence remains in the retained session reports.
- **Huber’s Marine:** inventory rejected; 0 unresolved accepted-inventory details, plus 0 failed and 0 successful detail attempts from unaccepted inventories. Recorded reasons: access-denied, quality. Request failures: inventory: Source returned HTTP 403 ([source URL](https://www.hubersmarine.com/search/inventory/availability/In%20Stock)). No ads from this source were observed this session; retained ads and detail fields keep their original dates. Full request evidence remains in the retained session reports.
- **Gordy’s Marine:** inventory rejected; 0 unresolved accepted-inventory details, plus 0 failed and 0 successful detail attempts from unaccepted inventories. Recorded reasons: other, quality. Request failures: inventory: Cross-origin redirect: configure the final source URL directly ([source URL](https://www.gordysboats.com/wisconsin-all-boat-inventory/)). No ads from this source were observed this session; retained ads and detail fields keep their original dates. Full request evidence remains in the retained session reports.

Blocked or challenged endpoints are not retried as transient failures. Their prior ads remain available with the proper age/status. This refresh covers the twelve enabled sources; it is not an exhaustive new-source discovery search. [SOURCE_COVERAGE.md](SOURCE_COVERAGE.md) records these gaps and older disabled-source research separately.

## Reviewed publication

Snapshot generated **2026-12-08T19:19:44.007Z**, 31,992,762 formatted bytes, SHA-256 **ea44ea2da261020e77ad81bbcfeccbf56eb35a8040b6d9a111158cd5a4521571**. Observation range: 2026-09-08T01:17:51.923Z–2026-12-08T19:12:41.331Z. Exact release review: **1a6c1143713808676d7c7d08f998b059e9cfc950068872cda472607a1658e20c**. Application source fingerprint: **8fbb7611cb5b647d1eefda29714f7e242b146e1996cd958fb674b88fad688b48**. The initial catalog is 6,880,781 bytes at **8616d418bc7e610d9a92c12d090540958ffc248ddd510e06b5cf8267441bc135**; canonical and evidence files remain verified immutable objects.

Release review found **0 blocking issues**. Partial coverage, older ads and 153 possible source-published contact ads were reviewed explicitly. Private workspace records, credentials, raw payloads, samples, manual location/review evidence and private routes are excluded. Dependency versions and source SBOM artifacts remain unchanged; the latest advisory audit retains its October 21 date, with no new vulnerability-scan claim.

Private reports, backups, contact review, comparisons, browser checks and public provenance are retained under ignored **data/refresh-2026-12-08/** and **data/refresh-runs/sessions/7e5778ac-2b51-49aa-9fe1-27616d8d417b.json**. No recurring worker, OS service or notification destination was enabled.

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
