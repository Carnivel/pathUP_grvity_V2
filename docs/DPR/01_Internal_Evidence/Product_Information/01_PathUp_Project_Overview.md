# 01 — PathUp Project Overview Brief

## 1. Purpose and Scope
Summarizes PathUp's overall identity, ecosystem structure, and development posture across the parent workspace (`e63ee60`) and nested `Path_Up` (`d7ea6e4`) checkout as of 2026-12-05.

## 2. Relevant Original Documents
- `docs/01_PRODUCT_OVERVIEW.md` (`DOC-0038`, 2026-11-30)
- `docs/03_SYSTEM_ARCHITECTURE.md` (`DOC-0040`, 2026-11-30)
- `docs/PATHUP_CMS_V2_COMPLETE_GUIDE.md` (`DOC-0061`)
- `docs/PATHUP_DATABASE_AUDIT.md` (`DOC-0063`, 2026-12-02)
- `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PRIVATE_PILOT_READINESS_REPORT.md` (`DOC-0037`, 2026-12-04)

## 3. Documented Product Intent
PathUp (`https://pathup.in`, tagline *"Where Potential Meets Opportunity"*) is an early-stage Indian EdTech and educational data intelligence initiative targeting higher-secondary students, undergraduate applicants, parents, and potentially educational institutions/commercial partners across Kerala, Karnataka, and Tamil Nadu (and framed nationally in some UI copy). Documented ecosystem components are PathUp Core, CMS, Insights, Intelligence, Institutional (`Campus`/`Acadamix`), and Database V2.

## 4. Directly Observed Repository Evidence
Codebase inspection confirms substantial engineering across Next.js `16.1.6` (`next_frontend/`) and Django `6.0.2` (`Path_Up/pathup_backend/`): student discovery routes, PathUp Studio (`/studio/*` + uncommitted `/studio/catalog-v2/`), `cms` (34 models, 8 migrations), `colleges`, `campus`, and uncommitted `core_v2` (7 migrations, 87 tables post-`0007`). Zero AI/LLM SDKs and zero billing/payment code exist.

## 5. Existing Reported Test Evidence
- P0 Editor V2 (`DOC-0050`): 24/24 Django `cms` tests, 19 Vitest tests, 3 Playwright E2E suites.
- Phase 3A/3B.0 (`DOC-0032`, `DOC-0037`): 112 disposable backend tests, 11 focused rerun tests, 28 Vitest tests (7 files), 7+ split-profile Playwright scenarios, and 40 ordered burst events. *(No test suites were executed during H1.)*

## 6. Existing Reported Deployment Evidence
Local loopback private serving infrastructure (`127.0.0.1:13306` `pathup_db_v2`, gateway `127.0.0.1:3100`) passed Phase 3B.0 acceptance on 2026-12-04 with an empty position-0 release. Live public production (`https://pathup.in`), hosting provider, DNS/TLS, and backups have **zero** verifiable evidence in the repository.

## 7. Applicable Environment
Split between local Windows development/disposable schemas (`:3306`, `:3200`), local private serving pilot (`:13306`, `:3100`), and unverified public production.

## 8. Contradictions and Superseded Descriptions
- `DOC-0038` Sec 11 marks Editorial CMS `PROPOSED`; superseded by Dec 1–2 `cms` & Studio V2 implementation.
- Qualitative evaluation (`DOC-0002`) cites `"10,00+ Colleges"` UI copy and Kerala-only framing, conflicting with `DOC-0063` (4 published legacy colleges) and Karnataka 10-campus pilot (`DOC-0037`).

## 9. Known Limitations
- Zero verified revenue, paying customers, or live traffic data in repo.
- `pathup_db_v2` contains 0 real educational rows; reviewer/publisher seats are unassigned (`DOC-0037`).
- Both parent and `Path_Up` working trees hold critical uncommitted V2 code.

## 10. Questions Requiring Astra or Founder Review
1. Legal entity status, founder roles, funding, expenses, and live `https://pathup.in` operational state (Founder).
2. Approved Year-1 commercial product scope across Core, Acadamix/Campus, Insights, and Intelligence (Founder + Astra).
3. Target launch geography (Kerala vs Karnataka pilot vs Tamil Nadu vs Pan-India) (Founder + Astra).
