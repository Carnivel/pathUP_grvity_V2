# PathUp Core Database V2 Phase 2B Test Results

**3 December 2026 IST · Isolated local MySQL 9.6.0**

## Acceptance evidence

| Gate | Observed result |
| --- | --- |
| Clean installation | All 41 Django migrations applied to a fresh disposable schema, including both Phase 2B migrations. |
| Phase 2A upgrade | The upgrade schema first reached `0001_identity`, then applied `0002_academic` and `0003_outcomes`. |
| Repetition and migration state | The second execution had no pending migrations. `makemigrations --check --dry-run` detected no changes and `migrate --check` passed. |
| Django suite | **76 passed** in 65.461 seconds on the isolated regression schema. This includes 15 Phase 2B tests, 19 Phase 2A tests, and 42 existing backend tests. |
| Focused rerun | **34 Core V2 tests passed** in 2.989 seconds on the clean disposable schema. |
| Frontend Vitest | **27 passed** in seven files. |
| Frontend Playwright | **3 passed** in 1.4 minutes. The two earlier attempts reproduced an offline-recovery test race. The request logs showed a successful autosave from the original tab after reconnection. The final test closes that tab while offline and opens the draft in the same browser context, preserving every assertion. |
| Physical verification | `information_schema` confirmed **58 tables, 113 enforced checks, 161 protected FKs, and 191 indexes**. All ten new composite FK endpoints and column orders matched. |
| Target apply and smoke checks | Both expected migrations applied to `pathup_db_v2` after the test gates passed. The live V2 metadata exactly matched the disposable upgrade after normalizing schema names. All 58 Core V2 tables were empty, 41 migrations were current, and HTTP health returned 200. Redis cache, Celery route selection and the empty Meilisearch index passed. |
| Legacy isolation | Runtime, migration and test grants matched their approved schema allowlists. The post-apply legacy schema, row fingerprints and migration history still matched the accepted backup. |
| Database and service rejection tests | Tested invalid years, duplicate course, offering, intake and fee grains, composite scheme/cycle mismatches, fee status and NULL combinations, live-concurrency policy conflicts, cutoff rank and NULL states, placement percentage, count and currency conditions, scholarship benefit and scope, original rating bounds and student moderation. Also exercised subtype, protection, rollback, and fail-closed fixture writes. |

The initial academic migration draft failed on a disposable schema because Django created a generated column before adding the FK it referenced. The corrected expression reads the existing scheme discriminator, and a new disposable schema proved the final graph from empty and from Phase 2A. The first synthetic fixture run used an unsupported Django range lookup on a foreign-key column. The completed replay used equivalent bound predicates in a fresh disposable schema. Neither scratch schema was cleared. No applied migration was rewritten.

## Exact metadata for added tables

The following inventory comes from the migrated upgrade schema. `U` denotes a unique index. Column order is the actual MySQL order. Each table has `PRIMARY(id)`. Tables belonging to anchored fact models have a protected one-to-one anchor. Ordinary student reviews use their own primary key and a protected moderation actor. The existing offering table also gained protected first- and last-year foreign keys. Complete MySQL inventories with exact SQL predicates, ordered indexes and FK endpoints are in `.pathup-v2-local/phase-2b-schema-disposable.log` and `.pathup-v2-local/phase-2b-schema-v2.log`. [Schema verification](../../Path_Up/pathup_backend/core_v2/schema.py)

