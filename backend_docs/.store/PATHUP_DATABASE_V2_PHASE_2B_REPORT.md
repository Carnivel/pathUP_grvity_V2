# PathUp Core Database V2 Phase 2B Implementation Report

**3 December 2026 IST · Isolated local V2 review**

Phase 2B passed its acceptance checks. The target plan contained exactly `core_v2.0002_academic` and `core_v2.0003_outcomes`. Both applied successfully to the isolated `pathup_db_v2`. Post-apply inspection confirmed all 58 Core V2 tables were empty and their exact MySQL metadata matched the disposable upgrade. The 41-migration ledger was up to date, the health endpoint returned HTTP 200, and Redis, Celery routing and the empty Meilisearch index passed smoke checks. `pathup_db` still matches the accepted Phase 1 backup.

## Schema and migration graph

`core_v2.0002_academic` follows `0001_identity`. It adds 20 academic models and the two protected `Offering` year references. `core_v2.0003_outcomes` follows `0002_academic` and depends on the swappable Django user model for review moderation. It adds 17 outcomes models. Together they bring the V2 graph to 58 `cv2_` tables. The existing `0001_identity` migration was preserved. Both migrations are schema-only. [Academic migration](../../Path_Up/pathup_backend/core_v2/migrations/0002_academic.py) · [Outcomes migration](../../Path_Up/pathup_backend/core_v2/migrations/0003_outcomes.py)

| Package | Models |
| --- | --- |
| Academic cycles and dimensions | `AcademicYear`, `Exam`, `ExamCycle`, `CounsellingCycle`, `CounsellingRound`, `SeatScheme`, `Quota`, `Category`, `SeatPool`, `SeatClass` |
| Admission facts | `AdmissionScope`, `AdmissionWindow`, `AdmissionRequirement`, `Intake`, `RankList`, `Cutoff` |
| Fee facts and policy | `FeeAudience`, `FeeSchedule`, `FeeComponent`, `FeeDisplayPolicy` |
| Accreditation, ranking and placement | `AccreditationScheme`, `AccreditationAward`, `RankingEdition`, `RankingResult`, `PlacementCohort`, `PlacementMetric`, `PlacementEmployer` |
| Scholarships, campus and reviews | `Scholarship`, `ScholarshipWindow`, `ScholarshipScope`, `ScholarshipRule`, `Facility`, `CampusFacility`, `CampusMedia`, `CampusContent`, `RatingObservation`, `StudentReview` |

The model definitions and metadata inventory map each model to its physical table, keys, index columns and protected references. [Academic models](../../Path_Up/pathup_backend/core_v2/academic.py) · [Outcomes models](../../Path_Up/pathup_backend/core_v2/outcomes.py) · [Test results](PATHUP_DATABASE_V2_PHASE_2B_TEST_RESULTS.md)

## Decisions and enforcement

- Each counselling cycle references an explicit seat scheme edition. Ten protected composite foreign keys verify cycle authority and scheme code, seat class dimensions, the exact edition on admission scopes, cutoff round/cycle consistency, and fee quota ownership. A cutoff also requires an admission requirement that explicitly links its exam cycle. Rank list authority must be the exam or counselling authority. Codes are preserved in their respective source scopes.
- Common fees have an explicit common audience with NULL quota and scheme. The stored generated key prevents duplicate common audiences when MySQL would otherwise accept repeated NULLs in a unique index. Quota-specific tariffs carry the exact seat scheme edition. Academic year, cohort, study year, currency and audience remain separate keys. Study year is evidence-backed and no study duration is inferred.
- Fee calculations retain original basis and amount. Recurring nonannual charges need source-provided cadence for a positive annual equivalent. Confirmed zero remains explicit. Unknown and on-enquiry amounts remain NULL. Required, optional, one-time and refundable lines can be inspected separately. Comparisons require the same fee dimensions, effective date, chosen comparison basis, and component coverage. Alternatives require explicit selection. Full-program prices are used at their stated basis without annualization or extrapolation.
- MySQL enforces fact-key uniqueness, protected FKs, enum/check shapes, fee status and amount combinations, periods, numeric rank bounds, placement units, benefit types, and rating scales. Services handle polymorphic subtype checks, eligible scope, rank-list applicability, fee-policy overlaps, placement population consistency, media primacy, and conflicting exact scholarship scopes. Stable parent row locks serialize overlapping policy, placement, media, and scholarship fixture changes. Direct ORM writes can bypass service-only rules. The fixture service refuses to write outside explicitly scoped disposable V2 databases.
- Accreditation uses the exact organization, campus or offering named by the scheme. Placement counts, rates, and salary measurements preserve metric, scope, year, population and basis. Rates require a positive defined denominator. No aggregation is inferred across populations. Student reviews have a private moderation lifecycle and their own storage, separate from anchored institutional rating observations. Campus editorial content is stored as plain text and media entries require a rights code.

## Phase 2C handoff

Versionable facts retain stable `CatalogObject` anchors. `SourceRegistry`, `SourceDocument` and `SourceLocator` will identify rights and the precise source fragment. `RecordVersion` will bind each exact typed snapshot and `FieldAssertion` to its evidence and commit position. `EffectiveSelection` will select a version for a validity interval. Fee amendments will retain the same natural-grain anchor and create successive record versions and effective selections. The current typed record and Phase 2B intervals are not a publication ledger.

`CatalogPublication` will coordinate CMS proposal targets, receipts, snapshots and the transactional outbox through the existing authorization path. Public projections will be derived from committed releases. Correction reports, career/course publication links and merge decisions remain in their approved governance and bridge packages. Student review moderation remains private. No Phase 2B endpoint, Admin editor, Fee Atlas or predictor activation was added.

## Checkpoint and security

Both repositories remain on `feature/pathup-database-v2`. The encrypted Phase 2A recovery checkpoint is `.pathup-v2-local/phase-2b-before-20261203064914.zip.dpapi`, SHA-256 `113146892aba921bba1dfcd41d8ba67749a73bc6543b0261113e96a352fe7c8a`. The initial live V2 schema matched the 21-table Phase 2A baseline. Dedicated MySQL grants, authenticated Redis and the Meilisearch index were checked before changing the schema. The legacy schema, migration ledger and row fingerprints matched the accepted backup. Known legacy credential and Campus authorization items remain in the foundation report. [Foundation security findings](PATHUP_DATABASE_V2_FOUNDATION_REPORT.md)

New backend modules include `academic.py`, `outcomes.py`, `facts.py`, `fee_math.py`, `test_phase2b.py` and `benchmark_phase2b.py`. Phase 2B extends the typed registry, MySQL metadata inspector and disposable schema allowlist. The frontend change is confined to the existing Playwright scenario. It closes the offline tab before restoring connectivity so the original page cannot autosave the draft before recovery is tested. The assertion that the draft is recoverable in the new tab is unchanged. [Browser scenario](../../next_frontend/e2e/article-editor-v2.spec.js)

## Phase 2C readiness

The schema and validators are ready for review before Phase 2C implements evidence, version selection and CMS publication. No Phase 2B acceptance blockers remain. Public budget ranking still needs projection-level performance validation, and source rights, evidence and editorial policy need their own release approval. Implementation stopped at the Phase 2B checkpoint. [Performance report](PATHUP_DATABASE_V2_PHASE_2B_PERFORMANCE_REPORT.md)
