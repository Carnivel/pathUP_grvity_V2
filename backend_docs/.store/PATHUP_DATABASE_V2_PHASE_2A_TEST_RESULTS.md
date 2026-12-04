# PathUp Core Database V2 Phase 2A Test Results

**3 December 2026 IST · Isolated local MySQL 9.6.0**

## Migration and regression evidence

| Acceptance check | Result |
| --- | --- |
| Upgrade from Phase 1 | `core_v2.0001_identity` applied successfully to `test_pathup_db_v2_baseline`. |
| Fresh replay | All 39 Django migrations applied on the empty `test_pathup_db_v2_phase2a_clean` schema. The benchmark schemas also replayed the graph successfully. |
| Repeat and drift | Re-running `migrate` returned `No migrations to apply`. `makemigrations --check --dry-run` reported `No changes detected`. `migrate --check` exited successfully. |
| Django regression | **61 passed** in 69.519 s on the disposable regression schema with a fresh test-only Redis process. This includes 19 Core V2 and 42 existing Django tests. The final focused Core V2 rerun passed **19 tests** in 2.097 s, including malformed identifier periods and a mismatched canonical slot. |
| Frontend Vitest | **27 passed** across seven suites. |
| Frontend Playwright | **3 passed** in 1.6 minutes. Covered deferred drafting and persistence, offline recovery and conflict handling, and the MFA-protected review/publish flow with public SSR for synthetic schema v3 and v1 articles. |
| MySQL enforcement | Direct writes tested duplicate course and offering grains, duplicate assignment for the same owner/start, invalid coordinates and enums, self-parenting, duplicate canonical flag and slot, and a protected parent delete. |
| Service enforcement | Tests covered distinct same-name institutions, multiple campuses and aliases, all three identifier policies and first-slot contention across two live MySQL connections. They also covered owner types, intervals, geographic and discipline cycles, affiliation scope, typed bindings and anchors, normalized paths, editorial bindings, redirect loops, rollback, and rejecting fixture writes against legacy and serving targets before SQL. |
| Isolated `pathup_db_v2` apply | The migration executor found exactly one forward operation in the migration plan, `core_v2.0001_identity`. Apply succeeded after the suites passed. Post-apply `migrate --check`, HTTP health 200, and metadata verification all passed. All 21 Phase 2A tables remain empty. |
| Legacy protection | Exact runtime, migration and test grants passed inspection. The final read-only comparison matched the Phase 1 backup for schema, all row fingerprints and migration history. |

The test runner used `--keepdb` on disposable schemas. No schema was dropped as part of Phase 2A. The initial Next.js startup detected an active development build-directory lock. The completed Playwright run used a work copy with its own build directory, a local Django server on the disposable regression schema, and test-only Redis. The sandbox contained only synthetic CMS fixtures, including synthetic staff accounts and a v1 article. The test assertions were unchanged. Logs and browser artifacts stay in the ignored local V2 directory.

## Actual MySQL metadata

`information_schema` verification on the clean disposable schema found **21 tables, 48 enforced checks, 48 protected foreign keys, and 65 indexes**. The index count includes 21 primary indexes, 22 additional unique indexes, and 22 non-unique indexes. The validator checked named constraints, ordered index columns, field nullability and collation, stored generation, each FK endpoint, and local `NO ACTION`/`RESTRICT` deletion behavior. The complete named inventory was captured in `.pathup-v2-local/phase-2a-disposable-schema.log`. The table below highlights observed nonprimary unique and composite lookup indexes. [Inspection code](../../Path_Up/pathup_backend/core_v2/schema.py)

