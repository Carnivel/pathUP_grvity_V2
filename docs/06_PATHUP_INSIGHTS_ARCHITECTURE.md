# 06 — PathUp Insights: Product and System Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Overview](#2-executive-overview)
- [3. Product Purpose and Strategic Objectives](#3-product-purpose-and-strategic-objectives)
- [4. Functional Domain Overview](#4-functional-domain-overview)
- [5. Data Sources and Information Inputs](#5-data-sources-and-information-inputs)
- [6. Data Processing and Analytics Lifecycle](#6-data-processing-and-analytics-lifecycle)
- [7. Analytics and Reporting Architecture](#7-analytics-and-reporting-architecture)
- [8. Metrics and KPI Architecture](#8-metrics-and-kpi-architecture)
- [9. Data Modeling and Analytical Storage](#9-data-modeling-and-analytical-storage)
- [10. Data Freshness and Synchronization](#10-data-freshness-and-synchronization)
- [11. Frontend and Dashboard Architecture](#11-frontend-and-dashboard-architecture)
- [12. Backend and Processing Architecture](#12-backend-and-processing-architecture)
- [13. API and Data Access Architecture](#13-api-and-data-access-architecture)
- [14. Integration with PathUp Intelligence](#14-integration-with-pathup-intelligence)
- [15. Integration with Other PathUp Products](#15-integration-with-other-pathup-products)
- [16. Privacy and Data Governance](#16-privacy-and-data-governance)
- [17. Performance and Scalability](#17-performance-and-scalability)
- [18. Reliability and Error Handling](#18-reliability-and-error-handling)
- [19. Security and Access Control](#19-security-and-access-control)
- [20. Monitoring and Observability](#20-monitoring-and-observability)
- [21. Implementation Status Matrix](#21-implementation-status-matrix)
- [22. Technical Debt and Limitations](#22-technical-debt-and-limitations)
- [23. Future Evolution Roadmap](#23-future-evolution-roadmap)
- [24. Architectural Risks and Open Questions](#24-architectural-risks-and-open-questions)
- [25. Glossary](#25-glossary)
- [26. References](#26-references)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp Insights: Product and System Architecture |
| **Document ID** | `PATHUP-DOC-06` |
| **Version** | `2.0` (Grounded in verified codebase and baseline product/architecture docs) |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Document Status** | Baseline Draft — Pending Founder & Insights Owner Sign-Off |
| **Intended Audience** | Software Architects, Data Engineers, Backend/Frontend Engineers, Product Managers, Editorial & SEO Owners, AI Coding Agents |
| **Scope** | Product definition, functional boundaries, data inputs, analytical/SEO aggregation, editorial presentation, metrics, privacy, and ecosystem integrations of **PathUp Insights**. |
| **Related Documentation** | `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `docs/03_SYSTEM_ARCHITECTURE.md`, `refference_docs/04_PATHUP_CORE.md`, `refference_docs/05_PATHUP_CMS.md`, `refference_docs/06_PATHUP_INSIGHTS.md`, `refference_docs/07_PATHUP_INTELLIGENCE.md`, `Path_Up/backend_architecture.md`. |

---

## 2. Executive Overview

### What PathUp Insights Actually Is (Evidence-Based Definition)

> [!WARNING]
> **Critical Scope Ambiguity Discovered in Source Evidence**: PathUp Insights is **not** a generic internal BI/executive dashboard, nor is it an institutional ERP analytics suite. Across the inspected codebase and historical documentation, **"Insights"** carries two distinct, overlapping meanings:
> 1. **Public Student & SEO Analytics Surface (IMPLEMENTED in Backend/Frontend)**:
>    - `FeeAtlasAPIView` mounted at `/api/insights/fee-atlas/` (`colleges/views.py`) and `/fee-atlas` (`next_frontend/`), computing degree-level fee medians, state affordability statistics, and budget-filtered shortlists.
>    - Precomputed programmatic SEO & trending summaries (`seo_views.py`, `colleges/tasks.py`: `precompute_seo_aggregates` and `calculate_trending_scores`) cached in Redis (`seo:city:*`, `seo:state:*`, `rankings:trending:*`).
> 2. **Structured Editorial & Organic Discovery Product (PARTIALLY IMPLEMENTED / PROPOSED in `refference_docs/06_PATHUP_INSIGHTS.md`)**:
>    - Currently represented in UI by `/guides` and `/guides/[slug]` (reading static `next_frontend/src/lib/data/guides.js`, labelled `"Guides & Insights"` in `Navbar.jsx`).
>    - Proposed in `06_PATHUP_INSIGHTS.md` as a verified editorial publication and discovery-conversion surface (regional guides, course comparisons, admissions deadlines, editorial citations, and privacy-safe onward Core profile click measurement).
>
> **Founder decision (`INS-01`) is required** to confirm whether "PathUp Insights" denotes: (A) the editorial publication surface only, (B) the student/SEO data-insights tools (`/api/insights/fee-atlas/`, `/api/seo/*`), or (C) an umbrella combining both public-facing surfaces.

### Relationship with PathUp Intelligence
- **PathUp Intelligence** prepares, collects, normalizes, verifies, and enriches raw educational information (CSV/Excel importers, `enrich*.cjs` scripts, future approved-source extraction and conflict review) and computes raw behavioral scores.
- **PathUp Insights** interprets, aggregates, and presents verified educational guidance and market/affordability insights to students, parents, and organic search visitors—and tracks how effectively those surfaces convert readers into Core discovery actions.

### Current Implementation Status
**PARTIALLY IMPLEMENTED**:
- **Implemented**: Static `/guides` and `/guides/[slug]` pages (`guides.js`), `/api/insights/fee-atlas/` + `/fee-atlas` UI, Redis SEO pre-aggregation (`seo_views.py`, `precompute_seo_aggregates`), 7-day decayed trending rankings (`calculate_trending_scores`), Schema.org JSON-LD (`seo_schema.py`), and split Django/Next.js sitemaps.
- **Proposed / Unbuilt**: CMS-backed editorial `/insights` or migrated `/guides`, verifiable source-citation badges, onward discovery click analytics, internal editorial/SEO cohort reporting, and AI-assisted navigation.

---

## 3. Product Purpose and Strategic Objectives

### 3.1 Product Purpose
PathUp Insights exists to **turn verified educational data and expert guidance into high-trust, search-discoverable decision support** for Indian students and families—helping them understand regional college landscapes, fee affordability, and admission rules, and guiding them smoothly into `PathUp Core` college profiles and comparison tools.

### 3.2 Problems Addressed

| Problem Area | In Scope? | Evidence & Explanation |
|---|---|---|
| **Educational Information & Affordability Analysis** | **Yes (IMPLEMENTED)** | Students struggle to compare annual vs. total tuition across states and ownership types (`FeeAtlasAPIView` computes state medians and degree summaries). |
| **Organic Search Visibility & Regional Guidance** | **Yes (PARTIALLY IMPLEMENTED)** | Families search for city/state college guides and admission timelines; static `/guides` and Redis `seo:city:*` / `seo:state:*` endpoints target this gap. |
| **Content Trustworthiness & Verification** | **Yes (PROPOSED)** | Undated, unverified blogs erode trust (`06_PATHUP_INSIGHTS.md` requires last-verified dates, inclusion methodologies, and authoritative source citations). |
| **Student Discovery Conversion Measurement** | **Yes (PROPOSED)** | Measuring whether guides lead to qualifying onward clicks into Core college profiles (`06_PATHUP_INSIGHTS.md`). |
| **Data Collection / Extraction / Cleaning** | **No — Belongs to Intelligence** | Raw ingestion, unit normalization, and conflict resolution belong to `PathUp Intelligence` (`07_PATHUP_INTELLIGENCE.md`). |
| **Institutional ERP Analytics (Attendance/Fees)** | **No — Belongs to Institutional** | `Analytics Dashboard` is listed under `PathUp Acadamix` (`/solutions`, `modulesData.js`), separate from public Insights. |
| **Internal B2B Revenue / SaaS BI** | **Not Established** | Zero revenue/billing implementation exists; internal business BI is **NEEDS DEFINITION**. |

### 3.3 Strategic Objectives
- **Immediate Objectives**:
  1. Resolve `INS-01`: Confirm Insights product scope (editorial vs. analytical tools vs. combined) and canonical domain (`pathup.in` vs. `pathup.com`).
  2. Unify Next.js `sitemap.js` and Django `SitemapAPIView`, ensuring `/guides` is indexed and placeholder UI controls on `/guides` (search/pagination) are either wired or removed.
  3. Validate 2 pilot editorial briefs (e.g., Kerala engineering, Bengaluru colleges) with student and admissions reviewers (`06_PATHUP_INSIGHTS.md`).
- **Long-Term Objectives (**PROPOSED**)**:
  1. Migrate static `guides.js` into CMS-backed, citation-verified publication workflows (`PathUp CMS`).
  2. Instrument privacy-safe organic entrance and onward discovery click analytics (`INS-03`).
  3. Expand regional cohorts beyond Kerala and Bengaluru, and evaluate AI-assisted navigation atop verified Core/CMS data.

### 3.4 Target Users

| User Group | Evidence Basis | How They Use PathUp Insights |
|---|---|---|
| **Students & Applicants** | `guides/page.jsx`, `fee-atlas/page.jsx`, `06_PATHUP_INSIGHTS.md` | Land from Google or navigation; read career/college/exam guides; evaluate fee budgets against state medians; click into Core college profiles. |
| **Parents & Guardians** | `fee-atlas/page.jsx`, `01_PRODUCT_OVERVIEW.md` | Compare total vs. annual tuition affordability by state and ownership (`Government`, `Aided`, `Private`) and verify admission rules. |
| **Internal Editorial & SEO Owners** | `06_PATHUP_INSIGHTS.md` (**PROPOSED**) | Monitor content freshness, overdue verification dates, correction turnaround, and onward discovery conversion by article cohort. |

---

## 4. Functional Domain Overview

Based on verified code and `06_PATHUP_INSIGHTS.md`, PathUp Insights comprises **five functional domains** (two implemented in baseline form, three proposed):

1. **Fee Affordability & Market Benchmarks (`IMPLEMENTED`)**:
   - *Purpose*: Compute and display degree-level fee distributions, state medians, and budget-filtered college shortlists.
   - *Users*: Students, Parents.
   - *Inputs*: `CollegeCourse` (`tuition_fee`, `course_duration`), `College` (`status='completed'`, `state`, `ownership_type`, `accreditations`).
   - *Outputs*: `degree_summary`, `state_stats`, `matching_percent`, paginated college results (`/api/insights/fee-atlas/`).
2. **Programmatic SEO & Trending Summaries (`IMPLEMENTED`)**:
   - *Purpose*: Serve precomputed city/state college counts, ownership breakdowns, average ratings, top-trending lists, and Schema.org JSON-LD.
   - *Users*: Search engine crawlers, Next.js SSR/metadata builders.
   - *Inputs*: `College.published` MySQL rows, Redis daily view hashes (`college:views:daily:*`).
   - *Outputs*: `/api/seo/cities/*`, `/api/seo/states/*`, `/api/seo/top-colleges/*`, `/api/sitemap/*`, `/api/robots/`.
3. **Structured Educational Guides (`PARTIALLY IMPLEMENTED`)**:
   - *Purpose*: Publish decision-oriented guides across career paths, college/location cohorts, course comparisons, entrance exams, and scholarships.
   - *Users*: Students, Parents.
   - *Inputs*: Currently static `next_frontend/src/lib/data/guides.js`; proposed CMS-approved revisions.
   - *Outputs*: `/guides`, `/guides/[slug]` with TOC, reading progress, author profile, FAQ schema, and Core profile links.
4. **Discovery Conversion & Content Performance Reporting (`PROPOSED`)**:
   - *Purpose*: Measure organic search entrances, eligible article sessions, and qualifying onward clicks to Core profiles/compare without invasive tracking.
   - *Users*: Internal Editorial & SEO Owners.
   - *Inputs*: Aggregated session/click events (excluding staff previews), Search Console exports (manual/external).
   - *Outputs*: Cohort conversion reports and SEO experiment comparisons (`INS-03`).
5. **Freshness & Retraction Governance (`PROPOSED`)**:
   - *Purpose*: Track claim review due dates, surface urgent deadline corrections, and remove/update retracted claims across caches.
   - *Users*: Editorial Reviewers, Platform Admins.
   - *Inputs*: Scheduled review dates, `CollegeCorrectionReport` / article correction triggers.
   - *Outputs*: Flagged review queues and updated cache/sitemap states.

```mermaid
flowchart TB
    subgraph Insights["PathUp Insights Functional Domains"]
        FA["Fee Affordability & Benchmarks\n(/api/insights/fee-atlas/)\n[IMPLEMENTED]"]
        SEO["Programmatic SEO & Trending\n(/api/seo/*, /api/sitemap/*)\n[IMPLEMENTED]"]
        Guides["Structured Educational Guides\n(/guides, /guides/[slug])\n[PARTIALLY IMPLEMENTED]"]
        Conv["Discovery Conversion Reporting\n(Onward Profile Clicks)\n[PROPOSED]"]
        Gov["Freshness & Retraction Governance\n(Review Cycles & Corrections)\n[PROPOSED]"]
    end

    Core["PathUp Core\n(Published Catalog & Fees)"] --> FA
    Core --> SEO
    CMS["PathUp CMS\n(Authoring & Revisions)"] -.-> Guides
    Guides -.->|"Onward Clicks"| Core
    Guides -.-> Conv
    Gov -.-> Guides
```

---

## 5. Data Sources and Information Inputs

| Source System | Data Owner | Data Type & Format | Update Frequency | Access Method | Quality & Constraints | Status |
|---|---|---|---|---|---|---|
| **PathUp Core (MySQL)** | `colleges` app | Published `College`, `CollegeCourse` tuition/duration, `Accreditation`, `StudentReview` (ORM/SQL). | Real-time on publish; 6h batch for aggregates. | Direct ORM queries inside `colleges` app (`FeeAtlasAPIView`, `tasks.py`). | `FeeAtlasAPIView` filters `college__status='completed'` and `tuition_fee__gt=0`. | **IMPLEMENTED** |
| **Redis Behavioral Counters** | `colleges` app | Daily view counts (`college:views:daily:{YYYY-MM-DD}` hashes) with 5-min IP guard. | Real-time `HINCRBY` on `CollegeDetailAPIView`. | `django_redis` connection inside `colleges.tasks`. | 7-day rolling window; keys older than 7 days deleted by Beat. | **IMPLEMENTED** |
| **Local Frontend Data (`guides.js`)** | `next_frontend` repo | Static JS objects (title, slug, category, author, sections, FAQs). | On frontend Git deploy. | Direct ES module import in `/guides` pages. | No review history, no verification timestamps, no CMS workflow. | **IMPLEMENTED** *(Temporary)* |
| **PathUp CMS (Future)** | Editorial team | Approved, immutable article revisions, citations, categories, and media metadata. | Event-driven on publish/retract. | Internal module interface / API. | Must never expose `Draft` or `Archived` revisions publicly. | **PROPOSED** |
| **PathUp Intelligence** | Research / Data Ops | Vetted college, course, fee, and cutoff updates (via Core handoff). | Batch / reviewed handoff. | Indirect via **Core** canonical tables (Insights should not consume unreviewed raw observations). | Unverified extraction diffs must never bypass Core/CMS review. | **PROPOSED** |
| **PathUp Institutional (`campus`)** | Tenant Institutions | `CampusStudent`, `AttendanceSession`, `AttendanceRecord`. | **RESTRICTED — NO ACCESS** | **Prohibited** from public Insights. | Identifiable student/tenant data must never flow into public Insights. | **PROHIBITED** |
| **External Search Analytics** | SEO / Platform Owner | Search impressions, clicks, query cohorts (e.g., Google Search Console). | Periodic export / manual. | External export (not integrated in code). | Requires explicit `INS-03` approval and window alignment. | **PROPOSED** |

### Insights Data Source Map

```mermaid
flowchart LR
    CoreDB[("MySQL Core\n(College, CollegeCourse)")] -->|"ORM Read"| InsightsAPI["Insights APIs\n(/api/insights/fee-atlas/, /api/seo/*)"]
    RedisViews[("Redis DB 1\n(college:views:daily:*)")] -->|"6h Decay"| InsightsAPI
    GuidesJS["Static guides.js\n(IMPLEMENTED - Temp)"] --> GuidesUI["/guides & /guides/[slug]"]
    CMS["PathUp CMS\n(PROPOSED)"] -.->|"Published Revisions"| GuidesUI
    CampusDB[("MySQL Campus\n(Student PII)")] -.-x|"PROHIBITED"| InsightsAPI
```

---

## 6. Data Processing and Analytics Lifecycle

Understanding the division of labor between **Intelligence** and **Insights** prevents architectural overlap:

```mermaid
flowchart LR
    subgraph Intelligence["PathUp Intelligence (Upstream Prep)"]
        S1["1. Acquisition\n(CSV/Excel / Approved Sources)"] --> S2["2. Validation & Normalization\n(Units, Years, Geography)"]
        S2 --> S3["3. Entity Matching & Conflict Review\n(Human Sign-Off)"]
    end

    subgraph CoreCMS["Authoritative Stores"]
        S4["4. Canonical Storage\n(MySQL Core / CMS Revisions)"]
    end

    subgraph Insights["PathUp Insights (Downstream Analysis & Presentation)"]
        S5["5. Aggregation & Scoring\n(Fee Medians, 6h SEO & Trending)"] --> S6["6. Caching & Projection\n(Redis seo:* & ZSETs)"]
        S6 --> S7["7. Presentation & Guidance\n(/fee-atlas, /guides, JSON-LD)"]
        S7 --> S8["8. Conversion Measurement\n(Onward Profile Clicks - PROPOSED)"]
    end

    S3 -->|"Reviewed Handoff"| S4
    S4 --> S5
    S4 -.->|"Approved Articles"| S7
```

- **Stages Owned by Intelligence**: Acquisition, raw validation, unit/academic-year normalization, entity matching, and conflict resolution.
- **Stages Owned by Insights**:
  - **Aggregation**: `FeeAtlasAPIView` computes `statistics.median` per degree and per state on request; `precompute_seo_aggregates` aggregates state/city counts, average ratings, and ownership breakdowns every 6 hours; `calculate_trending_scores` applies 7-day decay `[1.0, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05]`.
  - **Presentation**: Rendering `/fee-atlas`, `/guides`, `/guides/[slug]`, and Schema.org JSON-LD.
  - **Conversion & Refresh (`PROPOSED`)**: Counting qualifying onward clicks and triggering re-verification cycles.

---

## 7. Analytics and Reporting Architecture

### 7.1 Implemented Public Analytical Capabilities
- **India Fee Atlas (`/api/insights/fee-atlas/`)**:
  - Filters by `degree` (default `B.Tech`), `mode` (`total` vs. `annual`), `max_budget`, `state`, `ownership_type`, `accreditation`, and `sort` (`closest`, `fee_asc`, `rating_desc`, `name`).
  - Returns `degree_summary`, `state_stats` (unfiltered by state so users can compare across India), `matching_count`, `matching_percent`, and paginated results.
- **Programmatic SEO Summaries (`/api/seo/*`)**:
  - City and state summaries (`/api/seo/cities/<city>/`, `/api/seo/states/<state>/`) and top-college lists (`/api/seo/top-colleges/`).

### 7.2 Proposed Editorial & Conversion Reporting (`06_PATHUP_INSIGHTS.md`)
*(Not implemented in code; requires `INS-03` approval before build.)*
- **Editorial Performance Reports**: Eligible article sessions, sessions with an onward Core profile/compare click, and correction turnaround time segmented by article category and launch cohort (Kerala, Bengaluru).
- **Freshness & Audit Reports**: Overdue consequential-claim reviews (deadlines, fees, eligibility) queued for editorial re-verification.
- **Exports**: No analytical CSV/PDF export exists in Insights today (CSV export exists only in `campus/views.py` for attendance registers). Any future Insights report exports must contain aggregated, non-PII metrics only.

---

## 8. Metrics and KPI Architecture

Only metrics grounded in verified code or explicitly proposed in `06_PATHUP_INSIGHTS.md` are listed below. Unverified business/revenue KPIs are **not invented**.

| Metric Name | Business Meaning | Calculation / Formula | Data Source | Frequency | Owner | Status |
|---|---|---|---|---|---|---|
| **College Trending Score** | Ranks popular colleges globally and per city/state. | `(rating * 50) + (decayed_views_7d * 30) + (log(review_count + 1) * 20)` with 7-day decay `[1.0, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05]`. | Redis `college:views:daily:*` + MySQL `College` | Every 6 hours (Celery Beat) | `colleges.tasks` | **IMPLEMENTED** |
| **Degree & State Fee Median** | Typical annual or total tuition benchmark for a degree/state. | `statistics.median(effective_fees)` across `CollegeCourse` (`status='completed'`, `tuition_fee > 0`), deduplicated to lowest qualifying fee per college. | MySQL `CollegeCourse` | On-request (`FeeAtlasAPIView`) | `colleges.views` | **IMPLEMENTED** |
| **Budget Match Percentage** | Share of colleges offering a degree within user's budget/filters. | `(matching_count / total_for_degree) * 100` | MySQL `CollegeCourse` | On-request (`FeeAtlasAPIView`) | `colleges.views` | **IMPLEMENTED** |
| **City / State College Count & Avg Rating** | Regional supply and quality summary for SEO pages. | `COUNT(id)`, `AVG(rating)` on `College.published` grouped by `city` / `state`. | MySQL `College` -> Redis `seo:*` | Every 6 hours (Celery Beat) | `colleges.tasks` | **IMPLEMENTED** |
| **Eligible Article Session** | Public reader session on a published guide (excluding staff previews/bots). | **NEEDS DEFINITION** (requires `INS-03` analytics spec & bot/staff exclusion rules). | Frontend / Analytics | Daily / Cohort | Insights Owner | **PROPOSED** |
| **Onward Discovery Click Rate** | Share of eligible article sessions resulting in a click to a Core profile, filter, or compare page. | `(sessions_with_at_least_1_qualifying_click / eligible_article_sessions) * 100` (capped at 1 qualifying click per session). | Frontend / Analytics | Daily / Cohort | Insights Owner | **PROPOSED** |
| **Correction Turnaround Time** | Speed of resolving material inaccuracies reported on guides or college claims. | `resolved_at - reported_at` by article/claim severity. | CMS / `CollegeCorrectionReport` | Weekly / Monthly | Editorial Owner | **PROPOSED** |

---

## 9. Data Modeling and Analytical Storage

PathUp does **not** require a dedicated data warehouse (e.g., Snowflake, BigQuery, ClickHouse) at its current scale.

- **Current Storage Model (`IMPLEMENTED`)**:
  - **MySQL (`pathup_db`)**: Authoritative transactional store (`College`, `CollegeCourse`, `StudentReview`, etc.).
  - **Redis (`DB 1`)**: Acts as the lightweight analytical projection store—holding 7-day rolling view hashes (`college:views:daily:*`), sorted sets (`rankings:trending:*`), and precomputed JSON blobs (`seo:city:*`, `seo:state:*`).
  - **Frontend Static Files (`guides.js`)**: Temporary file-backed storage for editorial guides.
- **Target Evolution (`PROPOSED`)**:
  - Migrate `guides.js` into relational CMS tables (article, immutable revision, citation, category/tag) inside MySQL.
  - Precompute or cache `FeeAtlasAPIView` degree/state medians in Redis if `CollegeCourse` row volume grows enough to make per-request Python aggregation slow.
  - Store future aggregated editorial conversion metrics in lightweight daily rollup tables in MySQL rather than introducing a separate OLAP cluster.

---

## 10. Data Freshness and Synchronization

PathUp Insights does **not** run real-time streaming analytics. Freshness follows explicit batch and cache-TTL windows:

| Process | Trigger | Source -> Destination | Frequency / TTL | Failure & Retry Behavior | Status |
|---|---|---|---|---|---|
| **SEO Pre-Aggregation** | Celery Beat (`precompute-seo-aggregates`) | MySQL `College.published` -> Redis `seo:state:*`, `seo:city:*` | Every 6h (`minute=30, hour='*/6'`) | Runs on `search_indexing` queue; no explicit `autoretry_for` configured on this task. | **IMPLEMENTED** |
| **Trending Score Calculation** | Celery Beat (`update-trending-rankings`) | Redis daily hashes + MySQL -> Redis `rankings:trending:*` | Every 6h (`minute=0, hour='*/6'`) | Skips DB query if no recent views; cleans up keys >7 days old. | **IMPLEMENTED** |
| **SEO View Caching** | HTTP `GET` (`@cache_page`) | Redis JSON -> HTTP response | 24h (`SEOCity/State/Course`), 1h (`TopCollegesAPIView`) | `IGNORE_EXCEPTIONS: True` falls through to view logic if Redis is down. | **IMPLEMENTED** |
| **Fee Atlas Computation** | HTTP `GET` (`/api/insights/fee-atlas/`) | MySQL `CollegeCourse` -> JSON response | Live on request (no `@cache_page`) | Frontend falls back to `FALLBACK_ATLAS_ITEMS` with sample notice if API fails. | **IMPLEMENTED** |
| **Static Guides** | Git commit + Next.js build | `guides.js` -> Static HTML / RSC | On deployment | Static compile-time generation (`generateStaticParams`). | **IMPLEMENTED** |
| **Guide Retraction / Urgent Refresh** | Editorial publish/retract event | CMS -> Next.js ISR revalidation & sitemap update | Event-triggered | Must invalidate CDN/ISR cache promptly on safety/deadline retraction. | **PROPOSED** |

### Metric Generation & Freshness Synchronization Workflow

```mermaid
flowchart LR
    Beat["Celery Beat (Every 6h)"] -->|"0 */6 * * *"| Trend["calculate_trending_scores"]
    Beat -->|"30 */6 * * *"| SEOAgg["precompute_seo_aggregates"]
    Trend -->|"7-day decay + ratings"| ZSet[("Redis rankings:trending:*")]
    SEOAgg -->|"City/State counts & avg"| SEOBlob[("Redis seo:city:* / seo:state:*")]
    Req["GET /api/insights/fee-atlas/"] -->|"On-request median"| MySQL[("MySQL CollegeCourse")]
```

---

## 11. Frontend and Dashboard Architecture

### Current Frontend Implementation
There is **no internal analytics/BI dashboard** in `next_frontend/`. Public Insights surfaces consist of:
1. **`/guides` and `/guides/[slug]` (`next_frontend/src/app/guides/`)**:
   - Reads synchronously from `src/lib/data/guides.js` (`getAllGuides`, `getFeaturedGuides`, `getPopularGuides`, `getGuideBySlug`).
   - Components: `FeaturedGuides`, `TableOfContents`, `ReadingProgress`, `AuthorProfile`, `FAQSection`.
   - Emits `Article` and `FAQPage` JSON-LD schemas.
   - **Known UI Gaps**: Search input, category filter pills, and pagination buttons on `/guides` (`guides/page.jsx`) are static/non-functional placeholders; `metadata.openGraph.url` hardcodes `https://pathup.com/guides` (conflicting with `pathup.in` elsewhere).
2. **`/fee-atlas` (`next_frontend/src/app/fee-atlas/page.jsx`)**:
   - Client component calling `getFeeAtlas()` (`/api/insights/fee-atlas/`), featuring degree selector, `Total` vs. `Annual` fee toggle, budget slider/presets, state/ownership/accreditation filters, and Compare basket integration (`useCompare`).
   - Renders `FALLBACK_ATLAS_ITEMS` with an explicit sample-data notice when the backend is unreachable.
3. **Sitemaps & Robots**:
   - `src/app/sitemap.js` dynamically fetches colleges (one `getColleges()` call) and maps static `courses`, `careers`, `exams`, and fixed routes—**but omits `/guides`**.

### Proposed Frontend Architecture (**PROPOSED**)
- **Public Insights Hub (`/guides` or `/insights`, per `INS-01`)**: Server-rendered/ISR pages fetching published CMS revisions via backend API, displaying **Last Verified Date**, **Methodology/Inclusion Criteria**, **Source Citations**, and **Contextual Core Discovery CTAs** (pre-filtered `/colleges` links and `/compare` actions).
- **Internal Insights Reporting View**: Lightweight staff-only view (inside Django Admin or protected Next.js admin route) displaying article freshness queues and aggregated onward-click cohort metrics once `INS-03` is approved.

---

## 12. Backend and Processing Architecture

Currently, all Insights-related backend logic resides inside the **`colleges` Django app** (`Path_Up/pathup_backend/colleges/`)—there is no separate `insights` Django app or microservice.

- **Views (`colleges/views.py`, `colleges/seo_views.py`)**:
  - `FeeAtlasAPIView`: Performs in-memory Python bucketing and `statistics.median` across `CollegeCourse` records.
  - `SEOCitySummaryListAPIView` / `DetailAPIView`, `SEOStateSummaryListAPIView` / `DetailAPIView`, `SEOCourseSummaryListAPIView` / `DetailAPIView` *(note: `seo:course:*` Celery generation is a `TODO` placeholder in `seo_views.py`)*, `TopCollegesAPIView`, `SitemapIndexAPIView`, `SitemapAPIView`, `RobotsAPIView`.
- **Schema Generators (`colleges/seo_schema.py`)**: Generates `EducationalOrganization`, `ItemList`, and `Course` JSON-LD blocks using `MAIN_WEBSITE_URL = "https://pathup.in"`.
- **Background Tasks (`colleges/tasks.py`)**: `calculate_trending_scores` and `precompute_seo_aggregates` both run on the `search_indexing` Celery queue.

**Modular Boundary Recommendation (**PROPOSED**)**: Keep Insights aggregation inside the `pathup_backend` modular monolith. As editorial CMS and conversion reporting grow, move editorial models/views into `cms/` (or `insights/`) and separate `analytics_cron` from `search_indexing` queues so 6-hourly aggregations never delay search updates.

### Insights Frontend & Backend Architecture

```mermaid
flowchart TB
    subgraph Frontend["Next.js App Router (next_frontend)"]
        GuidesPage["/guides & /guides/[slug]\n(guides.js + JSON-LD)"]
        FeeAtlasPage["/fee-atlas\n(Client filters + fallback)"]
        Sitemap["/sitemap.xml & /robots.txt"]
    end

    subgraph Backend["Django colleges App (pathup_backend)"]
        FeeAPI["FeeAtlasAPIView\n(/api/insights/fee-atlas/)"]
        SEOAPI["seo_views.py\n(/api/seo/*, /api/sitemap/*)"]
        Tasks["colleges/tasks.py\n(Celery Beat 6h Jobs)"]
    end

    FeeAtlasPage -->|"REST JSON"| FeeAPI
    GuidesPage -.->|"PROPOSED CMS API"| SEOAPI
    FeeAPI --> MySQL[("MySQL")]
    SEOAPI --> Redis[("Redis")]
    Tasks --> MySQL
    Tasks --> Redis
```

---

## 13. API and Data Access Architecture

### Verified Existing Endpoints (`colleges/urls.py`)
- `GET /api/insights/fee-atlas/` — Public (`AllowAny` via DRF default), throttled (`AnonRateThrottle`, `UserRateThrottle`), supports `degree`, `mode`, `max_budget`, `state`, `ownership_type`, `accreditation`, `sort`, `limit`, `offset`.
- `GET /api/seo/cities/`, `GET /api/seo/cities/<str:city>/` — Public, `@cache_page` 24h, returns Redis `seo:city:*` + optional `ItemList` JSON-LD.
- `GET /api/seo/states/`, `GET /api/seo/states/<str:state>/` — Public, `@cache_page` 24h, returns Redis `seo:state:*`.
- `GET /api/seo/courses/`, `GET /api/seo/courses/<slug:slug>/` — Public, `@cache_page` 24h *(currently returns empty/404 as course SEO task is unimplemented)*.
- `GET /api/seo/top-colleges/`, `GET /api/seo/top-colleges/<str:location>/` — Public, `@cache_page` 1h.
- `GET /api/sitemap/index/`, `GET /api/sitemap/`, `GET /api/robots/` — Public crawler endpoints.

### Proposed API Extensions (**PROPOSED**)
- **Published Articles Read API**: Public read-only endpoints serving only `Published` CMS revisions (filtering out `Draft`/`Archived`), with ETag/Cache-Control headers.
- **Internal Analytics / Freshness API**: Strictly authenticated (`IsAdminUser` / `InsightsViewer` role), returning aggregated cohort counts and overdue review queues—never raw user IPs or student PII.

---

## 14. Integration with PathUp Intelligence

Insights and Intelligence interact **only through reviewed, authoritative boundaries**—never via uncontrolled shared writes:

```mermaid
sequenceDiagram
    participant Intel as PathUp Intelligence
    participant Rev as Human Reviewer
    participant Core as PathUp Core / CMS (MySQL)
    participant Task as Insights Aggregator (Celery)
    participant Pub as Public Insights (/fee-atlas, /guides, /seo)

    Intel->>Rev: Submit normalized fee/cutoff/college diff + provenance
    Rev->>Core: Approve & commit canonical update (status='completed')
    Note over Core,Task: Intelligence never writes directly to Insights caches
    Task->>Core: Read published Core/CMS records (every 6h)
    Task->>Pub: Update Redis seo:* & trending ZSETs
    Pub-->>Core: Link readers onward to canonical college/course slugs
```

1. **Intelligence -> Core/CMS -> Insights**: Intelligence enriches and proposes data updates; human reviewers commit them to Core/CMS; Insights reads only published Core/CMS records.
2. **Behavioral Signals**: Core's `CollegeDetailAPIView` records IP-guarded daily views in Redis; `calculate_trending_scores` (Intelligence/Analytics task) computes rankings that Insights (`TopCollegesAPIView`, `SEOCitySummaryDetailAPIView`) surfaces.

---

## 15. Integration with Other PathUp Products

| Product | Integration Purpose | Data Exchanged & Direction | Source of Truth | Integration Method | Status |
|---|---|---|---|---|---|
| **PathUp Core** | Power Fee Atlas, SEO summaries, trending lists, and receive onward discovery clicks from guides. | Core -> Insights (`College`, `CollegeCourse`, `StudentReview`); Insights -> Core (navigation links & proposed click events). | **Core** (MySQL) | Direct ORM read (`colleges`); URL links in Next.js. | **IMPLEMENTED** (Data/Links) / **PROPOSED** (Click tracking) |
| **PathUp CMS** | Author, fact-check, approve, and publish structured guides to Insights. | CMS -> Insights (published article revisions, citations, SEO metadata). | **CMS** (Currently `guides.js` in Git) | Static import today; internal API/ORM proposed. | **PROPOSED** |
| **PathUp Intelligence** | Supply verified, normalized college/fee updates via Core; compute trending scores. | Intelligence -> Core -> Insights (indirect). | **Core** (after review) | CLI importers + Celery tasks today; versioned handoff proposed. | **PARTIALLY IMPLEMENTED** / **PROPOSED** |
| **PathUp Institutional (`campus`)** | **Strictly Isolated**. No student PII or tenant attendance/fee data may enter public Insights. | **None** (Prohibited). | **Institutional** (`campus`) | Enforced logical isolation. | **ISOLATED** |

### Complete PathUp Product Integration Diagram

```mermaid
flowchart LR
    Intel["PathUp Intelligence"] -->|"Reviewed Updates (PROPOSED)"| Core["PathUp Core"]
    CMS["PathUp CMS"] -.->|"Published Guides (PROPOSED)"| Insights["PathUp Insights"]
    Core -->|"Published Catalog & Fees"| Insights
    Insights -.->|"Onward Discovery Clicks"| Core
    Inst["PathUp Institutional (campus)"] -.-x|"Strict PII Isolation"| Insights
```

---

## 16. Privacy and Data Governance

- **Zero Student/Institutional PII in Public Insights**: Insights must never query `campus.CampusStudent`, `AttendanceRecord`, or `InstitutionDemoLead`.
- **IP Address Handling in View Tracking**: `CollegeDetailAPIView` uses client IP solely for a 5-minute ephemeral Redis key (`view_guard:{college_id}:{ip}`) to prevent bot inflation; raw IPs are not persisted to MySQL.
- **Onward Click Analytics Governance (`PROPOSED`, `INS-03`)**:
  - Exclude internal staff previews and automated bots.
  - Aggregate session and click counts at article/cohort level; avoid storing cross-site tracking cookies or raw user identifiers.
  - Note: Dropping names alone does not anonymize small-cohort institutional data—any future institutional benchmarking must enforce minimum cohort thresholds (k-anonymity) and explicit consent.

---

## 17. Performance and Scalability

- **Current Bottlenecks**:
  - `FeeAtlasAPIView` (`colleges/views.py`) loads **all** published `CollegeCourse` rows with `tuition_fee > 0` into Python on every request to compute `degree_summary` and `state_stats`, and has no `@cache_page` decorator. As `CollegeCourse` grows to tens of thousands of rows, this will become CPU- and memory-bound.
  - `precompute_seo_aggregates` runs `N+1` queries per state and per city inside its 6-hourly loop (acceptable in background Celery today, but should be optimized with `GROUP BY` annotations as city count grows).
- **Recommended Optimizations (**PROPOSED**)**:
  - Cache `FeeAtlasAPIView`'s global `degree_summary` and `state_stats` in Redis (or precompute in Celery) with a 1–6 hour TTL, keeping only user-specific budget/state filtering dynamic.
  - Keep Redis (`seo:*`) and Next.js ISR as the primary shields against crawler traffic spikes.

---

## 18. Reliability and Error Handling

| Failure Scenario | Current Behavior (**VERIFIED**) | Proposed Improvement (**PROPOSED**) |
|---|---|---|
| **Fee Atlas API Unreachable** | `fee-atlas/page.jsx` catches error, sets `apiUnavailable`, and displays 6 `FALLBACK_ATLAS_ITEMS` with a visible sample-data notice. | Keep explicit degraded notice; add retry button and avoid caching error states. |
| **Redis SEO Key Missing / Stale** | `SEOCitySummaryDetailAPIView` returns `404 {"error": "City SEO data not found"}`; list views return `{"results": []}`. | Trigger on-demand Celery precompute or return graceful empty/fallback metadata without breaking page renders. |
| **Course SEO Endpoint Called** | `SEOCourseSummaryListAPIView` / `DetailAPIView` return empty/404 because Celery task does not populate `seo:course:*`. | Implement course SEO aggregation in `precompute_seo_aggregates` or remove unbacked routes. |
| **Sitemap Divergence** | Next.js `sitemap.js` omits `/guides` and fetches only 1 page of `getColleges()`; Django `SitemapAPIView` paginates at 1,000 but is not wired to Next.js. | Consolidate crawler sitemaps so all published colleges and guides are included with pagination. |
| **Material Guide Error / Retraction** | Requires manual code edit + Next.js redeploy (`guides.js`). | CMS-driven retraction state that immediately removes withdrawn guides and purges cache. |

---

## 19. Security and Access Control

- **Public Endpoints**: `/api/insights/fee-atlas/`, `/api/seo/*`, `/api/sitemap/*`, `/api/robots/`, and `/guides/*` are intentionally public read-only surfaces.
- **Draft & Preview Protection (`PROPOSED`)**: Unpublished editorial drafts in future `PathUp CMS` must require authenticated editorial roles (or signed short-lived preview tokens with `noindex` headers) and must never appear in `sitemap.xml` or public APIs.
- **Internal Reporting (`PROPOSED`)**: Future conversion/freshness dashboards must enforce role-based access (`EditorialReviewer`, `InsightsOwner`, `PlatformAdmin`).
- **Telemetry**: Disable `send_default_pii=True` in `settings.py` Sentry initialization to prevent accidental IP/header capture on public Insights requests.

---

## 20. Monitoring and Observability

- **Implemented**:
  - Conditional Sentry SDK (`DjangoIntegration`, `CeleryIntegration`) in `settings.py`.
  - Structured JSON logging for `celery.task` (`settings.py`).
  - `/api/health/` (`SystemHealthAPIView`) checking MySQL, Redis, Meilisearch, and Celery worker ping.
- **Proposed Monitoring (`PROPOSED`)**:
  - Track **SEO & Trending Freshness**: Alert if `precompute_seo_aggregates` or `calculate_trending_scores` has not succeeded within 7 hours (one missed 6h Beat cycle).
  - Track **Fee Atlas Latency**: Monitor `FeeAtlasAPIView` p95 response time and DB query count.
  - Track **Broken Canonical Links**: Periodic link-integrity check between published guides and `College.published` slugs.

---

## 21. Implementation Status Matrix

| Functional Area | Capability | Status | Evidence | Notes |
|---|---|---|---|---|
| **Fee Affordability** | India Fee Atlas UI & `/api/insights/fee-atlas/` | **IMPLEMENTED** | `colleges/views.py`, `app/fee-atlas/page.jsx` | Computes live degree/state medians; needs caching at scale. |
| **SEO & Rankings** | City/State SEO aggregates (`seo:city:*`, `seo:state:*`) | **IMPLEMENTED** | `colleges/tasks.py`, `colleges/seo_views.py` | Runs every 6h via Celery Beat; `seo:course:*` is a `TODO`. |
| **SEO & Rankings** | 7-day decayed trending leaderboards | **IMPLEMENTED** | `colleges/tasks.py`, `colleges/views.py` | Redis ZSETs + IP-guarded `HINCRBY` view tracking. |
| **SEO & Metadata** | Schema.org JSON-LD (`EducationalOrganization`, `ItemList`, `Article`, `FAQPage`) | **IMPLEMENTED** | `colleges/seo_schema.py`, `guides/[slug]/page.jsx` | Domain mismatch (`pathup.in` vs `pathup.com` in `guides/page.jsx`). |
| **SEO & Crawling** | Sitemaps & Robots | **PARTIALLY IMPLEMENTED** | `colleges/seo_views.py`, `app/sitemap.js`, `app/robots.js` | Split Django vs. Next.js sitemaps; `/guides` omitted from `sitemap.js`. |
| **Editorial Guides** | `/guides` & `/guides/[slug]` reading static `guides.js` | **PARTIALLY IMPLEMENTED** | `app/guides/*`, `lib/data/guides.js` | Search, category filter, and pagination UI on `/guides` are placeholders. |
| **Editorial Governance** | CMS-backed revisions, citations, review cycles, retraction | **PROPOSED** | `refference_docs/06_PATHUP_INSIGHTS.md` | Zero implementation in backend; depends on `CMS-01`. |
| **Analytics & KPIs** | Onward discovery click tracking & cohort reporting | **PROPOSED** | `refference_docs/06_PATHUP_INSIGHTS.md` | Requires `INS-03` definition and privacy approval. |
| **Personalization** | AI-assisted guide navigation | **PROPOSED** | `refference_docs/06_PATHUP_INSIGHTS.md` | No LLM/personalization code exists. |

---

## 22. Technical Debt and Limitations

1. **Dual Meaning of "Insights" (`High`)**: `/api/insights/fee-atlas/` (analytical tool) and `PathUp Insights` (proposed editorial hub) share the same name without a unified product boundary (`INS-01`).
2. **Static `guides.js` Coupling & Placeholder UI (`High`)**: Publishing or correcting a guide requires a frontend code deployment, and `/guides/page.jsx` renders non-functional search/filter/pagination controls.
3. **Host & Sitemap Inconsistency (`Medium`)**: `guides/page.jsx` uses `https://pathup.com/guides`, `seo_schema.py` uses `https://pathup.in`, and `next_frontend/src/app/sitemap.js` omits `/guides` while fetching only a single `getColleges()` page.
4. **Uncached `FeeAtlasAPIView` Full-Scan (`Medium`)**: Iterating all `CollegeCourse` rows in Python on every `GET /api/insights/fee-atlas/` will degrade as catalog size grows.
5. **Unimplemented Course SEO Task (`Low`)**: `SEOCourseSummaryListAPIView` / `DetailAPIView` are mounted in `urls.py` but their Redis keys (`seo:course:*`) are never populated by `tasks.py`.

---

## 23. Future Evolution Roadmap

*(No delivery dates are invented; sequencing reflects technical dependencies.)*

- **Current Priorities**:
  - Resolve `INS-01` (naming & `/guides` vs. `/insights` URL strategy) and canonical host (`pathup.in` vs. `pathup.com`).
  - Wire or remove placeholder search/filter/pagination UI on `/guides`, and include `/guides` in `sitemap.xml`.
  - Add Redis caching for `FeeAtlasAPIView` degree/state medians.
- **Near-Term Improvements**:
  - Migrate `guides.js` to `PathUp CMS` (`CMS-01`) with visible `Last Verified` dates, methodology notes, and source citations.
  - Launch validated regional guide cohorts (e.g., Kerala engineering, Bengaluru colleges).
  - Implement `seo:course:*` pre-aggregation in `precompute_seo_aggregates`.
- **Medium-Term Capabilities**:
  - Instrument privacy-safe onward discovery click analytics (`INS-03`) and internal freshness/turnaround reporting.
- **Long-Term Possibilities (**PROPOSED**)**:
  - Evaluate AI-assisted guide navigation and predictive affordability/admission insights—**only** as a separate proposal gated by data completeness, validation, and human-in-the-loop review.

---

## 24. Architectural Risks and Open Questions

1. **Product Scope Ambiguity (`INS-01` — Founder Decision Required)**: Does "PathUp Insights" own only editorial guides, only student data-analytics tools (`/api/insights/fee-atlas/`, `/api/seo/*`), or both?
2. **URL & SEO Migration Risk (`INS-01` — Founder Decision Required)**: Will `/guides` remain the canonical URL or redirect (one-hop `301`) to `/insights`?
3. **Taxonomy Approval (`INS-02` — Product/Editorial Decision)**: Confirm launch categories (e.g., Choosing a path, Applying, Funding & support) and initial regional cohorts (Kerala, Bengaluru).
4. **Analytics & Privacy Approval (`INS-03` — Founder & Security Decision)**: Approve onward discovery click event definitions, bot/staff exclusion rules, and data retention policy.
5. **Editorial Verification Capacity**: Sustaining dated fact-checks across admissions deadlines and fees requires dedicated editorial/reviewer bandwidth.

---

## 25. Glossary

- **PathUp Insights**: Public guidance and student/SEO analytics layer; currently spanning `/api/insights/fee-atlas/`, `/api/seo/*`, and `/guides` (`guides.js`), with a structured CMS-backed editorial hub proposed.
- **PathUp Intelligence**: Upstream data collection, normalization, entity matching, and conflict-review system that prepares verified data for Core (distinct from Insights).
- **Fee Atlas**: Implemented affordability tool (`/fee-atlas`, `/api/insights/fee-atlas/`) comparing annual vs. total tuition against state medians.
- **Eligible Article Session (`PROPOSED`)**: A verified public reader session on a published guide, excluding bots and internal staff previews.
- **Onward Discovery Click (`PROPOSED`)**: A qualifying user navigation from an Insights article to a Core college profile, filtered directory, or comparison view.
- **Consequential Claim (`PROPOSED`)**: High-impact educational fact (fees, deadlines, eligibility, accreditation) requiring dated authoritative source verification.

---

## 26. References

- **Product & Master Docs**: `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `docs/03_SYSTEM_ARCHITECTURE.md`, `refference_docs/06_PATHUP_INSIGHTS.md`, `refference_docs/07_PATHUP_INTELLIGENCE.md`, `Path_Up/backend_architecture.md`.
- **Backend Source (`Path_Up/pathup_backend/colleges/`)**: `views.py` (`FeeAtlasAPIView`, `TrendingCollegesAPIView`), `seo_views.py`, `seo_schema.py`, `tasks.py`, `urls.py`.
- **Frontend Source (`next_frontend/src/`)**: `app/guides/page.jsx`, `app/guides/[slug]/page.jsx`, `lib/data/guides.js`, `app/fee-atlas/page.jsx`, `app/sitemap.js`, `app/robots.js`, `components/Navbar.jsx`.
