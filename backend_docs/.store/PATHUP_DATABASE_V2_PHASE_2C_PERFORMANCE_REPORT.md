# PathUp Core Database V2 Phase 2C Performance Report

**3 December 2026 IST · Disposable MySQL 9.6.0**

The scoped fee projection produced identical ordered rows in both synthetic cohorts. With the final covering index, stress p95 was **1.510 ms** on the projected query and **303.696 ms** on the equivalent normalized query. These numbers measure local SQL fetches and do not establish production capacity.

## High-coverage query workload

| Physical fixture | Initial | Stress |
| --- | ---: | ---: |
| Campuses | 400 | 10,000 |
| Offerings and fee schedules | 5,000 / 5,000 | 100,000 / 100,000 |
| Fee components per schedule | 3 | 3 |
| Initial or incremental fixture load | 21.040 s | 342.998 s |
| Full SQL projection fixture load | 2.137 s | 39.288 s |
| Reported InnoDB data allocation before evidence load | 10,076,160 B | 181,780,480 B |
| Reported InnoDB secondary index allocation before evidence load | 20,234,240 B | 247,087,104 B |

The cohorts cover four years, three distinct fee audiences per year, one declared currency and multiple recurring and one-time billing components. Offerings, campuses and schedules have two fixture versions each. The normalized query sums two different required academic charge types with explicit annual cadence and excludes refundable and one-time charges. Both queries use the same year, exact audience, currency, cohort, study year, annual basis, threshold, population and tie order. The first 50 rows agree exactly. This SQL fixture benchmark loads precomputed, synthetic projection rows to isolate query behavior from evidence verification.

| Query | Initial median / p95 ms | Stress median / p95 ms | Timed fetches per cohort |
| --- | ---: | ---: | ---: |
| Normalized budget | 10.105 / 12.559 | 201.218 / 303.696 | 30 |
| Covering projected budget | 0.695 / 0.856 | 1.240 / 1.510 | 30 |
| College projection | 0.459 / 0.538 | 1.538 / 1.745 | 30 |
| Course and offering projection | 0.432 / 0.509 | 0.702 / 0.906 | 30 |
| Historical version lookup | 0.301 / 0.368 | 0.227 / 0.323 | 30 |

Before the covering migration, projected budget p95 was 6.282 ms initial and 165.908 ms stress. In the initial plan MySQL merged indexes and sorted qualifying rows. After adding the schedule tie-break to both amount indexes, it performed an ordered covering range scan and returned the first 50 rows from the index with no component join or separate sort. The normalized stress plan performed 8,334 schedule-level component lookups in the baseline run. The signed release selection and API serialization introduce work outside these timed SQL slices.

## Actual governed publication microbenchmark

This workload used the CMS approval service, exact source claims, version and interval writes, manifests, and the real CMS outbox lease. It covered 135 approved synthetic versions and a small reference catalog.

| Operation | Samples | Median ms | p95 ms |
| --- | ---: | ---: | ---: |
| Single-target publication | 15 | 46.301 | 89.608 |
| Eight-target publication | 15 | 204.040 | 270.772 |
| Exact field evidence lookup | 30 | 0.390 | 0.477 |
| SQL generation rebuild | 15 | 55.214 | 121.617 |
| Outbox handler with a synthetic generation read | 30 | 26.918 | 60.102 |
| Commit to recorded outbox delivery | 30 | 33.681 | 77.156 |

The stress schema additionally loaded 100,000 tuition amount assertions and 100,000 precise CSV row and column locators under a digest-verified synthetic document. A four-table evidence lookup measured 0.379 ms median and 0.525 ms p95 across 30 samples. Evidence fixture insertion took 100.002 s. InnoDB then reported 279,953,408 bytes of table data and 320,651,264 bytes of secondary indexes.

Twelve same-object races produced twelve committed publications and twelve structured stale-base conflicts. Median and p95 were 152.784 and 503.840 ms for the winners, and 169.469 and 521.262 ms for the conflicts. A concurrent historical reader completed 120 requests at 2.094 ms median and 6.143 ms p95. The instance-wide InnoDB row-lock counter increased by 12 during the run. One other synthetic benchmark shared the instance, so the counter and tail latencies include that possible contention.

Proposed local regression targets for the same fixtures are p95 below 5 ms for indexed fee, college and offering fetches, 150 ms for single-target publication, 400 ms for eight targets, and 150 ms from commit to a synthetic consumer's success. A separate capacity rehearsal must evaluate full evidence validation, activation and external indexing with a production-shaped catalog before any live workload. Publication prepares a complete SQL generation under the commit cursor, so measured write cost grows with the evidence-backed selected catalog. A synthetic bulk projection insert measures a different operation from that end-to-end rebuild.

Plans, index choices, query counts and raw runs live under `.pathup-v2-local/` in `phase-2c-benchmark.log`, `phase-2c-benchmark-covering.log`, `phase-2c-workflow-benchmark.log`, `phase-2c-evidence-scale.log` and `phase-2c-contention.log`. [Benchmark code](../../Path_Up/pathup_backend/core_v2/benchmark_phase2c.py)
