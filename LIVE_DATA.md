# Live inventory — November 30, 2026

The refresh retained **3,003 real ads: 1,373 active, 21 sold and 1,609 stale**, with **28 newly indexed ads**, **6 price changes (6 decreases)** and **154 status changes** compared with the preceding November 26 inventory. Status transitions: active → stale: 154. Age-based staleness is not evidence of a sale. **1,270 ads were observed during this session; 1,733 retain earlier observation dates.** Counts describe advertisements, not independently verified available boats; newly indexed ads can be reposts or cross-listings.

The reviewed snapshot is live on the [public website](https://pnelsonftp.github.io/BoatMarket/). Deployment succeeded and public hash/catalog/build verification completed at **2026-11-30T21:06:03.751Z**. Desktop/mobile website checks are recorded in [VALIDATION.md](VALIDATION.md).

Verified backups protect the earlier data and every collection pass. The snapshot preserves the original partial outcome and capture dates. Lake Holiday search presets, source access policies, duplicate-review decisions, application source, dependency versions and all three approved source SBOM hashes are unchanged. The existing compact catalog omits only top-level null values restored by schema defaults, preserving zero values, nested evidence, canonical snapshots and historical catalog verification. The unchanged 8 MiB publication limit and the 25% growth benchmark are checked separately before publication; search partitioning remains future work. The site includes the October 21 engineering improvements, including the smaller search catalog, on-demand evidence, import fixes and grouping-basis counts.

## Current inventory

1,220 active ads have a price; 877 active ads have source coordinates within 150 straight-line miles of Lake Holiday. 55 active ads have unknown coordinates. The 52 fictional samples remain separate and excluded from publication.

| Source | Retained ads | Observed this session | Active ads | Active within 150 mi |
|---|---:|---:|---:|---:|
| Bass Boat Central | 71 | 54 | 55 | 13 |
| Bedford Sales & Outdoors | 29 | 25 | 25 | 25 |
| Craigslist | 1904 | 512 | 601 | 519 |
| Fox Lake Harbor | 68 | 52 | 52 | 52 |
| Gordy’s Marine | 35 | 0 | 0 | 0 |
| Huber’s Marine | 35 | 0 | 0 | 0 |
| Lake County Watersports | 30 | 23 | 23 | 23 |
| Miller’s Sport Center | 25 | 24 | 16 | 16 |
| OnlyInboards | 691 | 502 | 517 | 145 |
| Quest Watersports | 8 | 7 | 7 | 7 |
| Starved Rock Marina | 32 | 30 | 17 | 17 |
| Ted’s Boatarama | 75 | 41 | 60 | 60 |
| **Total** | **3003** | **1270** | **1373** | **877** |

Ads absent from this session retain their original dates. The unchanged 14-day threshold marks older active records stale. A fresh summary does not establish that every detail field was reverified.

## Lake Holiday searches

Home remains **41.6180404, -88.6682705**. Factory presets are unchanged, including the fishing preset's 200+ hp minimum. Presets overlap; do not add their counts together.

| Quick search | Matching ads | Grouped research records |
|---|---:|---:|
| Lake Holiday · nearby picks | 66 | 66 |
| Fishing · 200+ hp · nearby | 16 | 16 |
| MasterCraft & peers · up to 21 ft | 41 | 41 |
| Wider search · within 250 mi | 95 | 95 |
| Include unknown lengths · verify first | 81 | 81 |
| All nearby ads · no lake screen | 877 | 877 |

Distances are straight-line estimates, not driving times. No routing or public geocoding provider was enabled. There are 6 multi-ad groups containing 15 ads and 2994 research records in the full pool. Existing duplicate decisions were preserved; unresolved cross-listings can remain.

## Full-scan evidence

Reviewable session **1dd99e44-6d6a-481c-90cb-aabc0d2fcccc** ran **2026-11-30T20:12:03.223Z–2026-11-30T20:58:00.705Z**, with 3 bounded collection passes followed by explicit reviewed finalization. Outcome: **partial**; **9/12** inventory outcomes accepted and **8/12** source scopes complete. Accepted-inventory sources cover **295/296** eligible details, with **1** remaining in that scope. **2 successful detail attempts from unaccepted inventories are counted separately** and do not increase accepted-scope completeness. Across all source attempts, **2** detail requests failed; attempts from incomplete inventories remain explicitly documented below and in the original reports. All component reports and original capture times are retained; cached observations are not relabeled fresh.

Collection-attempt totals: **370 fresh fetches**, **26 cache hits**, **99 successful inventory-page operations**, and **297 successful detail-page operations**. Repeated operations across passes are not additional distinct ads or pages. Session reports separately reconcile unique URL/capture observations. The supported one-hour cache policy is used throughout; previous multi-day captures were refreshed, while any same-session reuse preserves its original timestamp. Permanent source limits and quality thresholds were not changed.

| Source | Outcome | Parsed ads (including incomplete inventory) | Newly indexed | Accepted-scope details succeeded / eligible |
|---|---|---:|---:|---:|
| Craigslist | complete | 512 | 27 | 63/63 |
| Bedford Sales & Outdoors | complete | 25 | 0 | 25/25 |
| OnlyInboards | complete | 502 | 1 | 166/166 |
| Miller’s Sport Center | complete | 24 | 0 | 24/24 |
| Huber’s Marine | partial / restricted | 0 | 0 | 0/0 |
| Fox Lake Harbor | complete | 52 | 0 | 11/11 |
| Lake County Watersports | inventory accepted / detail gap | 23 | 0 | 6/7 |
| Ted’s Boatarama | partial / restricted | 41 | 0 | 0/0 |
| Gordy’s Marine | partial / restricted | 0 | 0 | 0/0 |
| Bass Boat Central | complete | 54 | 0 | 0/0 |
| Starved Rock Marina | complete | 30 | 0 | 0/0 |
| Quest Watersports | complete | 7 | 0 | 0/0 |

Remaining coverage gaps:

- **Huber’s Marine:** inventory rejected; 0 unresolved accepted-inventory details, plus 0 failed and 0 successful detail attempts from unaccepted inventories. Recorded reasons: access-denied, quality. Request failures: inventory: Source returned HTTP 403 ([source URL](https://www.hubersmarine.com/search/inventory/availability/In%20Stock)). No ads from this source were observed this session; retained ads and detail fields keep their original dates.
- **Lake County Watersports:** inventory accepted; 1 unresolved accepted-inventory details, plus 0 failed and 0 successful detail attempts from unaccepted inventories. Recorded reasons: access-denied. Request failures: detail: Source returned HTTP 403 ([source URL](https://www.lakecountywatersports.com/NEW-Inventory-2026-Alumacraft-Boat-V-16-Tiller-Lake-County-Watersports-18229730?ref=list)). Captured summaries retain their actual capture times; unobserved ads and retained detail fields keep their original dates. A partial summary capture does not establish complete inventory or fresh detail evidence.
- **Ted’s Boatarama:** inventory incomplete; 0 unresolved accepted-inventory details, plus 0 failed and 2 successful detail attempts from unaccepted inventories. Recorded reasons: access-denied. Request failures: inventory: Source returned HTTP 403 ([source URL](https://www.tedsboatarama.com/default.asp?page=inventory&sef=&pg=2)). Captured summaries retain their actual capture times; unobserved ads and retained detail fields keep their original dates. A partial summary capture does not establish complete inventory or fresh detail evidence.
- **Gordy’s Marine:** inventory rejected; 0 unresolved accepted-inventory details, plus 0 failed and 0 successful detail attempts from unaccepted inventories. Recorded reasons: other, quality. Request failures: inventory: Cross-origin redirect: configure the final source URL directly ([source URL](https://www.gordysboats.com/wisconsin-all-boat-inventory/)). No ads from this source were observed this session; retained ads and detail fields keep their original dates.

Blocked or challenged endpoints are not retried as transient failures. Their prior ads remain available with the proper age/status. This refresh covers the twelve enabled sources; it is not an exhaustive new-source discovery search. [SOURCE_COVERAGE.md](SOURCE_COVERAGE.md) records these gaps and older disabled-source research separately.

## Reviewed publication

Snapshot generated **2026-11-30T20:58:03.242Z**, 30,785,255 formatted bytes, SHA-256 **993088d0f59a20c47d9f74e7bbbb926fb40eed386ad3094871c9ab78e3236def**. Observation range: 2026-09-08T01:17:51.923Z–2026-11-30T20:57:40.580Z. Exact release review: **38fbcf96f13fbc553d8c26260fa2abea32f2411a9ac23f25ddb3085b481d36a6**. Application source fingerprint: **8fbb7611cb5b647d1eefda29714f7e242b146e1996cd958fb674b88fad688b48**. The initial catalog is 6,673,157 bytes at **7aa96787d2cc567218e1a1cc66902e0440ba8705bdb7b2338bb3e048c5ce14da**; canonical and evidence files remain verified immutable objects.

Release review found **0 blocking issues**. Partial coverage, older ads and 152 possible source-published contact ads were reviewed explicitly. Private workspace records, credentials, raw payloads, samples, manual location/review evidence and private routes are excluded. Dependency versions and source SBOM artifacts remain unchanged; the latest advisory audit retains its October 21 date, with no new vulnerability-scan claim.

Private reports, backups, contact review, comparisons, browser checks and public provenance are retained under ignored **data/refresh-2026-11-30/** and **data/refresh-runs/sessions/1dd99e44-6d6a-481c-90cb-aabc0d2fcccc.json**. No recurring worker, OS service or notification destination was enabled.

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