| Physical table | FKs | Checks | Indexes | Nonprimary unique and composite lookup indexes |
| --- | ---: | ---: | ---: | --- |
| `cv2_affiliation` | 4 | 3 | 5 | `cv2_affiliation_grain_uq`, `cv2_affiliation_campus_role_ix` |
| `cv2_campus` | 6 | 4 | 6 | `cv2_campus_org_code_uq`, `cv2_campus_district_ix`, `cv2_campus_geo_owner_ix` |
| `cv2_campus_identifier` | 3 | 3 | 3 | `cv2_campusidentifier_grain_uq`, `cv2_campus_id_owner_end_ix` |
| `cv2_catalog_object` | 0 | 2 | 3 | `public_key`, `cv2_object_kind_state_ix` |
| `cv2_course` | 3 | 2 | 3 | `cv2_course_degree_disc_uq`, `cv2_course_discipline_deg_ix` |
| `cv2_degree` | 1 | 2 | 2 | `code` |
| `cv2_discipline` | 3 | 1 | 3 | `cv2_discipline_stream_code_uq` |
| `cv2_entity_alias` | 2 | 2 | 3 | `cv2_alias_grain_uq`, `cv2_alias_lookup_ix` |
| `cv2_geography` | 2 | 2 | 3 | `cv2_geo_code_uq`, `cv2_geo_parent_kind_ix` |
| `cv2_identifier_scheme` | 2 | 4 | 2 | `cv2_id_scheme_issuer_code_uq` |
| `cv2_identifier_slot` | 1 | 0 | 2 | `cv2_id_slot_uq` |
| `cv2_identity_binding` | 2 | 2 | 3 | `cv2_binding_namespace_key_uq`, `cv2_binding_object_status_ix` |
| `cv2_legacy_reference` | 2 | 2 | 3 | `cv2_legacy_namespace_key_uq`, `cv2_legacy_resolved_ix` |
| `cv2_offering` | 3 | 4 | 3 | `cv2_offering_grain_uq`, `cv2_offering_course_status_ix` |
| `cv2_offering_identifier` | 3 | 3 | 3 | `cv2_offeringidentifier_grain_uq`, `cv2_offering_id_owner_end_ix` |
| `cv2_organization` | 1 | 4 | 2 | `cv2_org_country_name_ix` |
| `cv2_organization_identifier` | 3 | 3 | 3 | `cv2_organizationidentifier_grain_uq`, `cv2_org_id_owner_end_ix` |
| `cv2_organization_role` | 2 | 1 | 2 | `cv2_org_role_uq` |
| `cv2_public_route` | 3 | 4 | 6 | `cv2_route_canonical_flag_uq`, `cv2_route_site_path_uq`, `cv2_route_group_state_ix` |
| `cv2_public_route_canonical` | 1 | 0 | 3 | `cv2_route_canonical_slot_uq`, `route_id` |
| `cv2_stream` | 1 | 0 | 2 | `code` |

## Synthetic performance

Both cohorts ran on `test_pathup_db_v2_phase2a_bench_replay`. The small cohort contained 400 legal college organizations, 400 campuses and 5,000 offerings. The stress cohort contained 10,000 campus rows and 100,000 offerings. Initial load took 3.532 s over 37 batch insert statements. Expansion took 41.041 s over 260 batch insert statements. After refreshing sampled statistics, InnoDB reported 2,539,520 bytes of table allocation and 1,949,696 bytes of secondary indexes at the small size. At stress size it reported 25,477,120 and 31,260,672 bytes respectively. Peak traced Python allocation for a single measured fetch ranged from 699 to 4,299 bytes. Engine estimates and per-fetch allocations do not measure database server memory.

Each lookup below issued one SELECT per sample, with three warm-ups and 30 timed executions per cohort. Latencies include local client fetch. Both cohorts used the listed indexes in MySQL `EXPLAIN FORMAT=TRADITIONAL`; access was `const` or `ref`. This is a synthetic, warm-cache, single-client benchmark. It does not establish production capacity or a service-level objective. [Benchmark code](../../Path_Up/pathup_backend/core_v2/benchmark.py)

| Lookup | Indexes chosen by MySQL | Rows small / stress | Median / p95 ms, small | Median / p95 ms, stress |
| --- | --- | ---: | ---: | ---: |
| Normalized regulatory ID | `cv2_id_slot_uq`, `cv2_campusidentifier_grain_uq` | 1 / 1 | 0.641 / 1.155 | 0.418 / 0.562 |
| Country and organization name | `cv2_org_country_name_ix` | 1 / 1 | 0.469 / 1.163 | 0.348 / 0.404 |
| Organization and campus code | `cv2_campus_org_code_uq` | 1 / 1 | 0.437 / 1.489 | 0.295 / 0.368 |
| Active offerings by course | `cv2_offering_course_status_ix` | 20 / 50 | 0.582 / 1.628 | 0.434 / 0.502 |
| Offerings by campus | `cv2_offering_grain_uq` | 13 / 13 | 0.517 / 0.734 | 0.387 / 0.473 |
| State, city and ownership facet | `cv2_campus_geo_owner_ix` | 13 / 50 | 0.570 / 1.010 | 0.488 / 0.556 |
| Children of a geographic unit | `cv2_geo_parent_kind_ix` | 4 / 4 | 0.506 / 1.258 | 0.378 / 0.439 |

The raw replay output is `.pathup-v2-local/phase-2a-benchmark-replay.log`. Synthetic data remains in the disposable benchmark schemas.
