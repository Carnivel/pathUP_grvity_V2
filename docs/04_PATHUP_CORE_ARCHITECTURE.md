# 04 — PathUp Core: Product and Application Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Overview](#2-executive-overview)
- [3. Product Vision and Objectives](#3-product-vision-and-objectives)
  - [3.1 Product Purpose](#31-product-purpose)
  - [3.2 Target Users](#32-target-users)
  - [3.3 Product Objectives](#33-product-objectives)
  - [3.4 Product Principles](#34-product-principles)
- [4. Functional Domain Overview](#4-functional-domain-overview)
- [5. Student Journeys and User Workflows](#5-student-journeys-and-user-workflows)
  - [5.1 College Discovery Journey](#51-college-discovery-journey)
  - [5.2 Course Discovery Journey](#52-course-discovery-journey)
  - [5.3 College Evaluation Journey](#53-college-evaluation-journey)
  - [5.4 College Comparison Journey](#54-college-comparison-journey)
  - [5.5 Career Exploration Journey](#55-career-exploration-journey)
  - [5.6 Admission Information Journey](#56-admission-information-journey)
- [6. College Discovery Architecture](#6-college-discovery-architecture)
  - [6.1 College Information Model](#61-college-information-model)
  - [6.2 College Listing](#62-college-listing)
  - [6.3 College Detail Pages](#63-college-detail-pages)
  - [6.4 College Discovery Rules](#64-college-discovery-rules)
- [7. Course and Academic Discovery Architecture](#7-course-and-academic-discovery-architecture)
  - [7.1 Academic Classification](#71-academic-classification)
  - [7.2 Course Discovery](#72-course-discovery)
  - [7.3 Course Information Pages](#73-course-information-pages)
  - [7.4 Course-to-College Relationships](#74-course-to-college-relationships)
  - [7.5 Data Validation](#75-data-validation)
- [8. Search and Filtering Architecture](#8-search-and-filtering-architecture)
- [9. College Comparison Architecture](#9-college-comparison-architecture)
- [10. Career Exploration and Guidance Architecture](#10-career-exploration-and-guidance-architecture)
- [11. Student Accounts and Personalization](#11-student-accounts-and-personalization)
- [12. Admission and Institutional Interaction](#12-admission-and-institutional-interaction)
- [13. Content and Information Presentation](#13-content-and-information-presentation)
- [14. Frontend Application Architecture](#14-frontend-application-architecture)
  - [14.1 Application Structure](#141-application-structure)
  - [14.2 Page Architecture](#142-page-architecture)
  - [14.3 Rendering Strategy](#143-rendering-strategy)
  - [14.4 State Management](#144-state-management)
  - [14.5 UI and Accessibility](#145-ui-and-accessibility)
- [15. Backend and Application Logic](#15-backend-and-application-logic)
- [16. API and Data Flow](#16-api-and-data-flow)
- [17. Performance and Caching](#17-performance-and-caching)
- [18. SEO and Discoverability](#18-seo-and-discoverability)
- [19. Data Quality and Trust](#19-data-quality-and-trust)
- [20. Integrations with Other PathUp Products](#20-integrations-with-other-pathup-products)
- [21. Errors, Edge Cases and Reliability](#21-errors-edge-cases-and-reliability)
- [22. Security and Privacy Considerations](#22-security-and-privacy-considerations)
- [23. Implementation Status Matrix](#23-implementation-status-matrix)
- [24. Limitations and Technical Debt](#24-limitations-and-technical-debt)
- [25. Evolution Roadmap](#25-evolution-roadmap)
- [26. Open Questions and Dependencies](#26-open-questions-and-dependencies)
- [27. Glossary](#27-glossary)
- [28. References](#28-references)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp Core: Product and Application Architecture |
| **Document ID** | `PATHUP-DOC-04` |
| **Version** | `2.0` (Verified against codebase and aligned with `01_PRODUCT_OVERVIEW.md`) |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Document Status** | Baseline Subsystem Specification — Pending Technical & Product Owner Sign-Off |
| **Intended Audience** | Principal/Software Architects, Backend Engineers, Frontend Engineers, UI/UX Designers, QA Engineers, Product Owners, AI Coding Agents |
| **Scope** | Functional and application architecture of `PathUp Core` (student-facing discovery, comparison, fee/cutoff utilities, career/course/exam catalogs, and public SEO projections) |
| **Related Documentation** | [01_PRODUCT_OVERVIEW.md](01_PRODUCT_OVERVIEW.md), `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `refference_docs/03_SYSTEM_ARCHITECTURE.md`, `refference_docs/08_DATABASE_DESIGN.md`, `refference_docs/09_SECURITY_ARCHITECTURE.md`, `refference_docs/11_UI_UX_DESIGN_SYSTEM.md`, `refference_docs/13_API_ARCHITECTURE.md`, `refference_docs/14_QA_TESTING.md` |

---

## 2. Executive Overview

**PathUp Core** is the student-facing educational discovery, evaluation, and decision-support product of the PathUp ecosystem. It provides an unauthenticated web experience built on **Next.js 16 (App Router)** and **Django 6 / Django REST Framework**, backed by **MySQL**, **Redis**, **Meilisearch**, and **Celery**.

Within the PathUp ecosystem:
- **PathUp Core** owns public college discovery, catalog identity (`College.published`), multi-college comparison, fee affordability analysis (`Fee Atlas`), cutoff-based rank prediction (`Cutoff Predictor`), client-side student calculators (`/tools`), and public correction intake (`CollegeCorrectionReport`).
- **PathUp Core** also currently hosts static-data surfaces for Courses (`/courses`), Entrance Exams (`/exams`), Career Paths (`/careers`), Scholarships (`/scholarships`), Guides (`/guides`), Admissions (`/admissions` placeholder), and School Ambassadors (`/ambassador` UI prototype).
- **Outside Primary Scope**: Editorial authoring and revision approvals belong to **PathUp CMS**; automated data collection, provenance tracking, and enrichment pipelines belong to **PathUp Intelligence**; structured editorial publishing and onward-click analytics belong to **PathUp Insights** (noting the naming overlap with `/api/insights/fee-atlas/`); and institution-facing attendance/ERP workflows belong to **PathUp Institutional** (`campus` / `PathUp Acadamix`).

### Overall Value Proposition
PathUp Core replaces fragmented, lead-gated college directories with an open, fast, India-focused discovery workspace where students and parents can filter institutions, calculate total program costs and loan EMIs, benchmark entrance ranks against multi-year cutoffs, and compare shortlists side-by-side without mandatory registration.

---

## 3. Product Vision and Objectives

### 3.1 Product Purpose
Higher-education seekers in India face scattered institutional disclosures (inconsistent annual vs. total tuition figures, varying `AI`/`HS`/`OS` reservation quotas, opaque cutoff histories) and paywalled or lead-gated portals. PathUp Core solves this by structuring academic entities (Streams, Degrees, Specializations, Courses, Colleges, Universities, Cutoffs) into fast search, filter, and analytical tools.

### 3.2 Target Users

| User Group | Primary Needs | Expected Core Interactions |
|---|---|---|
| **Higher-Secondary Students (Class 11–12 & Graduates)** | Explore post-12th streams, degrees, career paths, entrance exam schedules, and exam prep utilities. | Browse `/careers`, `/courses`, `/exams`, `/guides`; run Study Timetable Generator and Percentile-to-Rank Estimator; apply for School Ambassador (`/ambassador` UI only today). |
| **Undergraduate & Degree Applicants** | Discover matching colleges, check rank eligibility, compare tuition and facilities, and spot outdated facts. | Search via `Ctrl+K`; filter `/colleges`; run `/predictor` and `/fee-atlas`; compare up to 5 colleges in `/compare`; submit corrections via `CollegeSidebar`. |
| **Parents & Guardians** | Verify total financial burden, accreditation, ownership (`Government`/`Private`/`Aided`), and institutional trustworthiness. | Toggle `Total Course` vs. `Per Year` in `/fee-atlas`; compute monthly repayments in Education Loan EMI Calculator; inspect college overview/placements/reviews tabs. |
| **Prospective Student Advocates (Ambassadors)** | Represent PathUp in schools and track peer referrals. | **PROPOSED**: `/ambassador` currently provides static info and a non-persisted application form. |

### 3.3 Product Objectives

| Horizon | Objective | Status Basis |
|---|---|---|
| **Current** | Deliver zero-login college search, filtering, 5-college comparison, Fee Atlas, Cutoff Predictor, and 5 student calculators. | **IMPLEMENTED** in `next_frontend/` and `Path_Up/pathup_backend/colleges/`. |
| **Current** | Maintain SEO-indexable college, course, career, exam, and location pages with structured metadata and JSON-LD. | **PARTIALLY IMPLEMENTED** (see Section 18 for static vs. dynamic gaps). |
| **Near-Term** | Replace hardcoded mock tabs inside `/colleges/[slug]` (Placements, Cutoffs, Reviews, Admissions, Scholarships, Campus Life) with live Django models and unify static `/courses`, `/careers`, `/exams` data with backend APIs. | **PLANNED / PROPOSED** (models exist for several tabs; frontend tabs are mocked). |
| **Near-Term** | Eliminate silent sample-data fallbacks when APIs fail and replace `alert()`/no-op widgets in `CollegeSidebar` and `CollegeActionStrip` with explicit workflows. | **PLANNED** (identified in `12_DEVELOPMENT_ROADMAP.md` & codebase audit). |
| **Long-Term** | Support optional student accounts, saved shortlists, consented institution enquiries, and AI-assisted career/college matching. | **PROPOSED** (no auth or AI code exists in Core today). |

### 3.4 Product Principles

- **Confirmed / Code-Evidenced Principles**:
  1. **Zero-Login Discovery**: Core tools (`Fee Atlas`, `Cutoff Predictor`, `Compare`, `Tools`) operate without authentication barriers.
  2. **Public-Only Catalog Visibility**: Only colleges with `status='completed'` (`College.published`) are exposed across public APIs, search hydration, Fee Atlas, Predictor, and sitemaps.
  3. **India-Specific Domain Modeling**: Supports Indian degree structures, `Government`/`Private`/`Aided` ownership, `OPEN`/`OBC-NCL`/`EWS`/`SC`/`ST`/`PwD` categories, `AI`/`HS`/`OS` quotas, and Indian university CGPA formulas.
- **Recommended Principles (From Reference Specs, Pending Formal Sign-Off)**:
  4. **Explicit Missing/Stale Data Treatment**: Never substitute unlabelled placeholder or mock data when live institutional records are absent.
  5. **Unit & Period Transparency**: Always distinguish annual vs. total tuition, tuition-only vs. hostel-inclusive fees, and academic year of observation.
  6. **Clear Separation of Editorial vs. Sponsored Content**: Keep search relevance and cutoff banding independent of commercial promotions.

---

## 4. Functional Domain Overview

Inspection of `next_frontend/src/app/` and `Path_Up/pathup_backend/colleges/` establishes nine functional domains within PathUp Core (plus transitional/adjacent surfaces):

```mermaid
flowchart TB
    subgraph Core["PathUp Core Functional Domains"]
        CD["1. College Discovery & Directory\n(/colleges, CollegeListAPIView)"]
        CP["2. College Profiles & Media\n(/colleges/[slug], CollegeDetailAPIView)"]
        SF["3. Search & Trending Engine\n(Ctrl+K Modal, Meilisearch, Redis ZSET)"]
        CC["4. College Comparison\n(/compare, CompareContext, Matrix API)"]
        AD["5. Academic & Course Discovery\n(/courses, Stream/Degree/Course/University)"]
        FC["6. Fee & Cutoff Decision Tools\n(/fee-atlas, /predictor)"]
        CR["7. Career & Exam Exploration\n(/careers, /exams, /scholarships)"]
        ST["8. Client-Side Student Utilities\n(/tools/* — 5 Calculators)"]
        DQ["9. Trust, Correction & SEO Layer\n(report-correction, /api/seo/*, sitemaps)"]
    end

    SF -->|"Hydrates College.published"| CD
    CD -->|"Selects college"| CP
    CD & CP & FC -->|"Adds up to 5"| CC
    AD -->|"Filters & links"| CD
    FC -->|"Queries CollegeCourse & ExamCutoff"| CP
    CR -->|"Maps skills & exams"| AD
    DQ -->|"Indexes & enriches"| CD & CP
```

| Domain | Purpose & Responsibilities | Inputs / Outputs | Dependencies | Implementation Status |
|---|---|---|---|---|
| **1. College Discovery & Directory** | Filter and paginate published colleges by geography, stream, degree, ownership, fee, rating, accreditation, and exam. | **In**: Query params (`state`, `city`, `stream`, `fee`, `sort`, `limit`, `offset`). **Out**: Paginated `CollegeListSerializer` JSON (`max 100`). | MySQL (`College.published`, `CollegeCourse`), Redis `@cache_page` | **IMPLEMENTED** |
| **2. College Profiles & Media** | Render single-institution deep view across 10 UI tabs, sidebar widgets, and related colleges; track IP-guarded views. | **In**: `slug`. **Out**: `CollegeSerializer` JSON + `CollegeOrUniversity` JSON-LD. | MySQL, Pillow WebP media, Redis view counter | **PARTIALLY IMPLEMENTED** (Several UI tabs render hardcoded mock data instead of DB models) |
| **3. Search & Trending Engine** | Provide typo-tolerant instant search and decayed popularity leaderboards globally, by state, and by city. | **In**: `q`, `city`, `state`, `course`, `limit`, `offset`. **Out**: Ranked `CollegeSerializer` list. | Meilisearch `colleges` index, Redis `ZSET`s, Celery Beat | **IMPLEMENTED** |
| **4. College Comparison** | Persist a browser basket of up to 5 colleges and compute side-by-side fees, placements, reviews, and facilities matrix. | **In**: `ids` or `slugs` (up to 5). **Out**: `CollegeComparisonSerializer` + `all_facilities` / `common_facilities`. | `CompareContext` (`localStorage`), `CollegeComparisonAPIView` | **IMPLEMENTED** |
| **5. Academic & Course Discovery** | Model Stream -> Specialization -> Course <- Degree and serve browsable course & state-wise course pages. | **In**: Course slug, state slug, search keywords. **Out**: Course details, state lists, college offerings. | Static `coursesData.js` (UI); Django `Course`/`CollegeCourse` (API gap) | **PARTIALLY IMPLEMENTED** (UI static; backend course endpoints missing) |
| **6. Fee & Cutoff Decision Tools** | Compute budget-fitting colleges with state medians (`Fee Atlas`) and rank-based Safe/Moderate/Ambitious bands (`Predictor`). | **In**: `degree`, `mode`, `max_budget` / `exam`, `rank`, `category`, `gender`, `home_state`. **Out**: Statistical summaries + banded matches. | `CollegeCourse`, `ExamCutoff`, `EntranceExam` | **IMPLEMENTED** (With sample fallback arrays when DB unseeded/offline) |
| **7. Career & Exam Exploration** | Present career pathways, salary ranges, skill progressions, entrance exam timelines, and scholarship listings. | **In**: Category filters, slug IDs. **Out**: Static career/exam/scholarship detail pages + `Event` JSON-LD. | Static `careersData.js`, `examsData.js`, `scholarships` array | **PARTIALLY IMPLEMENTED** (Django `Career`/`Skill`/`Job`/`EntranceExam` models unmounted in API) |
| **8. Client-Side Student Utilities** | Provide instant, zero-API calculators for Attendance 75%, CGPA-to-%, Percentile-to-Rank, Loan EMI, and Study Timetable. | **In**: User form numbers/selections. **Out**: Immediate browser calculation. | Pure React client state (`next_frontend/src/app/tools/`) | **IMPLEMENTED** |
| **9. Trust, Correction & SEO Layer** | Collect public correction reports, precompute city/state SEO JSON, and serve sitemaps/robots. | **In**: Correction POST payload; Celery Beat schedule. **Out**: `CollegeCorrectionReport` rows, Redis `seo:*` blobs, sitemaps. | Celery Beat, Redis, `seo_views.py`, `sitemap.js` | **PARTIALLY IMPLEMENTED** (Duplicate Next.js vs. Django sitemaps; host conflicts) |

---

## 5. Student Journeys and User Workflows

### 5.1 College Discovery Journey

```mermaid
flowchart LR
    Start["Student lands on / or /colleges"] --> Entry{"Entry Action"}
    Entry -->|"Hero search / Ctrl+K"| Search["GlobalSearchModal -> GET /api/colleges/search/"]
    Entry -->|"Stream pill / FilterSidebar"| Filter["/colleges?... -> SSR GET /api/colleges/"]
    Entry -->|"Budget / Rank intent"| Tools["/fee-atlas or /predictor"]
    Search --> Results{"Matches > 0?"}
    Filter --> Results
    Tools --> Results
    Results -->|"Yes"| Detail["Click card -> /colleges/[slug]"]
    Results -->|"No / API down"| Empty["Empty state or sample fallback (GAP)"]
    Detail --> Compare["Toggle Compare -> CompareBasketBar -> /compare"]
```

- **Starting Point**: Homepage (`/`), `/colleges`, `/fee-atlas`, `/predictor`, or global `Ctrl+K` modal.
- **User Actions**: Enter search text (`q`), select stream/state/city/ownership/accreditation/fee filters, sort results (`rating`, `name`, `established_year`, `min_fee`), or paginate via `LoadMoreColleges` (`offset += 30`).
- **System Behaviour**: Server Component `colleges/page.jsx` queries `GET /api/colleges/` (`cache: 'no-store'`); `GlobalSearchModal` debounces queries to `GET /api/colleges/search/` while filtering local tools/courses/exams/guides via `searchCatalog.js`.
- **Error / Empty States**: When Django is unreachable, `fetchAPI()` in `api.js` returns 3 hardcoded dummy colleges (`_offline: true`) for `/colleges` requests. When Meilisearch fails, `CollegeSearchAPIView` returns `{"results": [], "count": 0}` identically to zero real matches.
- **Implementation Status**: **IMPLEMENTED** (with silent offline-fallback & search-error-masking gaps).

### 5.2 Course Discovery Journey

```mermaid
flowchart LR
    CStart["Student opens /courses"] --> CFilter["Filter by search keywords & Stream cards"]
    CFilter --> CCompare["Optional: Select up to 3 courses -> CourseCompareModal"]
    CFilter --> CDetail["Click course -> /courses/[slug]"]
    CDetail --> CStates["View states via getStatesByCourse(slug)"]
    CStates -->|"API 404/Fail"| CFallback["Static 4-state fallback (MH, KA, DL, TN)"]
    CStates --> CStatePage["Open /courses/[slug]/[state]"]
    CStatePage --> CColleges["getCollegesByCourseAndState() -> Currently empty (API gap)"]
```

- **Starting Point**: `/courses` or Navbar "Browse by Course".
- **User Actions**: Search course names/degrees/highlights; expand stream groups (`Engineering`, `Medical`, `Arts`, `Science`, `Commerce`, `Law`); compare up to 3 courses; click into `/courses/[slug]` and `/courses/[slug]/[state]`.
- **System Behaviour**: `/courses` and `/courses/[slug]` read **only** from static `next_frontend/src/data/coursesData.js` (4,053 lines). `/courses/[slug]` calls `getStatesByCourse()` and `getRelatedCourses()` in `courseApi.js`, and `/courses/[slug]/[state]` calls `getCollegesByCourseAndState()`, **all of which target Django routes that do not exist in `colleges/urls.py`**.
- **Error / Empty States**: `getStatesByCourse` falls back to 4 hardcoded states; `getCollegesByCourseAndState` returns `{ results: [], count: 0 }`.
- **Implementation Status**: **PARTIALLY IMPLEMENTED** (Static UI implemented; dynamic state/college course APIs unimplemented).

### 5.3 College Evaluation Journey
- **Starting Point**: `/colleges/[slug]` (Server Component `app/colleges/[slug]/page.jsx`).
- **User Actions**: Inspect hero metadata, action strip, 10 tabs (`Overview`, `Courses & Fees`, `Gallery`, `Admissions`, `Placements`, `Cutoffs`, `Scholarships`, `Campus Life`, `Reviews`, `FAQ`), embedded Loan EMI Calculator, sidebar contact/map, and `RelatedColleges`.
- **System Behaviour**: `getCollegeBySlug(slug)` fetches `GET /api/colleges/<slug>/`, triggering a non-blocking Redis `HINCRBY` view increment (5-minute IP guard). `CoursesAndFeesTab` and `GalleryTab` render live serialized backend arrays (`college.courses`, `college.images`), and `OverviewTab` renders `college.description` and `college.videos`.
- **Critical Gap**: `PlacementsTab`, `CutoffsTab`, `ReviewsTab`, `AdmissionsTab`, `ScholarshipsTab`, `CampusLifeTab`, parts of `OverviewTab` (120 Acres, #45 NIRF, A++ NAAC), and `CollegeActionStrip` (`₹ 15 LPA*`, `Aug 15`) currently display **hardcoded static/mock values** regardless of the college loaded.
- **Error / Empty States**: Unknown slug returns `null` -> Next.js `notFound()` (404). Empty courses/gallery tabs render structured empty states.
- **Implementation Status**: **PARTIALLY IMPLEMENTED**.

### 5.4 College Comparison Journey
- **Starting Point**: Clicking `Compare` on `/colleges` (`LoadMoreColleges`), `/colleges/[slug]` (`CollegeActionStrip`), `/fee-atlas`, `/predictor`, or `GlobalSearchModal`, or visiting `/compare` directly.
- **User Actions**: Select 2–5 colleges; open `CompareModal` from the sticky `CompareBasketBar` or navigate to `/compare?colleges=slug1,slug2`; switch across `Overview`, `Courses & Fees`, `Placements`, and `Facilities & Accreditation` tabs; copy shareable URL; add colleges via inline search.
- **System Behaviour**: `CompareContext` persists selections in `localStorage` (`pathup_compare_basket_v1`, max 5). `/compare` calls `GET /api/colleges/compare/?slugs=...` or `?ids=...`, returning normalized fee mins/maxes, degree lists, top 8 courses, accreditations, review summaries, placement averages, and a computed `facilities_matrix` (`all_facilities` vs. `common_facilities`).
- **Error / Empty States**: Adding a 6th college triggers an alert; if the compare API fails, `/compare` falls back to whatever partial objects sit in `comparedColleges`.
- **Implementation Status**: **IMPLEMENTED**.

### 5.5 Career Exploration Journey
- **Starting Point**: `/careers` (`app/careers/page.jsx`) or Navbar -> Learn -> Career Paths.
- **User Actions**: Filter careers by category (`Technology`, `Healthcare`, `Business`, `Creative`, `Law`, `Data & AI`) and open `/careers/[slug]`.
- **System Behaviour**: Reads static `next_frontend/src/data/careersData.js` (1,409 lines, enriched offline via `enrich.cjs` and `enrich_skills.cjs`). Displays salary bands (`entry`/`mid`/`senior`), `whyChoose`, `isRightForYou`, `dayInTheLife`, `skillProgression` (beginner/intermediate/advanced), `futureDemand` (`aiImpact`), `topCompanies`, and `relatedCareers`.
- **Error / Empty States**: Invalid ID triggers `notFound()`. No backend API calls are made; `Career`, `Skill`, and `Job` models in Django are unused by the frontend.
- **Implementation Status**: **PARTIALLY IMPLEMENTED** (Static frontend catalog implemented; backend integration and personalized matching PROPOSED).

### 5.6 Admission Information Journey
- **Starting Point**: Navbar "Counsellor" CTA -> `/admissions`, College detail `AdmissionsTab`, `CollegeSidebar` "Get Free Call Back", `CollegeActionStrip` "Apply Now", or `/predictor` / `/scholarships`.
- **Current Behaviour & Boundary**:
  - PathUp Core **does NOT process college applications or execute admissions**.
  - `/admissions` is currently a 15-line static placeholder (`app/admissions/page.jsx`).
  - `CollegeSidebar` enquiry form triggers `alert()` locally without storing or sending a lead.
  - `CollegeActionStrip` "Apply Now" and "Brochure" buttons have no handlers.
  - The only live admission-planning tool is `/predictor` (`CutoffPredictorAPIView`), which maps an entrance rank to historical `ExamCutoff` rows.
- **Implementation Status**: **IMPLEMENTED** (`/predictor`) / **PARTIALLY IMPLEMENTED** (`/scholarships` static) / **PROPOSED** (Enquiry routing, counselling workflow, application tracking).

---

## 6. College Discovery Architecture

### 6.1 College Information Model
Defined in [Path_Up/pathup_backend/colleges/models.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/models.py):

| Entity | Key Implemented Fields | Relationships & Constraints | Proposed Additions (`04_PATHUP_CORE.md` / `08_DATABASE_DESIGN.md`) |
|---|---|---|---|
| **`College`** | `name`, `aicte_id` (unique), `city`, `district`, `state`, `country` (default `"India"`), `established_year`, `ownership_type` (`Government`/`Private`/`Aided`), `website_url`, `email`, `phone_number`, `rating` (Decimal 3,1), `slug` (unique auto-generated), `logo` (auto-200x200 WebP), `status` (`draft` / `completed`) | `university` (FK -> `University`, nullable); `accreditations` (M2M); `facilities` (M2M). Managers: `objects` (all), `published` (`PublishedCollegeManager` filtering `status='completed'`). | 5-state lifecycle (`Draft`/`Review`/`Approved`/`Published`/`Withdrawn`), persistent historic slug redirect table, `description`, `campus_size`, `nirf_rank`, `last_verified_at`, source provenance links. |
| **`University`** | `name`, `location`, `established_year` | Reverse `colleges` from `College` | Dedicated public university slug, type, and public profile API. |
| **`Accreditation`** | `body_name` (e.g., NAAC, NBA), `grade` (e.g., A++, A) | M2M with `College` | Validity period / cycle year and source citation URL. |
| **`Facility`** | `name` (unique) | M2M with `College` | Categorized facility metadata for `CampusLifeTab`. |
| **`CollegeImage`** | `image` (auto-1200x800 WebP), `caption`, `is_primary` | FK -> `College` (`images`, cascade) | Image attribution / rights metadata (`05_PATHUP_CMS.md`). |
| **`CollegeVideo`** | `video_url`, `title` | FK -> `College` (`videos`, cascade) | Embed validation and thumbnail caching. |
| **`Placement`** | `average_salary`, `highest_salary`, `placement_percentage`, `major_recruiters` (comma-separated text), `created_at`, `updated_at` | FK -> `CollegeCourse` (`placements`, nullable) | Academic year field (`placement_year`), audited source report URL. |
| **`StudentReview`** | `rating_score`, `rating_faculty`, `rating_placement`, `rating_infrastructure`, `rating_campus_life`, `review_text`, `reviewer_role` (`Student`/`Alumni`), `year_of_study_or_graduation` | FK -> `College` (`reviews`), optional FK -> `Course` | Moderation state (`pending`/`approved`/`rejected`), verified reviewer checks. |
| **`ExamCutoff`** | `year`, `round_name`, `category` (10 choices incl. `OPEN`, `EWS`, `OBC-NCL`, `SC`, `ST`, `PwD`), `gender` (`Gender-Neutral`, `Female-only`), `quota` (`AI`, `HS`, `OS`), `opening_rank`, `closing_rank` | FK -> `CollegeCourse` (`cutoffs`), FK -> `EntranceExam` | Official counselling authority reference and round metadata. |
| **`CollegeCorrectionReport`** | `field_name`, `current_value`, `suggested_value`, `source_url`, `notes`, `reporter_email`, `status` (`pending`/`reviewed`/`resolved`), `created_at` | FK -> `College` (`correction_reports`) | Reviewer assignment, resolution notes, `declined` status. |

### 6.2 College Listing
- **Endpoint**: `GET /api/colleges/` (`CollegeListAPIView`).
- **Query Optimization**: Uses `College.published.select_related('university').annotate(course_count=Count('offered_courses', distinct=True), min_fee=Min('offered_courses__tuition_fee'))` to avoid N+1 traversals on list pages.
- **Filtering (`CollegeFilter`)**: Partial `icontains` matching on `name`, `city`, `state`, `district`, `university__name`, `accreditations__body_name`, `offered_courses__course__specialization__name`, `offered_courses__course__degree__name`, `offered_courses__course__specialization__stream__name`; `iexact` on `ownership_type` and `offered_courses__entrance_exam__slug`; numeric bounds `min_rating`, `min_tuition_fee`, `max_tuition_fee`, and `offered_courses__tuition_fee__gt`.
- **Sorting & Pagination**: Supports `rating`, `name`, `established_year`, `min_fee`, `offered_courses__tuition_fee` (default `-rating`). Note: lacks a deterministic tie-breaker (e.g., `, id`) after `-rating`, which can cause row shifts across pages when ratings tie. `CollegePagination` (`LimitOffsetPagination`) defaults to `limit=30`, capped at `max_limit=100`.
- **Presentation & Empty States**: `next_frontend/src/app/colleges/page.jsx` renders SSR initial 30 cards; `FilterSidebar.jsx` updates URL params; `LoadMoreColleges.jsx` fetches subsequent offsets client-side.

### 6.3 College Detail Pages
- **Endpoint**: `GET /api/colleges/<slug>/` (`CollegeDetailAPIView` using `CollegeSerializer`).
- **Verified Live vs. Mocked Sections on `/colleges/[slug]`**:
  - **Live DB-Backed**: `CollegeHero` (name, location, ownership, rating, logo), `CoursesAndFeesTab` (`college.courses` + `LoanEMICalculator`), `GalleryTab` (`college.images` with lightbox), `CollegeVideoSection` (`college.videos`), `RelatedColleges` (client fetch by state), and `CollegeSidebar` correction report form (`reportCollegeCorrection`).
  - **Static / Hardcoded Mocked**: `OverviewTab` campus size/acceptance/NAAC/NIRF badges, `AdmissionsTab`, `PlacementsTab`, `CutoffsTab`, `ScholarshipsTab`, `CampusLifeTab`, `ReviewsTab` individual reviews & sub-scores, `FAQTab`, `CollegeActionStrip` salary & deadline metrics, and `CollegeSidebar` map image & enquiry alert.

### 6.4 College Discovery Rules
- **Publication Gate**: `College.status` defaults to `'draft'`. Only `'completed'` records pass `College.published` across list, detail, search hydration, compare, Fee Atlas, Predictor, trending, and sitemaps.
- **Trending Score Formula** (verified in `colleges/tasks.py` `calculate_trending_scores`):
  - Pulls last 7 daily Redis view hashes (`college:views:daily:{YYYY-MM-DD}`) with decay weights `[1.0, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05]`.
  - Computes `final_score = (rating * 50) + (decayed_views * 30) + (log(review_count + 1) * 20)`.
  - Writes scores into Redis Sorted Sets `rankings:trending:global`, `rankings:trending:city:{city}`, and `rankings:trending:state:{state}`.
- **Cutoff Predictor Banding Rules** (verified in `CutoffPredictorAPIView`):
  - Groups up to 3 latest years per `(college_course_id, quota)` matching `category`, `gender`, `exam`, and `home_state` (`HS` requires same state; `OS` excludes home state).
  - `Safe`: `rank <= min(closing_ranks)` (toughest 3-year closing rank).
  - `Moderate`: `min(closing_ranks) < rank <= max(closing_ranks)`.
  - `Ambitious`: `max(closing_ranks) < rank <= int(max(closing_ranks) * 1.15)`.

---

## 7. Course and Academic Discovery Architecture

### 7.1 Academic Classification

```mermaid
erDiagram
    Stream ||--o{ Specialization : "contains"
    Specialization ||--o{ Course : "specializes"
    Degree ||--o{ Course : "classifies"
    University ||--o{ College : "affiliates (optional)"
    College ||--o{ CollegeCourse : "offers"
    Course ||--o{ CollegeCourse : "offered at"
    EntranceExam ||--o{ CollegeCourse : "required for"
    CollegeCourse ||--o{ Placement : "has placements"
    CollegeCourse ||--o{ ExamCutoff : "has cutoffs"
    Course }o--o{ Career : "leads to"
    Skill }o--o{ Career : "required for"
    Career ||--o{ Job : "has job roles"
```

### 7.2 Course Discovery
- **Current Dual-Source Reality**:
  - **Frontend UI (`/courses`, `/courses/[slug]`, `/courses/[slug]/[state]`)**: Driven entirely by `next_frontend/src/data/coursesData.js`, grouped across 6 stream tabs (`Engineering`, `Medical`, `Arts & Humanities`, `Science`, `Commerce`, `Law`), with client-side keyword search and a 3-course `CourseCompareModal`.
  - **Backend Database (`colleges/models.py`)**: Models `Stream`, `Specialization`, `Degree`, `Course` (`unique_together = ('degree', 'specialization')`), and `CollegeCourse` (`unique_together = ('college', 'course')`) exist and are populated via admin/importers, powering `/api/colleges/` nested filters, Fee Atlas, and Cutoff Predictor.
  - **Missing Bridge**: `colleges/urls.py` has **no** `/api/courses/`, `/api/courses/<slug>/states/`, `/api/courses/<slug>/states/<state>/colleges/`, or `/api/seo/top-course-states/` routes, causing `courseApi.js` calls to 404 and return fallback/empty values.

### 7.3 Course Information Pages
- `/courses/[slug]` displays static fields from `coursesData.js`: `name`, `stream`, `duration`, `degree`, `avgFees`, `topColleges`, `highlights`, `about`, `eligibility`, `careers` (`role`, `salary`, `demand`), and year-by-year `roadmap`, plus `Course` Schema.org JSON-LD.
- `/courses/[slug]/[state]` renders SEO metadata (`Top Colleges for <Course> in <State>`) and attempts to fetch colleges via `getCollegesByCourseAndState()`, which currently yields an empty list until the backend route is implemented.

### 7.4 Course-to-College Relationships
In Django, `CollegeCourse` acts as the rich pivot entity linking `College` and `Course` with institution-specific attributes: `aicte_id`, `seat_intake`, `entrance_exam` (FK), `entrance_exam_requirements`, `cutoff_rank` (legacy/text), `course_duration` (override), `tuition_fee` (indexed Decimal, per-year), `hostel_fee`, `placement_rate`, `average_salary`, and `highest_salary`. `FeeAtlasAPIView` deduplicates per college by selecting the lowest positive `tuition_fee` offering for the selected degree and multiplying by `course_duration` in `total` mode.

### 7.5 Data Validation
- **Current**: `import_colleges.py` and `import_excel_data.py` perform `get_or_create` inside `transaction.atomic()`. However, `import_colleges.py` automatically creates `"Unknown Array"`, `"Unknown Spec"`, or `"Unknown Degree"` records on blank cells and preserves stale defaults on re-import; `College` fields lack `updated_at` or `last_verified_at` timestamps; `tuition_fee` defaults to `0.0`, requiring views like `FeeAtlasAPIView` to explicitly filter `tuition_fee__gt=0`.
- **Planned (`07_PATHUP_INTELLIGENCE.md`, `08_DATABASE_DESIGN.md`)**: Staged imports with unit/year normalization, source provenance, duplicate detection, and reviewer sign-off prior to Core updates.

---

## 8. Search and Filtering Architecture

PathUp Core separates **fuzzy text discovery** (Meilisearch) from **structured attribute filtering** (Django ORM + MySQL) and **global client-side quick-jump search** (`GlobalSearchModal`).

### Search Infrastructure Configuration (`colleges/search_service.py`)
- **Engine**: Meilisearch (`MEILISEARCH_URL`, `MEILISEARCH_MASTER_KEY`), index name `'colleges'`, `primaryKey: 'id'`.
- **Document Shape (`format_college_for_search`)**: Minimal flattened JSON (`id`, `name`, `city`, `state`, `ownership_type`, `university_name`, `course_names`, `ranking_score`) to minimize index RAM.
- **Index Settings**:
  - `searchableAttributes`: `['name', 'university_name', 'city', 'state', 'course_names']`
  - `filterableAttributes`: `['city', 'state', 'course_names', 'ownership_type']`
  - `sortableAttributes`: `['ranking_score']` (Note: `ranking_score` is computed naively at index time as `int(rating * 10 + (10 if reviews > 50 else 0))`, separate from the Redis Celery trending score.)
  - `rankingRules`: `['words', 'typo', 'proximity', 'attribute', 'sort', 'exactness']`
- **Search API (`GET /api/colleges/search/`)**:
  - Accepts `q`, `limit` (default 10), `offset` (default 0), `city`, `state`, `course` (mapped to `course_names`).
  - Protected by `SearchRateThrottle` (`30/minute`) and `@cache_page(3600)` (Redis HTTP cache).

### Search Request Flow

```mermaid
sequenceDiagram
    participant U as "Browser / GlobalSearchModal"
    participant D as "Django (CollegeSearchAPIView)"
    participant R as "Redis (@cache_page)"
    participant M as "Meilisearch (colleges index)"
    participant DB as "MySQL (College.published)"

    U->>D: "GET /api/colleges/search/?q=enginering&city=Pune"
    D->>R: "Check cached response"
    alt Cache Hit
        R-->>D: "Return cached JSON"
        D-->>U: "200 OK"
    else Cache Miss
        D->>M: "index.search(q, filter=['city = Pune'])"
        alt Meilisearch Error
            M--xD: "Exception"
            D-->>U: "200 OK {results: [], count: 0} (GAP: masks outage)"
        else Hits Returned
            M-->>D: "hits=[{id:45}, {id:12}], estimatedTotalHits"
            D->>DB: "College.published.filter(id__in=[45,12])"
            DB-->>D: "Published College rows"
            Note over D: "Re-order ORM rows to preserve Meilisearch rank"
            D->>R: "Store HTTP cache (1h)"
            D-->>U: "200 OK (CollegeSerializer + processingTimeMs)"
        end
    end
```

### Search Indexing & Synchronization Flow

```mermaid
flowchart LR
    Save["College / CollegeCourse / StudentReview save or delete"] --> Signal["Django post_save / post_delete (signals.py)"]
    Signal --> Inval["invalidate_cache(slug) in Redis"]
    Signal --> Branch{"College status == 'completed'?"}
    Branch -->|"Yes"| CeleryQ["Queue Celery task: bulk_update_colleges_in_meilisearch"]
    Branch -->|"No (draft or deleted)"| CeleryDel["Queue Celery task: remove_college_from_meilisearch"]
    CeleryQ -->|"Broker down fallback"| DirectSync["Synchronous index.add_documents()"]
    CeleryDel -->|"Broker down fallback"| DirectDel["Synchronous index.delete_document()"]
    CLI1["manage.py sync_meilisearch"] -->|"Swap temp index (NOTE: queries College.objects)"| Meili["Meilisearch 'colleges' index"]
    CLI2["manage.py sync_search"] -->|"Deletes index & queues College.published"| CeleryQ
```

### Known Search Limitations
1. **Outage Masking**: `CollegeSearchAPIView` catches all Meilisearch exceptions and returns HTTP 200 `{results: [], count: 0}`, making a search engine outage indistinguishable from zero matches.
2. **Stale Hit Count Skew**: `count` returns Meilisearch's `estimatedTotalHits` before `College.published` filters out any unpublished/deleted IDs. Additionally, `sync_meilisearch.py` reads `College.objects` rather than `College.published`, risking draft leaks into the index count.
3. **Pre-Commit Signal Race**: Signals fire inside `post_save` without `transaction.on_commit()`, so Celery workers can read stale DB state during concurrent transactions.
4. **Filter Injection Risk / Strict Equality**: `CollegeSearchAPIView` builds filter strings with `f"{search_key} = '{val}'"` without escaping single quotes, and `ownership_type` / `accreditation` filters are not wired in the search view (only in `CollegeListAPIView`).
5. **Client-Side Hybrid Gap**: `GlobalSearchModal` mixes remote college search with local static `searchCatalog.js` entries (`Tools`, `Predictor`, `Courses`, `Exams`, `Guides`)—meaning courses/exams/guides in Django or added later aren't indexed in Meilisearch.

---

## 9. College Comparison Architecture

- **Selection & Persistence**: `CompareContext` (`next_frontend/src/context/CompareContext.jsx`) manages up to **5** colleges (`MAX_COMPARE_COLLEGES = 5`), persisted to `localStorage` (`pathup_compare_basket_v1`). `CompareBasketBar` renders a floating dock across all student pages whenever ≥ 1 college is selected.
- **Presentation**: Users can view an inline `CompareModal` or navigate to `/compare?colleges=slug1,slug2`, which triggers `GET /api/colleges/compare/?slugs=...` (or `?ids=...`).
- **Backend Aggregation (`CollegeComparisonAPIView` + `CollegeComparisonSerializer`)**:
  - Caps input at 5 published colleges (`[:5]`), preserving user-specified order.
  - Normalizes per-college summaries: `min_fee` / `max_fee` (excluding `0`), `course_count`, distinct `degrees`, `top_courses` (first 8 offerings with `tuition_fee` and `seat_intake`), `accreditations`, `facilities`, `reviews_summary` (`total_reviews`, `avg_rating`), and `placements_summary` (`avg_placement_rate`, `avg_salary`, `highest_salary`).
  - Computes `facilities_matrix`: `all_facilities` (sorted union) and `common_facilities` (sorted intersection across selected colleges).
- **Limitations & Discrepancies**:
  - `about/page.jsx` inaccurately claims "Compare up to 6 at once" while code enforces 5.
  - `CollegeComparisonSerializer` mixes annual tuition fees without checking `course_duration` or hostel inclusion, and shows `null`/dash when fields are missing rather than explicit observation years.
  - No comparison scoring or weighted ranking algorithm is implemented (and none should be invented without product approval).

---

## 10. Career Exploration and Guidance Architecture

```mermaid
flowchart LR
    CHub["/careers (CareerPaths)"] -->|"Filter by 7 categories"| CList["Static careersData.js cards"]
    CList -->|"Click career"| CDet["/careers/[slug]"]
    CDet --> CInfo["Salary progression, Day in the Life,\nSkill tiers, AI impact, Top companies"]
    CDet -->|"Mentions education string e.g. 'B.Tech CS / BCA'"| Gap["PROPOSED: Deep link to /courses & /colleges\n(Currently plain text, no relational join)"]
```

- **Current Implementation (`next_frontend/src/data/careersData.js`, `app/careers/`)**:
  - Categorized into `All Fields`, `Technology`, `Healthcare`, `Business`, `Creative`, `Law`, `Data & AI`.
  - Each career profile includes `avgSalary`, `growth`, `topRoles`, `futureRoles`, `skills`, `education`, `whyChoose`, `isRightForYou`, `importantNote`, `industriesHiring`, `dayInTheLife`, `skillProgression` (`beginner`/`intermediate`/`advanced`), `salaryDetails` (`entry`/`mid`/`senior`, `mncVsStartup`, `specializationBonus`), `futureDemand`, `topCompanies`, `personalityTraits`, `certifications`, `workFlexibility`, and `relatedCareers`.
- **Backend Models (Unused by Frontend)**: `colleges/models.py` defines `Skill`, `Career` (with M2M to `Course` and `Skill`), and `Job`, registered in Django Admin, **but no API views or URLs expose them**.
- **Boundaries & Future Direction**:
  - PathUp Core currently provides **exploratory reference profiles only**—no psychometric tests, career-aptitude assessments, or automated career matching exist.
  - Linking `Career` -> `Course` -> `College` dynamically via Django APIs is **PLANNED/PROPOSED**; AI-powered career matching (`about/page.jsx`, `README.md`) is **PROPOSED**.

---

## 11. Student Accounts and Personalization

**Current Status: NOT IMPLEMENTED (Zero-Login Public Architecture)**.

Inspection of `Path_Up/pathup_backend/pathup_backend/settings.py`, `urls.py`, `colleges/views.py`, and `next_frontend/src/` confirms:
- Only Django's built-in `django.contrib.auth` (for Django Admin staff and DRF `/api-auth/` browser testing) is configured.
- There are **no student registration, login, JWT/session student endpoints, student profile models, saved-college DB tables, saved-course DB tables, search-history logs, or student dashboards**.
- Personalization today is purely **browser-local ephemeral state** (`localStorage` for the 5-college compare basket and client-side form inputs in calculators/predictor).
- Student accounts, saved shortlists, preference profiles, and AI-personalized recommendations are **PROPOSED** future capabilities (`README.md`, `04_PATHUP_CORE.md`). Any future authentication design must align with `03_SYSTEM_ARCHITECTURE.md` and `09_SECURITY_ARCHITECTURE.md`.

---

## 12. Admission and Institutional Interaction

Clarifying the operational boundary between discovery and institutional transactions:

| Interaction Stage | Current Capability & Evidence | Status |
|---|---|---|
| **1. Discovering an Institution** | `/colleges`, `/colleges/[slug]`, `/fee-atlas`, `/predictor`, official `website_url`, `email`, `phone_number`. | **IMPLEMENTED** |
| **2. Expressing Interest / Student Enquiry** | `CollegeSidebar` has a "Get Free Call Back" form (`alert()` only, not persisted); `CollegeActionStrip` "Apply Now" has no handler; `/admissions` is a placeholder. | **PROPOSED** (UI stub only; no backend) |
| **3. Institutional B2B Onboarding Enquiry** | `/solutions` form submits `POST /api/campus/leads/` -> `InstitutionDemoLead` (B2B ERP leads for PathUp Institutional, not student admissions). | **IMPLEMENTED** (B2B, not student admission) |
| **4. Submitting an Admission Application** | Not supported in PathUp Core. | **NOT IMPLEMENTED / PROPOSED** |
| **5. Completing Admission / Enrolment** | External to PathUp (handled by institutions/counselling authorities). | **OUT OF SCOPE** |

**Integration Boundary with PathUp Institutional (`campus`)**: Public college listings in `colleges.College` and tenant operational entities in `campus.Institution` are completely separate tables with no foreign key between them, ensuring public discovery traffic never accesses restricted institutional student or attendance data.

---

## 13. Content and Information Presentation

PathUp Core presents four distinct classes of information, each with different current ownership:

1. **Structured Academic & Institutional Data**: Stored in MySQL (`colleges/models.py`) and served via DRF (`College`, `CollegeCourse`, `ExamCutoff`, `FeeAtlas`). Owned by **PathUp Core**; curated via **Django Admin** (`PathUp CMS` baseline) or bulk importers (`PathUp Intelligence` baseline).
2. **Static Reference Catalogs (Courses, Careers, Exams, Scholarships)**: Stored as JS modules (`src/data/coursesData.js`, `careersData.js`, `examsData.js`, inline array in `scholarships/page.jsx`) inside `next_frontend/`. Enriched offline via `enrich*.cjs`. *(Transitional ownership; planned to migrate to backend-authoritative APIs.)*
3. **Editorial Guides (`/guides`)**: Stored in `next_frontend/src/lib/data/guides.js` and rendered with `TableOfContents`, `ReadingProgress`, `AuthorProfile`, `FAQSection`, and `FeaturedGuides`. Planned to transition to **PathUp CMS** + **PathUp Insights**.
4. **User-Submitted & Media Data**: `CollegeCorrectionReport` (live intake via API, reviewed in Django Admin) and `StudentReview` (model exists in DB, though `ReviewsTab.jsx` currently displays hardcoded mock reviews).

---

## 14. Frontend Application Architecture

### 14.1 Application Structure
- **Framework**: Next.js `16.1.6` (App Router) with React `19.2.3` (`next_frontend/package.json`).
- **Root Shell (`app/layout.js` -> `components/AppProviders.jsx`)**:
  - Wraps the entire app in `CompareProvider` and `SearchProvider`.
  - Routes `/solutions*` and `/campus*` to `AcadamixLayout` (PathUp Institutional); all other routes render the Core shell: `Navbar`, `<main className="main-content">`, `Footer`, `GlobalSearchModal`, and `CompareBasketBar`.
- **Feature Modules**:
  - `src/app/` — App Router pages and route-scoped CSS/components.
  - `src/components/` — Shared Core UI (`Navbar`, `Footer`, `GlobalSearchModal`, `CompareBasketBar`, `CompareModal`, `CourseCompareModal`, `LoanEMICalculator`, `ToolShell`, `college/*` tabs).
  - `src/context/` — `CompareContext`, `SearchContext`.
  - `src/lib/` — `api.js`, `courseApi.js`, `searchCatalog.js`, `data/guides.js`.
  - `src/data/` — Static catalogs (`collegesData.js`, `coursesData.js`, `careersData.js`, `examsData.js`).

### 14.2 Page Architecture & 14.3 Rendering Strategy

| Route | Component Type | Rendering / Revalidation Strategy | Data Source |
|---|---|---|---|
| `/` | Client (`"use client"`) | Client-rendered interactive homepage | Static `streams`, `searchCatalog.js`, mock `articles`/`notifications` |
| `/colleges` | Server Component + Client Sidebar/LoadMore | `export const dynamic = 'force-dynamic'` (SSR on every filter change) | `getColleges()` -> Django `/api/colleges/` (`cache: 'no-store'`) |
| `/colleges/[slug]` | Server Component + `CollegeDetailClient` | `export const dynamic = 'force-dynamic'` | `getCollegeBySlug()` -> Django `/api/colleges/<slug>/` (`cache: 'no-store'`) |
| `/compare` | Client Component (`Suspense`) | Client-side fetch on mount/basket change | `getCollegesComparison()` -> `/api/colleges/compare/` |
| `/fee-atlas` | Client Component (`Suspense`) | Client-side fetch on filter/slider change | `getFeeAtlas()` -> `/api/insights/fee-atlas/` (+ `FALLBACK_ATLAS_ITEMS`) |
| `/predictor` | Client Component | Client-side fetch on form submit | `getCutoffPrediction()` -> `/api/predictor/` (+ `SAMPLE_CUTOFFS`) |
| `/courses`, `/exams`, `/careers`, `/scholarships` | Client Components (listings) | Client filtering over bundled JS arrays | `coursesData.js`, `examsData.js`, `careersData.js`, local arrays |
| `/courses/[slug]`, `/exams/[slug]`, `/careers/[slug]` | Server Components | SSG/ISR (`generateStaticParams` + `revalidate = 3600`, `dynamicParams = true`) | Static `coursesData.js`, `examsData.js`, `careersData.js` (+ unmounted `courseApi.js`) |
| `/courses/[slug]/[state]` | Server Component | `export const dynamic = 'force-dynamic'` | Static `coursesData.js` + `courseApi.js` (returns empty on missing backend) |
| `/guides`, `/guides/[slug]` | Server Components | Static/SSG from `guides.js` | `next_frontend/src/lib/data/guides.js` |
| `/tools`, `/tools/*` | Client Components | Pure client-side React state | `searchCatalog.js` + local math formulas |
| `/about`, `/admissions`, `/ambassador` | Static/Client Components | Static page / client form state | Hardcoded copy |

### 14.4 State Management
- **URL Search Params**: Drives `/colleges` filters/sorting (`name`, `state`, `city`, `stream`, `course`, `type`, `fee`, `accreditation`, `sort`), `/fee-atlas` initial degree, and `/compare?colleges=...` shareable shortlists.
- **React Context + `localStorage`**: `CompareContext` (persisted compare basket, max 5) and `SearchContext` (`Ctrl+K` / `Cmd+K` modal open state).
- **Local Component State**: Interactive tool calculators, tabs (`CollegeDetailClient`), and filter states in `/fee-atlas` and `/predictor`.

### 14.5 UI and Accessibility
- Shares design tokens defined in `globals.css` (Forest green `#1f3d2b` primary, Sand `#e8dcc4` / `#f6f1e5` surfaces, `Inter` & `Outfit` typography—detailed in `refference_docs/11_UI_UX_DESIGN_SYSTEM.md`).
- Includes keyboard shortcuts (`Ctrl+K` / `Escape` in `SearchContext`, `Escape`/Arrow keys in `GalleryTab` lightbox), `aria-label` / `aria-expanded` / `role="radiogroup"` on interactive controls, and mobile drawer/filter sidebars. Cross-product WCAG AA conformance and screen-reader testing remain **NEEDS VERIFICATION**.

### PathUp Core Internal Application Architecture

```mermaid
flowchart TB
    subgraph NextApp["Next.js App Router (next_frontend)"]
        Providers["AppProviders (CompareProvider + SearchProvider)"]
        CoreShell["Core Shell (Navbar, GlobalSearchModal, CompareBasketBar, Footer)"]
        SSRPages["SSR Pages (/colleges, /colleges/[slug], /courses/[slug]/[state])"]
        ISRSages["SSG/ISR Pages (/courses/[slug], /careers/[slug], /exams/[slug], /guides/*)"]
        ClientTools["Client Pages (/fee-atlas, /predictor, /compare, /tools/*)"]
        StaticData["Static JS Data (coursesData, careersData, examsData, guides)"]
        APIAdapter["api.js / courseApi.js"]
    end

    subgraph DjangoCore["Django Backend (Path_Up/pathup_backend/colleges)"]
        DRF["DRF Views (views.py, seo_views.py)"]
        Filters["CollegeFilter + LimitOffsetPagination"]
        ORM["Django ORM (College.published, CollegeCourse, ExamCutoff)"]
        Signals["Signals (post_save / post_delete)"]
        Tasks["Celery Tasks & Beat (tasks.py)"]
    end

    subgraph Infra["Data & Derivative Stores"]
        MySQL[("MySQL (Canonical Core DB)")]
        Redis[("Redis (HTTP Cache, IP Guards, ZSET Rankings, SEO JSON)")]
        Meili[("Meilisearch (colleges Index)")]
    end

    Providers --> CoreShell
    SSRPages & ClientTools --> APIAdapter
    ISRSages --> StaticData
    APIAdapter -->|"REST JSON"| DRF
    DRF --> Filters --> ORM --> MySQL
    DRF <-->|"Cache / ZSET / HINCRBY / SEO"| Redis
    DRF <-->|"Fuzzy Search"| Meili
    ORM --> Signals
    Signals -->|"Invalidate"| Redis
    Signals -->|"Async / Sync"| Tasks
    Tasks -->|"Index Docs"| Meili
    Tasks -->|"Write Rankings & SEO"| Redis
```

---

## 15. Backend and Application Logic

The backend implementation for PathUp Core resides exclusively in the Django app `Path_Up/pathup_backend/colleges/` (mounted at root `/` in `pathup_backend/urls.py`):

- **`models.py`**: 19 relational models with automatic unique slug generation on `save()`, Pillow-based WebP resizing/padding (`image_utils.py`) on `College.logo` and `CollegeImage.image`, and `PublishedCollegeManager` (`status='completed'`).
- **`serializers.py`**: `CollegeListSerializer` (annotated `course_count`, `min_fee`, `university_name`, `logo_url`), `CollegeSerializer` (full nested `courses`, `images`, `videos`), `CollegeComparisonSerializer` (aggregated fee bounds, top 8 courses, reviews/placements summaries), `CollegeCorrectionReportSerializer` (read-only `status`/`created_at`), plus serializers for `Course`, `Career`, `Skill`, `Job`, `Placement`, `StudentReview`, `ExamCutoff` (some currently unused by mounted views).
- **`views.py`**:
  - `CollegeListAPIView` (`generics.ListAPIView` + `DjangoFilterBackend` + `OrderingFilter` + `CollegePagination`, `@cache_page(3600)`).
  - `CollegeDetailAPIView` (`generics.RetrieveAPIView` by `slug`, `@cache_page(86400)`, non-blocking Redis daily view counter with 300s IP guard via `utils.get_client_ip`).
  - `CollegeSearchAPIView` (`SearchRateThrottle` 30/min, `@cache_page(3600)`, Meilisearch query -> `College.published` hydration preserving rank order).
  - `TrendingCollegesAPIView` (`@cache_page(3600)`, Redis `ZREVRANGE` -> `College.published` hydration).
  - `CollegeComparisonAPIView` (max 5 published colleges + `facilities_matrix`).
  - `FeeAtlasAPIView` (aggregates `CollegeCourse` with `tuition_fee__gt=0`, computes per-degree and per-state medians via `statistics.median`, filters & sorts).
  - `CutoffPredictorAPIView` (`GET`/`POST`, groups 3-year `ExamCutoff` rows by `(college_course_id, quota)`, filters `HS`/`OS` vs. `home_state`, assigns `Safe`/`Moderate`/`Ambitious`).
  - `CollegeCorrectionReportAPIView` (`POST`, `AnonRateThrottle`, creates `CollegeCorrectionReport` linked to `College.published`).
  - `SystemHealthAPIView` (pings MySQL, Redis, Meilisearch, and Celery workers; returns 200 or 503).
- **`seo_views.py` & `seo_schema.py`**: Serves precomputed Redis SEO summaries (`/api/seo/cities/`, `/api/seo/states/`, `/api/seo/courses/` placeholder, `/api/seo/top-colleges/`), paginated sitemaps (`/api/sitemap/index/`, `/api/sitemap/`), `/api/robots/`, and Schema.org `EducationalOrganization`/`ItemList` JSON-LD.
- **`tasks.py` & `signals.py`**: Celery queue `search_indexing` handling `bulk_update_colleges_in_meilisearch`, `remove_college_from_meilisearch`, 6-hourly `calculate_trending_scores`, and 6-hourly `precompute_seo_aggregates`.
- **Permissions**: All public Core endpoints allow unauthenticated read (and anonymous `POST` for `/predictor/` and `report-correction/`), governed by DRF global throttles (`anon: 100/day`, `user: 1000/day` in `settings.py`—note `100/day` anonymous limit is tight for active browsing if uncached, though `@cache_page` views still pass through DRF throttling unless exempted).

---

## 16. API and Data Flow

### Verified Core API Endpoints (`colleges/urls.py`)

| Endpoint | Method | Purpose | Caching / Throttle |
|---|---|---|---|
| `/api/colleges/` | `GET` | Filtered, sorted, paginated published colleges | `@cache_page(3600)` |
| `/api/colleges/<slug>/` | `GET` | Full college detail + IP-guarded view tracking | `@cache_page(86400)` |
| `/api/colleges/search/` | `GET` | Meilisearch full-text + MySQL hydration | `@cache_page(3600)`, `30/min` |
| `/api/colleges/trending/` | `GET` | Top trending colleges globally or by city/state | `@cache_page(3600)`, Global throttle |
| `/api/colleges/compare/` | `GET` | Up to 5 colleges + facilities intersection matrix | Global throttle |
| `/api/colleges/<slug>/report-correction/` | `POST` | Submit correction report for a published college | `AnonRateThrottle` |
| `/api/insights/fee-atlas/` | `GET` | Degree affordability, state medians, filtered colleges | Global throttle |
| `/api/predictor/` | `GET`, `POST` | Safe/Moderate/Ambitious rank predictor | Global throttle |
| `/api/seo/cities/`, `/api/seo/cities/<city>/` | `GET` | Precomputed city SEO stats & JSON-LD | `@cache_page(86400)` |
| `/api/seo/states/`, `/api/seo/states/<state>/` | `GET` | Precomputed state SEO stats | `@cache_page(86400)` |
| `/api/seo/courses/`, `/api/seo/courses/<slug>/` | `GET` | Course SEO summaries (TODO in Celery task) | `@cache_page(86400)` |
| `/api/seo/top-colleges/`, `/api/seo/top-colleges/<location>/` | `GET` | Top 20 global / Top 10 local trending + JSON-LD | `@cache_page(3600)` |
| `/api/sitemap/index/`, `/api/sitemap/`, `/api/robots/` | `GET` | Chunked SEO sitemaps & crawl directives | Unthrottled |
| `/api/health/` | `GET` | MySQL, Redis, Meilisearch, Celery health probe | Unthrottled |

### Sequence Diagram: College Detail Retrieval

```mermaid
sequenceDiagram
    participant B as "Browser"
    participant N as "Next.js (/colleges/[slug])"
    participant D as "Django (CollegeDetailAPIView)"
    participant R as "Redis"
    participant DB as "MySQL"

    B->>N: "Request /colleges/iit-bombay"
    N->>D: "GET /api/colleges/iit-bombay/ (no-store)"
    D->>R: "Check @cache_page(24h)"
    alt Cache Miss
        D->>DB: "SELECT College.published + prefetch courses, images, videos"
        DB-->>D: "College object (or 404)"
        D->>R: "Store HTTP cache"
    end
    Note over D,R: "Inside retrieve(): Note @cache_page skips retrieve() on cache hit!"
    D->>R: "EXISTS view_guard:{id}:{ip}"
    alt Guard Miss
        D->>R: "SETEX view_guard:{id}:{ip} 300 1"
        D->>R: "HINCRBY college:views:daily:{date} {id} 1"
    end
    D-->>N: "200 OK JSON (or 404)"
    N-->>B: "SSR HTML + CollegeOrUniversity JSON-LD"
```

> [!NOTE]
> **Observed Architectural Subtlety**: `CollegeDetailAPIView` is decorated with `@method_decorator(cache_page(settings.CACHE_TTL * 24), name='get')`. When Django's `cache_page` middleware serves a cached response, `retrieve()` is bypassed—meaning view-counting (`HINCRBY`) only executes on cache misses unless cache is bypassed or tracking is decoupled!

### Sequence Diagram: Course & Career Information Retrieval (Current State)

```mermaid
sequenceDiagram
    participant B as "Browser"
    participant N as "Next.js App Router"
    participant JS as "Static JS Bundle (coursesData / careersData)"
    participant D as "Django API"

    rect rgb(245, 245, 245)
        Note over B,JS: "Career Retrieval (/careers/[slug])"
        B->>N: "GET /careers/1"
        N->>JS: "Lookup career in careersData.js"
        JS-->>N: "Static career object"
        N-->>B: "ISR HTML (revalidate 3600s)"
    end

    rect rgb(235, 245, 255)
        Note over B,D: "Course State Retrieval (/courses/[slug]/[state])"
        B->>N: "GET /courses/1/kerala"
        N->>JS: "Lookup course in coursesData.js"
        N->>D: "GET /api/courses/1/states/kerala/colleges/"
        D-->>N: "404 Not Found (route not implemented)"
        N-->>B: "SSR HTML with empty college list"
    end
```

---

## 17. Performance and Caching

- **Database Query Efficiency**: `CollegeListAPIView` replaces heavy `prefetch_related` with SQL `select_related('university')` and `Count`/`Min` annotations. Conversely, `FeeAtlasAPIView` and `CutoffPredictorAPIView` load all qualifying `CollegeCourse` / `ExamCutoff` rows into Python memory to group and compute medians/bands—which works for small-to-medium catalogs but will require SQL aggregation or caching as the catalog scales toward 10,000+ colleges.
- **Redis Caching**:
  - `django_redis` with `ZlibCompressor` and `IGNORE_EXCEPTIONS: True` (DB 1).
  - HTTP `@cache_page` + `Cache-Control: public`: 1 hour (`CACHE_TTL = 3600`) on list, search, trending, top-colleges; 24 hours on detail and city/state SEO summaries.
  - Signal-driven invalidation (`invalidate_cache`) uses `cache.delete_pattern(f"*{slug}*")` and `cache.delete_pattern("*colleges*")`. Note: `FeeAtlasAPIView` and `CutoffPredictorAPIView` are uncached; `precompute_seo_aggregates` refreshes Redis keys every 6 hours.
- **Image Optimization**: `image_utils.py` automatically converts uploaded logos (`200x200` RGBA WebP) and gallery photos (`1200x800` RGB WebP) on `Model.save()`.
- **Frontend Caching Conflict**: `api.js` sets `next: { revalidate: 3600 }` by default, while `getColleges`, `getCollegeBySlug`, `searchColleges`, `getFeeAtlas`, `getCutoffPrediction`, and `getCollegesComparison` override with `cache: 'no-store'` and pages export `force-dynamic`, bypassing Next.js ISR on college routes.
- **Measured Benchmarks**: Latency percentiles (`p50`/`p95`) and load test metrics are **NOT VERIFIED** in the workspace.

---

## 18. SEO and Discoverability

### Implemented SEO Mechanisms
- **Next.js Metadata & JSON-LD**: `layout.js` sets `metadataBase`, `title.template`, and `en_IN` OpenGraph; `/colleges/[slug]`, `/courses/[slug]`, `/courses/[slug]/[state]`, `/exams/[slug]`, and `/careers/[slug]` implement `generateMetadata()` with canonical URLs and Schema.org JSON-LD (`CollegeOrUniversity`, `Course`, `Event`).
- **Next.js `sitemap.js` & `robots.js`**: Dynamically fetches `/colleges/` (only the first page of up to 30 colleges due to `getColleges()` default limit!) and maps static `coursesData`, `careersData`, `examsData`, and 8 static routes.
- **Django SEO Endpoints (`seo_views.py`, `tasks.py`)**: Precomputes city/state metadata and `ItemList` JSON-LD; provides chunked `/api/sitemap/` (1,000 slugs per page) and `/api/robots/`.

### SEO Gaps & Conflicts
1. **Competing Sitemaps & Truncated College List**: Next.js `sitemap.js` fetches `getColleges()` with no pagination loop (so only 30 colleges appear!) and omits `/guides`, `/fee-atlas`, `/predictor`, `/tools`, while Django exposes a separate JSON sitemap API that Next.js does not consume.
2. **Hostname Contradiction**: `seo_schema.py` hardcodes `https://pathup.in`, `guides/page.jsx` hardcodes `https://pathup.com/guides`, and `layout.js` uses `NEXT_PUBLIC_SITE_URL` with `localhost:3000` fallback.
3. **Unimplemented Course SEO Task**: `SEOCourseSummaryListAPIView` reads `seo:course:all`, which `precompute_seo_aggregates` does not yet populate (`TODO` comment in `seo_views.py`).
4. **Canonical URL Mismatch**: `precompute_seo_aggregates` generates canonical strings like `/colleges/pune` and `/colleges/kerala`, whereas `/colleges/[slug]` routes expect a college slug and location filtering uses query params (`/colleges?city=Pune`).

---

## 19. Data Quality and Trust

- **Publication Gate**: `College.status` defaults to `'draft'`; `PublishedCollegeManager` isolates incomplete records from public APIs.
- **Public Correction Loop**: `CollegeCorrectionReport` allows any visitor to submit field-level corrections (`tuition_fee`, `seat_intake`, `cutoff`, `website_url`) with an optional `source_url` and `reporter_email`, queued as `'pending'` in Django Admin.
- **Current Trust Gaps**:
  - **Hardcoded Sample/Mock Data on Live UI**: Several college detail tabs (`OverviewTab` NIRF/NAAC/campus size, `PlacementsTab`, `CutoffsTab`, `ReviewsTab`, `AdmissionsTab`, `ScholarshipsTab`, `CampusLifeTab`, `CollegeActionStrip`) display fabricated placeholder figures alongside real college names, posing a severe accuracy risk if deployed unchanged.
  - **Silent Offline Fallbacks**: `api.js`, `fee-atlas/page.jsx`, and `predictor/page.jsx` display hardcoded sample colleges when the API is unreachable or empty.
  - **Missing Provenance Fields**: `College`, `CollegeCourse`, and `ExamCutoff` do not store `source_url`, `academic_year` (on tuition fees), or `last_verified_at` timestamps.
  - **Unmoderated Review Model**: `StudentReview` has no moderation/approval flag, though it is not currently rendered on the frontend.

---

## 20. Integrations with Other PathUp Products

```mermaid
flowchart LR
    Intel["PathUp Intelligence"] -->|"IMPLEMENTED: CSV/Excel CLI & enrich*.cjs\nPROPOSED: Versioned Core handoff API"| Core["PathUp Core\n(Public Catalog Authority)"]
    CMS["PathUp CMS"] -->|"IMPLEMENTED: Django Admin edits\nPROPOSED: Read-only Core reference adapter"| Core
    CMS -.->|"PROPOSED: Published guides"| Insights["PathUp Insights"]
    Core <-->|"IMPLEMENTED: /api/insights/fee-atlas/ & SEO\nPROPOSED: Guide-to-College discovery clicks"| Insights
    Core -.->|"ISOLATED BOUNDARY (No shared student PII)\nPROPOSED: Verified profile sync / consented enquiries"| Inst["PathUp Institutional\n(Campus / Acadamix)"]
```

| Integration Partner | Purpose & Data Exchanged | Direction & Ownership | Integration Method & Status |
|---|---|---|---|
| **PathUp CMS** | Catalogue administration (today) and article-to-college linking (proposed). | **CMS -> Core** (today via Django Admin direct writes); **Core -> CMS** read-only reference lookup (proposed). Core owns public college truth. | **IMPLEMENTED** (Django Admin `colleges/admin.py`); **PROPOSED** (read-only reference adapter for articles). |
| **PathUp Intelligence** | Educational data intake, normalization, enrichment, and search/trending computation. | **Intelligence -> Core**. Core retains final validation and write authority (`College.published`). | **IMPLEMENTED** (`import_colleges`, `import_excel_data`, `enrich*.cjs`, Celery tasks); **PROPOSED** (versioned, idempotent Core change-acceptance API). |
| **PathUp Insights** | Guides driving student traffic into college discovery; Fee Atlas & SEO analytics. | **Insights <-> Core**. Boundary between editorial guides and Fee Atlas analytics requires owner clarification. | **IMPLEMENTED** (`/api/insights/fee-atlas/`, `seo_views.py`, static `/guides`); **PROPOSED** (onward click attribution & CMS-backed `/insights`). |
| **PathUp Institutional** | Shared UI/backend runtime (`next_frontend` + `pathup_backend`) with strict tenant-vs-public data isolation. | **Zero student-PII sharing**. Proposed optional link between `campus.Institution` and `colleges.College` for verified profiles or consented enquiries. | **IMPLEMENTED** (Navbar link to `/solutions` only; isolated DB tables); **PROPOSED** (consented enquiry handoff). |

---

## 21. Errors, Edge Cases and Reliability

| Scenario | Current Code Behaviour | Risk / Gap | Recommended Behaviour |
|---|---|---|---|
| **No search results vs. Meilisearch down** | Both return HTTP 200 `{"results": [], "count": 0}`. | Outages look like empty catalog. | Return HTTP 503 or explicit `search_unavailable` flag and fall back to SQL `icontains` or show retry banner. |
| **Backend unreachable in `api.js`** | Returns 3 hardcoded dummy colleges (`_offline: true`) for `/colleges`; empty arrays elsewhere. | Users may mistake dummy data for real listings. | Surface explicit service-unavailable UI state in production instead of silent mock colleges. |
| **Missing college slug (`404`)** | `fetchAPI` returns `null` -> Next.js `notFound()`. | Handled cleanly, except `sitemap.js` / old slugs have no redirect table. | Maintain `SlugHistory` redirect mapping for renamed/withdrawn colleges. |
| **Redis unavailable** | `django_redis` has `IGNORE_EXCEPTIONS: True`; view counters catch all exceptions (`pass`). | Trending/SEO views return empty lists (`{"results": []}` or 404). | Graceful SQL fallback for SEO/trending summaries or explicit empty/stale notice. |
| **Correction form submission error** | `CollegeSidebar.jsx` catches error and sets `reportStatus('done')`. | False confirmation shown to user on failed POST. | Display distinct error message when `reportCollegeCorrection` rejects. |
| **Missing course/state APIs** | `courseApi.js` hits 404 and returns 4 hardcoded states or `[]`. | Broken `/courses/[slug]/[state]` pages. | Implement `/api/courses/` routes or remove dead client calls until ready. |
| **Detail `@cache_page` bypasses view counter** | Cached GET responses skip `CollegeDetailAPIView.retrieve()`. | Undercounts trending views on popular colleges. | Decouple view tracking into a lightweight async endpoint or execute before cache return. |

---

## 22. Security and Privacy Considerations

- **Public Access & Throttling**: All Core endpoints are public. Global DRF throttles (`100/day` anon, `1000/day` user) and `SearchRateThrottle` (`30/min`) exist, plus a 5-minute Redis IP guard (`view_guard:{id}:{ip}`) against view-count inflation.
- **CORS & Security Headers**: `settings.py` currently has `CORS_ALLOW_ALL_ORIGINS = True` (dev convenience) and a hardcoded fallback `SECRET_KEY` / MySQL password in `settings.py` (covered in `09_SECURITY_ARCHITECTURE.md`), while `next.config.mjs` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.
- **Input & Query Safety**:
  - `CollegeFilter` and `CutoffPredictorAPIView` use parameterized Django ORM queries.
  - **Gap**: `CollegeSearchAPIView` interpolates `city`, `state`, and `course` directly into a Meilisearch filter string (`f"{search_key} = '{val}'"`), requiring sanitization/escaping.
- **PII & User-Generated Content**:
  - Core collects minimal PII (`reporter_email` optional on `CollegeCorrectionReport`).
  - Sentry (`settings.py`) sets `send_default_pii=True` when `SENTRY_DSN` is configured; IP addresses and reporter emails should be scrubbed per `09_SECURITY_ARCHITECTURE.md`.
  - `StudentReview` currently has no public `POST` endpoint or moderation workflow; moderation must be added before enabling public review submission.

---

## 23. Implementation Status Matrix

| Functional Area | Capability | Status | Evidence | Notes |
|---|---|---|---|---|
| **College Discovery** | Directory filtering, sorting, pagination | **IMPLEMENTED** | `colleges/views.py`, `app/colleges/page.jsx` | Missing deterministic tie-breaker sort after `-rating`. |
| **College Profiles** | Profile hero, Courses & Fees, Gallery, Videos, Related | **IMPLEMENTED** | `colleges/serializers.py`, `CoursesAndFeesTab.jsx`, `GalleryTab.jsx` | Dynamic backend fields work cleanly. |
| **College Profiles** | Placements, Cutoffs, Reviews, Admissions, Scholarships, Campus Life tabs, ActionStrip stats | **PARTIALLY IMPLEMENTED** | `PlacementsTab.jsx`, `CutoffsTab.jsx`, `ReviewsTab.jsx`, etc. | UI tabs exist but render **hardcoded mock data** instead of DB models. |
| **Search & Trending** | Meilisearch typo-tolerant search + Redis ZSET trending | **IMPLEMENTED** | `search_service.py`, `tasks.py`, `GlobalSearchModal.jsx` | Outage returns 0 matches; `sync_meilisearch` includes drafts. |
| **College Comparison** | Basket (max 5), `/compare`, facilities matrix | **IMPLEMENTED** | `CompareContext.jsx`, `CollegeComparisonAPIView` | `about/page.jsx` incorrectly states "6". |
| **Decision Tools** | India Fee Atlas & Ungated Cutoff Predictor | **IMPLEMENTED** | `FeeAtlasAPIView`, `CutoffPredictorAPIView`, `app/fee-atlas/`, `app/predictor/` | Includes hardcoded sample fallback when DB unseeded. |
| **Student Utilities** | 5 calculators (`/tools/*`) | **IMPLEMENTED** | `next_frontend/src/app/tools/*/page.jsx` | Pure client-side; zero backend dependency. |
| **Course Discovery** | Course directory, detail, state pages | **PARTIALLY IMPLEMENTED** | `coursesData.js`, `courseApi.js`, `colleges/models.py` | UI reads static JS; backend course routes missing. |
| **Career & Exam Hub** | Career paths, exam timelines, scholarships | **PARTIALLY IMPLEMENTED** | `careersData.js`, `examsData.js`, `app/scholarships/page.jsx` | Static JS only; Django `Career`/`Skill`/`Job` models unexposed. |
| **Trust & Corrections** | Public correction report intake (`POST`) | **IMPLEMENTED** | `CollegeCorrectionReportAPIView`, `CollegeSidebar.jsx` | Frontend `catch` block falsely shows success on error. |
| **SEO & Sitemaps** | Metadata, JSON-LD, Django/Next sitemaps | **PARTIALLY IMPLEMENTED** | `seo_views.py`, `sitemap.js`, `seo_schema.py` | Conflicting domains (`pathup.in` vs `pathup.com`); `sitemap.js` caps at 30 colleges. |
| **Admission Enquiries** | `/admissions`, `CollegeSidebar` callback, `Apply Now` | **PROPOSED** | `app/admissions/page.jsx`, `CollegeSidebar.jsx` | Placeholder / `alert()` only; no backend lead pipeline for Core. |
| **Ambassador Program** | `/ambassador` application & referral tracking | **PARTIALLY IMPLEMENTED** | `app/ambassador/page.jsx` | Frontend UI/form exists; submits to `console.log` only. |
| **Student Accounts** | Login, profiles, saved lists, personalization, AI recommendations | **PROPOSED** | `README.md`, `04_PATHUP_CORE.md` | Zero implementation in codebase. |

---

## 24. Limitations and Technical Debt

| Category | Description | Evidence | Impact | Severity |
|---|---|---|---|---|
| **Data Integrity** | College detail tabs render hardcoded mock stats/reviews/cutoffs/dates. | `PlacementsTab.jsx`, `CutoffsTab.jsx`, `ReviewsTab.jsx`, `OverviewTab.jsx` | Misleads students with identical fake numbers across all colleges. | **Critical** |
| **Architecture / Data** | Course, Career, and Exam data duplicated across static JS and unmounted Django models. | `coursesData.js`, `courseApi.js`, `colleges/urls.py` | `/courses/[slug]/[state]` fails; updates require code deploys. | **High** |
| **Search Reliability** | Meilisearch failure returns 200 empty; `sync_meilisearch.py` reads `College.objects`. | `CollegeSearchAPIView`, `sync_meilisearch.py` | Masks outages; inflates hit counts with unpublished colleges. | **High** |
| **Reliability / UX** | `api.js` silently serves dummy colleges offline; `CollegeSidebar` hides failed correction POSTs. | `api.js`, `CollegeSidebar.jsx` | False confidence in stale/fake data or failed submissions. | **High** |
| **Performance / Analytics** | `@cache_page` bypasses `CollegeDetailAPIView` view counter; `FeeAtlasAPIView` aggregates in Python. | `colleges/views.py` | Skewed trending metrics; potential latency spike on large datasets. | **Medium** |
| **SEO** | Next.js `sitemap.js` fetches only 30 colleges; `pathup.in` vs `pathup.com` conflict; unpopulated `seo:course:all`. | `sitemap.js`, `guides/page.jsx`, `seo_views.py` | Incomplete search engine indexing and canonical confusion. | **Medium** |
| **UX / Copy** | Unwired `Apply Now` / `Brochure` buttons; "Compare 6" vs 5 limit; `100/day` anon throttle in `settings.py`. | `CollegeActionStrip.jsx`, `about/page.jsx`, `settings.py` | Broken interactive expectations and premature rate-limiting. | **Medium** |
| **Testing** | No frontend automated tests (`package.json` lacks test script); Django tests pass status unverified in CI. | `next_frontend/package.json`, `colleges/tests.py` | Regressions in SSR/client tabs go undetected. | **Medium** |

---

## 25. Evolution Roadmap

*(Sequenced by technical dependency without invented delivery dates.)*

1. **Current Development Priorities (Core Stabilization)**
   - Wire `PlacementsTab`, `CutoffsTab`, `ReviewsTab`, `CampusLifeTab`, and `OverviewTab` badges to real Django serializer fields (or hide/label empty states honestly when data is absent).
   - Fix silent offline dummy fallbacks in `api.js`, Meilisearch outage error handling, `sync_meilisearch.py` (`College.published`), and `CollegeSidebar` error feedback.
   - Resolve canonical domain (`pathup.in`), unify Next.js + Django sitemap pagination, and fix the 5-vs-6 compare copy discrepancy.
2. **Near-Term Improvements (Data Unification & API Completeness)**
   - Mount Django REST endpoints for `Course`, `Career`, `Skill`, `Job`, and `EntranceExam` to replace `coursesData.js`, `careersData.js`, and `examsData.js` and activate `/courses/[slug]/[state]`.
   - Implement `SlugHistory` redirects and expand `College.status` into the 5-state publication lifecycle (`Draft` -> `Review` -> `Approved` -> `Published` -> `Withdrawn`).
   - Add `last_verified_at` and source attribution fields to `College`, `CollegeCourse`, and `ExamCutoff`.
3. **Medium-Term Capabilities (Trust, Insights & Lead Workflows)**
   - Integrate Core read-only reference adapters with **PathUp CMS** / **Insights** and versioned handoff APIs with **PathUp Intelligence**.
   - Implement consented student enquiry capture (`/admissions` and college enquiry forms) and Ambassador referral tracking if approved by product owners.
   - Add `StudentReview` moderation and verified review submission.
4. **Long-Term Possibilities (Personalization & Intelligence)**
   - Optional student accounts, saved shortlists, and preference dashboards.
   - AI-assisted career and college recommendations grounded in verified Intelligence datasets.
   - Native mobile application (`README.md`).

---

## 26. Open Questions and Dependencies

1. **Course & Career Authority (`CORE-02`)**: Should `Course`, `Career`, and `Exam` pages be migrated entirely to Django APIs, or remain hybrid editorial/static datasets?
2. **Insights Namespace (`INS-01`)**: Does `/api/insights/fee-atlas/` remain part of PathUp Core's student utilities, or move under a unified PathUp Insights boundary?
3. **Sitemap & Host Ownership (`AUD-03`)**: Which domain (`pathup.in` vs. `pathup.com`) is canonical, and will Next.js consume Django's chunked `/api/sitemap/` or own sitemap generation directly?
4. **Enquiry & Ambassador Scope**: Are student admission enquiry forms (`CollegeSidebar`, `/admissions`) and the School Ambassador program (`/ambassador`) approved for backend development, and who owns lead routing/payout verification?
5. **Mocked Tabs Policy**: For colleges lacking `Placement`, `ExamCutoff`, or `StudentReview` rows, should tabs display an explicit "Data pending verification" empty state rather than generic estimates?
6. **Student Accounts Timing**: When are authenticated student profiles and saved shortlists prioritized relative to CMS and Institutional MVP work?

---

## 27. Glossary

| Term | Definition |
|---|---|
| **PathUp Core** | The student-facing educational discovery, comparison, and decision-tools subsystem (`next_frontend/` + `colleges/`). |
| **`PublishedCollegeManager` (`College.published`)** | Custom Django manager filtering `College` queries to `status='completed'`. |
| **`CollegeCourse`** | Pivot model linking a `College` and `Course` with tuition fee, hostel fee, seat intake, duration, exam, and placement metrics. |
| **Fee Atlas** | Implemented degree-budget explorer (`/fee-atlas`, `/api/insights/fee-atlas/`) calculating state medians and affordability percentages. |
| **Cutoff Predictor** | Implemented ungated rank estimator (`/predictor`, `/api/predictor/`) assigning `Safe`, `Moderate`, and `Ambitious` bands from 3-year `ExamCutoff` data. |
| **Hydration (Search/Trending)** | Pattern where Meilisearch or Redis ZSET returns ordered college IDs, and Django fetches full ORM objects via `College.published.filter(id__in=...)` while restoring score order. |
| **Compare Basket** | Persistent `localStorage` selection of up to 5 colleges managed by `CompareContext` and `CompareBasketBar`. |
| **`CollegeCorrectionReport`** | User-submitted flag for outdated tuition, intake, cutoff, or contact fields queued for admin review. |

---

## 28. References

- **Ecosystem & Audit Docs**: [01_PRODUCT_OVERVIEW.md](01_PRODUCT_OVERVIEW.md), [02_EXISTING_SYSTEM_AUDIT.md](../refference_docs/02_EXISTING_SYSTEM_AUDIT.md), [03_SYSTEM_ARCHITECTURE.md](../refference_docs/03_SYSTEM_ARCHITECTURE.md), [04_PATHUP_CORE.md](../refference_docs/04_PATHUP_CORE.md), [11_UI_UX_DESIGN_SYSTEM.md](../refference_docs/11_UI_UX_DESIGN_SYSTEM.md), [13_API_ARCHITECTURE.md](../refference_docs/13_API_ARCHITECTURE.md).
- **Backend Files**: `Path_Up/pathup_backend/colleges/models.py`, `serializers.py`, `views.py`, `urls.py`, `seo_views.py`, `seo_schema.py`, `search_service.py`, `signals.py`, `tasks.py`, `utils.py`, `image_utils.py`, `admin.py`, `tests.py`, `management/commands/*`; `Path_Up/pathup_backend/pathup_backend/settings.py`, `urls.py`.
- **Frontend Files**: `next_frontend/src/app/layout.js`, `page.jsx`, `colleges/page.jsx`, `colleges/[slug]/page.jsx`, `CollegeDetailClient.jsx`, `compare/page.jsx`, `fee-atlas/page.jsx`, `predictor/page.jsx`, `courses/*`, `careers/*`, `exams/*`, `scholarships/page.jsx`, `tools/*`, `admissions/page.jsx`, `ambassador/page.jsx`, `about/page.jsx`, `sitemap.js`, `robots.js`; `next_frontend/src/components/*`; `next_frontend/src/context/*`; `next_frontend/src/lib/*`; `next_frontend/src/data/*`.