| Model / physical table | Protected FKs | Enforced checks | Nonprimary indexes and ordered columns |
| --- | ---: | --- | --- |
| `AcademicYear` / `cv2_academic_year` | 1 | `cv2_academic_year_chk_1`, `cv2_academic_year_chk_2`, `cv2_year_years_ck` | `U cv2_year_uq1(start_year)` |
| `Exam` / `cv2_exam` | 2 | — | `cv2_exam_slug_4205baae(slug)`, `U cv2_exam_uq1(authority_id, code)` |
| `ExamCycle` / `cv2_exam_cycle` | 2 | `cv2_exam_cycle_chk_1`, `cv2_exam_cycle_registration_closes_ck`, `cv2_exam_cycle_result_on_ck`, `cv2_exam_cycle_year_ck` | `U cv2_exam_cycle_uq1(exam_id, cycle_year, cycle_code)` |
| `SeatScheme` / `cv2_seat_scheme` | 2 | — | `U cv2_seat_scheme_uq1(authority_id, scheme_code, edition_code)`, `U cv2_seat_scheme_uq2(id, authority_id, scheme_code)` |
| `CounsellingCycle` / `cv2_counselling_cycle` | 5 | — | `cv2_counsel_cycle_ix1(academic_year_id, authority_id)`, `U cv2_counsel_cycle_uq1(authority_id, academic_year_id, scheme_code)`, `U cv2_counsel_cycle_uq2(id, seat_scheme_id)`, `cv2_cycle_scheme_fk(seat_scheme_id, authority_id, scheme_code)` |
| `CounsellingRound` / `cv2_counselling_round` | 2 | `cv2_counselling_round_chk_1`, `cv2_round_closes_at_ck`, `cv2_round_sort_ck` | `U cv2_round_uq1(cycle_id, round_code)`, `U cv2_round_uq2(cycle_id, sort_order)`, `U cv2_round_uq3(id, cycle_id)` |
| `Quota` / `cv2_quota` | 3 | — | `cv2_quota_region_id_58dc30d6_fk_cv2_geography_id(region_id)`, `U cv2_quota_uq1(scheme_id, code)`, `U cv2_quota_uq2(id, scheme_id)` |
| `Category` / `cv2_category` | 2 | — | `U cv2_category_uq1(scheme_id, code)`, `U cv2_category_uq2(id, scheme_id)` |
| `SeatPool` / `cv2_seat_pool` | 2 | — | `U cv2_seat_pool_uq1(scheme_id, code)`, `U cv2_seat_pool_uq2(id, scheme_id)` |
| `SeatClass` / `cv2_seat_class` | 8 | — | `cv2_class_category_fk(category_id, scheme_id)`, `cv2_class_quota_fk(quota_id, scheme_id)`, `cv2_class_seat_pool_fk(seat_pool_id, scheme_id)`, `U cv2_seat_class_uq1(scheme_id, quota_id, category_id, seat_pool_id)`, `U cv2_seat_class_uq2(id, scheme_id)` |
| `AdmissionScope` / `cv2_admission_scope` | 7 | — | `cv2_admission_scope_seat_scheme_id_3577d781_fk_cv2_seat_(seat_scheme_id)`, `cv2_scope_class_fk(seat_class_id, seat_scheme_id)`, `cv2_scope_cycle_fk(counselling_cycle_id, seat_scheme_id)`, `cv2_scope_ix1(counselling_cycle_id, seat_class_id, offering_id)`, `U cv2_scope_uq1(offering_id, counselling_cycle_id, seat_class_id, pathway_code)`, `U cv2_scope_uq2(id, counselling_cycle_id)` |
| `AdmissionWindow` / `cv2_admission_window` | 2 | `cv2_admission_window_chk_1`, `cv2_window_closes_at_ck`, `cv2_window_occurrence_ck` | `cv2_window_ix1(closes_at, scope_id)`, `U cv2_window_uq1(scope_id, stage_code, occurrence)` |
| `AdmissionRequirement` / `cv2_admission_requirement` | 3 | `cv2_req_operator_code_ck`, `cv2_req_threshold_ck` | `cv2_admission_requir_exam_cycle_id_1d24600d_fk_cv2_exam_(exam_cycle_id)`, `U cv2_req_uq1(scope_id, group_code, requirement_code)` |
| `Intake` / `cv2_intake` | 2 | `cv2_intake_chk_1`, `cv2_intake_intake_type_ck` | `U cv2_intake_uq1(admission_scope_id, intake_type, milestone_code)` |
| `RankList` / `cv2_rank_list` | 3 | `cv2_rank_list_rank_order_ck` | `cv2_rank_list_authority_id_49a9ab78_fk_cv2_organization_id(authority_id)`, `U cv2_rank_list_uq1(exam_cycle_id, authority_id, list_code)` |
| `Cutoff` / `cv2_cutoff` | 7 | `cv2_cutoff_chk_1`, `cv2_cutoff_chk_2`, `cv2_cutoff_ranks_ck`, `cv2_cutoff_shape_ck` | `cv2_cutoff_counselling_cycle_id_7a7e1136_fk_cv2_couns(counselling_cycle_id)`, `cv2_cutoff_ix1(rank_list_id, round_id, closing_rank, admission_scope_id)`, `cv2_cutoff_round_fk(round_id, counselling_cycle_id)`, `cv2_cutoff_scope_fk(admission_scope_id, counselling_cycle_id)`, `U cv2_cutoff_uq1(admission_scope_id, round_id, rank_list_id)` |
| `FeeAudience` / `cv2_fee_audience` | 6 | `cv2_audience_scope_ck` | `U cv2_audience_common_uq(authority_id, scheme_code, category_scope, residency_scope, common_key)`, `cv2_audience_quota_fk(quota_id, seat_scheme_id)`, `cv2_audience_scheme_fk(seat_scheme_id, authority_id, scheme_code)`, `U cv2_audience_uq1(authority_id, scheme_code, quota_id, category_scope, residency_scope)` |
| `FeeSchedule` / `cv2_fee_schedule` | 5 | `cv2_schedule_currency_ck`, `cv2_schedule_effective_to_ck` | `cv2_fee_schedule_cohort_year_id_11a149e7_fk_cv2_academic_year_id(cohort_year_id)`, `cv2_fee_schedule_fee_audience_id_7d379120_fk_cv2_fee_audience_id(fee_audience_id)`, `cv2_schedule_ix1(academic_year_id, fee_audience_id, offering_id, cohort_year_id)`, `cv2_schedule_ix2(review_due_at, id)`, `U cv2_schedule_uq1(offering_id, academic_year_id, fee_audience_id, cohort_year_id, study_year_scope, tariff_code)` |
| `FeeComponent` / `cv2_fee_component` | 2 | `cv2_component_amount_ck`, `cv2_component_billing_unit_ck`, `cv2_component_cadence_ck`, `cv2_fee_component_chk_1` | `cv2_component_budget_ix(component_code, billing_unit, status, amount, schedule_id)`, `U cv2_component_uq1(schedule_id, component_code, variant_code, billing_unit)` |
| `FeeDisplayPolicy` / `cv2_fee_display_policy` | 3 | `cv2_fee_display_policy_chk_1`, `cv2_fee_policy_effective_to_ck`, `cv2_fee_policy_version_ck` | `cv2_fee_display_poli_academic_year_id_08ca9a20_fk_cv2_acade(academic_year_id)`, `cv2_fee_display_poli_fee_audience_id_d8a5ea07_fk_cv2_fee_a(fee_audience_id)`, `cv2_fee_policy_ix1(scope_key, effective_from)`, `U cv2_fee_policy_uq1(scope_key, policy_version)` |
| `AccreditationScheme` / `cv2_accreditation_scheme` | 2 | `cv2_accred_scheme_scope_kind_ck` | `U cv2_accred_scheme_uq1(body_id, code)` |
| `AccreditationAward` / `cv2_accreditation_award` | 3 | `cv2_accred_award_award_status_ck`, `cv2_accred_award_valid_to_ck` | `cv2_accred_award_ix1(scheme_id, award_status, valid_to, subject_id)`, `U cv2_accred_award_uq1(subject_id, scheme_id, award_key)` |
| `RankingEdition` / `cv2_ranking_edition` | 2 | `cv2_ranking_edition_chk_1`, `cv2_ranking_edition_year_ck` | `U cv2_ranking_edition_uq1(body_id, scheme_code, edition_year, category_code)` |
| `RankingResult` / `cv2_ranking_result` | 3 | `cv2_ranking_result_band_ck`, `cv2_ranking_result_chk_1`, `cv2_ranking_result_chk_2` | `cv2_ranking_result_ix1(edition_id, rank_low, subject_id)`, `cv2_ranking_result_subject_id_584e6449_fk_cv2_catalog_object_id(subject_id)`, `U cv2_ranking_result_uq1(edition_id, subject_id)` |
| `PlacementCohort` / `cv2_placement_cohort` | 3 | `cv2_placement_cohort_period_end_ck` | `cv2_placement_cohort_academic_year_id_f6fed2d6_fk_cv2_acade(academic_year_id)`, `U cv2_placement_cohort_uq1(subject_id, academic_year_id, cohort_code, reporting_basis)` |
| `PlacementMetric` / `cv2_placement_metric` | 2 | `cv2_placement_metric_chk_1`, `cv2_placement_metric_currency_ck`, `cv2_placement_metric_denominator_ck`, `cv2_placement_metric_metric_code_ck`, `cv2_placement_metric_positive_ck`, `cv2_placement_metric_unit_ck`, `cv2_placement_metric_unit_shape_ck` | `U cv2_placement_metric_uq1(cohort_id, metric_code, population_code, basis_code)` |
| `PlacementEmployer` / `cv2_placement_employer` | 3 | `cv2_placement_employer_chk_1` | `cv2_placement_employ_employer_id_72c8e746_fk_cv2_organ(employer_id)`, `U cv2_placement_employer_uq1(cohort_id, employer_id, relationship_code)` |
| `Scholarship` / `cv2_scholarship` | 2 | — | `U cv2_scholarship_uq1(provider_id, code)` |
| `ScholarshipWindow` / `cv2_scholarship_window` | 3 | `cv2_scholarship_window_benefit_ck`, `cv2_scholarship_window_closes_at_ck` | `cv2_scholarship_window_ix1(academic_year_id, closes_at, id)`, `U cv2_scholarship_window_uq1(scholarship_id, academic_year_id, window_code)` |
| `ScholarshipScope` / `cv2_scholarship_scope` | 3 | `cv2_scholarship_scope_disposition_ck`, `cv2_scholarship_scope_scope_kind_ck`, `cv2_scholarship_scope_target_ck` | `cv2_scholarship_scope_ix1(target_id, window_id)`, `U cv2_scholarship_scope_uq1(window_id, scope_key, disposition)` |
| `ScholarshipRule` / `cv2_scholarship_rule` | 2 | `cv2_scholarship_rule_threshold_ck` | `U cv2_scholarship_rule_uq1(window_id, rule_code)` |
| `Facility` / `cv2_facility` | 1 | — | `U cv2_facility_uq1(code)` |
| `CampusFacility` / `cv2_campus_facility` | 3 | `cv2_campus_facility_availability_ck` | `cv2_campus_facility_facility_id_51627c26_fk_cv2_facility_id(facility_id)`, `U cv2_campus_facility_uq1(campus_id, facility_id)` |
| `CampusMedia` / `cv2_campus_media` | 2 | `cv2_campus_media_chk_1` | `U cv2_campus_media_uq1(campus_id, asset_key, kind)`, `U cv2_campus_media_uq2(campus_id, kind, sort_order)` |
| `CampusContent` / `cv2_campus_content` | 2 | — | `U cv2_campus_content_uq1(campus_id, locale, content_code)` |
| `RatingObservation` / `cv2_rating_observation` | 2 | `cv2_rating_observation_chk_1`, `cv2_rating_sample_ck`, `cv2_rating_scale_ck` | `U cv2_rating_uq1(subject_id, rating_source, period_code, method_code)` |
| `StudentReview` / `cv2_student_review` | 4 | `cv2_student_review_chk_1`, `cv2_student_review_moderation_ck`, `cv2_student_review_moderation_status_ck`, `cv2_student_review_scale_ck`, `cv2_student_review_timestamps_ck` | `cv2_student_review_course_id_2679fe50_fk_cv2_course_id(course_id)`, `cv2_student_review_ix1(campus_id, moderation_status, created_at)`, `cv2_student_review_moderated_by_id_12ccb92d_fk_auth_user_id(moderated_by_id)`, `cv2_student_review_offering_id_4a566017_fk_cv2_offering_id(offering_id)` |

