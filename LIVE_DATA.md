# Live inventory — December 11, 2026

**December 12 software check.** The canonical observations and December 11 deployment below are unchanged. [The new search implementation](IMPLEMENTATION_2026-12-12.md) finds 76 nearby picks and 27 nearby fishing ads at 200+ hp on these same records. Dealer previews and the offline replay did not add observations to the inventory.

The December 11 scan observed **1,242 ads** and retained 1,882 with earlier dates. Of **3,124 ads**, **1,387 are active**, 22 are marked sold and 1,715 are stale. Since December 8, Craigslist added 19 ads and OnlyInboards added four. Four prices fell. All 67 status changes were active ads reaching the 14-day stale threshold. Ads can include reposts and cross-listings.

The reviewed snapshot is live on the [public website](https://pnelsonftp.github.io/BoatMarket/). Deployment succeeded and public hash/catalog/build verification completed at **2026-12-12T01:16:27.446Z**. Desktop/mobile website checks are recorded in [VALIDATION.md](VALIDATION.md).

Verified backups protect the earlier data and every collection pass. The snapshot preserves the original partial outcome and capture dates. Lake Holiday search presets, source access policies, duplicate-review decisions, application source, dependency versions and all three approved source SBOM hashes are unchanged. The existing compact catalog omits only top-level null values restored by schema defaults, preserving zero values, nested evidence, canonical snapshots and historical catalog verification. The unchanged 8 MiB publication limit and the 25% growth benchmark are checked separately before publication; search partitioning remains future work. The site includes the October 21 engineering improvements, including the smaller search catalog, on-demand evidence, import fixes and grouping-basis counts.

## Current inventory

1,227 active ads have a price; 872 active ads have source coordinates within 150 straight-line miles of Lake Holiday. 54 active ads have unknown coordinates. The 52 fictional samples remain separate and excluded from publication.

| Source | Retained ads | Observed this session | Active ads | Active within 150 mi |
|---|---:|---:|---:|---:|
| Bass Boat Central | 72 | 54 | 55 | 14 |
| Bedford Sales & Outdoors | 34 | 28 | 30 | 30 |
| Craigslist | 1987 | 490 | 595 | 500 |
| Fox Lake Harbor | 68 | 52 | 52 | 52 |
| Gordy’s Marine | 35 | 0 | 0 | 0 |
| Huber’s Marine | 35 | 0 | 0 | 0 |
| Lake County Watersports | 33 | 26 | 26 | 26 |
| Miller’s Sport Center | 28 | 20 | 18 | 18 |
| OnlyInboards | 717 | 476 | 528 | 149 |
| Quest Watersports | 8 | 7 | 7 | 7 |
| Starved Rock Marina | 32 | 30 | 17 | 17 |
| Ted’s Boatarama | 75 | 59 | 59 | 59 |
| **Total** | **3124** | **1242** | **1387** | **872** |

Ads absent from this session retain their original dates. The unchanged 14-day threshold marks older active records stale. A fresh summary does not establish that every detail field was reverified.

## Lake Holiday searches

Home remains **41.6180404, -88.6682705**. Factory presets are unchanged, including the fishing preset's 200+ hp minimum. Presets overlap; do not add their counts together.

| Quick search | Matching ads | Grouped research records |
|---|---:|---:|
| Lake Holiday · nearby picks | 71 | 71 |
| Fishing · 200+ hp · nearby | 19 | 19 |
| MasterCraft & peers · up to 21 ft | 43 | 43 |
| Wider search · within 250 mi | 100 | 100 |
| Include unknown lengths · verify first | 87 | 87 |
| All nearby ads · no lake screen | 872 | 872 |

Distances are straight-line estimates, not driving times. No routing or public geocoding provider was enabled. There are 6 multi-ad groups containing 15 ads and 3115 research records in the full pool. Existing duplicate decisions were preserved; unresolved cross-listings can remain.

## Full-scan evidence

Session `d8d5bce6-8b99-4eae-953a-88109cdd318d` ran from 2026-12-11T21:49:01.077Z to 2026-12-11T22:30:41.128Z. The reviewed outcome was **partial**. Ten of 12 inventories passed review. Nine sources completed all planned checks. Of 290 eligible details, 270 succeeded, including all 163 on OnlyInboards across two passes. Miller’s supplied 20 summaries and challenged all 20 detail requests. Huber’s returned HTTP 403 and Gordy’s redirected to a different origin. The collector preserved older evidence dates and exhausted eligible retries.

The collector made **343 fresh fetches** and reused 12 inventory pages captured in this session. The 85 successful inventory operations include these repeat reads. The one-hour cache preserved original timestamps.

| Source | Outcome | Parsed ads (including incomplete inventory) | Newly indexed | Accepted-scope details succeeded / eligible |
|---|---|---:|---:|---:|
| Craigslist | complete | 490 | 19 | 58/58 |
| Bedford Sales & Outdoors | complete | 28 | 0 | 28/28 |
| OnlyInboards | complete | 476 | 4 | 163/163 |
| Miller’s Sport Center | inventory accepted / detail gap | 20 | 0 | 0/20 |
| Huber’s Marine | partial / restricted | 0 | 0 | 0/0 |
| Fox Lake Harbor | complete | 52 | 0 | 11/11 |
| Lake County Watersports | complete | 26 | 0 | 7/7 |
| Ted’s Boatarama | complete | 59 | 0 | 3/3 |
| Gordy’s Marine | partial / restricted | 0 | 0 | 0/0 |
| Bass Boat Central | complete | 54 | 0 | 0/0 |
| Starved Rock Marina | complete | 30 | 0 | 0/0 |
| Quest Watersports | complete | 7 | 0 | 0/0 |

### Remaining coverage gaps

- [Miller’s Sport Center](https://www.millerssport.com/in-stock-inventory-c-62.html?invid=2007) challenged the detail requests. The 20 updated summaries retain previous detail dates where applicable.
- [Huber’s Marine](https://www.hubersmarine.com/search/inventory/availability/In%20Stock) returned HTTP 403. Its 35 older ads remain inactive.
- [Gordy’s Marine](https://www.gordysboats.com/wisconsin-all-boat-inventory/) redirected to a different host. Its 35 older ads remain inactive.

The scan covered all 12 enabled sources. See [source coverage](SOURCE_COVERAGE.md) for disabled sources and earlier research.

## Reviewed publication

Snapshot generated **2026-12-11T22:30:43.559Z**, 32,956,974 formatted bytes, SHA-256 **533e5e77f68a2c63a97aa6172a60de0eb51e8f31b6575028d7b4f1a667adb080**. Observation range: 2026-09-08T01:17:51.923Z–2026-12-11T22:30:27.053Z. Exact release review: **e08de668c57a285e9d07e3dc428a47f78e9b60e27c5ad04027e51339795579cc**. Application source fingerprint: **8fbb7611cb5b647d1eefda29714f7e242b146e1996cd958fb674b88fad688b48**. The initial catalog is 6,928,024 bytes at **a87339afab4de743f15ee259feafaf4ef56a4dfb29c8108852136caefab0b4e7**; canonical and evidence files remain verified immutable objects.

Release review found **0 blocking issues**. Partial coverage, older ads and 154 possible source-published contact ads were reviewed explicitly. Private workspace records, credentials, raw payloads, samples, manual location/review evidence and private routes are excluded. Dependency versions and source SBOM artifacts remain unchanged; the latest advisory audit retains its October 21 date, with no new vulnerability-scan claim.

Private reports, backups, contact review, comparisons, browser checks and public provenance are retained under ignored **data/refresh-2026-12-11/** and **data/refresh-runs/sessions/d8d5bce6-8b99-4eae-953a-88109cdd318d.json**. No recurring worker, OS service or notification destination was enabled.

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
