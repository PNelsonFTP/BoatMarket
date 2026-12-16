# BoatScout software bill of materials

**December 16 inventory refresh.** No dependency, application or source configuration changed relative to December 12. The [release manifest](public/release-manifest.json) binds the new inventory to the same lockfile and three previously validated CycloneDX artifacts. The [December 12 audit findings](#fresh-vulnerability-checks) remain open. This refresh did not run a new advisory audit.

**December 12 engineering update.** Regenerated all three CycloneDX 1.5 inventories, lock evidence and [audit receipts](sbom/audit-provenance.json). All three passed schema and reference checks. Package versions and the lockfile are unchanged. The [new review manifest](public/release-manifest.json) binds these files to the updated application. Earlier checkpoints below describe their own dates.

**December 11 inventory refresh.** Compared with December 8, the application fingerprint, lockfile and three reviewed CycloneDX file hashes are unchanged. The [release manifest](public/release-manifest.json) records the exact hashes. The advisory audit retains its October 21 date. [Hosted validation](https://github.com/PNelsonFTP/BoatMarket/actions/runs/48905727582) passed all four jobs by 2026-12-12T00:34:25Z, including Windows, Ubuntu and both container checks.

**December 8 inventory refresh:** application/source configuration, dependencies, lockfile and all three source CycloneDX artifacts are unchanged. Approved review `1a6c1143713808676d7c7d08f998b059e9cfc950068872cda472607a1658e20c` verifies their existing hashes and unchanged source fingerprint `8fbb7611cb5b647d1eefda29714f7e242b146e1996cd958fb674b88fad688b48`. No packages were updated, no migration was required and no source SBOM was regenerated. Existing generation metadata and the October 21 advisory-audit date retain their original scope. Typecheck, 319 tests plus one platform skip and current/growth catalog checks passed. Public source/SBOM/build provenance was verified after successful [Pages run 48141534271](https://github.com/PNelsonFTP/BoatMarket/actions/runs/48141534271). Both new container builds, runtime inventories and smoke probes passed in [validation run 48141513218](https://github.com/PNelsonFTP/BoatMarket/actions/runs/48141513218); its full Windows/Linux/container matrix passed all four jobs by **2026-12-08T19:36:12Z**. Fresh image evidence remains in that workflow’s artifacts; older committed image evidence remains historical.

**November 30 inventory refresh:** application/source configuration, dependency graph, lockfile and all three source CycloneDX artifacts are unchanged. Exact approved review `38fbcf96f13fbc553d8c26260fa2abea32f2411a9ac23f25ddb3085b481d36a6` verifies the existing lockfile/SBOM hashes and application fingerprint `8fbb7611cb5b647d1eefda29714f7e242b146e1996cd958fb674b88fad688b48`. No packages were updated, no migration was required, and no source SBOM was regenerated. Existing generation metadata and the October 21 advisory-audit date retain their original scope. Today’s typecheck, 319 tests plus one platform skip and current/growth catalog checks passed. Public source/SBOM/build provenance was verified after successful [Pages run 46512171960](https://github.com/PNelsonFTP/BoatMarket/actions/runs/46512171960). Both new container builds, runtime inventories and smoke probes succeeded in [validation run 46512153261](https://github.com/PNelsonFTP/BoatMarket/actions/runs/46512153261), whose full platform matrix passed all four jobs by **2026-11-30T21:11:28Z**, including Windows/Linux tests, builds, catalog budgets/equivalence and generated inventory schema checks. Fresh image evidence remains in that workflow’s artifacts; older committed image evidence remains historical.

**November 26 refresh and source-only catalog fix:** no dependency, lockfile or source CycloneDX artifact changed. Exact approved review `d8556255d6adc339940006eb667a372d530b23c836946fc05ab8625cb0435319` verifies all three existing SBOM hashes and lockfile hash. Application source changes only catalog serialization/legacy verification, with two regression tests; no new dependency or migration. Source SBOMs retain their original generation metadata and the advisory audit retains its October 21 date. Both new container builds, runtime inventories and smoke probes passed in [validation run 45842184570](https://github.com/PNelsonFTP/BoatMarket/actions/runs/45842184570). Fresh image records remain in that workflow’s artifacts; committed older image evidence retains its original scope.

Both new container builds, runtime inventories and smoke checks passed in [validation run 45186811731](https://github.com/PNelsonFTP/BoatMarket/actions/runs/45186811731). New image records remain in workflow artifacts; committed historical image evidence keeps its original scope.

**November 23 data refresh:** dependencies, lockfile and all three source CycloneDX hashes are unchanged and verified by review `e4157c352651624cd0b412f566e8b1dc56d016b496a22e122131d3e561ce34c4`. No packages were updated or source SBOMs regenerated. Existing advisory audit retains its October 21 date; historical runtime captures retain original image scope.

Both new container builds, runtime inventories and smoke checks passed in [validation run 43605504335](https://github.com/PNelsonFTP/BoatMarket/actions/runs/43605504335). New image records remain in workflow artifacts; committed historical image evidence keeps its original scope.

**November 14 data refresh:** dependency graph, lockfile and all three source CycloneDX hashes are unchanged and verified by review `d936e2b3a1928b375e1cae204e9a3d76931b26db6512dd966c7c6ab8fa70adfd`. No packages were updated or source SBOMs regenerated. Existing registry advisory audit retains its October 21 date. Existing runtime captures retain their original image scope.

This package records the dependencies actually locked for BoatScout 1.0.0. It contains three schema-validated CycloneDX 1.5 JSON SBOMs, the complete lockfile inventory, exact metadata from the verified optional WASM bundle, generation evidence, and dated read-only vulnerability reports. Two SBOMs come from npm; the all-platform artifact adds verified bundled contents to the locked package graph. It does not change or install dependencies.

Source SBOMs regenerated **December 12, 2026 at 12:38 PM America/Chicago** (`2026-12-12T18:38:03.759Z`) with Node `v26.7.0` and npm `11.19.0` on macOS arm64. The project supports Node `>=22.12.0`; GitHub Actions and Docker use Node 22. The actual tested Docker runtime reports Node `22.23.2`. These recorded generation/runtime versions describe their respective environments.

The source [package-lock.json](package-lock.json) is lockfile version 3. Its SHA-256 is:

```text
07da22e2a6a002c0c9ea2c2836257d28d4c60b011439f5d645f8c57ec173b15e
```

**October 19 inventory and collector-correction release:** package-lock and all three CycloneDX artifact hashes were verified unchanged against the prior release. The new snapshot review reuses these exact artifacts. The first-party collector correction changes the separately reviewed source hash, without changing the dependency graph. No dependency update, SBOM regeneration, new container inventory or fresh vulnerability-audit claim accompanies this data refresh.

**October 20 project review:** the lockfile and all three CycloneDX hashes again match the retained provenance and current release manifest. No dependency was added, removed or updated; the SBOM artifacts retain their September 8 generation/advisory dates. Local dependency files were inventoried for cleanup, and exact redundant CI download copies were distinguished from unique earlier image evidence. `@radix-ui/react-tooltip` has no detected application import and is a candidate for a later validated dependency change, not an applied removal. See [CLEANUP_REVIEW.md](CLEANUP_REVIEW.md). No fresh vulnerability scan or container inventory was run. The subsequently approved high-confidence cleanup removed build caches, Finder metadata and expired unreferenced HTML only; dependency packages, the lockfile and all SBOM artifacts are unchanged, and exact reviewed-release verification passed afterward.

**November 6 inventory refresh:** application source, source configuration, dependencies and lockfile remain unchanged. All three source SBOM hashes match the October 21 generation and exact review `3cebe1c96fba2662180a021e7630407cb3afa8bbd472d361d39752b69851267c`. Existing runtime image captures keep their original image/date/data scope. The latest registry advisory audit remains dated October 21; this data refresh makes no new advisory-audit or package-upgrade claim. See VALIDATION.md for current publication and hosted validation evidence.

**November 4 inventory refresh:** application source, source configuration, dependencies and lockfile remain unchanged. All three source SBOM hashes match the October 21 generation and exact review `24ecb3d5b5daae39eea8b58a6edb78b36808fa14eb2ae56d3223add7203f4217`. Existing committed runtime image captures keep their original image/date/data scope. Both new container builds, exact-image runtime inventories and smoke checks passed in [validation run 41837747876](https://github.com/PNelsonFTP/BoatMarket/actions/runs/41837747876); its workflow artifacts retain those newly generated image records. The latest registry advisory audit remains dated October 21; this data refresh makes no new advisory-audit or package-upgrade claim. See VALIDATION.md for current publication and hosted validation evidence.

**October 30 inventory refresh:** application source, dependency graph, source configuration and lockfile remain unchanged. All three source SBOM hashes match the October 21 generation and exact release review `d5b8f67325578602f1ea55c3be0b9f031beca3c4a658cbcbf911c826e12c169b`. Existing committed runtime captures retain their original image/date/data scope. Both new container builds, exact-image runtime inventories and smoke checks passed in [validation run 41116607591](https://github.com/PNelsonFTP/BoatMarket/actions/runs/41116607591); the newly generated image records remain in its runtime workflow artifacts. The latest separately recorded registry advisory audit remains October 21; this data refresh makes no new advisory-audit or package-upgrade claim. See VALIDATION.md for the dated publication and full hosted-check results.

**October 26 inventory refresh:** application source, dependency graph, source configuration and lockfile remain unchanged. All three source SBOM hashes match the October 21 generation and exact release review `e1fb124a78d33bc19317ad253c57129980792ce4643b3ff77feedb174655d1c3`. Runtime captures below retain their original image/date/data scope. The latest separately recorded registry advisory audit remains October 21; this refresh makes no new audit or package-upgrade claim. [Validation run 40341808392](https://github.com/PNelsonFTP/BoatMarket/actions/runs/40341808392) passed both new container builds, exact-image runtime inventories and smoke checks; its workflow artifacts retain those newly generated image records separately from the older committed captures.

## Deliverables and scope

**October 22 inventory publication:** no application source, dependency, source configuration or lockfile change accompanies the refreshed data. All three approved source SBOM hashes match the October 21 generation and the new reviewed release `bb9b399c6f93ec4fe55511e02e41547edbf9a9161e6e6733d592c1e420ebd7b8`. Runtime captures below retain their exact earlier source/image/inventory scope; they are not relabeled as images containing the new snapshot. The latest registry advisory audit remains dated October 21. No fresh dependency audit or package upgrade is claimed for this inventory refresh. The test-only CLI-fixture follow-up also leaves the application fingerprint and package inventory unchanged. [October 22 validation run 39809109760](https://github.com/PNelsonFTP/BoatMarket/actions/runs/39809109760) passed both new container builds, exact-image inventories and smoke checks; those newly generated image records are retained in that workflow's runtime artifacts. Committed October 21 image records below retain their original identities and dates.

| Artifact | Contents |
| --- | --- |
| [All-platform lock and verified bundle CycloneDX SBOM](sbom/boatscout-all-platforms.cdx.json) | 441 physical third-party package instances and 721 dependency edges: all 435 lock entries plus six exact bundled package instances. Includes development and platform-optional contents; not an installed deployment inventory. |
| [Production CycloneDX SBOM](sbom/boatscout-production.cdx.json) | 255 third-party components and 419 dependency edges; npm `--omit=dev`, including optional and peer dependencies reachable in that scope. Prisma CLI and Playwright library are now explicit runtime dependencies. |
| [Development/build/runtime CycloneDX SBOM, optional packages omitted](sbom/boatscout-full-required.cdx.json) | 319 third-party components and 568 dependency edges; includes development/build tools, omits optional dependency branches. The filename's `required` distinguishes this scope; it is not the complete platform-optional tree. |
| [Complete available lock inventory](sbom/package-lock-inventory.json) | All 435 non-root lock entries, including 113 entries marked optional, exact locked versions, package paths, source URLs, integrity strings, license metadata, platform conditions, declared dependency edges, and explicit unresolved declarations. This supplemental JSON is not CycloneDX. |
| [Verified bundled-package evidence](sbom/bundled-package-evidence.json) | Exact published package manifests, licenses, per-file SHA-256 inventory, archive integrity verification and timestamp. No package code was installed or executed. |
| [Enriched dependency evidence](sbom/enriched-dependency-evidence.json) | Dependency edges resolved against lock and bundled paths; 18 absent optional peer declarations remain explicitly unresolved. |
| [Vendored schema provenance](sbom/schemas/provenance.json) | Official CycloneDX 1.5 and referenced schemas pinned to an upstream commit, with file hashes and Apache-2.0 license. |
| [Generation provenance and validation](sbom/provenance.json) | Commands, timestamps, tool versions, source/output SHA-256 values, transformations, scope counts, and validation results. |
| [Full optional-tree generation limitation](sbom/full-sbom-generation-limitation.json) | npm's failed full lock-only generation attempt remains documented. The separately generated all-platform artifact resolves that metadata gap using verified bundle evidence. |
| [Audit provenance](sbom/audit-provenance.json) | Exact audit commands, times, lock hash, report hashes, and results. |
| [Runtime image inventory directory](sbom/runtime/) | Dated Docker image CycloneDX inventories: October 21 local ARM64 and hosted AMD64 runtime/rendered images, plus retained September 8 evidence, scanner/digest provenance and isolated smoke reports. Exact image/source identities distinguish captures before and after later fixes; operating-system packages, Node, native Prisma files and optional browser binaries are recorded separately from the source lock graph. |

All 435 available lock entries carry declared license metadata and an integrity value. All three SBOMs include an application root component in addition to the counts above. The six bundled copies are distinct physical package instances even where the same name/version also exists elsewhere in the lock. Component counts differ because dependency reachability and omission rules differ; do not add these overlapping counts together.

The npm implementation uses the checkout directory as the root display name in lock-only mode. The generator normalizes only that field to `boatscout`, the name in the lockfile. Within those two npm-generated artifacts, third-party components and dependency graph edges remain npm's output. npm's lock-only mode excludes additional information available only from installed dependency manifests, such as descriptions or homepages. [npm SBOM documentation](https://docs.npmjs.com/cli/v11/commands/npm-sbom/)

## Optional bundled contents: now enumerated

The npm all-platform lock-only command still reports `ESBOMPROBLEMS`: the optional `@tailwindcss/oxide-wasm32-wasi@4.3.3` package bundles dependencies whose individual package paths are not listed in the lockfile. The generator now separately resolves this inventory gap from the exact published archive, after its SHA-512 matches the parent package's lock integrity:

| Bundled package | Verified exact version | Declared license |
| --- | --- | --- |
| `@emnapi/core` | 1.11.1 | MIT |
| `@emnapi/runtime` | 1.11.1 | MIT |
| `@emnapi/wasi-threads` | 1.2.2 | MIT |
| `@napi-rs/wasm-runtime` | 1.1.4 | MIT |
| `@tybys/wasm-util` | 0.10.2 | MIT |
| `tslib` | 2.8.1 | 0BSD |

The archive SHA-256 is `d5b61fbe10d237f7565032a74b03b5be6c83b309037ee407e2b5b46f24738823`. Inspection was limited to in-memory archive reading and hashing; there was no extraction into the dependency tree, installation, lifecycle-script execution, or lockfile modification. The reproducible implementation is [sbom-evidence.mjs](scripts/sbom-evidence.mjs). Per-file hashes and manifest hashes describe the inspected files; they are not invented standalone package-archive digests. The six bundled components therefore carry evidence hashes as named properties instead of claiming independent distribution hashes.

The supplemental raw lock inventory still correctly records four unresolved bundled declarations and 18 absent optional peers. The separate enriched graph resolves the bundled paths and leaves only the 18 absent optional peers, which are not invented as installed components. All 441 all-platform components carry exact version and license metadata; 435 carry lockfile distribution-integrity hashes. The all-platform BOM describes the source/build dependency universe represented by this lock plus the inspected bundle, not a complete container, operating system, or deployed runtime.

Ordinary generation verifies the committed evidence against the current parent package entry and checks its manifest/file-inventory hashes. It does not download the archive again. `--refresh-bundles` explicitly fetches and re-verifies the current locked tarball; a changed parent package causes ordinary generation to stop until evidence is refreshed. npm's own failure is retained as tooling evidence, not presented as an unresolved exact-version gap.

## Direct dependencies

These are the exact locked versions, rather than the version ranges in the manifest. Dependencies categorized as production by npm can still serve build or local execution needs: for example, `next` creates the static website and `tsx` runs the local TypeScript backend.

No dependency was added, removed or updated for the October 21 improvements; the lockfile hash and 435 locked / 441 bundle-enriched components are unchanged. Catalog, refresh-session, archive and rotation features use existing packages and Node APIs. **Historical September 8 runtime-scope adjustment:** `prisma` moved from development to runtime for container database migrations; already-locked `playwright` became an explicit runtime dependency for the optional rendered collector. `@playwright/test` remains development-only. Those reachability changes explain the larger production scope and changed lock hash/edge counts. The new identity/source adapters add no packages. Optional locally supplied image auditing uses the existing `sharp` dependency available through the full Next installation; URL-based duplicate evidence works independently of it.

| Application dependency | Locked version |
| --- | --- |
| `@fastify/cors` | 11.3.0 |
| `@fastify/rate-limit` | 10.3.0 |
| `@fastify/static` | 10.1.3 |
| `@prisma/client` | 6.19.3 |
| `@radix-ui/react-dialog` | 1.1.23 |
| `@radix-ui/react-tooltip` | 1.2.16 |
| `cheerio` | 1.2.0 |
| `clsx` | 2.1.1 |
| `dotenv` | 17.4.2 |
| `fastify` | 5.12.3 |
| `ipaddr.js` | 2.5.0 |
| `leaflet` | 1.9.4 |
| `leaflet.markercluster` | 1.5.3 |
| `lucide-react` | 0.468.0 |
| `next` | 15.5.25 |
| `nodemailer` | 10.0.1 |
| `pino` | 9.14.0 |
| `playwright` | 1.63.0 |
| `prisma` | 6.19.3 |
| `react` | 19.2.8 |
| `react-dom` | 19.2.8 |
| `recharts` | 3.10.1 |
| `robots-parser` | 3.0.1 |
| `tailwind-merge` | 3.6.0 |
| `tsx` | 4.23.13 |
| `zod` | 3.25.76 |

| Development/build/test dependency | Locked version |
| --- | --- |
| `@playwright/test` | 1.63.0 |
| `@tailwindcss/postcss` | 4.3.3 |
| `@types/leaflet` | 1.9.22 |
| `@types/leaflet.markercluster` | 1.5.6 |
| `@types/node` | 22.20.1 |
| `@types/nodemailer` | 7.0.12 |
| `@types/react` | 19.2.18 |
| `@types/react-dom` | 19.2.7 |
| `concurrently` | 9.2.4 |
| `prettier` | 3.9.6 |
| `tailwindcss` | 4.3.3 |
| `typescript` | 5.9.3 |
| `vitest` | 3.2.7 |

The manifest overrides `postcss` to `8.5.28` and `deepmerge-ts` to `8.0.2`. The lock records `whatwg-encoding@3.1.1` as deprecated; its publisher points to `@exodus/bytes`. Deprecation alone is not a vulnerability finding. Update through the owning dependency after checking compatibility.

## License metadata and external materials

The manifest explicitly marks BoatScout's own code **`UNLICENSED`**, and there is no first-party `LICENSE` file granting redistribution rights. npm `private: true` prevents normal npm publication; it does not control GitHub repository visibility. The owner authorized public GitHub visibility on September 10, with no change to this metadata or addition of an open-source license. Any future open-source license remains a separate owner decision.

Third-party declared licenses are not all MIT. The lock includes Apache-2.0, BSD variants, ISC, LGPL-3.0-or-later and compound expressions, MPL-2.0, CC-BY-4.0, BlueOak-1.0.0, MIT-0, and 0BSD. The exact per-package declaration is retained in the inventory; use it to locate applicable upstream notices when preparing a release. These are metadata declarations, not a review of license texts, bundled contents, or obligations for a particular distribution.

Boat advertisements, seller photos, externally fetched HTML, lake-rule documents, map tiles, and geocoding results are data or services, not npm packages. This SBOM does not grant rights to redistribute those materials. Source attribution and collector restrictions are described in [SOURCE_COVERAGE.md](SOURCE_COVERAGE.md) and the application documentation.

## Fresh vulnerability checks

Read-only npm registry checks completed December 12 at 12:38 PM CST against the lock hash above. The [audit provenance](sbom/audit-provenance.json) records the commands, timestamps and file hashes.

| Scope | Info | Low | Moderate | High | Critical | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Full declared dependency audit](sbom/npm-audit-full-2026-12-12T18-38-03Z.json) | 0 | 0 | 9 | 10 | 5 | 24 |
| [Production audit](sbom/npm-audit-production-2026-12-12T18-38-03Z.json) | 0 | 0 | 8 | 9 | 1 | 18 |

Both audit commands returned exit 1 for advisory findings. The scopes overlap. The critical production finding is `next` 15.5.25. Full scope also flags `concurrently`, `shell-quote`, `tinypool` and `vitest` as critical. Assess the affected paths and upgrade in a separate compatibility-tested change. Static exports and the pruned runtime have different dependency exposure. Registry findings alone do not establish exploitability. These checks omit container OS packages and separately enriched bundle-only contents. No automatic fixes ran. Older audit files remain historical.

## Regenerate and validate

Run from the project root after a deliberate dependency update:

```sh
npm run sbom
```

To also request new read-only registry audit reports:

```sh
npm run sbom:audit
```

To re-inspect the exact locked optional archive (network access, without installation), run:

```sh
npm run sbom -- --refresh-bundles
```

The ordinary run reads local manifests, lock metadata, committed bundle evidence and vendored schemas; it does not refresh audit reports or access the package tarball. `--audit` creates timestamped audit JSON files and updates `audit-provenance.json`. Existing dated audit reports remain as historical evidence. Keep the matching provenance with any archived release. Generation timestamps and npm's serial UUIDs change between runs, so semantic dependency content is reproducible with the same lockfile and npm version, not byte-for-byte output. Review this human-readable document when versions or counts change.

The script checks the complete vendored CycloneDX 1.5 JSON Schema with Ajv and ajv-formats already present in the dependency lock. It also validates component/graph references, exact name/version correspondence to lock entries or verified bundle evidence, every emitted integrity hash against the lock, preservation of all lock entries, and that generation left the lock unchanged. Invalid fields, unknown SPDX license identifiers, stale bundle evidence, and modified manifest evidence have regression tests.

The official schemas are pinned to [CycloneDX specification commit c320fc0](https://github.com/CycloneDX/specification/tree/c320fc0f0b46873864927d9d5684eea7ba439728/schema); their [Apache-2.0 license](sbom/schemas/LICENSE) and hashes are included. All schema constraints and formats are evaluated. IRI-reference and international-email formats currently accept their ASCII URI/email subsets only and reject international forms rather than silently skipping format validation. The emitted documents fit that subset. A future generator emitting international addresses needs a broader format implementation.

This is not package-signature validation, independent hashing of every locked distribution, or complete semantic version-range validation of every edge (the project deliberately overrides two transitive package versions). Among locked npm distribution contents, the optional parent archive has independently verified evidence; this generation reused that earlier verified evidence. Scanner downloads and installed runtime binaries have their separate evidence described below. npm execution uses its JavaScript entry point when available, avoiding direct `.cmd` spawning on Windows; generation was exercised on macOS and in the final Windows/Ubuntu Node 22 hosted jobs. Git preserves LF in byte-hashed source, schema and snapshot artifacts across platforms.

## October 21 runtime inventories

Both images were rebuilt from the initial implementation fingerprint `a75ad507041e358df1fedf8f7faafa605424a0af170d65ec079eb111f090738e` and staged canonical snapshot, then smoke-tested with isolated tmpfs SQLite databases. These captures precede the later Windows log-sharing correction. No production volume was mounted. Authentication, migrations/listing reads, website/pointer/canonical hash and non-root runtime checks passed. The rendered image additionally passed Chromium execution; the default image omits browser binaries. Node reports `v22.23.2`. Scanner Syft 1.51.1 and its verified toolchain hashes are recorded in each provenance file; full CycloneDX 1.5 schema validation passed.

| Target / local image identity | Components recorded | Exact inventory and evidence |
| --- | ---: | --- |
| Runtime `sha256:508f777815c5202faf046ecf3503b23eef20a6cff805f398417836fa0a7d0bb3` | 3,955 | [SBOM](sbom/runtime/sha256-508f777815c5202faf046ecf3503b23eef20a6cff805f398417836fa0a7d0bb3.2026-10-22T01-33-15.845Z.cdx.json), [provenance](sbom/runtime/sha256-508f777815c5202faf046ecf3503b23eef20a6cff805f398417836fa0a7d0bb3.2026-10-22T01-33-15.845Z.provenance.json), [smoke](sbom/runtime/sha256-508f777815c5202faf046ecf3503b23eef20a6cff805f398417836fa0a7d0bb3.2026-10-22T01-33-15.845Z.smoke.json) |
| Rendered `sha256:f04e2c980bc82de9d17a63e67d53c96a6f61e4f6b33a2ce59d562c2c12d66e7a` | 5,290 | [SBOM](sbom/runtime/sha256-f04e2c980bc82de9d17a63e67d53c96a6f61e4f6b33a2ce59d562c2c12d66e7a.2026-10-22T01-34-55.844Z.cdx.json), [provenance](sbom/runtime/sha256-f04e2c980bc82de9d17a63e67d53c96a6f61e4f6b33a2ce59d562c2c12d66e7a.2026-10-22T01-34-55.844Z.provenance.json), [smoke](sbom/runtime/sha256-f04e2c980bc82de9d17a63e67d53c96a6f61e4f6b33a2ce59d562c2c12d66e7a.2026-10-22T01-34-55.844Z.smoke.json) |

Generated at `2026-10-22T01:33:15.845Z` and `01:34:55.844Z` (October 21 CDT). SBOM SHA-256 values are `ec82c1d318a6712be55e4a1ac678a9db54a4a371ec575f0798dc49988f118260` and `c72f9a4157333c50bb58b08d8b9c1d989174fa17c132e4741bb060f173992cc3`. These identify the exact local Linux ARM64 images, not registry publication or an OS vulnerability scan. Current hosted AMD64 evidence is recorded below. Source advisory reports above have their separate lock scope. Old image evidence below remains historical and does not describe the newly built images.

## October 21 hosted AMD64 initial implementation inventories

The successful container jobs in [run 39707211804](https://github.com/PNelsonFTP/BoatMarket/actions/runs/39707211804) built and inventoried the same application fingerprint `a75ad507041e358df1fedf8f7faafa605424a0af170d65ec079eb111f090738e` from implementation commit `1a1d0d6`. Both isolated smoke probes and full CycloneDX validation passed; rendered Chromium execution passed. The separate Windows test-harness import correction changes neither this application fingerprint nor dependencies.

| Target | Exact Linux AMD64 image identity | Components | Inventory |
| --- | --- | ---: | --- |
| Runtime | `sha256:487e15bbbe6339a3ee440bfc884832eadb7db7c427ec65a77e63903ef1008355` | 3,954 | [CycloneDX](sbom/runtime/sha256-487e15bbbe6339a3ee440bfc884832eadb7db7c427ec65a77e63903ef1008355.2026-10-22T01-44-09.491Z.cdx.json) |
| Rendered | `sha256:1777cf5f277d3c2db7543abc821bc71bbfa34d852035cad02bb17a9355054bd7` | 5,267 | [CycloneDX](sbom/runtime/sha256-1777cf5f277d3c2db7543abc821bc71bbfa34d852035cad02bb17a9355054bd7.2026-10-22T01-44-36.684Z.cdx.json) |

The [hosted capture index](sbom/runtime/ci-2026-10-21.json) records job URLs, generation times, source commit/fingerprint and SHA-256 for each inventory/provenance/smoke file. Downloaded SBOM hashes were checked and their schemas revalidated before copying. Old duplicate inventories bundled in CI artifacts were retained only in ignored private download evidence. No registry image was published. The index records successful container jobs separately from the first run's Windows harness failure.

## October 21 final-source AMD64 runtime inventories

Successful container jobs in [run 39708801286](https://github.com/PNelsonFTP/BoatMarket/actions/runs/39708801286) built corrected-source commit `9407ee1b010b229f0214ceab287148fbf04e9a24`, application fingerprint `21a235515d6798bc0289b251f9a2734a136be3b29613abeb42355dd6a1618abe`. These include the Windows log-sharing/unknown-owner correction. Both isolated non-root migration/authentication/database/static-snapshot/native smoke checks passed; the rendered target also passed its loopback JavaScript browser fixture. The downloaded inventories passed independent hash and full-schema verification.

| Target | Exact Linux AMD64 image identity | Components | Inventory |
| --- | --- | ---: | --- |
| Runtime | `sha256:79f9231bdc01012a1e15fcbc3f925be4942de5f0f3932aaf855e40ebe8be3801` | 3,954 | [CycloneDX](sbom/runtime/sha256-79f9231bdc01012a1e15fcbc3f925be4942de5f0f3932aaf855e40ebe8be3801.2026-10-22T02-00-52.493Z.cdx.json) |
| Rendered | `sha256:058a7ff3b06bde376bad5bae6a1e71220dac1f36331249f6dbfcc15a8fb34704` | 5,267 | [CycloneDX](sbom/runtime/sha256-058a7ff3b06bde376bad5bae6a1e71220dac1f36331249f6dbfcc15a8fb34704.2026-10-22T02-01-14.488Z.cdx.json) |

Generated at `2026-10-22T02:00:52.493Z` and `02:01:14.488Z` (October 21 CDT). Inventory SHA-256 values are `2d7c23b7d969cedf587ca5d01aad6177a207776be0bd9bfe28ab7d2e3dc83e78` and `646fd21ddca91bbb11d894d10c8dc8e5cbf56644c506282a087b5cd2089f9c59`. The [final capture index](sbom/runtime/ci-2026-10-21-final.json) records exact job/source associations and all inventory/provenance/smoke hashes. Earlier ARM64 and initial AMD64 captures above remain separate evidence for their source versions. No registry publication or OS vulnerability scan is implied; source-lock advisories remain those in the dated audit reports above.

## September 8 local Docker runtime inventories

Both Docker targets were built and smoke-tested as non-root UID 1000 on linux/arm64, using an isolated temporary database. Migrations, authenticated listing queries and health checks passed; the rendered target also executed a loopback-only JavaScript rendering fixture. This validates those captured images, not an unbuilt later source revision or every CPU/OS platform.

| Target | Immutable local image ID | Inventory |
| --- | --- | --- |
| Default runtime, browsers omitted | `sha256:aa977f37e52af9ebeb1af2d403fee8b82bbbc8d04f56d7b3a3e367cd6728737e` | [3,955 components](sbom/runtime/sha256-aa977f37e52af9ebeb1af2d403fee8b82bbbc8d04f56d7b3a3e367cd6728737e.2026-09-08T17-00-09.468Z.cdx.json): 91 Debian, 346 npm and 3,515 file entries, plus other runtime components. [Provenance](sbom/runtime/sha256-aa977f37e52af9ebeb1af2d403fee8b82bbbc8d04f56d7b3a3e367cd6728737e.2026-09-08T17-00-09.468Z.provenance.json), [smoke/native evidence](sbom/runtime/sha256-aa977f37e52af9ebeb1af2d403fee8b82bbbc8d04f56d7b3a3e367cd6728737e.2026-09-08T17-00-09.468Z.smoke.json). |
| Optional rendered collector | `sha256:a0bdc9633bc35d948f484839735748dd26b72963bde8919ee0bc31275f9e820d` | [5,290 components](sbom/runtime/sha256-a0bdc9633bc35d948f484839735748dd26b72963bde8919ee0bc31275f9e820d.2026-09-08T16-59-31.851Z.cdx.json): 199 Debian, 346 npm and 4,742 file entries, plus other runtime components. [Provenance](sbom/runtime/sha256-a0bdc9633bc35d948f484839735748dd26b72963bde8919ee0bc31275f9e820d.2026-09-08T16-59-31.851Z.provenance.json), [smoke/browser/native evidence](sbom/runtime/sha256-a0bdc9633bc35d948f484839735748dd26b72963bde8919ee0bc31275f9e820d.2026-09-08T16-59-31.851Z.smoke.json). |

Syft `1.51.1` generated these full-schema-validated CycloneDX 1.5 inventories. Its downloaded scanner archive was SHA-256 verified against the reviewed asset pin in [runtime-toolchain.json](scripts/runtime-toolchain.json); per-image provenance records the scanner binary hash and output hash. Two Debian license identifiers outside the vendored SPDX enumeration (`SMAIL-GPL` and `Artistic-dist`) are retained as named licenses with their original scanner identifiers recorded, rather than replaced with invented SPDX values. Scanner file entries and Node's bundled npm tree make these counts different from lockfile component counts; the inventories overlap and must not be added together.

The [Dockerfile](Dockerfile) pins the official Node 22 bookworm-slim image index to `sha256:83f487e0a63425e5b4d146fb5e5be574bcbe1b7b843d3ebafdd95eaf7767a7e5`. Both probes report Node `22.23.2`, Debian 12 and three native Prisma executable copies with exact paths, sizes and SHA-256 hashes. The rendered image records Chromium/Chrome Headless Shell `153.0.8010.12`, Playwright browser revision `1243`, and FFmpeg revision `1011`; executable hashes are in its smoke report. A browser catalog entry alone is not proof that the corresponding browser was installed: the default image explicitly reports no browser files.

Runtime pruning retains the backend's direct dependencies and removes the Next/React build package trees, test runners, TypeScript, Tailwind tooling, concurrently and prettier; absence of eight named development/frontend packages is checked by the smoke probe. The original build manifest/lock and pruned runtime lock hashes are retained separately. Optional local `images:audit` requires the full development installation's Sharp package; it is not included in these pruned runtime targets.

Reproduce image evidence with the documented `docker:smoke` and `sbom:runtime` commands in [OPERATIONS.md](OPERATIONS.md). The local daemon's repository-digest metadata does not imply that an image was pushed to a registry. Temporary validation containers were removed; no production volume was used.

## September 8 hosted AMD64 runtime inventories

The September 8 application checkout `5b8c05c` passed both container jobs in [GitHub run 34261682769](https://github.com/PNelsonFTP/BoatMarket/actions/runs/34261682769). Its exact images and downloaded evidence are retained in the repository, with [artifact hashes and workflow association](sbom/runtime/ci-2026-09-08.json). Both ran as UID 1000 and passed isolated migration, authentication, website, pointer and snapshot checks. The rendered target also executed its browser fixture.

The same run completed successfully across all four jobs on September 8 at 18:26:48 UTC, including Windows/Ubuntu application tests, SBOM generation/schema checks and production builds. Final completion was confirmed September 10 when the interrupted handoff resumed; [VALIDATION.md](VALIDATION.md) records the exact unit/browser counts. The retained September 8 inventory files and their hashes were not regenerated for this documentation update.

The September 10 Tiger/Tige/PWC parser correction and eight reviewed data repairs changed no dependency versions or lockfile bytes. The npm dependency inventories retain their September 8 generation/advisory dates; no new audit is implied. The captured September 8 images and hosted CI cover `5b8c05c`, so they do not contain or validate this later parser change. Its 34 focused tests, typecheck, local production build, exact reviewed-release verification and desktop/mobile checks passed and are recorded separately in [VALIDATION.md](VALIDATION.md). The refreshed snapshot is served locally; these checks do not constitute a new container build or image inventory.

| Target | Immutable image ID | Evidence |
| --- | --- | --- |
| runtime | `sha256:5767564d4293f6e64a33e7c0a216e4c2a7a8dd76335999b93ca343a4073f4fae` | [3,956 components](sbom/runtime/sha256-5767564d4293f6e64a33e7c0a216e4c2a7a8dd76335999b93ca343a4073f4fae.2026-09-08T18-14-44.575Z.cdx.json), [provenance](sbom/runtime/sha256-5767564d4293f6e64a33e7c0a216e4c2a7a8dd76335999b93ca343a4073f4fae.2026-09-08T18-14-44.575Z.provenance.json), [smoke](sbom/runtime/sha256-5767564d4293f6e64a33e7c0a216e4c2a7a8dd76335999b93ca343a4073f4fae.2026-09-08T18-14-44.575Z.smoke.json) |
| rendered | `sha256:904e86cdf2f8051653c1e0b722a3ed9560461d601f0e9886c2e8a0b9f4bc566c` | [5,269 components](sbom/runtime/sha256-904e86cdf2f8051653c1e0b722a3ed9560461d601f0e9886c2e8a0b9f4bc566c.2026-09-08T18-15-53.977Z.cdx.json), [provenance](sbom/runtime/sha256-904e86cdf2f8051653c1e0b722a3ed9560461d601f0e9886c2e8a0b9f4bc566c.2026-09-08T18-15-53.977Z.provenance.json), [smoke](sbom/runtime/sha256-904e86cdf2f8051653c1e0b722a3ed9560461d601f0e9886c2e8a0b9f4bc566c.2026-09-08T18-15-53.977Z.smoke.json) |

Downloaded BOMs passed their recorded SHA-256 checks and the vendored CycloneDX 1.5 schema locally; smoke reports match the image IDs, lock and Dockerfile hashes. These are recorded build artifacts, not registry publication or an OS vulnerability audit. Counts overlap the ARM64 and source inventories and must not be added. The final compatibility corrections changed no dependency versions or source npm SBOM bytes.

## Remaining inventory and validation limits

A later packaging correction copies `out/` as the runtime user, preserving readable ownership even for a mode-0600 snapshot pointer. An isolated September 8, 2026 probe at `17:41:44Z`, based on the recorded default image, reproduced `EACCES` with root ownership and succeeded with `COPY --chown=node:node` as UID 1000; temporary images were removed. This synthetic copy/read regression is not a rebuilt application image or replacement SBOM. The smoke script now also checks HTTP readability of the website, pointer and selected snapshot. Its [focused rerun on the recorded default image](sbom/runtime/sha256-aa977f37e52af9ebeb1af2d403fee8b82bbbc8d04f56d7b3a3e367cd6728737e.2026-09-08T17-42-51.928Z.smoke.json) passed website/pointer/snapshot checks plus isolated migration/authentication checks. Container snapshot export remains unsupported/default-off; shared SQLite collection and connected reloads are supported, while updating static snapshot bytes requires a host build and image rebuild.

- Source/npm and image SBOMs describe their recorded scopes; neither proves which code executes or fully inventories statically linked libraries. Hosting infrastructure and actual end-user browser packages are outside these artifacts.
- The digest-pinned base image and recorded installed packages improve traceability, but `apt` dependencies still resolve at image-build time. A later rebuild can differ until a reviewed Debian snapshot/package pinning policy is adopted.
- The two ARM64 image tests ran locally; the final two AMD64 images were built and checked in GitHub Actions. Earlier hosted failures and their corrections are documented in VALIDATION.md; container success alone does not imply application-suite success.
- Fresh npm audit results cover registry advisory metadata for the source dependency graph. No container OS/native/browser vulnerability scan or separate advisory scan of enriched bundle-only packages is claimed.
- Release generation now checks source/build/SBOM provenance and snapshot quality; regenerate image inventories and review dated advisory evidence for the exact release image. A local image inventory is not GitHub Pages publication or a registry deployment.