## Composite foreign keys

All use protected default MySQL referential behavior. Nullable common-audience fields have their own row-shape checks.

| Constraint | Child columns | Parent columns |
| --- | --- | --- |
| `cv2_scope_class_fk` | `cv2_admission_scope(seat_class_id, seat_scheme_id)` | `cv2_seat_class(id, scheme_id)` |
| `cv2_scope_cycle_fk` | `cv2_admission_scope(counselling_cycle_id, seat_scheme_id)` | `cv2_counselling_cycle(id, seat_scheme_id)` |
| `cv2_cycle_scheme_fk` | `cv2_counselling_cycle(seat_scheme_id, authority_id, scheme_code)` | `cv2_seat_scheme(id, authority_id, scheme_code)` |
| `cv2_cutoff_round_fk` | `cv2_cutoff(round_id, counselling_cycle_id)` | `cv2_counselling_round(id, cycle_id)` |
| `cv2_cutoff_scope_fk` | `cv2_cutoff(admission_scope_id, counselling_cycle_id)` | `cv2_admission_scope(id, counselling_cycle_id)` |
| `cv2_audience_quota_fk` | `cv2_fee_audience(quota_id, seat_scheme_id)` | `cv2_quota(id, scheme_id)` |
| `cv2_audience_scheme_fk` | `cv2_fee_audience(seat_scheme_id, authority_id, scheme_code)` | `cv2_seat_scheme(id, authority_id, scheme_code)` |
| `cv2_class_category_fk` | `cv2_seat_class(category_id, scheme_id)` | `cv2_category(id, scheme_id)` |
| `cv2_class_quota_fk` | `cv2_seat_class(quota_id, scheme_id)` | `cv2_quota(id, scheme_id)` |
| `cv2_class_seat_pool_fk` | `cv2_seat_class(seat_pool_id, scheme_id)` | `cv2_seat_pool(id, scheme_id)` |
