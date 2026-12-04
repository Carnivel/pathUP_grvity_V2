# PathUp Core Database V2 Phase 2B Performance Report

**3 December 2026 IST · Synthetic disposable MySQL benchmark**

Both cohorts were loaded into `test_pathup_db_v2_phase2b_bench_replay` on local MySQL 9.6.0 and Windows 11 with 16 logical CPUs and a 128 MiB InnoDB buffer pool. This replay used four academic years, three distinct quota/residency audiences plus a common audience, two counselling rounds per cycle, and 250 courses. Each synthetic schedule had three components. No source data was imported. Synthetic rows remain in the allowed benchmark schemas.

| Metric | Initial | Stress |
| --- | ---: | ---: |
| Campus rows | 400 | 10,000 |
| Offering rows | 5,000 | 100,000 |
| Fee schedules | 5,500 | 31,625 |
| Fee components | 16,500 | 94,875 |
| Admission scopes / requirements | 2,000 / 2,000 | 11,500 / 11,500 |
| Intake rows / cutoffs | 6,000 / 4,000 | 34,500 / 23,000 |
| Placement metrics / accreditation awards / scholarship scopes | 400 / 134 / 134 | 10,000 / 3,334 / 3,334 |
| Catalog anchors | 43,617 | 356,817 |
| Load time | 9.889 s | 70.094 s incremental |
| InnoDB reported data / secondary index allocation | 9,289,728 / 15,450,112 bytes | 66,535,424 / 103,235,584 bytes |

Each sample executed one SQL `SELECT` and consumed its rows. Each lookup had three warm-up runs and 30 timed fetches per cohort. First-observed timings were captured after loading and updating optimizer statistics, so they do not represent a controlled cold cache. The isolated V2 instance was shared by validation workloads. Disk hardware and server process memory were not independently instrumented. InnoDB page allocation is an estimate. The benchmark exercises database query shapes and excludes API serialization, projection refresh, network deployment latency and real-world data skew. [Benchmark implementation](../../Path_Up/pathup_backend/core_v2/benchmark_phase2b.py)

## Observed query plans and latency

Times are in milliseconds. The final column shows index rows estimated per lookup for the stress plan in join order. The raw `EXPLAIN ANALYZE` output contains actual rows and loop counts at each iterator, with the budget example below. `audience FK` abbreviates `cv2_fee_schedule_fee_audience_id_7d379120_fk_cv2_fee_audience_id`.

| Lookup | Initial median / p95 | Stress first / median / p95 | Returned initial / stress | Observed stress indexes | Stress estimated rows per lookup |
| --- | ---: | ---: | ---: | --- | --- |
| Fee by campus and course | 0.395 / 0.606 | 2.443 / 0.403 / 0.551 | 1 / 1 | `cv2_offering_grain_uq`, `cv2_schedule_uq1`, `cv2_component_uq1` | 1 / 1 / 1 |
| Fees by academic year and quota | 0.866 / 1.059 | 7.986 / 2.079 / 2.482 | 50 / 50 | audience FK, `cv2_component_uq1` | 2,157 / 1 |
| Budget filtering | 4.388 / 8.754 | 59.576 / 25.706 / 37.220 | 50 / 50 | audience FK, `cv2_component_uq1` | 2,157 / 1 |
| Course comparison across campuses | 0.843 / 1.050 | 2.544 / 1.798 / 2.219 | 5 / 16 | `cv2_offering_course_status_ix`, `cv2_schedule_uq1`, `cv2_component_uq1` | 399 / 1 / 1 |
| Intake | 0.492 / 0.554 | 7.728 / 0.318 / 0.370 | 1 / 1 | `cv2_scope_uq1`, `cv2_intake_uq1` | 1 / 1 |
| Historical cutoff filtering | 0.439 / 0.511 | 1.185 / 0.286 / 0.404 | 4 / 4 | `cv2_scope_uq1`, `cv2_cutoff_uq1` | 2 / 2 |
| Placement metrics | 0.400 / 0.474 | 1.179 / 0.286 / 0.441 | 4 / 4 | `cv2_placement_cohort_uq1`, `cv2_placement_metric_uq1` | 1 / 3 |
| Accreditation | 0.334 / 0.426 | 0.870 / 0.270 / 0.383 | 1 / 1 | `cv2_accred_award_uq1` | 1 |
| Campus scholarship scope | 0.323 / 0.403 | 0.665 / 0.245 / 0.311 | 1 / 1 | `cv2_scholarship_scope_ix1` | 1 |

At stress size, the budget plan read **2,157 schedule rows**, performed **2,157 component lookups**, produced **947 matching rows** for sorting and returned 50. The initial case read 375 schedules with 375 component lookups and 173 matching rows before the limit. The optimizer chose the audience join rather than the amount index. Budget tests filtered explicitly annual, known tuition in a single year, audience and currency. A separately tested publication read projection is warranted before relying on ranked budget results at broader release scope.

Under four concurrent clients with 120 year-and-quota SELECTs, median read latency was **2.062 ms** and p95 **2.780 ms**. Thirty concurrent transactional synthetic campus content writes had median **7.871 ms** and p95 **19.410 ms**. The contention test deliberately used a different write table. Separate Django tests exercised competing versions on the same fee policy scope and admitted only one overlapping write.

The complete plans, first observations, resource estimates and fetch allocation measurements are preserved in `.pathup-v2-local/phase-2b-benchmark-replay.log`. This benchmark does not establish production capacity or a latency service-level objective.
