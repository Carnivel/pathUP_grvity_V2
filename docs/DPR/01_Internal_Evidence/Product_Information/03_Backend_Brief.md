# 03 — Backend (`Path_Up`) Brief

## 1. Purpose and Scope
Covers the Django `6.0.2` / DRF `3.16.1` backend monolith in `Path_Up/pathup_backend/` (`colleges`, `cms`, `campus`, and `core_v2`).

## 2. Relevant Original Documents
- `Path_Up/backend_architecture.md` (`DOC-0004`)
- `docs/02_EXISTING_SYSTEM_AUDIT.md` (`DOC-0039`, 2026-11-30)
- `docs/PATHUP_DATABASE_AUDIT.md` (`DOC-0063`, 2026-12-02)
- `backend_docs/.store/phase-3a/PATHUP_DATABASE_V2_API_PARITY_MATRIX.md` (`DOC-0030`)
- `backend_docs/.store/PATHUP_DATABASE_V2_API_COMPATIBILITY_REPORT.md` (`DOC-0006`, 2026-12-03)

## 3. Documented Product Intent
Provide a high-performance REST backend for college discovery, search (Meilisearch), caching/trending/SEO aggregates (Redis), async jobs (Celery/Beat), editorial/catalog governance (`cms`), institutional attendance (`campus`), and Database V2 compatibility (`core_v2`).

## 4. Directly Observed Repository Evidence
- `colleges/`: 23+ models (`College`, `Course`, `CollegeCourse`, `OfferingFeeSchedule`, `CoursePublicMapping`, `CourseAlias`, `Career`, `Skill`, `ExamCutoff`, etc.), DRF endpoints (`colleges/urls.py`), `search_service.py` (MVCC snapshot rebuild + Redis Lua lock), `catalog_apply.py`, `importers.py`.
- `cms/`: 34 models across `0001`–`0008`, endpoints in `cms/urls.py`, `auth.py`, `mfa.py`, `outbox.py`, `webhooks.py`.
- `campus/`: 6 models (`Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, `InstitutionDemoLead`); `campus/views.py` lacks authentication.
- `core_v2/`: Untracked in `Path_Up`; implements normalized V2 schema, `catalog_api.py`, `campus_access.py`, `studio_compatibility.py`, `publication.py`, `handoff.py`.
- Two URL/settings profiles exist: legacy `settings.py` + `urls.py` vs V2 `settings_v2.py` + `urls_v2.py`/`urls_phase3a.py`.

## 5. Existing Reported Test Evidence
- Phase 1 (`DOC-0009`): 42/42 Django tests on isolated MySQL + Memurai.
- CMS V2 (`DOC-0050`, `DOC-0061`): `cms.tests`, `tests_phase1..5_m2`, `tests_editor_v2` suites documented; P0 verified 24/24 `cms` tests.
- Phase 3A Blocker Resolution (`DOC-0032`): 112 disposable backend tests + 11-test rerun passed; 140 legacy routes mapped in `DOC-0030`.

## 6. Existing Reported Deployment Evidence
- Local V2 private pilot (`DOC-0037`): 7 isolated Django loopback processes (`18100–18106`) verified against `pathup_db_v2`.
- Production Ubuntu VPS Gunicorn/Celery execution and live `pathup_db` parity are unverified.

## 7. Applicable Environment
Local Windows Python 3.13 (`requirements-v2-win-py313.txt`), MySQL 9.6.0, Memurai/Redis, Meilisearch v1.58.0; production Linux VPS unverified.

## 8. Contradictions and Superseded Descriptions
- `Path_Up/backend_architecture.md` (`DOC-0004`) covers only `colleges` and omits `cms`, `campus`, and `core_v2`.
- `urls_phase3a.py:48-66` disables legacy `cms` catalog Studio endpoints (`410 Gone`) in V2 mode, contradicting `DOC-0061` legacy Studio URL table.
- Legacy `pathup_db` had 2 missing `colleges` migrations and 39 live-only columns (`Course.trending` NOT NULL without default, `DOC-0063`).

## 9. Known Limitations
- Nested `Path_Up` repo is ahead/dirty relative to `d7ea6e4` (`core_v2/`, `settings_v2.py`, and CMS edits are uncommitted).
- `requirements.txt` at root is markdown links, not pinned packages (`requirements-v2-win-py313.txt` holds Windows pins).
- `core_v2` capacity benchmarks (`DOC-0032`) missed the 150 ms p95 read target under 400-campus shared-MySQL rehearsal load (`639 ms` Finder, `238 ms` Fee scopes, `170 ms` Search).

## 10. Questions Requiring Astra or Founder Review
1. Which backend profile (V1 `pathup_db` vs V2 `pathup_db_v2`) is currently live on `pathup.in`, if any?
2. What is the engineering plan to resolve V2 public read p95 tail latency before scaling past the 10-campus pilot?
3. When will uncommitted `Path_Up` V2 changes be committed and reconciled?
