# Cross-Document Contradiction Report

**Prepared:** 2026-12-05 (Phase H1)  
**Scope:** Material internal contradictions across and within PathUp documents and codebase.

---

## 1. PathUp CMS Development Status (Cross-Document & Intra-Document Conflict)

- **Conflict A (Cross-Document):** `docs/01_PRODUCT_OVERVIEW.md` (`DOC-0038`, Sec 11, `2026-11-30`) and `refference_docs/05_PATHUP_CMS.md` (`DOC-0089`, `2026-11-30`) state that a dedicated Editorial CMS is `PROPOSED` with zero code and `CMS-01` (Wagtail vs custom Django) unresolved. Conversely, `docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md` (`DOC-0050`, `2026-12-01`), `docs/PATHUP_CMS_V2_COMPLETE_GUIDE.md` (`DOC-0061`), and `Path_Up/pathup_backend/cms/` + `next_frontend/src/app/studio/` prove a comprehensive custom Django + Tiptap Studio CMS (`34` models, `8` migrations, Phases 0–5) exists in code.
- **Conflict B (Intra-Document inside `docs/05_PATHUP_CMS_ARCHITECTURE.md` [`DOC-0042`, v2.1, `2026-12-01`]):** Sections 2 (`L57-62`), 6 (`L202-209`), and 24 (`L591-604`) were updated on 2026-12-01 to mark `cms`, PathUp Studio, and Article Editor V2 (`P0`, 22 blocks) as `IMPLEMENTED`. However, Sections 3.3 (`L98-106`), 4 (`L112-124`), 5.1/5.4 (`L164-196`), 7 (`L215-248`), and 27 (`L629-637`) retain stale November 30 wording marking Author/Reviewer/Publisher roles, `ArticleRevision`/`ClaimEvidence`, and `CMS-01` as `PROPOSED` and claiming guides come only from `guides.js`.
- **Conflict C (P0 vs Phases 1–5 Block Count):** `DOC-0050` reports **22** blocks (`block_schema_version = 3`), whereas `DOC-0061` reports **31** blocks (`V1–V4`). Inspection of `cms/blocks.py` confirms both are true for their respective milestones: P0 delivered 22 blocks (`V1–V3`), and Phases 1–3 added 9 `V4` educational/governance blocks (`22 + 9 = 31`).
- **Conflict D (Legacy CMS Endpoints vs V2 Compatibility Profile):** `DOC-0061` documents `/api/cms/studio/colleges/`, `/courses/`, `/corrections/`, `/proposals/`, `/imports/`. However, in the active V2 compatibility profile (`Path_Up/pathup_backend/pathup_backend/urls_phase3a.py:48-66`), those five legacy Studio route prefixes return `410 Gone` (`legacy_catalog_disabled`), redirecting workflows to `/studio/catalog-v2/` and `core_v2/studio_compatibility.py`.

## 2. Database V1 vs Database V2 & Rollout Readiness

- **Legacy Snapshot vs V2 Design & Serving State:** `docs/08_DATABASE_DESIGN.md` (`DOC-0045`, `2026-11-30`) describes V1 schema only; `docs/PATHUP_DATABASE_AUDIT.md` (`DOC-0063`, `2026-12-02`) measures legacy `pathup_db` (`838` colleges, `4` published, `85` courses, `411` offerings, `544` ratings `> 5`, `0` cutoffs, `2` missing migration files, `39` drift columns). Meanwhile `pathup_db_v2` (Phase 3B.0, `DOC-0037`, `2026-12-04`) has `0` real educational rows and an empty position-0 baseline release (`8b3b32b9-82b2-456e-94fe-9cd4bc986ebe`).
- **Phase 3A Withheld vs Phase 3B.0 Private Infra Go vs Uncommitted Working Tree:** `DOC-0033` (`2026-12-03`) withholds serving approval. `DOC-0037` (`2026-12-04`) grants **"Go for private infrastructure"** (applying `core_v2.0007`, 8 scoped MySQL accounts, loopback gateway `:3100`) while explicitly keeping **real data collection, independent reviewer/publisher assignment, and public production on hold**. Furthermore, the current uncommitted working tree adds `is_authorized_owner_direct_publisher` (`core_v2/proposal.py:75-88`) and `v2_rehearsal_cms.py` (`localhost:3200`), which bypasses two-person review under an explicit opt-in flag (`PATHUP_V2_OWNER_DIRECT_PUBLISH_ENABLED`)—diverging from the strict independent-reviewer separation rule stated in `DOC-0037` (`L111`) unless scoped strictly to rehearsal.

