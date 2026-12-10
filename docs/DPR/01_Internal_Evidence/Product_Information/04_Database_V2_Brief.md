# 04 — Database V2 Brief

## 1. Purpose and Scope
Covers Database V2 design (`core_v2/`), migration state, release architecture, and separation from Legacy Database V1 (`pathup_db`).

## 2. Relevant Original Documents
- `docs/PATHUP_CORE_DATABASE_V2_DESIGN.md` (`DOC-0062`, 2026-12-02)
- `docs/PATHUP_DATABASE_AUDIT.md` (`DOC-0063`, 2026-12-02)
- `backend_docs/.store/PATHUP_DATABASE_V2_PHYSICAL_SCHEMA.md` (`DOC-0025`)
- `backend_docs/.store/PATHUP_DATABASE_V2_MIGRATION_PLAN.md` (`DOC-0012`)
- `backend_docs/.store/phase-3a/PATHUP_DATABASE_V2_PHASE_3A_BLOCKER_RESOLUTION_REPORT.md` (`DOC-0032`, 2026-12-04)
- `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PHASE_3B_PILOT_PLAN.md` (`DOC-0036`, 2026-12-04)
- `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PRIVATE_PILOT_READINESS_REPORT.md` (`DOC-0037`, 2026-12-04)

## 3. Documented Product Intent
Replace unverified, schema-drifted legacy `pathup_db` data with a canonical, provenance-backed InnoDB catalog (`pathup_db_v2`) supporting field-level source citations (`FieldAssertion`, `AssertionEvidence`, `SourceLocator`), immutable `RecordVersion` history, release-pinned SQL projections, and strict human review before publication.

## 4. Directly Observed Repository Evidence
- `core_v2/` implements models across `models.py` (identity/geography/taxonomy), `academic.py` (exams/counselling/cutoffs/fee schedules/components), `outcomes.py` (accreditation/rankings/placements/scholarships/facilities/reviews), `governance.py` (sources/locators/versions/assertions/releases/cursor/projections), and `application.py` (`PublicReferenceProjection`, `CampusMembership`).
- 7 migrations (`0001_identity` through `0007_application_compatibility`) exist in `core_v2/migrations/`.
- Uncommitted working tree adds `is_authorized_owner_direct_publisher` (`core_v2/proposal.py:75-88`) and `publish_owner_direct` (`core_v2/publication.py:525-546`) gated by `PATHUP_V2_OWNER_DIRECT_PUBLISH_ENABLED`.

## 5. Existing Reported Test Evidence
- Phase 2A/2B/2C/3A disposable benchmarks (`DOC-0014`–`DOC-0023`, `DOC-0032`): verified 400 synthetic campuses, 5,000 offerings, 5,000 fee schedules, ~160k field assertions, 40 ordered burst publications, and privilege/trigger denial probes.
- Phase 3A capacity (`DOC-0032`): 5-target commit p95 `2,789 ms` (pass `<3s`), activation p95 `59.22s` (pass `<180s`), but Finder/FeeScopes/Search p95 (`639 ms`/`238 ms`/`170 ms`) missed the `150 ms` provisional target.

## 6. Existing Reported Deployment Evidence
- Phase 3B.0 (`DOC-0037`, 2026-12-04): `core_v2.0007` applied to local serving `127.0.0.1:13306/pathup_db_v2` (45 migrations, 87 Core tables, 317 indexes, 146 checks, 246 FKs), 8 serving MySQL principals + 8 views + 5 triggers installed, empty position-0 release `8b3b32b9-82b2-456e-94fe-9cd4bc986ebe` active on `:3100`.
- **Zero** real educational facts exist in `pathup_db_v2`. Public production deployment remains closed.

## 7. Applicable Environment
Local MySQL 9.6.0 on `127.0.0.1:13306` (`pathup_db_v2` serving + `test_pathup_db_v2_*` disposable), strictly isolated from legacy `pathup_db` on `:3306`.

## 8. Contradictions and Superseded Descriptions
- `DOC-0033` (Dec 3) withheld serving approval; `DOC-0037` (Dec 4) granted private infrastructure Go while holding real data and public rollout.
- Legacy `pathup_db` counts (`838` colleges, `4` published, `411` offerings) must never be reported as V2 coverage.
- Working tree's `owner_direct_publish` path conflicts with `DOC-0037:111` (which forbade founder single-person review/publish) unless restricted strictly to local rehearsal (`v2_rehearsal_cms.py`).

## 9. Known Limitations
- Independent reviewer and publisher human accounts are unassigned (`DOC-0037:107-108`).
- `400`-campus public read tail latency requires optimization or dedicated serving MySQL capacity before wider launch.
- Only 10 Karnataka campuses (4 legacy routes + 6 unselected) are planned for Phase 3B intake.

## 10. Questions Requiring Astra or Founder Review
1. Who will fill the independent Reviewer and Publisher roles for Phase 3B, or is single-owner direct publish intended for initial bootstrap?
2. How long will manual research-to-publication of 10+ Karnataka campuses take per institution?
3. What is the target timeline for migrating beyond the 4 legacy college routes and 78 editorial course IDs?
