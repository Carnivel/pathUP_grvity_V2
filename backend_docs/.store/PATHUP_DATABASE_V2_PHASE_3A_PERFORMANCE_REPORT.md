# PathUp Core Database V2 Phase 3A Performance

**3 December 2026 IST · Local synthetic rehearsal**

The disposable Phase 3A benchmark prepared **400 campuses, 5,000 offerings, 5,000 fee schedules, 43,724 version rows and 159,753 field assertions**. Loading the enrolled synthetic evidence and historical fixture took **83.57 seconds**. The benchmark directly seeds the synthetic canonical history and evidence, then uses real CMS proposal, independent review and publication for the timed generation work. It never fills the public projection tables directly.

The scopes include four academic years, up to three distinct audiences per year, annual tuition and a one-time fee. The synthetic history has two versions per established object and the subsequent timed writes append real reviewed versions and create a release.

## Real publication and delivery

| Operation | Observations | Elapsed |
| --- | ---: | ---: |
| Single-target CMS publication | 1 | 66.126 s, 159 SQL statements |
| Five-target CMS publication | 1 | 63.706 s, 470 SQL statements |
| Full SQL generation rebuild | 1 | 51.142 s |
| Meilisearch and Redis generation delivery | 1 | 3.225 s |
| Shadow generation preparation | 1 | 49.302 s |
| Shadow commit fence | 1 | 7.465 ms |
| Atomic activation of the completed shadow generation | 1 | 136.685 ms |
| Concurrent cursor-lock probe during shadow preparation | 20 | 2.846 ms p95 |
| Deferred single-target CMS canonical commit | 1 | 690.236 ms, 96 SQL statements |
| Deferred five-target CMS canonical commit | 1 | 983.592 ms, 407 SQL statements |
| Deferred full SQL shadow preparation | 1 | 84.686 s |
| Deferred preparation commit fence | 1 | 71.116 ms |
| Deferred release activation | 1 | 214.369 ms |

The active SQL generation and isolated search index each contained 400 campuses and 5,000 offerings. SQL also held 5,000 scoped fee projections. InnoDB reported 83,263,488 bytes of table data and 55,066,624 bytes of index allocation after the governed rehearsal. These are total local allocated bytes, including retained generations and benchmark history.

The first four shadow measurements used a standalone prototype. The deferred measurements used the real CMS publishing and outbox code with its disposable-only flag enabled. The canonical transaction records immutable history and a pending outbox event together. Preparation uses a consistent MySQL snapshot, checks commit position and cursor timestamp at a short commit fence, and attaches the sealed generation. Activation switches the cursor in a separate transaction. Both paths produced 400 campuses, 5,000 offerings and 5,000 fee projections. These single-sample timings do not characterize build latency distributions or sustained concurrent publishing.

## HTTP application path

Each row used 20 in-process Django client requests and measured JSON response handling, scoped database access and configured local caching. The indexed search request exercised isolated Meilisearch with SQL hydration. This run did not directly measure network deployment latency, browser CPU or sustained production throughput.

| Endpoint or workload | Median ms | p95 ms | Maximum SQL statements |
| --- | ---: | ---: | ---: |
| College list | 18.443 | 25.534 | 4 |
| College list during governed publication | 22.880 | 40.878 | — |
| College search | 23.055 | 26.835 | 3 |
| Course SEO catalog | 10.234 | 12.208 | 4 |
| Verified fee scopes | 31.299 | 59.219 | 5 |
| Predictor insufficient-data path | 8.671 | 9.820 | 3 |

The local Next.js development server recorded render intervals of 680 ms for the homepage, 1,007 ms for Finder, 188 ms for college detail, and 345 ms for the release-pinned state page. First-request totals including compile time were 3.4 s, 3.1 s, 3.6 s and 3.5 s respectively. Equivalent legacy-versus-V2 load, cold-cache database rows examined, browser CPU and memory, and a larger end-to-end stress rehearsal remain unmeasured. The Phase 2C 100,000-offering covering-index test measured a narrower SQL query workload.

The short canonical commits show that shadow preparation addresses the synchronous cursor contention in the measured runs. Release freshness still depends on rebuilding the full dataset, and the 84.69-second observation needs a reviewed freshness target and repeated concurrent publishing and delivery measurements before serving approval.

Evidence files are `phase-3a-bench-seed.log`, `phase-3a-bench-measure.log`, `phase-3a-shadow.log`, `phase-3a-deferred-publication.log` and `phase-3a-next-e2e.log` under `.pathup-v2-local/`.

[Benchmark implementation](../../Path_Up/pathup_backend/core_v2/benchmark_phase3a.py) · [Phase 2C index baseline](PATHUP_DATABASE_V2_PHASE_2C_PERFORMANCE_REPORT.md)