## 3. Course & Catalog Identity Conflict

- `next_frontend/src/data/coursesData.js` contains **78** numeric course IDs across **6** frontend streams (`engineering`, `medical`, `arts`, `science`, `commerce`, `law`), whereas legacy `pathup_db` holds **85** Core `Course` rows across **4** streams (`DOC-0063` Sec 4), with **zero** persisted `CoursePublicMapping` rows in legacy `pathup_db`. The V2 crosswalk (`DOC-0031`) keeps all 78 numeric routes as editorial-only until verified offerings exist.

## 4. PathUp Intelligence Implementation vs Vision

- `docs/07_PATHUP_INTELLIGENCE_ARCHITECTURE.md` (`DOC-0044`) describes an AI-assisted web/PDF research platform with source registry and automated conflict workflows, while explicitly noting zero LLM/crawler code exists (`L70-71`). `DOC-0029` (`2026-12-03`) and `core_v2/handoff.py` (`L1-152`) implement an HMAC-signed **draft-only Python adapter** (`v2_research_cms_draft`), but with no HTTP endpoint, queue, credentials, crawler, or AI extractor enabled.

## 5. Security & Campus Access Controls

- `docs/09_SECURITY_ARCHITECTURE.md` (`DOC-0046`) and `DOC-0063` flag `campus/views.py` (`L68-205`) as unauthenticated (`AnonRateThrottle` only) and `settings.py` (`L32, L98, L125, L261`) as containing literal secrets, `CORS_ALLOW_ALL_ORIGINS = True`, and Sentry `send_default_pii=True`. Those issues **still exist in the legacy `settings.py` and `campus/views.py` files**, whereas the new V2 profile (`settings_v2.py` + `core_v2/campus_access.py` + `next_frontend/src/app/api/campus/[...path]/route.js`) implements env-injected secrets, JWT/session auth, `CampusMembership` tenancy, and SQL `FOR SHARE` checks.

## 6. Product Positioning & Geographic Scope Conflicts

- **India-Only vs Study Abroad:** `Home` page FAQ / `DOC-0038` (`L592`) positions PathUp as 100% focused on Indian colleges/exams, whereas `refference_docs/01` & `06` mention study-abroad, IELTS, and visa assistance.
- **Kerala vs South India vs Pan-India:** `PathUP_Website_Evaluation.txt` (`DOC-0002`) calls PathUp *"Kerala's Smartest College Discovery Platform"*; `acadamixConfig.js` lists Kochi, Alappuzha, Trivandrum; `DOC-0037` targets a **10-campus Karnataka** pilot (`945`, `1026`, `1659`, `1667` + 6 pending); and frontend copy frames PathUp as *"India's College Discovery Platform"* (`10,00+ Colleges` typo noted in `DOC-0002`).
- **PathUp Insights Identity (`INS-01`):** `DOC-0043` explicitly flags ambiguity between `/api/insights/fee-atlas/` + SEO aggregates vs `/guides` editorial content vs a combined product.
- **Institutional / Acadamix Scope:** `/solutions` and `pathup_Acadamix` market a multi-module Campus ERP (`attendance`, `timetables`, `fees`, `parent portal`, `biometric`), while backend code implements only attendance/batches/leads (`campus/` & `core_v2/campus_access.py`) and zero billing/SaaS subscription logic exists.
