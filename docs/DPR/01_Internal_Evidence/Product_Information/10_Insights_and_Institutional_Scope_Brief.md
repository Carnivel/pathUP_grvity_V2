# 10 — Insights and Institutional (`Campus` / `Acadamix`) Scope Brief

## 1. Purpose and Scope
Captures the two major product-scope ambiguities requiring founder and Astra resolution: **PathUp Insights** (`INS-01`) and **PathUp Institutional (`Campus` / `Acadamix`)**.

## 2. Relevant Original Documents
- `docs/06_PATHUP_INSIGHTS_ARCHITECTURE.md` (`DOC-0043`, 2026-11-30)
- `docs/01_PRODUCT_OVERVIEW.md` (`DOC-0038`, Sec 6.3, 6.5, 9, 11)
- `backend_docs/.store/PATHUP_DATABASE_V2_SECURITY_HARDENING_REPORT.md` (`DOC-0027`, 2026-12-03)
- `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PRIVATE_PILOT_READINESS_REPORT.md` (`DOC-0037`, 2026-12-04)

## 3. Documented Product Intent
- **PathUp Insights:** Unify regional guides, affordability benchmarks (Fee Atlas), SEO summaries, source citations, and discovery-conversion analytics (`DOC-0043`).
- **PathUp Institutional (`Acadamix` / `Campus`):** Provide Indian colleges, schools, and coaching centers with attendance/batch tracking, CSV registers, and planned ERP modules (timetables, fees/receipts, parent SMS alerts, analytics, biometric/RFID).

## 4. Directly Observed Repository Evidence
- **Insights:** Backend implements `/api/insights/fee-atlas/` (`FeeAtlasAPIView` / `core_v2` `FeeAtlas`) and `/api/seo/*` (`seo_views.py`); frontend implements `/fee-atlas`, `/guides` (static `guides.js` fallback + CMS public API), and `/explore/[slug]` (`SEOLandingPage`). Onward conversion analytics and freshness queues have zero code.
- **Institutional (`Campus` / `Acadamix`):** Frontend `/solutions` (`modulesData.js`) lists 3 built + 6 upcoming modules and submits `InstitutionDemoLead`. Legacy `campus/views.py` has unauthenticated attendance overview/mark/export; V2 `core_v2/campus_access.py` + `api/campus/[...path]/route.js` enforces JWT + `CampusMembership` (`viewer`, `faculty`, `manager`) + SQL `FOR SHARE`. Zero billing or upcoming ERP module code exists.

## 5. Existing Reported Test Evidence
- `DOC-0032` & `DOC-0037` report disposable & serving V2 tests passing for `core_v2/campus_access.py` tenant isolation, SQL triggers, and Fee Atlas/SEO routes.
- `DOC-0061` reports Phase 4 SEO tests (`cms.tests_phase4`, `revalidate-prod.mjs`).

## 6. Existing Reported Deployment Evidence
- Local `pathup_db` (`DOC-0063`) had 0 rows in all 6 `campus` tables.
- Local serving `pathup_db_v2` (`DOC-0037`) installed `pathup_pilot_campus` role and `cv2_campus_membership` table (empty; no private Campus transfer in Phase 3B pilot).

## 7. Applicable Environment
Dual V1/V2 codebase; no active tenant institutions verified.

## 8. Contradictions and Superseded Descriptions
- `DOC-0043` flags `INS-01` ambiguity: `"Insights"` denotes `/api/insights/fee-atlas/` + SEO APIs in Core vs `/guides` editorial hub (`"Guides & Insights"` in Navbar).
- `/solutions` showcases 9 Acadamix ERP modules and footer links `"Pricing & Plans"`, whereas only attendance/batch/lead endpoints exist in backend.
- Legacy `campus/views.py` remains unauthenticated while V2 `campus_access.py` is tenant-isolated.

## 9. Known Limitations
- Including unbuilt Acadamix ERP SaaS revenue or standalone Insights revenue in a DPR financial model without founder confirmation would misrepresent current readiness.

## 10. Questions Requiring Astra or Founder Review
1. **`INS-01`:** What is PathUp Insights commercially and structurally (editorial `/guides`, Fee Atlas/SEO inside Core, or a distinct product)?
2. **Institutional Scope:** Is PathUp Acadamix/Campus part of the immediate Year-1 DPR commercial scope, a future Phase 2 product, or excluded from the student-platform DPR?
3. **Tenant Readiness:** Are any pilot institutions signed up to test `/campus`?
