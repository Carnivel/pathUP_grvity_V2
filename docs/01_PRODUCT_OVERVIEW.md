# 01 — PathUp Product Overview

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Overview](#2-executive-overview)
- [3. Vision, Mission and Objectives](#3-vision-mission-and-objectives)
  - [3.1 Vision](#31-vision)
  - [3.2 Mission](#32-mission)
  - [3.3 Strategic Objectives](#33-strategic-objectives)
- [4. Problem Definition](#4-problem-definition)
  - [4.1 Student-Side Problems](#41-student-side-problems)
  - [4.2 Institution-Side Problems](#42-institution-side-problems)
  - [4.3 Validation Status of Problem Statements](#43-validation-status-of-problem-statements)
- [5. Target Users and Stakeholders](#5-target-users-and-stakeholders)
- [6. Product Ecosystem](#6-product-ecosystem)
  - [6.1 PathUp Core](#61-pathup-core)
  - [6.2 PathUp CMS](#62-pathup-cms)
  - [6.3 PathUp Insights](#63-pathup-insights)
  - [6.4 PathUp Intelligence](#64-pathup-intelligence)
  - [6.5 PathUp Institutional (PathUp Campus / PathUp Acadamix)](#65-pathup-institutional-pathup-campus--pathup-acadamix)
- [7. Product Relationships and Ecosystem Interaction](#7-product-relationships-and-ecosystem-interaction)
- [8. How PathUp Operates](#8-how-pathup-operates)
  - [8.1 Student Workflow](#81-student-workflow)
  - [8.2 Institution Workflow](#82-institution-workflow)
  - [8.3 Internal PathUp Workflow](#83-internal-pathup-workflow)
- [9. Business Model and Revenue Sources](#9-business-model-and-revenue-sources)
- [10. Market and Geographic Strategy](#10-market-and-geographic-strategy)
- [11. Product Development Status](#11-product-development-status)
- [12. Strategic Roadmap](#12-strategic-roadmap)
- [13. Product Principles](#13-product-principles)
- [14. Risks, Assumptions and Dependencies](#14-risks-assumptions-and-dependencies)
- [15. Glossary](#15-glossary)
- [16. References and Related Documents](#16-references-and-related-documents)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp Product Overview |
| **Document ID** | `PATHUP-DOC-01` |
| **Version** | `2.0` (Reconstructed from verified codebase audit and historical documentation) |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Document Status** | Baseline Draft — Pending Founder & Owner Sign-Off |
| **Intended Audience** | Software Engineers, System Architects, UI/UX Designers, Product Owners, Business Stakeholders, AI Coding Agents |
| **Related Documentation** | `02_EXISTING_SYSTEM_AUDIT.md`, `03_SYSTEM_ARCHITECTURE.md`, `04_PATHUP_CORE.md`, `05_PATHUP_CMS.md`, `06_PATHUP_INSIGHTS.md`, `07_PATHUP_INTELLIGENCE.md`, `08_DATABASE_DESIGN.md`, `09_SECURITY_ARCHITECTURE.md`, `10_INFRASTRUCTURE_DEPLOYMENT.md`, `11_UI_UX_DESIGN_SYSTEM.md`, `12_DEVELOPMENT_ROADMAP.md`, `13_API_ARCHITECTURE.md`, `14_QA_TESTING.md` (currently archived in `refference_docs/`) |

---

## 2. Executive Overview

**PathUp** ("Where Potential Meets Opportunity") is a two-sided education technology ecosystem under active development, designed primarily for the Indian higher-education and academic operations market.

Its primary purpose is twofold:

1. **Student-Facing Discovery and Decision Support (`PathUp Core` and `PathUp Insights`)**: Enable higher-secondary students, undergraduate applicants, and families to discover colleges, explore courses and career paths, evaluate total and annual tuition budgets, estimate admission chances from entrance exam ranks, and use free academic utilities without login barriers.
2. **Institution-Facing Operational Software (`PathUp Institutional`, branded in code as `PathUp Campus` / `PathUp Acadamix`)**: Provide Indian colleges, schools, coaching institutes, and polytechnics with web-based administrative tools—starting with batch management, period-wise attendance tracking, threshold-based eligibility monitoring (75% rule), and CSV register exports.

Behind these two public-facing surfaces sit three internal operational pillars—**PathUp CMS** (editorial authoring, fact verification, and publishing), **PathUp Intelligence** (educational data collection, normalization, verification, and enrichment), and **PathUp Insights** (structured editorial guidance and organic search acquisition).

### Value Proposition Across the Ecosystem

- **For Students and Guardians**: Consolidates scattered institutional facts—fees, seat intake, cutoffs, accreditations, facilities, and entrance exam timelines—into one searchable, unauthenticated workspace with transparent comparison tools and calculators.
- **For Educational Institutions**: Combines public discoverability (accurate institutional profiles in PathUp Core) with lightweight academic administration software (PathUp Institutional), while maintaining a strict data boundary between public catalog records and restricted student attendance or administrative records.
- **For Internal Operations**: Replaces ad-hoc spreadsheet updates with structured catalog administration, traceable source verification, and eventually a dedicated editorial and data-enrichment pipeline.

> [!IMPORTANT]
> **Implementation vs. Aspiration**: While PathUp's student discovery portal, calculators, Fee Atlas, Cutoff Predictor, and Campus attendance prototype exist in source code, several ecosystem products—specifically a dedicated editorial CMS, an automated Intelligence pipeline, tenant-isolated institutional billing/receipts, and all commercial revenue streams—remain **PLANNED**, **PROPOSED**, or **NEEDS VERIFICATION**. This document separates verified implementation from unverified plans throughout.

---

## 3. Vision, Mission and Objectives

### 3.1 Vision

PathUp's long-term vision (as stated across the reference documentation and platform copy) is to become a unified, trusted digital infrastructure connecting students across India—and eventually international education pathways—with verified academic institutions, career guidance, and operational campus software.

### 3.2 Mission

PathUp's mission is to reduce information asymmetry in higher-education decision-making and modernize day-to-day academic administration by:

- Giving every student, regardless of location or financial background, free and ungated access to verified college, course, fee, cutoff, and career data.
- Requiring traceable, dated evidence for high-stakes educational claims (fees, eligibility, cutoffs, and admission deadlines).
- Equipping Indian educational institutions—especially regional colleges, schools, and coaching centers—with accessible digital tools for attendance and academic operations.

### 3.3 Strategic Objectives

| Horizon | Objective | Verification Basis |
|---|---|---|
| **Immediate** | Stabilize the Core discovery codebase by reconciling the frontend (`next_frontend/`) and nested backend (`Path_Up/pathup_backend/`) working trees, fixing error/fallback states, and establishing test and deployment baselines. | Evidenced in `refference_docs/02_EXISTING_SYSTEM_AUDIT.md` and `12_DEVELOPMENT_ROADMAP.md` |
| **Immediate** | Enforce authentication and multi-tenant isolation on `campus` endpoints before onboarding any real institutional student data. | Critical gap documented in `09_SECURITY_ARCHITECTURE.md` and `campus/views.py` |
| **Near-Term** | Align data ownership across Django models and Next.js static datasets (courses, careers, exams, guides, scholarships) so all public catalog entities derive from one authoritative source. | Evidenced by split between `colleges/models.py` and `next_frontend/src/data/*.js` |
| **Near-Term** | Establish verified editorial publishing (`PathUp CMS`) and structured regional guides (`PathUp Insights`), migrating static guides (`src/lib/data/guides.js`) into a reviewed publication workflow. | Proposed in `refference_docs/01`, `05`, `06` |
| **Medium-Term** | Launch an institutional pilot of `PathUp Acadamix` / `Campus` with expanded administrative modules (fee/receipt tracking, timetables, staff/parent roles) and validate B2B SaaS retention. | Proposed in `modulesData.js`, `08_DATABASE_DESIGN.md`, `12_DEVELOPMENT_ROADMAP.md` |
| **Medium-Term** | Operationalize `PathUp Intelligence` with provenance-tracked data collection, conflict review, and versioned handoffs to Core. | Proposed in `07_PATHUP_INTELLIGENCE.md` |
| **Long-Term** | Scale regionally from Kerala and South India hubs to pan-India coverage and explore international education, AI-driven personalization, mobile applications, and ancillary student-service referrals. | Referenced in `README.md`, `about/page.jsx`, `01_PRODUCT_OVERVIEW.md` |

---

## 4. Problem Definition

PathUp addresses interconnected problems on both sides of the education ecosystem. In accordance with evidence standards, problems below are classified as **Observed / Code-Evidenced** (directly motivating implemented features or documented in workspace audits) versus **Assumed / Requiring Validation** (strategic hypotheses not yet backed by user research or commercial metrics).

### 4.1 Student-Side Problems

1. **Difficulty Discovering Suitable Colleges**: Students must navigate hundreds of state, central, aided, and private colleges across multiple affiliating universities and regulatory bodies (AICTE, NAAC, NBA) without a unified regional filter.
2. **Fragmented Educational Information**: Fee structures, seat intake, entrance cutoffs, hostel availability, and exam deadlines are scattered across PDF prospectuses, state counseling portals (e.g., CEE Kerala for KEAM, KEA for KCET, JoSAA), and ad-heavy aggregator directories.
3. **Difficulty Comparing Courses and Institutions**: Institutions report tuition differently (annual vs. whole-course, tuition-only vs. hostel-inclusive), making apples-to-apples affordability and outcome comparisons difficult.
4. **Lack of Structured Career Guidance**: Higher-secondary students frequently choose degrees without understanding long-term job roles, required skills, salary bands, or industry demand.
5. **Difficulty Navigating Admission-Related Opportunities and Gated Portals**: Many existing education portals gate basic tools (cutoff estimators, fee comparisons) behind mandatory phone-number lead forms, creating friction and mistrust.

### 4.2 Institution-Side Problems

1. **Administrative Inefficiencies**: Colleges, coaching centers, and tuition institutes often rely on paper registers or disconnected spreadsheets for daily operations.
2. **Fragmented Student Management**: Managing batch-wise student rosters across departments, semesters, and academic years leads to duplicate records and slow reporting.
3. **Attendance and Fee Management Difficulties**: Universities in India commonly mandate minimum attendance thresholds (such as 75% for exam eligibility). Tracking period-wise attendance, identifying shortage cases early, generating audit-ready registers, and reconciling fee installments manually is error-prone.
4. **Limited Digital Infrastructure**: Smaller regional colleges, schools, and training centers often lack dedicated engineering teams or affordable, India-specific ERP software.
5. **Difficulty Maintaining an Effective Digital Presence**: Institutions struggle to keep course offerings, fee revisions, campus media, and cutoff data accurate across external search engines and student directories.

### 4.3 Validation Status of Problem Statements

| Problem Area | Classification | Evidence / Validation Gap |
|---|---|---|
| Scattered college, fee, and cutoff data in India | **Observed in Product Scope** | Directly targeted by implemented `FeeAtlasAPIView`, `CutoffPredictorAPIView`, `CollegeComparisonAPIView`, and `CollegeCorrectionReport` models. |
| Gated-portal friction for student utilities | **Design Hypothesis** | `Home.jsx` and `predictor/page.jsx` explicitly position "100% Ungated & Free" as a differentiator; user conversion impact is not yet measured. |
| Regional institution need for 75% attendance tracking | **Partially Evidenced / Hypothesis** | Implemented in `campus/models.py` and `acadamixConfig.js`; actual institutional willingness-to-pay and pilot feedback are **NEEDS VERIFICATION**. |
| Institutional fee/receipt and timetable pain points | **Assumption Requiring Validation** | Marketed on `/solutions` (`modulesData.js`) and proposed in `08_DATABASE_DESIGN.md`, but no customer interviews, signed pilots, or backend implementation exist yet. |
| Demand for structured career/abroad guidance | **Assumption Requiring Validation** | Static `/careers` and `/guides` pages exist, but traffic, engagement, and student comprehension metrics are **NEEDS VERIFICATION**. |

---

## 5. Target Users and Stakeholders

PathUp serves distinct user groups with fundamentally different workflows, trust expectations, and data-access boundaries.

| Stakeholder Group | Primary Needs | Key Problems | How PathUp Serves Them | Ecosystem Relationship |
|---|---|---|---|---|
| **Higher-Secondary Students (Class 11–12 & 12th Graduates)** | Explore career options, understand stream-to-degree paths, track entrance exams (JEE, NEET, KEAM, KCET, CUET), and prepare study plans. | Overwhelmed by post-12th choices; lack reliable career-to-course mapping; face aggressive lead-capture sites. | **Implemented**: Free career explorer (`/careers`), exam hub (`/exams`), guides (`/guides`), study timetable & percentile calculators (`/tools`). **Planned**: School Ambassador tools (`/ambassador` UI exists; backend missing) and personalized recommendations. | Primary top-of-funnel student audience; potential peer advocates via the Ambassador program. |
| **Undergraduate & Degree Applicants** | Filter verified colleges by state/city/stream/budget, estimate admission odds by rank/category/quota, compare shortlists, and track scholarships. | Incompatible fee figures, opaque closing ranks across quotas (AI/HS/OS), and unreliable college claims. | **Implemented**: College Finder (`/colleges`), Meilisearch global search, 5-college Compare (`/compare`), India Fee Atlas (`/fee-atlas`), Cutoff Predictor (`/predictor`), Scholarships (`/scholarships`), correction reporting. **Planned**: Saved shortlists, counselling (`/admissions`). | Core discovery consumer; drives organic traffic, view-based trending signals, and future referral conversions. |
| **Parents and Guardians** | Verify total financial commitment (tuition + hostel + loan EMI), institutional legitimacy (NAAC/NBA/ownership), and safety/campus life. | Fear of hidden fees, unaccredited institutions, and inaccurate placement claims. | **Implemented**: Fee Atlas (Total vs. Annual toggle), Education Loan EMI Calculator, accreditation/ownership filters, comparison matrix. **Proposed**: Acadamix Parent Portal & SMS shortage alerts (`modulesData.js`). | Joint decision-maker with students; key trust gatekeeper for both Core and Institutional alerts. |
| **Colleges and Universities** | Maintain accurate public course/fee/cutoff profiles, attract qualified applicants, and manage semester-wise attendance and department operations. | Outdated public listings across third-party sites; manual attendance registers for 75% university audits. | **Implemented**: Public college profile pages (`/colleges/[slug]`), correction workflow, Campus attendance portal (`/campus`). **Proposed**: Labelled promotions, admission referrals, full Acadamix modules. | Dual-sided partner: listed as public catalog entities in Core and potential SaaS/referral clients in Institutional. |
| **Tuition Centres, Schools & Training Institutions** | Manage daily batch attendance, student rosters, timetables, fee installments, and parent communication with minimal IT overhead. | Heavy manual registers, missed-class tracking delays, fee reconciliation errors, lack of affordable local ERP. | **Implemented**: `Institution` type supports `College`, `School`, and `Coaching` (`campus/models.py`); `/solutions` includes `Polytechnic / ITI`. **Planned**: Fee/receipt workflows, timetables, parent SMS alerts. | Target B2B SaaS customers for `PathUp Institutional` (`Acadamix`). |
| **Institutional Administrators** | Configure institution thresholds (e.g., `min_attendance_pct`), manage departments/batches/rosters, review shortage lists, and export audit CSVs. | Lack of cross-department visibility; difficulty enforcing tenant/role access safely. | **Implemented**: `/campus` batch & threshold tracking, CSV export, `/solutions` onboarding lead form. **Planned**: Role-based admin portal, fee/receipt oversight, analytics dashboard. | Tenant owner and billing/renewal decision-maker for `PathUp Institutional`. |
| **Teachers and Institutional Staff** | Mark period-wise attendance quickly (Present/Absent/Late), view assigned batches, and flag at-risk students before exam forms lock. | Time lost on paper roll-calls and manual percentage calculations. | **Implemented**: Period-wise marking grid with "Mark All Present/Absent" controls (`campus/page.jsx`, `MarkAttendanceAPIView`). **Planned**: Teacher-scoped auth, timetable/exam rosters. | Daily operational users of `PathUp Institutional`. |
| **Internal PathUp Administrators** | Curate and publish college catalogs, verify correction reports, author/review/publish editorial guides, manage data imports, and operate infrastructure. | Manual CSV/Excel imports can create duplicate labels; no dedicated editorial revision workflow or fact-review UI yet. | **Implemented**: Django Admin + Jazzmin (`admin_site.py`), bulk publish/unpublish, `CollegeCorrectionReportAdmin`, CLI importers. **Planned**: Dedicated CMS & Intelligence review workbenches. | Internal custodians of data accuracy, editorial integrity, and platform security. |

---

## 6. Product Ecosystem

Across the codebase and historical documentation, PathUp is structured into five distinct product areas. Each area is documented below with strict separation between **currently implemented** functionality and **planned/proposed** capabilities.

---

### 6.1 PathUp Core

#### 1. Purpose
`PathUp Core` is the public, student-facing educational discovery and decision-support platform. It serves as the authoritative public catalog of institutions, courses, cutoffs, and student utilities.

#### 2. Target Users
- Higher-secondary students (Class 11–12 and graduates)
- Undergraduate and postgraduate applicants
- Parents and guardians
- School Ambassadors (proposed student-representative tier)

#### 3. Problems Addressed
- Fragmented college, course, fee, and entrance exam data across India.
- Inability to compare colleges side-by-side across fees, facilities, and placements.
- Lack of transparent, unauthenticated rank-to-college cutoff and budget-to-college tools.

#### 4. Core Responsibilities
- Own public college identity (`College` model, managed slugs, `draft` vs. `completed` publication state via `PublishedCollegeManager`).
- Provide high-speed search (Meilisearch + MySQL hydration), multi-faceted filtering, and side-by-side comparison.
- Power student decision utilities (Fee Atlas, Cutoff Predictor, and browser-side academic/financial calculators).
- Accept public data-correction reports (`CollegeCorrectionReport`) for internal review.
- Expose a clean read contract for editorial references (`PathUp Insights` / `CMS`) and accept vetted updates from `PathUp Intelligence` (proposed mediation boundary).

#### 5. Major Capabilities
- **College Discovery & Profiles**: Filterable directory (`/colleges`) by name, state, city, district, stream, degree, ownership type (`Government`, `Private`, `Aided`), accreditation, entrance exam, tuition fee range, and rating. Detail pages (`/colleges/[slug]`) render 10 tabs (Overview, Courses & Fees, Gallery, Admissions, Placements, Cutoffs, Scholarships, Campus Life, Reviews, FAQ) and Schema.org `CollegeOrUniversity` JSON-LD.
- **Instant Typo-Tolerant Search & Trending**: Global search modal (`Ctrl+K`) and `/api/colleges/search/` powered by Meilisearch; `/api/colleges/trending/` powered by Redis Sorted Sets with IP-guarded view counting.
- **College Comparison**: Persistent comparison basket (`CompareContext` + `CompareBasketBar`) and `/compare` page comparing up to **5** colleges across Overview, Courses & Fees, Placements, and a dynamic Facilities Matrix. *(Note: `about/page.jsx` states "Compare up to 6 at once", conflicting with the 5-college limit enforced in `CompareContext.jsx` and `CollegeComparisonAPIView`.)*
- **India Fee Atlas (`/fee-atlas`, `/api/insights/fee-atlas/`)**: Filters colleges by degree (`B.Tech`, `M.Tech`, `MBA`, `MCA`, `BBA`, `BCA`, `MBBS`, `B.Arch`), annual vs. whole-course budget slider, state medians, ownership, and accreditation.
- **Cutoff & Rank Predictor (`/predictor`, `/api/predictor/`)**: Ungated predictor classifying college-course offerings across up to 3 latest years into `Safe`, `Moderate`, and `Ambitious` bands by exam, rank, category, gender, and `AI`/`HS`/`OS` quota.
- **Student Calculators Hub (`/tools`)**: Five client-side tools—Attendance 75% Calculator, CGPA-to-Percentage Calculator (26+ Indian university formulas), Percentile-to-Rank Estimator, Education Loan EMI Calculator, and Study Timetable Generator.
- **Courses, Exams, Careers & Scholarships Catalogs**: Browsable pages (`/courses`, `/courses/[slug]`, `/courses/[slug]/[state]`, `/exams`, `/exams/[slug]`, `/careers`, `/careers/[slug]`, `/scholarships`), plus course comparison modal (up to 3 courses).
- **Public Correction Intake**: `/api/colleges/<slug>/report-correction/` lets users flag outdated fees, intake, or college fields.

#### 6. Dependencies on Other PathUp Products
- **PathUp CMS**: Currently relies on Django Admin for college profile curation; future articles in Insights will link to Core college/course slugs.
- **PathUp Intelligence**: Depends on CSV/Excel importers and enrichment scripts today; planned to receive reviewed, versioned catalog updates.
- **PathUp Insights**: Shares SEO landing endpoints (`/api/seo/*`) and receives onward discovery traffic from guides.
- **PathUp Institutional**: Strictly decoupled at the data layer; Navbar provides a navigation link (`/solutions`, "For Institutions") without sharing student PII.

#### 7. Current Implementation Status
**IMPLEMENTED (Core Discovery, Fee Atlas, Predictor, Compare, Tools) / PARTIALLY IMPLEMENTED (Courses, Admissions, Ambassador)**:
- College directory, detail, search, compare, trending, Fee Atlas, Predictor, correction reporting, and 5 student calculators are implemented in source code (`next_frontend/` + `Path_Up/pathup_backend/colleges/`).
- **Important Gaps Verified in Source**:
  - `/courses`, `/exams`, `/careers`, and `/scholarships` currently read static frontend JS files (`src/data/*.js`) rather than Django models. `courseApi.js` references `/courses/<slug>/states/` and `/seo/top-course-states/`, which do not exist in `colleges/urls.py`.
  - `/admissions` is a 15-line placeholder page.
  - `/ambassador` renders a complete UI and form, but submission only executes `console.log(...)` with no backend persistence or referral tracking.
  - When backend APIs are unreachable or unseeded, `api.js`, `fee-atlas/page.jsx`, and `predictor/page.jsx` silently render hardcoded sample benchmarks (with a sample notice on Fee Atlas/Predictor, but silently in `api.js`).

#### 8. Planned Capabilities
- Authoritative API-backed Course, Career, and Exam endpoints unifying frontend static data with Django models.
- 5-state college publication lifecycle (`Draft` -> `Review` -> `Approved` -> `Published` -> `Withdrawn`) with historic slug redirects (replacing current binary `draft`/`completed`).
- Authenticated student accounts, saved college shortlists, and dashboards.
- Live admission counselling workflow (`/admissions`) and referral-tracked Ambassador backend.
- AI-powered personalized career and college recommendations (`README.md`, `about/page.jsx`).
- Mobile application (`README.md`).

---

### 6.2 PathUp CMS

#### 1. Purpose
`PathUp CMS` is the internal content management, editorial workflow, and publishing platform responsible for creating, fact-checking, approving, and publishing educational content and structured catalog metadata.

#### 2. Target Users
- Internal PathUp administrators and catalog editors
- Editorial authors, fact reviewers, and publishers (proposed role separation)

#### 3. Problems Addressed
- Lack of revision history, approval separation, and preview isolation in direct database edits or source-controlled JavaScript guide files.
- Risk of publishing unverified fees, deadlines, or eligibility claims without source citations or review sign-off.

#### 4. Core Responsibilities
- Manage college catalog curation (currently via Django Admin + Jazzmin).
- Provide structured editorial authoring, working drafts, immutable revisions, fact-verification tracking, signed preview links, scheduled publication, SEO metadata governance, and rollback (proposed).

#### 5. Major Capabilities
- **Currently Implemented**:
  - Customized Django Admin (`PathUpAdminSite` in `admin_site.py`) with Jazzmin dark theme and 5 grouped sections (`College Core Data`, `Academic Structure`, `Admissions & Career`, `Campus & Facilities`, `Media & Reviews`).
  - Inline management for `CollegeCourse`, `CollegeImage`, `CollegeVideo`, and `StudentReview`.
  - Automatic image resizing and WebP conversion for college logos and gallery images (`image_utils.py`).
  - Bulk publish/unpublish actions and one-click `status` toggle (`draft` <-> `completed`) with signal-driven cache invalidation and Meilisearch sync (`colleges/admin.py`, `colleges/signals.py`).
  - `CollegeCorrectionReportAdmin` queue for reviewing user-submitted data corrections.
- **Currently Source-Controlled (Non-CMS)**:
  - Educational articles live as hardcoded JS objects in `next_frontend/src/lib/data/guides.js`.

#### 6. Dependencies on Other PathUp Products
- **PathUp Core**: Publishes college profiles directly to Core today; proposed editorial CMS will bind articles to Core stable college/course IDs without mutating Core catalog records.
- **PathUp Insights**: Supplies approved, published article revisions and SEO metadata to the public Insights/Guides surface.
- **PathUp Intelligence**: Consumes verified source evidence or fact checks where editorial claims overlap with catalog data.

#### 7. Current Implementation Status
**IMPLEMENTED (Django/Jazzmin Catalogue Admin) / PROPOSED (Dedicated Editorial CMS)**:
- Django Admin for `colleges` and `campus` is implemented.
- Dedicated editorial CMS capabilities—block editor, autosave/collision detection, immutable article revisions, author/reviewer/publisher role separation, signed cache-bypassing previews, scheduled publishing, and rollback—are **PROPOSED** and **not present in the codebase**. (Platform choice `CMS-01` between Wagtail and custom Django remains open.)

#### 8. Planned Capabilities
- Editorial lifecycle workflow (`Brief` -> `Draft` -> `Review` -> `Approved` -> `Published` -> `Archived`).
- Consequential-claim citation records (source URL, issue date, applicable year, verifier).
- Portable structured article storage migrating `guides.js` into database-backed revisions.
- Taxonomy management (categories, tags, controlled redirects) and rights-cleared media asset management.
- Opt-in AI drafting/summarization/metadata assistant restricted to suggesting diffs for human review (zero publish authority).

---

### 6.3 PathUp Insights

> [!WARNING]
> **Naming and Scope Conflict Discovered**: In the inspected codebase and documentation, the name **"Insights"** carries two overlapping meanings:
> 1. **Data-Driven Analytics & SEO Layer (Implemented in Code)**: Django exposes India Fee Atlas at `/api/insights/fee-atlas/` (`colleges/views.py`), precomputes city/state SEO summaries and JSON-LD in `seo_views.py` and `tasks.py`, and labels the `/guides` navigation link `"Guides & Insights"` (`Navbar.jsx`).
> 2. **Structured Editorial Content Product (Proposed in `refference_docs/06_PATHUP_INSIGHTS.md`)**: The reference docs propose `PathUp Insights` as the public editorial hub replacing or expanding `/guides` with structured location guides, course comparisons, admissions explainers, and onward discovery conversion tracking.
>
> **Founder confirmation is required** to decide whether "PathUp Insights" denotes the editorial publication surface, the analytical student-insights tools (Fee Atlas, SEO market aggregates), or an umbrella combining both.

#### 1. Purpose
`PathUp Insights` aims to attract students and families through high-intent educational guidance and data-backed regional/budget insights, converting organic search readers into active college discovery and comparison journeys.

#### 2. Target Users
- Students and parents searching via Google or browsing career/exam/admission guides
- Prospective applicants evaluating state/city college options and fee affordability
- Internal SEO and editorial teams measuring discovery engagement

#### 3. Problems Addressed
- Generic, undated, unverified education blog posts that fail to explain *why* colleges were shortlisted or *what* fee scope applies.
- High cost of paid student acquisition without durable organic search visibility.

#### 4. Core Responsibilities
- Deliver public educational guides (`/guides`, `/guides/[slug]`) with structured sections, reading progress, table of contents, FAQs, and author attribution.
- Surface programmatic city, state, and top-college SEO metadata and Schema.org `ItemList` / `EducationalOrganization` JSON-LD (`seo_views.py`, `seo_schema.py`, `sitemap.js`, `robots.js`).
- Surface fee affordability benchmarks (`FeeAtlasAPIView` under `/api/insights/fee-atlas/`).
- *(Proposed)* Enforce visible verification dates, inclusion methodologies, and onward Core profile click tracking.

#### 5. Major Capabilities
- **Implemented**:
  - Public `/guides` index and `/guides/[slug]` detail pages with `FeaturedGuides`, `TableOfContents`, `ReadingProgress`, `AuthorProfile`, and `FAQSection` components reading from `guides.js`.
  - Backend SEO pre-aggregation (`precompute_seo_aggregates` Celery Beat task every 6 hours) caching city/state college counts, average ratings, ownership breakdowns, and meta tags in Redis (`seo:city:*`, `seo:state:*`).
  - Dynamic paginated Django sitemap (`/api/sitemap/index/`, `/api/sitemap/`) and Next.js App Router sitemap (`src/app/sitemap.js`). *(Conflict: Next.js `sitemap.js` and Django `seo_views.py` expose separate sitemaps, and Next.js `sitemap.js` omits `/guides` while `guides/page.jsx` uses `pathup.com` instead of `pathup.in`.)*
  - Fee Atlas analytics endpoint (`/api/insights/fee-atlas/`).

#### 6. Dependencies on Other PathUp Products
- **PathUp CMS**: Depends on CMS (currently static files; planned editorial CMS) for authoring, fact review, and publishing articles.
- **PathUp Core**: Links readers directly to Core college profiles, filtered college searches, and courses; relies on Core's catalog for SEO aggregates and Fee Atlas calculations.
- **PathUp Intelligence**: Depends on Intelligence/Core data freshness for accurate fee medians, deadlines, and shortlist accuracy.

#### 7. Current Implementation Status
**PARTIALLY IMPLEMENTED (Implemented baseline components; full editorial Insights system PROPOSED)**:
- Implemented: Static `/guides` UI, backend `/api/insights/fee-atlas/`, Redis SEO pre-aggregation, JSON-LD generators, and sitemap/robots routes.
- Proposed: CMS-backed `/insights` or migrated `/guides` architecture, editorial evidence badges, regional launch cohorts (Kerala, Bengaluru), onward click analytics, and AI-assisted navigation.

#### 8. Planned Capabilities
- Canonical URL resolution and `/guides` -> `/insights` migration or retention plan (`INS-01`).
- Structured guide templates across pillars: career paths, course/college comparisons, entrance exams, admissions deadlines, scholarships, study abroad, and student resources.
- Methodology disclosures, last-verified timestamps, and urgent correction notices on deadline-sensitive pages.
- Privacy-preserving organic-entrance and onward-discovery-click measurement.

---

### 6.4 PathUp Intelligence

#### 1. Purpose
`PathUp Intelligence` is PathUp's data collection, normalization, verification, enrichment, and AI-assisted research layer responsible for turning raw external educational information into clean, trustworthy structured data.

#### 2. Target Users
- Internal PathUp data operators, researchers, and catalog reviewers
- *(Indirectly)* Students and institutions who benefit from fresher, accurate Core data and future AI recommendations

#### 3. Problems Addressed
- High manual burden of keeping 10,000+ colleges, courses, fees, and cutoffs accurate (`PathUP_Website_Evaluation.txt`).
- Risk of corrupting public catalog data when importing raw spreadsheets or AI-generated summaries without provenance or conflict checking.

#### 4. Core Responsibilities
- Ingest structured college, course, and career datasets from CSV/Excel and external sources.
- Normalize fields (degrees, streams, specializations, fees, academic years, AICTE IDs, locations) and enrich career/course metadata.
- Compute background behavioral and aggregate intelligence (trending college scores via time-decayed Redis views + ratings + log reviews; SEO city/state summaries).
- *(Proposed)* Operate an isolated research workspace with source registration, automated extraction, entity matching, human review queues, and versioned Core handoffs.

#### 5. Major Capabilities
- **Implemented**:
  - **Bulk Importers**: `import_colleges.py` (CSV `DictReader` atomic import into `College`, `Stream`, `Specialization`, `Degree`, `Course`, `CollegeCourse`) and `import_excel_data.py` (pandas Excel workbook importer parsing `colleges` and `courses` sheets, extracting `aicte_id` patterns).
  - **Catalog Enrichment Scripts**: Five Node.js scripts at repository root (`enrich.cjs`, `enrich_courses.cjs`, `enrich_fit.cjs`, `enrich_more.cjs`, `enrich_skills.cjs`) used to enrich static frontend datasets (`careersData.js`, etc.).
  - **Search Synchronization**: `sync_meilisearch.py` (zero-downtime versioned index swap) and `sync_search.py` (Celery-queued re-sync), plus `post_save`/`post_delete` Django signals.
  - **Background Scoring & Aggregation**: Celery Beat tasks (`calculate_trending_scores` applying 7-day decay `[1.0, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05]` and `precompute_seo_aggregates`).

#### 6. Dependencies on Other PathUp Products
- **PathUp Core**: Feeds catalog records into Core's MySQL database and Meilisearch index; planned to submit changes strictly through a versioned, Core-validated handoff contract.
- **PathUp CMS / Insights**: Planned to supply verified source citations and structured facts for editorial guides.

#### 7. Current Implementation Status
**PARTIALLY IMPLEMENTED (CLI importers, enrichment scripts, Celery scoring, and Meilisearch sync IMPLEMENTED; AI research workspace and automated extraction PROPOSED)**:
- No AI/LLM integration, automated web scraper, PDF extractor, provenance store, or independent Intelligence backend exists in the inspected codebase.
- Existing importers have known edge-case limitations (e.g., `import_colleges.py` creates unknown Stream/Degree labels automatically and preserves prior defaults via `get_or_create`; `sync_meilisearch.py` queries `College.objects` instead of `College.published`).

#### 8. Planned Capabilities
- Restricted research workspace (`ADR-01` / `INT-01` to decide isolated backend vs. modular Django app).
- Approved source registry with legal/robot/ownership permissions and capture schedules.
- Observation capture and typed extraction pipeline (with optional LLM extraction strictly flagged as unverified candidate facts).
- Stable-ID entity matching, unit/year normalization, and side-by-side conflict review UI.
- Idempotent, versioned Core handoff API and AI-powered student career/college recommendation engine (`README.md`, `about/page.jsx`).

---

### 6.5 PathUp Institutional (`PathUp Campus` / `PathUp Acadamix`)

> [!WARNING]
> **Branding and Scope Conflict Discovered**:
> 1. **Dual Naming**: Backend models, APIs (`/api/campus/*`), and `/campus` UI back-links use **`PathUp Campus`**, while the frontend module (`next_frontend/src/pathup_Acadamix/`) and `/solutions` landing page brand the product as **`PathUp Acadamix · Campus ERP`**.
> 2. **Marketed vs. Implemented Modules**: `/solutions` (`modulesData.js`) displays `Timetables & Exam Rosters`, `Fee & Receipt Tracking`, and `Shortage Notifications` as active core modules alongside Attendance, Batches, and CSV Exports. However, **only institution/batch/student rosters, period-wise attendance, threshold shortage calculation, CSV export, and demo lead capture exist in the Django backend (`campus/models.py`)**. Fee tracking, receipts, timetables, and notifications are **NOT YET IMPLEMENTED**.

#### 1. Purpose
`PathUp Institutional` (`PathUp Campus` / `PathUp Acadamix`) is the B2B SaaS operational suite built for Indian colleges, schools, coaching institutes, and polytechnics to digitize daily academic administration.

#### 2. Target Users
- Educational institutions: Colleges/Universities, Schools (CBSE/ICSE/State Board), Coaching Institutes, Polytechnics/ITIs (`INSTITUTION_TYPES` in `demoBatches.js`; `College`, `School`, `Coaching` in `campus/models.py`)
- Institutional administrators and coordinators
- Faculty / teachers and administrative staff
- *(Planned)* Finance staff, placement cells, students, and parents

#### 3. Problems Addressed
- Manual paper/spreadsheet attendance tracking and slow identification of students violating India's 75% minimum attendance requirement.
- Disconnected student batch rosters across semesters and departments.
- *(Planned)* Manual fee installment/receipt reconciliation, timetable conflicts, and lack of automated parent shortage alerts.

#### 4. Core Responsibilities
- Maintain tenant-scoped institutional structures: `Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, and `AttendanceRecord`.
- Calculate cumulative attendance percentages against configurable institutional thresholds (`min_attendance_pct`, defaulting to `75.00%`) and flag shortage students.
- Export audit-ready CSV attendance registers (with CSV formula-injection sanitization `_csv_safe`).
- Capture B2B onboarding inquiries (`InstitutionDemoLead`).
- Maintain strict separation from PathUp Core's public student discovery data and search indexes.

#### 5. Major Capabilities
- **Implemented**:
  - Interactive institutional overview & onboarding page (`/solutions`) using `AcadamixLayout` (`AcadamixNavbar` + `AcadamixFooter`), automatically swapped in by `AppProviders.jsx` for `/solutions` and `/campus`.
  - Live/sandbox Attendance Management Portal (`/campus`): batch selector, date/subject/period inputs, quick "Mark All Present/Absent" buttons, Present/Absent/Late toggles, real-time 75% eligibility tracker, recent sessions log, and client-side + backend CSV export (`/api/campus/attendance/export/`).
  - Backend APIs (`/api/campus/overview/`, `/api/campus/attendance/mark/`, `/api/campus/attendance/export/`, `/api/campus/leads/`) with atomic `transaction.atomic()` session upserts and foreign-student batch validation.
- **Upcoming / Marketed on `/solutions` (Not Implemented in Backend)**:
  - Listed under `CAMPUS_MODULES`: Timetables & Exam Rosters, Fee & Receipt Tracking, Shortage Notifications.
  - Listed under `CAMPUS_MODULES_UPCOMING` ("Coming Soon"): Analytics Dashboard, Parent Portal & SMS Alerts, Biometric & RFID Integration, Placement Cell Module.

#### 6. Dependencies on Other PathUp Products
- **Shared Platform Infrastructure**: Shares the Next.js App Router codebase (`AppProviders.jsx` switches shell to `AcadamixLayout`), Django deployment (`pathup_backend/urls.py`), and MySQL database.
- **Isolation Requirement**: Must **not** share student PII (`CampusStudent`, `AttendanceRecord`) with `PathUp Core`, Meilisearch, public SEO endpoints, or public analytics.
- **Future Synergy**: Institutions using `Acadamix` could maintain verified public profiles on `PathUp Core` or receive consented admission inquiries, subject to explicit ownership and consent rules.

#### 7. Current Implementation Status
**PARTIALLY IMPLEMENTED (Attendance MVP & Demo Leads IMPLEMENTED; Security/Auth & Additional ERP Modules PLANNED/PROPOSED)**:
- **Critical Security Blocker**: `campus/views.py` applies only `AnonRateThrottle` with **no authentication or tenant-membership permissions**. `CampusOverviewAPIView` enumerates all institutions, and `AttendanceExportCSVAPIView` exports any batch ID directly. It currently serves well as an interactive demo/sandbox, **but cannot be used with real institutional student records until authentication and tenant scoping are implemented**.
- **Minor Code Defect**: `AttendanceExportCSVAPIView` writes a hardcoded `'Shortage (<75%)'` text label even when `Institution.min_attendance_pct` is customized to another value.

#### 8. Planned Capabilities
- Authenticated multi-tenant RBAC (`Institution Owner/Admin`, `Teacher`, `Staff`, `Finance`, `Student`) and scoped ORM queries (`09_SECURITY_ARCHITECTURE.md`).
- Fee structures, installment tracking, payment recording (idempotent external transaction keys), and official receipts (`08_DATABASE_DESIGN.md`).
- Timetable and internal exam roster scheduling.
- Automated SMS/WhatsApp/email shortage notifications and Parent Portal.
- Analytics dashboard, PDF register exports, biometric/RFID hardware integration, and Placement Cell module.

---

## 7. Product Relationships and Ecosystem Interaction

PathUp operates as a **dual-boundary ecosystem**:

1. **Public Knowledge & Discovery Loop (`Intelligence` -> `Core` <-> `CMS` -> `Insights` -> Students)**:
   - Public, non-sensitive educational facts flow from data intake/research (`Intelligence`) and editorial authoring (`CMS`) into the public catalog (`Core`) and editorial guides (`Insights`).
   - Students move fluidly between articles (`Insights`), search/comparison/calculators (`Core`), and public correction reports.
2. **Restricted Institutional Operations Loop (`PathUp Institutional` <-> Institutions/Teachers/Admins)**:
   - Identifiable student rosters, attendance logs, and future fee/receipt records remain inside a restricted institutional tenant boundary, sharing UI infrastructure (`next_frontend`) and backend runtime (`pathup_backend`) today, but isolated logically (and gated behind strict authentication/RBAC before production pilot).

### Common Shared Services

- **Frontend Shell (`next_frontend/`)**: Next.js 16.1.6 / React 19.2.3 App Router with shared design tokens (`globals.css`), `CompareProvider`, and `SearchProvider` wrapping both student (`Navbar`/`Footer`) and institutional (`AcadamixLayout`) experiences.
- **Backend Runtime (`Path_Up/pathup_backend/`)**: Modular Django/DRF monolith hosting `colleges` and `campus` apps, MySQL primary database, Redis cache/queues/leaderboards, Meilisearch search engine, and Celery/Celery Beat workers.

### Ecosystem Architecture Diagram

```mermaid
flowchart TB
    subgraph PublicUsers["Public Users (No Login Required)"]
        Students["Students & Applicants"]
        Parents["Parents & Guardians"]
    end

    subgraph InstUsers["Institutional Users (Requires Tenant Auth - PROPOSED)"]
        InstAdmin["Institution Admins"]
        Faculty["Teachers & Staff"]
    end

    subgraph InternalUsers["Internal PathUp Team"]
        Editors["Editors, Reviewers & Publishers"]
        DataOps["Data Researchers & Platform Admins"]
    end

    subgraph PublicProducts["Student-Facing Discovery Ecosystem"]
        Insights["PathUp Insights\n(Static /guides IMPLEMENTED;\nEditorial hub & /insights PROPOSED;\n/api/insights/fee-atlas/ IMPLEMENTED)"]
        Core["PathUp Core\n(Colleges, Search, Compare, Predictor,\nFee Atlas, Tools IMPLEMENTED;\nCourses/Careers/Exams static JS)"]
    end

    subgraph InternalProducts["Internal Data & Publishing Layer"]
        CMS["PathUp CMS\n(Django/Jazzmin Admin IMPLEMENTED;\nEditorial Revisions & Fact Review PROPOSED)"]
        Intel["PathUp Intelligence\n(CSV/Excel Importers, Enrich Scripts,\nCelery/Redis Scoring IMPLEMENTED;\nProvenance & AI Research PROPOSED)"]
    end

    subgraph B2BProduct["Institution-Facing Suite"]
        Inst["PathUp Institutional\n(Campus / Acadamix:\nAttendance, Batches, CSV, Demo Leads IMPLEMENTED;\nAuth, Fees, Receipts, Timetables PLANNED)"]
    end

    Students -->|"Discover, compare, calculate"| Core
    Students -->|"Read guides & SEO landings"| Insights
    Parents -->|"Evaluate fees, ROI & accreditations"| Core
    Insights -.->|"Onward discovery links (PROPOSED tracking)"| Core

    Editors -->|"Curate colleges (IMPLEMENTED)"| CMS
    Editors -.->|"Author, review & publish guides (PROPOSED)"| CMS
    CMS -->|"Publish college status (IMPLEMENTED)"| Core
    CMS -.->|"Publish approved article revisions (PROPOSED)"| Insights

    DataOps -->|"Run CSV/Excel imports & enrich scripts"| Intel
    Intel -->|"Populate MySQL & Meilisearch (IMPLEMENTED)"| Core
    Intel -.->|"Versioned reviewed handoff (PROPOSED)"| Core

    InstAdmin -->|"Request demo & manage attendance"| Inst
    Faculty -->|"Mark period-wise attendance"| Inst
    Inst -.->|"Verified public profile sync (PROPOSED)"| Core
    Students -.->|"Consented admission enquiries (PROPOSED)"| Inst
```

> [!NOTE]
> Solid arrows represent implemented data/user flows verified in the codebase; dashed arrows represent planned or proposed cross-product integrations.

---

## 8. How PathUp Operates

### 8.1 Student Workflow

1. **Entry & Discovery**: A student lands on the PathUp homepage (`/`), an SEO-indexed college/course page, or an educational guide (`/guides/[slug]`) via search engines or school outreach.
2. **Search & Filtering**: The student uses the global search (`Ctrl+K` backed by Meilisearch) or `/colleges` filters (stream, state, city, ownership, accreditation, tuition range, rating) to narrow candidate institutions.
3. **Evaluation & Tools**:
   - Opens `/colleges/[slug]` to inspect courses, fees, placements, cutoffs, facilities, gallery, videos, and reviews.
   - Adds up to 5 colleges to the comparison basket (`/compare`) to inspect differences and shared facilities.
   - Uses `/fee-atlas` to test degree budgets against state medians, `/predictor` to classify rank-based `Safe`/`Moderate`/`Ambitious` options, and `/tools` calculators (Loan EMI, CGPA, Attendance 75%, Percentile-to-Rank, Study Timetable).
4. **Feedback & Next Steps**:
   - If a student spots outdated fees or intake figures, they submit a correction via `/api/colleges/<slug>/report-correction/`.
   - *(Proposed)* Future flows include saving shortlists to a student account, receiving personalized AI guidance, booking counselling (`/admissions`), or submitting consented enquiries to partner institutions.

### 8.2 Institution Workflow

1. **Discovery & Onboarding Inquiry**: An institutional administrator visits `/solutions` (`PathUp Acadamix`), reviews available and upcoming modules, optionally tests the interactive sandbox at `/campus`, and submits an onboarding inquiry (`POST /api/campus/leads/`).
2. **Tenant & Academic Setup**:
   - **Currently (via Django Admin)**: PathUp administrators create the `Institution` (with custom `min_attendance_pct`), `AcademicBatch` records, and `CampusStudent` rosters.
   - **Planned (Self-Serve / Role-Based)**: Institution owners receive isolated login access, configure staff/teacher memberships, and import rosters directly.
3. **Daily Academic Operations**:
   - Faculty open `/campus`, select batch, date, subject, and period/slot, and mark each student `Present`, `Absent`, or `Late` (with bulk toggles).
   - Saving triggers atomic session recording and recalculates each student's cumulative attendance percentage and shortage status.
4. **Monitoring, Reporting & Expansion**:
   - Coordinators monitor the eligibility tracker, identify shortage students, and export CSV attendance registers for university audits.
   - *(Planned)* Institutions enable fee installment tracking, receipt generation, timetables, and automated SMS/WhatsApp shortage alerts to parents.

### 8.3 Internal PathUp Workflow

1. **Data Intake & Enrichment**: Internal operators gather college, course, and cutoff data and ingest it via Django management commands (`import_colleges`, `import_excel_data`), Node.js enrichment scripts (`enrich*.cjs`), or Django Admin. *(Proposed: `PathUp Intelligence` captures observations from approved sources with provenance and queues field diffs for human review.)*
2. **Catalogue Curation & Publishing**:
   - New colleges enter as `draft` and remain hidden from public APIs (`PublishedCollegeManager`).
   - Staff review details, upload logos/images (auto-converted to WebP), and flip status to `completed`, triggering cache invalidation and Meilisearch index updates.
   - Background Celery Beat jobs recalculate 7-day decayed trending rankings and 6-hourly city/state SEO aggregates.
3. **Editorial & Correction Operations**:
   - Staff review incoming `CollegeCorrectionReport` entries in Django Admin and update affected records.
   - *(Proposed)* Editorial authors draft guides in `PathUp CMS`, fact reviewers verify consequential claims against official notices, and publishers approve immutable revisions for `PathUp Insights`.

### Operational Workflows Diagram

```mermaid
flowchart LR
    subgraph StudentFlow["Student Journey (Current + Proposed)"]
        S1["Search / Guide Landing"] --> S2["Filter Colleges, Fee Atlas & Predictor"]
        S2 --> S3["Compare Options (up to 5)"]
        S3 --> S4["Use Tools or Report Correction"]
        S4 -.-> S5["Consented Enquiry / Counselling (PROPOSED)"]
    end

    subgraph InstFlow["Institution Journey (Current + Planned)"]
        I1["Visit /solutions & Test /campus Demo"] --> I2["Submit Lead (/api/campus/leads/)"]
        I2 --> I3["Setup Institution, Batches & Rosters"]
        I3 --> I4["Mark Attendance & Export CSV"]
        I4 -.-> I5["Fees, Receipts & Parent Alerts (PLANNED)"]
    end

    subgraph InternalFlow["Internal Operations (Current + Proposed)"]
        O1["Import / Collect Data"] --> O2["Validate & Enrich (Draft State)"]
        O2 --> O3["Publish to Core (Completed)"]
        O3 --> O4["Auto-Sync Search, Trending & SEO Cache"]
        O5["Review User Correction Reports"] --> O2
    end
```

---

## 9. Business Model and Revenue Sources

### Verification Baseline

> [!CAUTION]
> **Commercial Evidence Status**: Across all inspected source files and reference documentation, **zero active revenue, zero signed institutional or service-provider contracts, zero pricing tiers, and zero payment-processing integrations** are verified. All monetization paths below are **proposed or exploratory concepts** requiring formal business approval and commercial validation.

### Revenue Streams Classification

| Revenue Stream | Classification | Mechanism & Payer | Value Exchange | Key Dependencies & Risks |
|---|---|---|---|---|
| **Institutional SaaS (`PathUp Acadamix` / `Campus`)** | **PLANNED / PROPOSED** (Product foundation partially built; no billing/pricing code) | Recurring B2B subscription paid by colleges, schools, and coaching centers for attendance, batch, timetable, and administration software. | Institutions save faculty/admin hours and maintain audit compliance; PathUp builds recurring B2B SaaS revenue. | Requires critical multi-tenant auth/isolation, repeatable onboarding, and customer support before charging. |
| **Institutional Add-On Modules (Fees, Receipts, Biometrics, Analytics)** | **PROPOSED** (Listed as core/upcoming on `/solutions`, unbuilt in backend) | Tiered or modular upsell fees paid by institutions for fee/receipt reconciliation, parent SMS portals, placement cell tools, or hardware integrations. | Deeper operational lock-in and financial accuracy for institutions. | Accounting/receipt errors create severe trust and renewal risk; requires idempotent transaction design. |
| **College Admission Referral Commissions** | **PROPOSED / EXPLORATORY** | Partner colleges pay an agreed commission per verified student enrolment originating from a PathUp referral. | Colleges receive qualified, high-intent applicants; students get free guidance; PathUp monetizes discovery. | High risk of perceived ranking bias if sponsorships are not strictly separated from organic merit/data rankings; attribution disputes. |
| **Labelled Institutional Promotions / Sponsored Placements** | **PROPOSED** | Colleges purchase clearly labelled featured placements or campaign reach on discovery surfaces. | Institutions gain visibility during admission cycles without distorting organic search algorithms. | Must enforce strict visual separation between paid promotion and editorial/data-driven shortlists. |
| **Student Ambassador Referral Ecosystem** | **PROPOSED / UI PROTOTYPED** (`/ambassador` exists; no backend) | School ambassadors (Class 11–12) earn points/badges and post-verification payouts when peers register, apply, and enrol through PathUp. | Low-cost grassroots student acquisition for PathUp; leadership certificates and rewards for students. | Dependent on verified college referral revenue to fund payouts; fraud and attribution verification risks (`ambassador/page.jsx` notes payouts only after admission verification). |
| **Education-Related Services & Partnerships** | **EXPLORATORY** (Mentioned in `refference_docs/01`) | Contracted referral or service fees from vetted third-party education providers. | Connects students to relevant supplementary services. | Dependent on partner quality and formal SLAs. |
| **Abroad Education, IELTS Training & Visa Assistance** | **EXPLORATORY** (Mentioned in `refference_docs/01` & `06`; no code) | Milestone-based referral fees from study-abroad advisers, IELTS coaching providers, and visa service partners. | Guides students interested in international degrees through test prep, applications, and visa documentation. | Conflicts with current India-only homepage messaging; sensitive visa documents introduce high privacy/compliance obligations. |
| **Banking & Financial-Service Referrals** | **EXPLORATORY** (Loan EMI Calculator exists as utility; no partner links) | Referral fees from banks/NBFCs for consented education-loan introductions. | Helps families finance tuition identified via Fee Atlas and Loan EMI Calculator. | Requires transparent financial disclosure and regulatory/compliance review. |
| **Hostel & Accommodation Referrals** | **EXPLORATORY** (Mentioned in `refference_docs/01`; `Facility` model has Hostel tag only) | Booking/lead referral fees from off-campus student housing operators. | Helps relocating students find verified housing near target colleges. | Requires local supply verification and cancellation reconciliation. |

### Value Exchange Summary

- **Students** receive free, ungated discovery tools, calculators, and editorial guides.
- **Institutions** gain accurate public representation and affordable campus management software (and optionally qualified student leads or promotional reach).
- **External Service Providers** (banks, hostels, study-abroad/IELTS/visa partners—if pursued later) would receive consented, high-intent student introductions rather than cold leads.
- **PathUp** monetizes through B2B SaaS subscriptions (Institutional) and transparent, consented outcome/referral or promotion agreements (Core/Ecosystem), while keeping organic rankings independent of commercial payments.

---

## 10. Market and Geographic Strategy

Codebase evidence and reference documentation show an interplay between **regional go-to-market roots** and **pan-India discovery framing**:

| Phase / Region | Evidence in Codebase & Docs | Strategic Reasoning & Status |
|---|---|---|
| **Initial Regional Base: Kerala** | - `Footer.jsx` and `acadamixConfig.js` list **Kochi, Alappuzha, and Trivandrum** as PathUp locations.<br>- `about/page.jsx` states **"Based In: Kerala, India"**.<br>- `guides.js` and `examsData.js` feature Kerala-specific entities (e.g., KEAM, "Top Engineering Colleges in Kerala").<br>- `PathUP_Website_Evaluation.txt` previously positioned the site as "Kerala's Smartest College Discovery Platform".<br>- `06_PATHUP_INSIGHTS.md` identifies Kerala engineering guides as a candidate launch cohort. | **Observed Regional Base**: Founder/operations presence in Kerala supports direct school visits, local tuition/college relationships for Acadamix, and high-accuracy regional catalog verification before scaling outward. |
| **Near-Term South India & Metro Hubs: Karnataka (Bengaluru) & Tamil Nadu** | - `01_PRODUCT_OVERVIEW.md` and `06_PATHUP_INSIGHTS.md` explicitly highlight **Bengaluru** alongside Kerala as candidate initial editorial cohorts.<br>- `predictor/page.jsx` and `fee-atlas/page.jsx` include KEAM (Kerala), **KCET (Karnataka)**, NIT Trichy, PSG Tech (Tamil Nadu), RVCE Bangalore, and VIT Vellore.<br>- `searchCatalog.js` prioritizes Bangalore, Chennai, Kochi, Pune, Delhi, Mumbai, Hyderabad, Kolkata. | **Strategic Hypothesis**: Bengaluru and Tamil Nadu are primary adjacent higher-education destinations for Kerala students and major South Indian engineering/medical hubs. Local adoption and partner traction in TN/KA remain **NEEDS VERIFICATION**. |
| **National Expansion: Pan-India** | - Current `Home.jsx`, `Navbar.jsx`, `FeeAtlasAPIView`, and `CutoffPredictorAPIView` already frame PathUp as **"India's College Discovery & Student Tools Platform"** covering 11+ states in `collegesData.js` and national exams (JEE Main/Advanced, NEET UG, CAT, CLAT, CUET). | **Catalog vs. Operations Gap**: While UI copy and national exam tools already address pan-India students, verified database coverage across all Indian states and national B2B sales capacity are **NOT VERIFIED**. Maintaining 10,000+ pan-India college records accurately is flagged as a key data burden. |
| **Long-Term International Expansion** | - `refference_docs/01` and `06` mention "Study abroad", IELTS training, and visa assistance; `scholarships/page.jsx` includes one international scholarship (Narotam Sekhsaria).<br>- Conversely, `Home.jsx` FAQ explicitly states: *"PathUp is focused 100% on Indian colleges, universities, entrance exams..."* | **Exploratory / Conflicting Scope**: International expansion is strictly a long-term exploratory pillar and conflicts with current India-only positioning. |

---

## 11. Product Development Status

Status definitions used strictly across this table:

| Status | Meaning |
|---|---|
| **IMPLEMENTED** | Exists and has been verified in the current codebase (`next_frontend/` or `Path_Up/pathup_backend/`). |
| **PLANNED** | Approved for development (or committed in product roadmap/UI navigation) but not yet implemented. |
| **PROPOSED** | Under consideration in documentation/design specs and not yet formally approved. |
| **DEPRECATED** | Previously implemented or planned but no longer intended for use. |
| **NEEDS VERIFICATION** | Insufficient evidence in codebase or founder records to determine actual status (including live production status). |

### Product-Wise & Capability Status Matrix

| Product Area | Sub-Capability / Component | Status | Verified Evidence & Scope Notes |
|---|---|---|---|
| **PathUp Core** | College directory, filters, detail tabs, Compare (up to 5), Fee Atlas, Cutoff Predictor, Meilisearch search, Redis trending, Correction reports | **IMPLEMENTED** | Verified in `colleges/models.py`, `colleges/views.py`, `colleges/urls.py`, and `next_frontend/src/app/*`. Note: live DB population and production deployment health are **NEEDS VERIFICATION**; fallback sample data renders when API is offline. |
| **PathUp Core** | Free Student Calculators (Attendance 75%, CGPA, Percentile-Rank, Loan EMI, Study Timetable) | **IMPLEMENTED** | Client-side utilities verified under `next_frontend/src/app/tools/*`. |
| **PathUp Core** | Courses, Exams, Careers, Scholarships pages | **IMPLEMENTED** (Static) / **PLANNED** (API-backed) | Pages exist using static JS datasets (`src/data/*.js`); Django `Course`/`Career`/`Exam` models lack mounted API endpoints (`courseApi.js` calls unimplemented endpoints). |
| **PathUp Core** | Admissions Counselling (`/admissions`) & Ambassador Program Backend (`/ambassador`) | **PLANNED** / **PROPOSED** | `/admissions` is a placeholder; `/ambassador` UI logs form to console with no backend API or tracking. |
| **PathUp Core** | Student Accounts, Saved Shortlists, AI Recommendations, Mobile App | **PROPOSED** | Listed in `README.md`, `about/page.jsx`, and `04_PATHUP_CORE.md`; zero code implemented. |
| **PathUp CMS** | Catalogue Admin (Django Admin + Jazzmin, WebP optimization, bulk publish/unpublish) | **IMPLEMENTED** | Verified in `colleges/admin.py`, `campus/admin.py`, `admin_site.py`. |
| **PathUp CMS** | Dedicated Editorial CMS (immutable revisions, autosave, fact review, preview tokens, scheduled publish, Wagtail vs. custom Django) | **PROPOSED** | Specified in `05_PATHUP_CMS.md`; zero editorial CMS code exists; `CMS-01` unresolved. |
| **PathUp Insights** | Public Guides (`/guides`, `/guides/[slug]`), SEO aggregates (`seo_views.py`), Sitemaps/Robots | **IMPLEMENTED** (Baseline) | `/guides` reads static `guides.js`; `precompute_seo_aggregates` builds Redis city/state summaries. |
| **PathUp Insights** | Structured Insights Hub, Methodology/Citation Badges, `/guides` Migration, Onward Click Analytics | **PROPOSED** | Specified in `06_PATHUP_INSIGHTS.md`; naming overlap with `/api/insights/fee-atlas/` unresolved. |
| **PathUp Intelligence** | CSV/Excel Importers (`import_colleges`, `import_excel_data`), Node.js Enrichment Scripts (`enrich*.cjs`), Meilisearch Sync & Celery Trending | **IMPLEMENTED** | Verified in `colleges/management/commands/`, root `enrich*.cjs`, and `colleges/tasks.py`. |
| **PathUp Intelligence** | Restricted Research Workspace, Source Registry, Web/PDF Extraction, Conflict UI, AI Extraction/Matching | **PROPOSED** | Specified in `07_PATHUP_INTELLIGENCE.md`; zero automated crawler, LLM, or provenance code exists. |
| **PathUp Institutional** | Institution/Batch/Student models, Period-wise Attendance Marking, Threshold Tracking, CSV Export, Demo Lead Intake (`/campus`, `/solutions`) | **IMPLEMENTED** (Demo/Prototype Scope) | Verified in `campus/models.py`, `campus/views.py`, `campus/urls.py`, `campus/page.jsx`, `solutions/page.jsx`. **Not production-safe** due to missing auth/tenant isolation. |
| **PathUp Institutional** | Tenant Auth & RBAC, Fee & Receipt Tracking, Timetables, Shortage SMS/Email Alerts, Parent Portal, Biometric/RFID, Placement Cell | **PLANNED** / **PROPOSED** | Listed on `/solutions` (`modulesData.js`) and `08`/`09`/`12` docs; zero backend implementation. |
| **Infrastructure & Legacy** | Root `pathup_backend/` directory referenced by `run website.bat` | **DEPRECATED** | Deleted from parent root in favor of nested `Path_Up/pathup_backend/`, though `run website.bat` still references the old path. |
| **Production Operations & Commercial** | Live Ubuntu VPS / Vercel hosting, Celery Worker/Beat execution, Backups/Restore, Automated CI, Signed Partner/SaaS Revenue | **NEEDS VERIFICATION** | Repo contains config and `settings.py`/`next.config.mjs`, but live production infrastructure, test pass runs, and commercial contracts cannot be verified from source. |

---

## 12. Strategic Roadmap

Per project documentation rules, no delivery dates or timelines are invented here. Sequencing reflects technical dependencies and risk reduction observed in the codebase and `refference_docs/12_DEVELOPMENT_ROADMAP.md`:

### 1. Current Priorities (Stabilization & Security Gates)
- **Repository & Environment Alignment**: Reconcile parent repo (`next_frontend/`) and nested repo (`Path_Up/pathup_backend/`), update `run website.bat` to point to `Path_Up/pathup_backend`, and establish repeatable local/staging verification with passing automated tests.
- **Institutional Access Control Gate**: Implement authentication and strict multi-tenant membership/role enforcement on all `/api/campus/*` endpoints before any real student data enters the system; fix the CSV export threshold text mismatch.
- **Core Reliability Fixes**: Distinguish Meilisearch/API outages from zero-result states, prevent silent fallback to fake sample colleges in production error paths, and align the 5-vs-6 college comparison copy.
- **Founder Product Decisions**: Confirm canonical domain (`pathup.in` vs `pathup.com`), `Insights` naming scope, `CMS` platform (`CMS-01`), backend topology (`ADR-01`), and initial launch geography.

### 2. Near-Term Development (Data Authority & Editorial Foundation)
- **Catalog Data Unification**: Expose Django APIs for Courses, Careers, and Exams (or formalize hybrid ownership) so `courseApi.js` and static JS catalogs no longer diverge from `colleges/models.py`.
- **PathUp CMS MVP**: Select CMS platform (`Wagtail` vs. custom Django), implement draft/review/approval/publish/rollback workflows with fact-review citations, and migrate `guides.js` content.
- **PathUp Insights Public Launch**: Deploy structured regional guides (starting with Kerala and Bengaluru cohorts once verified), resolve `/guides` URL/sitemap canonicals, and instrument privacy-safe onward discovery click analytics.

### 3. Medium-Term Expansion (Institutional Pilot & Research Pipeline)
- **PathUp Institutional (`Acadamix`) Pilot**: Conduct scoped pilots with initial Kerala colleges/schools/coaching centers; implement Fee & Receipt tracking (with idempotent payment recording), timetables, and parent/staff notification workflows only after tenant isolation and backup/restore drills pass.
- **PathUp Intelligence Pipeline**: Introduce approved source registration, observation provenance, entity matching, conflict resolution UI, and versioned Core handoff contracts to replace ad-hoc scripts.

### 4. Long-Term Vision (Scale & Ecosystem Monetization)
- **Geographic & Segment Scale**: Expand verified institutional coverage across South India (Tamil Nadu, Karnataka) and pan-India.
- **AI-Assisted Personalization**: Layer AI-driven career/course matching and study recommendations atop verified Core and Intelligence datasets (keeping human verification for factual catalog data).
- **Ecosystem Services & Mobile**: Evaluate validated referral integrations (education loans, student housing, study-abroad/IELTS/visa partners), Ambassador payout operations, and native mobile apps.

---

## 13. Product Principles

### Confirmed / Code-Evidenced Principles
These principles are directly observable in the current product implementation and copy:

1. **Zero-Friction Student Accessibility**: Keep core discovery tools—College Finder, Compare, Fee Atlas, Cutoff Predictor, and all 5 student calculators—ungated and free without forced login walls (`Home.jsx`, `predictor/page.jsx`, `tools/page.jsx`).
2. **India-Centric Pragmatism**: Model Indian academic realities directly—75% university attendance rules, `AI`/`HS`/`OS` reservation quotas, `Government`/`Private`/`Aided` ownership, INR fee modes, and 26+ Indian university CGPA conversion formulas.
3. **Human Accountability Over Automation**: Public college records default to `draft` until explicitly marked `completed`; user-submitted corrections enter a review queue rather than mutating live records automatically (`College.status`, `CollegeCorrectionReport`).
4. **Public vs. Restricted Data Separation**: Keep public discovery catalogs separate from identifiable institutional student and attendance records (`colleges` vs. `campus` app separation; `AppProviders.jsx` shell separation).

### Recommended Principles (Pending Formal Sign-Off)
Derived from `refference_docs/` architectural and security specifications:

5. **Evidence Traceability & Freshness**: Attach source references, applicable academic year, fee scope (annual vs. total, tuition vs. hostel), and last-verified dates to every high-stakes claim.
6. **Commercial Neutrality & Disclosure**: Keep organic rankings, cutoffs, and editorial shortlists strictly independent from paid promotions or referral commissions, with visible sponsorship labels.
7. **Multi-Tenant Security by Default**: Require authenticated membership and server-side tenant scoping on every institutional endpoint, alongside PII redaction in logs and Sentry telemetry.
8. **Modularity & Rebuildable Derivatives**: Treat MySQL (and future CMS/Intelligence stores) as authoritative sources of truth, while keeping Redis caches and Meilisearch indexes rebuildable.
9. **AI as Co-Pilot, Never Autonomous Publisher**: Restrict AI tools in CMS and Intelligence to generating candidate drafts or extracted diffs that require explicit human verification before publication.

---

## 14. Risks, Assumptions and Dependencies

### Product & Market Risks
- **Data Staleness & Maintenance Burden**: Maintaining accurate fees, intake, and multi-year cutoffs across thousands of Indian colleges without an automated verification workflow creates high manual overhead and trust risk (`PathUP_Website_Evaluation.txt`).
- **Premature Institutional Exposure**: Exposing `/api/campus/*` without authentication/tenant isolation risks cross-tenant data leakage if real student records are loaded.
- **Expectation Mismatch on `/solutions`**: Marketing unbuilt modules (Fee Tracking, Timetables, Shortage Notifications) as core capabilities while only Attendance/Batches exist in the backend risks damaging institutional trust during demos.
- **Commercial Bias Perception**: Admission referral commissions or paid placements could undermine student trust if not strictly separated from organic rankings and predictor bands.

### Key Unvalidated Assumptions
- Higher-secondary students and parents will convert from free guides/calculators into deeper discovery or partner workflows.
- Regional colleges, schools, and coaching centers in Kerala and neighboring states will adopt and pay recurring fees for `PathUp Acadamix`.
- Editorial and research staffing exists to sustain manual fact-checking and source verification across target regions (`05_PATHUP_CMS.md`).

### Technical & Operational Dependencies
- **Multi-Service Runtime**: Production Core relies on Next.js, Django/DRF, MySQL, Redis, Meilisearch, Celery Worker, and Celery Beat operating in sync; a failure in Meilisearch currently degrades search silently to zero results (`colleges/views.py`), and unmonitored Celery Beat breaks trending/SEO freshness.
- **Repository Reconciliation**: Parent and nested Git checkouts must be unified and paired with reproducible CI tests (none exist for Next.js; Django test pass history is unverified).
- **Data Ownership Alignment**: Unifying static frontend JS catalogs (`coursesData.js`, `careersData.js`, `examsData.js`, `guides.js`, `scholarships`) with backend models is required before scaling editorial cross-linking.

---

## 15. Glossary

| Term | Definition in the PathUp Ecosystem |
|---|---|
| **PathUp Core** | The student-facing discovery platform covering colleges, courses, comparisons, Fee Atlas, Cutoff Predictor, student tools, and public catalog APIs. |
| **PathUp CMS** | The content management and editorial publishing system; currently Django/Jazzmin admin for college catalogs, with a dedicated editorial CMS proposed for articles and revisions. |
| **PathUp Insights** | Proposed structured editorial and SEO content hub (evolving `/guides`); also currently appears in the implemented `/api/insights/fee-atlas/` endpoint and `"Guides & Insights"` nav label. |
| **PathUp Intelligence** | The data intake, enrichment, scoring, and research pipeline (currently CSV/Excel importers, `enrich*.cjs` scripts, and Celery/Redis scoring; proposed isolated research and AI-assisted extraction workspace). |
| **PathUp Institutional** | Umbrella term for PathUp's B2B institutional software suite, referred to in backend code as **`PathUp Campus`** (`campus/`) and in frontend branding as **`PathUp Acadamix`** (`pathup_Acadamix/`, `/solutions`). |
| **Fee Atlas** | Implemented budget-based college affordability tool (`/fee-atlas`, `/api/insights/fee-atlas/`) comparing annual vs. total tuition across Indian states and ownership types. |
| **Cutoff Predictor** | Implemented ungated rank-to-college estimator (`/predictor`, `/api/predictor/`) classifying options into `Safe`, `Moderate`, and `Ambitious` bands using 3-year closing ranks across categories, gender, and `AI`/`HS`/`OS` quotas. |
| **`PublishedCollegeManager`** | Custom Django model manager (`colleges/models.py`) filtering public catalog queries to colleges with `status='completed'`. |
| **`CampusStudent`** | Student roster entity within `campus/models.py` linked to an `AcademicBatch`; distinct from a public website user account (has no login credentials today). |
| **`InstitutionDemoLead`** | Inbound B2B inquiry record submitted via `/solutions` (`POST /api/campus/leads/`) requesting institutional onboarding. |
| **Consequential Claim** | Proposed editorial governance term (`05_PATHUP_CMS.md`) for high-impact student facts—tuition fees, admission deadlines, eligibility rules, and accreditation—requiring dated source verification. |

---

## 16. References and Related Documents

### Inspected Repository & Codebase Sources
- **Root Project & Scripts**: `README.md`, `requirements.txt`, `run website.bat`, `PathUP_Website_Evaluation.txt`, `enrich.cjs` (and `enrich_*.cjs`)
- **Backend (`Path_Up/pathup_backend/`)**:
  - Configuration & Routing: `pathup_backend/settings.py`, `pathup_backend/urls.py`, `pathup_backend/admin_site.py`, `Path_Up/backend_architecture.md`
  - Core Discovery App: `colleges/models.py`, `colleges/views.py`, `colleges/urls.py`, `colleges/admin.py`, `colleges/seo_views.py`, `colleges/seo_schema.py`, `colleges/search_service.py`, `colleges/signals.py`, `colleges/tasks.py`, `colleges/tests.py`, `colleges/management/commands/import_colleges.py`, `import_excel_data.py`, `sync_meilisearch.py`, `sync_search.py`
  - Institutional App: `campus/models.py`, `campus/views.py`, `campus/urls.py`, `campus/admin.py`, `campus/tests.py`
- **Frontend (`next_frontend/src/`)**:
  - Layout & Providers: `app/layout.js`, `components/AppProviders.jsx`, `components/Navbar.jsx`, `components/Footer.jsx`, `app/sitemap.js`, `app/robots.js`, `next.config.mjs`
  - Student Discovery & Tools: `app/page.jsx`, `app/colleges/page.jsx`, `app/colleges/[slug]/page.jsx`, `CollegeDetailClient.jsx`, `app/compare/page.jsx`, `context/CompareContext.jsx`, `app/fee-atlas/page.jsx`, `app/predictor/page.jsx`, `app/courses/page.jsx`, `app/courses/[slug]/page.jsx`, `app/courses/[slug]/[state]/page.jsx`, `app/exams/page.jsx`, `app/careers/page.jsx`, `app/scholarships/page.jsx`, `app/guides/page.jsx`, `app/tools/page.jsx`, `app/about/page.jsx`, `app/admissions/page.jsx`, `app/ambassador/page.jsx`, `lib/api.js`, `lib/courseApi.js`, `lib/searchCatalog.js`, `lib/data/guides.js`, `data/*.js`
  - Institutional (`Acadamix`): `app/solutions/page.jsx`, `app/campus/page.jsx`, `pathup_Acadamix/data/acadamixConfig.js`, `modulesData.js`, `productLinks.js`, `demoBatches.js`, `pathup_Acadamix/components/AcadamixNavbar.jsx`

### Historical Reference Documentation (`refference_docs/`)
- `refference_docs/README.md` and volumes `01_PRODUCT_OVERVIEW.md` through `14_QA_TESTING.md` (used as historical context and audit cross-check; not copied as templates).

### Related Documentation Suite (Planned / To Be Authored or Updated)
- `02_EXISTING_SYSTEM_AUDIT.md` — Technical baseline & repo audit
- `03_SYSTEM_ARCHITECTURE.md` — High-level system architecture & service boundaries
- `04_PATHUP_CORE.md` — Core student discovery specification
- `05_PATHUP_CMS.md` — Editorial CMS specification
- `06_PATHUP_INSIGHTS.md` — Insights & SEO specification
- `07_PATHUP_INTELLIGENCE.md` — Data collection, enrichment & AI research specification
- `08_DATABASE_DESIGN.md` — Database schemas & data management
- `09_SECURITY_ARCHITECTURE.md` — Authentication, RBAC, tenant isolation & privacy
- `10_INFRASTRUCTURE_DEPLOYMENT.md` — VPS/cloud deployment, Celery/Redis/Meilisearch ops & recovery
- `11_UI_UX_DESIGN_SYSTEM.md` — Shared design tokens, accessibility & dual-shell UI patterns
- `12_DEVELOPMENT_ROADMAP.md` — Prioritized technical debt, milestones & release gates
- `13_API_ARCHITECTURE.md` — API contracts & error semantics
- `14_QA_TESTING.md` — Test coverage, fixtures & verification strategy

### Important Unresolved Information Requiring Founder Confirmation
1. **Product Naming & Boundaries**: Confirm official naming between `PathUp Campus` vs. `PathUp Acadamix`, and clarify whether `PathUp Insights` covers editorial guides only or also data-analytics tools (`/api/insights/fee-atlas/`).
2. **Authoritative Repository & Deployment Baseline**: Confirm canonical Git revisions across the parent workspace and `Path_Up/`, canonical domain (`pathup.in` vs. `pathup.com`), and live production hosting topology (Ubuntu VPS vs. Vercel + VPS).
3. **Architecture & Platform Choices**: Decide `ADR-01` (1 vs. 2 vs. 3 backend services for Core, CMS, Intelligence) and `CMS-01` (Wagtail vs. custom Django CMS).
4. **Launch Cohort & Geographic Scope**: Confirm whether launch focuses strictly on Kerala/Bengaluru or pan-India, and whether Study Abroad / international services are deferred to long-term exploration.
5. **Commercial Model & Institutional Pilot**: Confirm B2B pricing, first institutional pilot partner/scope, and policies governing referral commissions vs. organic ranking neutrality.
