# 02 — Student Platform (PathUp Core) Brief

## 1. Purpose and Scope
Covers the public student-facing web experience (`next_frontend/src/app/*`) and its Core discovery, comparison, course, exam, career, and utility calculator flows.

## 2. Relevant Original Documents
- `docs/04_PATHUP_CORE_ARCHITECTURE.md` (`DOC-0041`, 2026-11-30)
- `docs/11_UI_UX_DESIGN_SYSTEM.md` (`DOC-0048`, 2026-11-30)
- `backend_docs/.store/PATHUP_DATABASE_V2_API_COMPATIBILITY_REPORT.md` (`DOC-0006`, 2026-12-03)
- `backend_docs/.store/PATHUP_DATABASE_V2_FRONTEND_INTEGRATION_REPORT.md` (`DOC-0010`, 2026-12-03)
- `backend_docs/.store/phase-3a/PATHUP_DATABASE_V2_COURSE_ID_CROSSWALK.md` (`DOC-0031`, 2026-12-04)

## 3. Documented Product Intent
Provide free, ungated Indian higher-education discovery: college search/filtering, profile tabs (courses, fees, cutoffs, placements, reviews), 5-college comparison, Fee Atlas, Cutoff Predictor, free calculators, career/exam/course guides, and future student accounts, shortlists, counselling (`/admissions`), and ambassador referrals (`/ambassador`).

## 4. Directly Observed Repository Evidence
- Implemented Next.js App Router pages: `/`, `/colleges`, `/colleges/[slug]`, `/compare`, `/fee-atlas`, `/predictor`, `/courses`, `/courses/[slug]`, `/courses/[slug]/[state]`, `/exams`, `/exams/[slug]`, `/careers`, `/careers/[slug]`, `/guides`, `/guides/[slug]`, `/explore/[slug]`, `/scholarships`, `/tools/*` (5 calculators).
- Static fallback datasets: `coursesData.js` (`78` unique numeric IDs across `6` streams), `guides.js` (`12` guide slugs), `examsData.js`, `careersData.js`, `collegesData.js`.
- `catalogMode.js` toggles `CORE_V2_PREVIEW` (`NEXT_PUBLIC_PATHUP_CORE_V2 === '1'`).
- `/admissions/page.jsx` is a 15-line placeholder; `/ambassador/page.jsx` submits only to `console.log`. Student accounts and mobile app have zero code.

## 5. Existing Reported Test Evidence
- `DOC-0010`, `DOC-0032`, `DOC-0037` report Vitest (28 tests across 7 files) and Playwright scenarios covering Finder filters, Fee Atlas, Predictor, course editorial-only routes, and unavailable states under disposable V2.

## 6. Existing Reported Deployment Evidence
Loopback private gateway (`127.0.0.1:3100`, `DOC-0037`) serves homepage, `/courses`, Finder, and Fee Scopes against empty position-0 `pathup_db_v2` without browser basic auth. Public `https://pathup.in` deployment and traffic are unverified.

## 7. Applicable Environment
Supports Legacy V1 API mode (`NEXT_PUBLIC_PATHUP_CORE_V2 != '1'`), offline static JS fallback, and V2 preview mode (`CORE_V2_PREVIEW`).

## 8. Contradictions and Superseded Descriptions
- `coursesData.js` uses `78` numeric IDs and `6` streams vs legacy MySQL `85` courses and `4` streams (`DOC-0063`), with `0` persisted `CoursePublicMapping` rows in Dec 2 audit.
- `Home` FAQ states 100% India focus, conflicting with international study-abroad mentions in `refference_docs/01` & `06`.

## 9. Known Limitations
- Legacy `pathup_db` had only 4 published colleges, 544 ratings `> 5` displayed on a 5-point UI scale, 0 cutoffs, and 3 undated ₹80,000 fee rows (`DOC-0063`).
- `pathup_db_v2` currently serves 0 real institutions/courses (`DOC-0037`).
- `api.js` silently falls back to static sample data when backend is unreachable.

## 10. Questions Requiring Astra or Founder Review
1. What is the realistic timeline and cost to populate `pathup_db_v2` beyond the 10-campus Karnataka pilot?
2. Should `/admissions` and `/ambassador` be part of Year-1 GTM or deferred?
3. What live analytics (GA4/Search Console/traffic) exist for `pathup.in` today?
