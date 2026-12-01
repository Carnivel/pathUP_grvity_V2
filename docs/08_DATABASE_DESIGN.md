# 08 — PathUp Database Design and Data Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Database Architecture Overview](#2-database-architecture-overview)
- [3. Database Inventory](#3-database-inventory)
  - [3.1 Primary Database](#31-primary-database)
  - [3.2 Other Data Stores](#32-other-data-stores)
- [4. Data Domain and Ownership Architecture](#4-data-domain-and-ownership-architecture)
  - [4.1 PathUp Core Data](#41-pathup-core-data)
  - [4.2 PathUp CMS Data](#42-pathup-cms-data)
  - [4.3 PathUp Insights Data](#43-pathup-insights-data)
  - [4.4 PathUp Intelligence Data](#44-pathup-intelligence-data)
  - [4.5 PathUp Institutional Data](#45-pathup-institutional-data)
  - [4.6 Shared Data Domains and Ownership Matrix](#46-shared-data-domains-and-ownership-matrix)
- [5. Current Database Schema Inventory](#5-current-database-schema-inventory)
  - [5.1 Colleges Application Models (PathUp Core)](#51-colleges-application-models-pathup-core)
  - [5.2 Campus Application Models (PathUp Institutional)](#52-campus-application-models-pathup-institutional)
  - [5.3 Framework & Auth Models](#53-framework--auth-models)
- [6. Core Educational Data Model](#6-core-educational-data-model)
  - [6.1 College](#61-college)
  - [6.2 University](#62-university)
  - [6.3 Academic Classification](#63-academic-classification)
  - [6.4 College-Course Relationships](#64-college-course-relationships)
  - [6.5 Educational Data Extensions](#65-educational-data-extensions)
- [7. Institutional Database Architecture](#7-institutional-database-architecture)
  - [7.1 Institution and Tenant Relationships](#71-institution-and-tenant-relationships)
  - [7.2 Tenant Data Isolation](#72-tenant-data-isolation)
  - [7.3 Institutional Data Ownership](#73-institutional-data-ownership)
- [8. CMS Database Architecture](#8-cms-database-architecture)
- [9. Intelligence Database Architecture](#9-intelligence-database-architecture)
- [10. Insights and Analytical Data Architecture](#10-insights-and-analytical-data-architecture)
- [11. Entity Relationship Architecture](#11-entity-relationship-architecture)
  - [11.1 Core Educational Entities](#111-core-educational-entities)
  - [11.2 College and Course Relationship Detail](#112-college-and-course-relationship-detail)
  - [11.3 CMS Content Entities (PROPOSED)](#113-cms-content-entities-proposed)
  - [11.4 Intelligence Research Entities (PROPOSED)](#114-intelligence-research-entities-proposed)
  - [11.5 Institutional Entities (IMPLEMENTED + PROPOSED Extensions)](#115-institutional-entities-implemented--proposed-extensions)
  - [11.6 Shared Identity and Access Entities (PROPOSED)](#116-shared-identity-and-access-entities-proposed)
- [12. Database Normalization and Design Decisions](#12-database-normalization-and-design-decisions)
- [13. Primary Keys and Identifier Strategy](#13-primary-keys-and-identifier-strategy)
- [14. Constraints and Data Integrity](#14-constraints-and-data-integrity)
- [15. Indexing and Query Optimization](#15-indexing-and-query-optimization)
- [16. Database Access Architecture](#16-database-access-architecture)
- [17. Database Transactions and Concurrency](#17-database-transactions-and-concurrency)
- [18. Data Lifecycle and Retention](#18-data-lifecycle-and-retention)
- [19. Auditability and Historical Changes](#19-auditability-and-historical-changes)
- [20. Database Migration and Schema Evolution](#20-database-migration-and-schema-evolution)
- [21. Database Security Architecture](#21-database-security-architecture)
- [22. Backup and Disaster Recovery](#22-backup-and-disaster-recovery)
- [23. Cache and Search Data Relationship](#23-cache-and-search-data-relationship)
  - [23.1 Redis](#231-redis)
  - [23.2 Meilisearch](#232-meilisearch)
  - [23.3 Derived Data Consistency](#233-derived-data-consistency)
- [24. Data Import and Bulk Update Architecture](#24-data-import-and-bulk-update-architecture)
- [25. Cross-Product Data Sharing](#25-cross-product-data-sharing)
- [26. Data Quality and Governance](#26-data-quality-and-governance)
- [27. Database Performance and Scalability](#27-database-performance-and-scalability)
- [28. Testing and Database Quality Assurance](#28-testing-and-database-quality-assurance)
- [29. Current Implementation and Target Design Comparison](#29-current-implementation-and-target-design-comparison)
- [30. Implementation Status Matrix](#30-implementation-status-matrix)
- [31. Database Technical Debt and Limitations](#31-database-technical-debt-and-limitations)
- [32. Database Evolution Roadmap](#32-database-evolution-roadmap)
- [33. Architectural Risks and Open Questions](#33-architectural-risks-and-open-questions)
- [34. Database Glossary](#34-database-glossary)
- [35. References](#35-references)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp Database Design and Data Architecture |
| **Document ID** | `PATHUP-DOC-08` |
| **Version** | `2.0` (Verified from Django models, migrations, and configuration) |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Database Audit Date** | `2026-11-30` |
| **Document Status** | Source-Verified Baseline — Live Production Schema & Backups Not Independently Verified |
| **Intended Audience** | Database Architects, Backend Engineers, Data Engineers, Software Architects, DevOps/SRE, Security Engineers, AI Coding Agents |
| **Scope** | Logical and physical data architecture across MySQL, Redis, Meilisearch, media storage, and frontend static catalogs for all PathUp domains |
| **Repositories Inspected** | Parent workspace (`HEAD 3ed1869`, modified working tree) and nested `Path_Up/` (`HEAD 10d09e7`, modified/untracked working tree) |
| **ORM / Migration Baseline** | Django `6.0.2` (`colleges` migrations `0001`–`0009`; `campus` migration `0001_initial.py`) |
| **Related Documentation** | [01_PRODUCT_OVERVIEW.md](01_PRODUCT_OVERVIEW.md), [04_PATHUP_CORE_ARCHITECTURE.md](04_PATHUP_CORE_ARCHITECTURE.md), `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `refference_docs/03_SYSTEM_ARCHITECTURE.md`, `refference_docs/05_PATHUP_CMS.md`, `refference_docs/06_PATHUP_INSIGHTS.md`, `refference_docs/07_PATHUP_INTELLIGENCE.md`, `refference_docs/09_SECURITY_ARCHITECTURE.md`, `refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md`, `refference_docs/13_API_ARCHITECTURE.md`, `refference_docs/14_QA_TESTING.md` |

> [!WARNING]
> **Live Database Disclaimer**: No live MySQL server instance, production migration table (`django_migrations`), or production backup snapshot was accessible during this audit. All implemented structures are verified strictly from checked-in Django models, migration files, management commands, and settings. Actual MySQL engine version and production table state remain **NEEDS VERIFICATION**.

---

## 2. Database Architecture Overview

PathUp uses a **single-primary-relational-database + multi-store derivative architecture** coordinated by a modular Django (`6.0.2`) monolith (`Path_Up/pathup_backend/`):

1. **Canonical Transactional Store (MySQL)**: Configured via `django.db.backends.mysql` in `pathup_backend/settings.py` (database name `pathup_db`). Acts as the single authoritative source of truth for both public educational discovery (`colleges` app, 19 models) and institutional operations (`campus` app, 6 models), alongside Django's built-in `auth`, `sessions`, `contenttypes`, and `admin` tables.
2. **In-Memory Cache, Broker & Ranking Store (Redis)**: Segregated into three logical Redis databases (`0` for Celery broker, `1` for Django HTTP/object cache, view-abuse guards, trending Sorted Sets, and precomputed SEO JSON blobs, and `2` for Celery result backend). Strictly derivative and rebuildable—except transient daily view counters before Celery Beat rolls them into Sorted Sets.
3. **Full-Text Search Index (Meilisearch)**: Stores denormalized, flattened `colleges` documents in LMDB (`meili_data/`) for typo-tolerant search. Strictly derivative and rebuildable from `College.published` in MySQL.
4. **Media & Static Asset Storage**: Local filesystem (`MEDIA_ROOT = BASE_DIR / 'media'`) storing Pillow-optimized WebP logos and gallery images.
5. **Static File-Backed Frontend Catalogs (Transitional)**: `next_frontend/src/data/` (`coursesData.js`, `careersData.js`, `examsData.js`, `collegesData.js`) and `src/lib/data/guides.js` currently store editorial guides, courses, careers, and exams outside MySQL.

### Current vs. Approved vs. Proposed Database Topology

- **Current**: One shared MySQL database (`pathup_db`) accessed directly by both `colleges` and `campus` apps inside a single Django project; no separate CMS, Insights, or Intelligence tables exist in MySQL.
- **Approved / Architectural Target Boundary**: Logical domain ownership separated by product (`Core`, `CMS`, `Insights`, `Intelligence`, `Institutional`) with strict read/write rules, tenant-scoped access for `Institutional`, and versioned mediated handoffs from `Intelligence` into `Core`.
- **Proposed (`DATA-01` Pending Founder Sign-Off)**: Whether `CMS` and `Institutional` remain in shared MySQL schemas with strict application/role grants or move to isolated logical schemas/instances (`03_SYSTEM_ARCHITECTURE.md` `ADR-01` / `08_DATABASE_DESIGN.md` `DATA-01`).

```mermaid
flowchart TB
    subgraph Apps["Application & Worker Tier"]
        DjangoAPI["Django / DRF API (colleges + campus)"]
        CeleryW["Celery Workers & Beat"]
        NextJS["Next.js 16 Frontend"]
    end

    subgraph Canonical["Canonical & Authoritative Stores"]
        MySQL[("MySQL (pathup_db)\ncolleges (19 models) + campus (6 models) + auth")]
        MediaFS[("Local Media Storage\n(colleges/logos & images WebP)")]
        StaticJS[("Frontend Static JS Data\n(courses, careers, exams, guides - TRANSITIONAL)")]
    end

    subgraph Derivative["Derivative / Rebuildable Stores"]
        Redis1[("Redis DB 1\nHTTP Cache, IP Guards, Trending ZSET, SEO JSON")]
        Redis02[("Redis DB 0 & DB 2\nCelery Broker & Results")]
        Meili[("Meilisearch\n'colleges' Index (LMDB)")]
    end

    NextJS -->|"Static bundle read"| StaticJS
    NextJS -->|"REST JSON"| DjangoAPI
    DjangoAPI <-->|"Django ORM (Source of Truth)"| MySQL
    DjangoAPI -->|"Logo & Gallery writes"| MediaFS
    DjangoAPI <-->|"Cache / Guards / ZSET / SEO"| Redis1
    DjangoAPI -->|"Search query (IDs)"| Meili
    DjangoAPI -.->|"Queue task"| Redis02
    CeleryW <-->|"Consume / Store results"| Redis02
    CeleryW -->|"Read aggregates"| MySQL
    CeleryW -->|"Upsert index docs"| Meili
    CeleryW -->|"Write rankings & SEO JSON"| Redis1
```

---

## 3. Database Inventory

### 3.1 Primary Database

| Attribute | Verified Value / Evidence |
|---|---|
| **Logical Identifier / DB Name** | `pathup_db` (from `pathup_backend/settings.py` and `reset_db_script.py`) |
| **Engine** | MySQL (`django.db.backends.mysql`); exact MySQL server version (e.g., 8.0 vs. 5.7) is **NEEDS VERIFICATION** |
| **ORM / Driver** | Django `6.0.2` ORM via `mysqlclient` (`MySQLdb` evidenced in `reset_db_script.py` and `Path_Up/venv/`) |
| **Applications Accessing** | `colleges`, `campus`, `django.contrib.auth`, `django.contrib.contenttypes`, `django.contrib.sessions`, `django.contrib.admin` |
| **Configuration Location** | `Path_Up/pathup_backend/pathup_backend/settings.py` (`DATABASES['default']`) |
| **Deployment Environment** | Local dev configured (`HOST: 'localhost'`); production Ubuntu VPS DB host/version/storage **NEEDS VERIFICATION** |
| **Current Status** | **IMPLEMENTED** in source config/models/migrations; live production schema **NEEDS VERIFICATION** |

*(Credentials are intentionally omitted per security rules; note `settings.py` currently embeds plaintext dev defaults and lacks environment-variable overrides for `DATABASES`.)*

### 3.2 Other Data Stores

| Store | Purpose | Data Held | Source of Truth? | Persistence & Rebuildability | Consumers |
|---|---|---|---|---|---|
| **Redis DB 1** (`django_redis`) | HTTP cache (`@cache_page`), IP view guards, daily view counters, trending leaderboards, precomputed SEO JSON | `pathup:*` compressed HTTP caches; `view_guard:*` (TTL 300s); `college:views:daily:{date}` (7d window); `rankings:trending:*` ZSETs; `seo:city:*`, `seo:state:*` | **No** (Derivative; daily view counters are ephemeral pre-aggregation state) | In-memory; HTTP caches & SEO/ZSETs rebuildable from MySQL + Celery; unaggregated daily views lost on flush | `colleges/views.py`, `colleges/seo_views.py`, `colleges/tasks.py`, `colleges/signals.py` |
| **Redis DB 0 & DB 2** | Celery message broker (`DB 0`) & task result backend (`DB 2`) | Queued `colleges.tasks.*` payloads and task status metadata | **No** (Transient queue) | Ephemeral; failed/lost tasks recoverable via `sync_search` / scheduled Beat tasks | Django signals, Celery workers, Celery Beat |
| **Meilisearch** (`meili_data/`) | Typo-tolerant full-text college search index | Flattened JSON docs (`id`, `name`, `city`, `state`, `ownership_type`, `university_name`, `course_names`, `ranking_score`) | **No** (Derivative projection) | LMDB on disk; fully rebuildable from `College.published` via `sync_search` | `CollegeSearchAPIView`, `colleges/signals.py`, `colleges/tasks.py` |
| **Media Filesystem** (`MEDIA_ROOT`) | Uploaded institutional logos & gallery photos | Optimized `.webp` files (`colleges/logos/`, `colleges/images/`) | **Yes** (Binary assets referenced by DB paths) | Disk files; **not** rebuildable from MySQL; requires independent backup | Django `College`/`CollegeImage`, Next.js `next/image` |
| **Frontend Static JS Files** | Transitional catalog & guide records | `coursesData.js`, `careersData.js`, `examsData.js`, `collegesData.js`, `guides.js` | **Yes** (Currently canonical for `/courses`, `/careers`, `/exams`, `/guides`) | Git-versioned source files; no DB backing yet | Next.js pages & `searchCatalog.js` |

---

## 4. Data Domain and Ownership Architecture

### 4.1 PathUp Core Data
- **Implemented**: `College`, `University`, `Facility`, `Accreditation`, `EntranceExam`, `Stream`, `Specialization`, `Degree`, `Course`, `CollegeCourse`, `Skill`, `Career`, `Job`, `Placement`, `StudentReview`, `ExamCutoff`, `CollegeImage`, `CollegeVideo`, `CollegeCorrectionReport`.
- **Transitional Frontend-Only**: Editorial descriptions in `coursesData.js`, `careersData.js`, `examsData.js`, and inline `scholarships` array.
- **Unbuilt Proposed**: Student user accounts, saved shortlists, `SlugHistory` redirect table, admission enquiry records.

### 4.2 PathUp CMS Data
- **Implemented**: Only catalog curation via Django Admin (`College.status`, `CollegeCorrectionReport.status`) and static `guides.js`.
- **Proposed (`05_PATHUP_CMS.md`)**: `Article`, `Revision`, `Publication`, `Category`, `Tag`, `Citation`, `MediaAsset`, `EditorialRedirect`—none exist in MySQL today.

### 4.3 PathUp Insights Data
- **Implemented**: No dedicated analytical tables exist in MySQL. Fee Atlas (`/api/insights/fee-atlas/`) aggregates `CollegeCourse` live in Python; SEO aggregates (`seo:city:*`, `seo:state:*`) live in Redis JSON.
- **Proposed (`06_PATHUP_INSIGHTS.md`)**: Aggregated editorial discovery metrics (eligible article sessions, onward profile clicks) stored as privacy-minimized aggregate reports.

### 4.4 PathUp Intelligence Data
- **Implemented**: No research tables exist in MySQL; ingestion runs statelessly via CLI scripts (`import_colleges.py`, `import_excel_data.py`) and root Node scripts (`enrich*.cjs`).
- **Proposed (`07_PATHUP_INTELLIGENCE.md`)**: `ResearchSource`, `CollectionJob`, `Observation`/`Capture`, `ExtractedCandidate`, `ConflictRecord`, `ReviewDecision`, `CatalogHandoff`.

### 4.5 PathUp Institutional Data
- **Implemented**: `Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, `InstitutionDemoLead`.
- **Planned / Proposed (`modulesData.js`, `08_DATABASE_DESIGN.md`)**: `User`/`Membership`/`Role`, `FeeStructure`, `FeePayment`, `Receipt`, `Timetable`, `ExamRoster`, `NotificationLog`.

### 4.6 Shared Data Domains and Ownership Matrix

```mermaid
flowchart LR
    Intel["PathUp Intelligence\n(PROPOSED Source/Review Writer)"] -->|"Mediated Handoff"| Core["PathUp Core\n(Canonical Educational Owner)"]
    CMS["PathUp CMS\n(Editorial Owner - PROPOSED)"] -->|"Read-only Slug/ID Ref"| Core
    Core -->|"Public Projections"| Insights["PathUp Insights\n(Guides & Aggregates)"]
    Inst["PathUp Institutional\n(Tenant Operational Owner)"] -.->|"Strict PII Isolation"| Core
```

| Data Domain | Canonical Owner | Authoritative Store | Authorized Writers | Authorized Readers | Validation & Lifecycle Owner |
|---|---|---|---|---|---|
| **Public Educational Catalog** (`College`, `Course`, `ExamCutoff`, etc.) | **PathUp Core** | MySQL (`colleges_*`) | Core Admin (`CMS` baseline), future mediated `Intelligence` handoff | Public APIs, Search, `Insights`/`CMS` references | PathUp Core |
| **Public Corrections** (`CollegeCorrectionReport`) | **PathUp Core** | MySQL (`colleges_collegecorrectionreport`) | Public POST (create `pending` only); Core Admin (status updates) | Internal Core/CMS reviewers | PathUp Core |
| **Editorial Content & Guides** (`guides.js` -> future `Article`/`Revision`) | **PathUp CMS** | Static JS today; MySQL (proposed) | Authorized Authors, Reviewers, Publishers (`CMS`) | `PathUp Insights` public web, sitemaps | PathUp CMS |
| **SEO & Analytics Aggregates** (`seo:*`, `rankings:trending:*`) | **PathUp Core / Insights** | Redis DB 1 (derived) | Celery Beat tasks (`tasks.py`) | SEO & Trending APIs | Derived (6-hour refresh) |
| **Research Provenance & Candidates** | **PathUp Intelligence** | Proposed MySQL / restricted store | Intelligence collectors & human reviewers | Intelligence reviewers only (never public directly) | PathUp Intelligence |
| **Institutional Operations** (`Institution`, `AcademicBatch`, `CampusStudent`, `Attendance*`) | **PathUp Institutional** | MySQL (`campus_*`) | Scoped Institution Admins & Faculty (currently unprotected—critical gap) | Authenticated tenant members only (proposed) | PathUp Institutional |
| **B2B Onboarding Leads** (`InstitutionDemoLead`) | **PathUp Institutional** | MySQL (`campus_institutiondemolead`) | Public `/solutions` form (create only); Internal admins | Internal onboarding staff | PathUp Institutional |

---

## 5. Current Database Schema Inventory

All table names follow Django's `{app_label}_{model_name_lower}` convention. Implicit auto-incrementing `id` (`BigAutoField` across all migrations) is present on every model.

### 5.1 Colleges Application Models (PathUp Core)

| Model (`Table Name`) | Purpose | Scalar Fields (Type, Nullability, Default) | Foreign Keys & Relations (`on_delete`) | Constraints & Indexes | Evidence |
|---|---|---|---|---|---|
| `University` (`colleges_university`) | Affiliating university entity | `id` (BigAuto PK), `name` (Char 255), `location` (Char 255, null), `established_year` (Int, null) | Reverse: `colleges` | Index on `name` (`db_index=True`) | `colleges/models.py:5-15` |
| `Facility` (`colleges_facility`) | Campus amenity lookup | `id` (BigAuto PK), `name` (Char 100) | M2M reverse: `colleges` | `UNIQUE(name)` | `colleges/models.py:17-25` |
| `Accreditation` (`colleges_accreditation`) | Regulatory accreditation & grade | `id` (BigAuto PK), `body_name` (Char 100), `grade` (Char 50) | M2M reverse: `colleges` | None (allows duplicate pairs) | `colleges/models.py:27-35` |
| `EntranceExam` (`colleges_entranceexam`) | National/state entrance exam | `id` (BigAuto PK), `name` (Char 100), `description` (Text, null), `slug` (Slug 255, null) | Reverse: `required_for_courses`, `cutoffs` | `UNIQUE(name)`, `UNIQUE(slug)`, index on `name`, `slug` | `colleges/models.py:37-57` |
| `Stream` (`colleges_stream`) | Broad academic stream | `id` (BigAuto PK), `name` (Char 100), `slug` (Slug 255, null) | Reverse: `specializations` | `UNIQUE(name)`, `UNIQUE(slug)`, index on `name`, `slug` | `colleges/models.py:59-78` |
| `Specialization` (`colleges_specialization`) | Academic discipline under a stream | `id` (BigAuto PK), `name` (Char 200), `slug` (Slug 255, null) | `stream` -> `Stream` (`CASCADE`, null) | `UNIQUE(slug)`, index on `name`, `slug`, FK `stream_id` | `colleges/models.py:80-100` |
| `Degree` (`colleges_degree`) | Degree qualification (`B.Tech`, `MBA`) | `id` (BigAuto PK), `name` (Char 50), `slug` (Slug 255, null) | Reverse: `courses` | `UNIQUE(name)`, `UNIQUE(slug)`, index on `name`, `slug` | `colleges/models.py:102-121` |
| `Course` (`colleges_course`) | Canonical Degree + Specialization pair | `id` (BigAuto PK), `duration_years` (Decimal 4,1, def `4.0`), `slug` (Slug 255, null) | `degree` -> `Degree` (`CASCADE`, null); `specialization` -> `Specialization` (`CASCADE`, null) | `UNIQUE(degree, specialization)`, `UNIQUE(slug)`, index on `slug` & FKs | `colleges/models.py:123-145` |
| `College` (`colleges_college`) | Core institution catalog record | `id` (BigAuto PK), `name` (Char 255), `aicte_id` (Char 50, null), `city` (Char 100, def `''`), `district` (Char 100, null), `state` (Char 100, def `''`), `country` (Char 100, def `'India'`), `established_year` (Int, null), `ownership_type` (Char 50, def `'Private'`), `website_url` (URL 500, null), `email` (Email 254, null), `phone_number` (Char 50, null), `rating` (Decimal 3,1, null), `slug` (Slug 255, null), `logo` (Image, null), `status` (Char 20, def `'draft'`) | `university` -> `University` (`SET_NULL`, null); `accreditations` M2M (`colleges_college_accreditations`); `facilities` M2M (`colleges_college_facilities`) | `UNIQUE(aicte_id)`, `UNIQUE(slug)`. Single-col indexes on `name`, `aicte_id`, `city`, `district`, `state`, `ownership_type`, `rating`, `slug`, `status` + `Meta.indexes` on `name`, `state`, `status` | `colleges/models.py:153-226` |
| `CollegeImage` (`colleges_collegeimage`) | College photo gallery item | `id` (BigAuto PK), `image` (Image), `caption` (Char 255, null), `is_primary` (Bool, def `False`) | `college` -> `College` (`CASCADE`) | FK index `college_id` | `colleges/models.py:228-253` |
| `CollegeVideo` (`colleges_collegevideo`) | College YouTube video link | `id` (BigAuto PK), `video_url` (URL 500), `title` (Char 255, null) | `college` -> `College` (`CASCADE`) | FK index `college_id` | `colleges/models.py:255-264` |
| `CollegeCourse` (`colleges_collegecourse`) | Institution-specific course offering | `id` (BigAuto PK), `aicte_id` (Char 50, null), `seat_intake` (Int, null), `entrance_exam_requirements` (Text, null), `cutoff_rank` (Char 100, null), `course_duration` (Decimal 4,1, null), `tuition_fee` (Decimal 10,2, def `0.0`), `hostel_fee` (Decimal 10,2, null), `placement_rate` (Decimal 5,2, null), `average_salary` (Decimal 12,2, null), `highest_salary` (Decimal 12,2, null) | `college` -> `College` (`CASCADE`, null); `course` -> `Course` (`CASCADE`, null); `entrance_exam` -> `EntranceExam` (`SET_NULL`, null) | `UNIQUE(college, course)`, index on `aicte_id`, `tuition_fee` (`colleges_co_tuition_2c45d3_idx`), FKs | `colleges/models.py:266-293` |
| `Skill` (`colleges_skill`) | Career skill taxonomy | `id` (BigAuto PK), `skill_name` (Char 200), `description` (Text, null), `created_at`, `updated_at` | M2M reverse: `careers` | Index on `skill_name` | `colleges/models.py:295-305` |
| `Career` (`colleges_career`) | Career pathway profile | `id` (BigAuto PK), `career_name` (Char 200), `slug` (Slug 255, null), `description` (Text, null), `industry_sector` (Char 200, null), `average_salary_range` (Char 150, null), `demand_growth_rate` (Char 100, null), `future_outlook` (Text, null), `created_at`, `updated_at` | `courses` M2M (`colleges_career_courses`); `skills` M2M (`colleges_career_skills`) | `UNIQUE(slug)`, index on `career_name`, `slug` | `colleges/models.py:307-337` |
| `Job` (`colleges_job`) | Specific job title under a career | `id` (BigAuto PK), `job_title` (Char 200), `average_salary_range` (Char 150, null), `industry_demand_level` (Char 100, null), `created_at`, `updated_at` | `associated_career` -> `Career` (`CASCADE`, null) | Index on `job_title`, FK `associated_career_id` | `colleges/models.py:339-352` |
| `Placement` (`colleges_placement`) | Placement stats per offering | `id` (BigAuto PK), `average_salary` (Decimal 12,2, null), `highest_salary` (Decimal 12,2, null), `placement_percentage` (Decimal 5,2, null), `major_recruiters` (Text, null), `created_at`, `updated_at` | `college_course` -> `CollegeCourse` (`CASCADE`, null) | FK index `college_course_id` | `colleges/models.py:354-368` |
| `StudentReview` (`colleges_studentreview`) | Student/alumni college review | `id` (BigAuto PK), `rating_score` (Decimal 3,1, def `0.0`), `rating_faculty` (Decimal 3,1, null), `rating_placement` (Decimal 3,1, null), `rating_infrastructure` (Decimal 3,1, null), `rating_campus_life` (Decimal 3,1, null), `review_text` (Text, def `''`), `reviewer_role` (Char 50, def `'Student'`), `year_of_study_or_graduation` (Int, null), `created_at`, `updated_at` | `college_reference` -> `College` (`CASCADE`, null); `course_reference` -> `Course` (`SET_NULL`, null) | Index on `rating_score`, FKs | `colleges/models.py:370-396` |
| `ExamCutoff` (`colleges_examcutoff`) | Historical exam rank cutoff | `id` (BigAuto PK), `year` (PositiveInt), `round_name` (Char 50, def `'Final'`), `category` (Char 30, def `'OPEN'`), `gender` (Char 25, def `'Gender-Neutral'`), `quota` (Char 10, def `'AI'`), `opening_rank` (PositiveInt, null), `closing_rank` (PositiveInt) | `college_course` -> `CollegeCourse` (`CASCADE`); `entrance_exam` -> `EntranceExam` (`CASCADE`) | Indexes on `year`, `category`, `gender`, `quota`, `closing_rank` + Composite `['entrance_exam', 'category', 'gender', 'closing_rank']` (`colleges_ex_entranc_e77490_idx`) and `['college_course', 'year']` (`colleges_ex_college_554be8_idx`) | `colleges/models.py:399-440` |
| `CollegeCorrectionReport` (`colleges_collegecorrectionreport`) | Public correction submission | `id` (BigAuto PK), `field_name` (Char 100), `current_value` (Char 255, def `''`), `suggested_value` (Char 255), `source_url` (URL 500, def `''`), `notes` (Text, def `''`), `reporter_email` (Email 254, def `''`), `status` (Char 20, def `'pending'`), `created_at` | `college` -> `College` (`CASCADE`) | Index on `status`, FK `college_id` | `colleges/models.py:443-464` |

*(Plus 4 Django-generated M2M junction tables: `colleges_college_accreditations`, `colleges_college_facilities`, `colleges_career_courses`, `colleges_career_skills`.)*

### 5.2 Campus Application Models (PathUp Institutional)

| Model (`Table Name`) | Purpose | Scalar Fields (Type, Nullability, Default) | Foreign Keys (`on_delete`) | Constraints & Indexes | Evidence |
|---|---|---|---|---|---|
| `Institution` (`campus_institution`) | Institutional tenant entity | `id` (BigAuto PK), `name` (Char 255), `slug` (Slug 255, blank), `code` (Char 40), `city` (Char 100, def `''`), `state` (Char 100, def `''`), `institution_type` (Char 20: `College`/`School`/`Coaching`, def `'College'`), `min_attendance_pct` (Decimal 5,2, def `75.00`), `created_at` | Reverse: `batches` | `UNIQUE(slug)`, `UNIQUE(code)` | `campus/models.py:5-36` |
| `AcademicBatch` (`campus_academicbatch`) | Class/semester/batch cohort | `id` (BigAuto PK), `name` (Char 150), `department` (Char 150, def `''`), `academic_year` (Char 20, def `'2026-27'`) | `institution` -> `Institution` (`CASCADE`) | `UNIQUE(institution, name, academic_year)`, FK `institution_id` | `campus/models.py:39-50` |
| `CampusStudent` (`campus_campusstudent`) | Enrolled student roster record | `id` (BigAuto PK), `roll_number` (Char 40), `full_name` (Char 200), `email` (Email 254, def `''`), `phone` (Char 30, def `''`), `is_active` (Bool, def `True`) | `batch` -> `AcademicBatch` (`CASCADE`) | `UNIQUE(batch, roll_number)`, FK `batch_id` | `campus/models.py:53-66` |
| `AttendanceSession` (`campus_attendancesession`) | Single class/period roll-call event | `id` (BigAuto PK), `date` (Date), `subject_name` (Char 150), `period_label` (Char 50, def `'Period 1'`), `marked_by` (Char 150, def `'Faculty'`), `created_at` | `batch` -> `AcademicBatch` (`CASCADE`) | `UNIQUE(batch, date, subject_name, period_label)`, index on `date`, FK `batch_id` | `campus/models.py:69-82` |
| `AttendanceRecord` (`campus_attendancerecord`) | Per-student attendance mark | `id` (BigAuto PK), `status` (Char 15: `Present`/`Absent`/`Late`, def `'Present'`), `remarks` (Char 255, def `''`) | `session` -> `AttendanceSession` (`CASCADE`); `student` -> `CampusStudent` (`CASCADE`) | `UNIQUE(session, student)`, index on `status`, FKs | `campus/models.py:85-101` |
| `InstitutionDemoLead` (`campus_institutiondemolead`) | B2B onboarding inquiry from `/solutions` | `id` (BigAuto PK), `institution_name` (Char 255), `contact_name` (Char 150), `email` (Email 254), `phone` (Char 30), `institution_type` (Char 40, def `'College'`), `student_count` (Char 50, def `''`), `notes` (Text, def `''`), `created_at` | None | PK `id` | `campus/models.py:104-118` |

### 5.3 Framework & Auth Models
Django's `auth_user`, `auth_group`, `auth_permission`, `django_session`, `django_content_type`, `django_admin_log`, and `django_migrations` tables are enabled via `INSTALLED_APPS`. Currently, `auth_user` serves **only** internal Django Admin staff and DRF test sessions—no student accounts or institutional tenant users exist.

---

## 6. Core Educational Data Model

### 6.1 College
`College` is the root aggregate for public discovery:
- **Identifiers**: Auto-incrementing `id` (PK), unique `slug` (auto-generated on `save()` with numeric collision suffixing), and optional unique `aicte_id` (used for idempotent Excel upserts in `import_excel_data.py`).
- **Location & Contact**: `city`, `district`, `state`, `country` (default `"India"`), `website_url`, `email`, `phone_number`. *(Note: lacks street address, postal code, and geolocation coordinates—`import_excel_data.py` stuffs `adress`[:100] into `city`!)*
- **Classification & Status**: `ownership_type` (`Government`, `Private`, `Aided`), `established_year`, `rating`, `status` (`draft` default vs. `completed` public).
- **Missing Metadata**: Lacks `description`, `short_name`, `created_at`, `updated_at`, `last_verified_at`, and `aliases` (causing `OverviewTab.jsx` to synthesize fallback descriptions).

### 6.2 University
`University` captures optional affiliation (`College.university` FK with `SET_NULL`). It stores `name`, `location`, and `established_year`—lacking `slug`, `university_type` (Central/State/Deemed/Private), or `updated_at`. Deleting a `University` preserves affiliated `College` rows with `university_id = NULL`.

### 6.3 Academic Classification
PathUp implements a clean 3-level normalized academic taxonomy:
`Stream` (`Engineering`, `Medical`) <-1:N- `Specialization` (`Computer Science`) <-1:N- `Course` (`duration_years`) -N:1-> `Degree` (`B.Tech`).
`Course` enforces `unique_together = ('degree', 'specialization')` so canonical degree+discipline pairs are reusable across all colleges.

### 6.4 College-Course Relationships
`CollegeCourse` is an explicit association (pivot) model between `College` and `Course` (`unique_together = ('college', 'course')`). Rather than a plain M2M, it stores institution-scoped attributes: `aicte_id`, `seat_intake`, `entrance_exam` (FK), `entrance_exam_requirements`, `cutoff_rank` (legacy text), `course_duration` (override), `tuition_fee` (per-year), `hostel_fee` (per-year), `placement_rate`, `average_salary`, and `highest_salary`.

### 6.5 Educational Data Extensions
- **Fees & Cutoffs**: `CollegeCourse.tuition_fee` powers `FeeAtlasAPIView`; `ExamCutoff` (linked to `CollegeCourse` + `EntranceExam`) stores multi-year `opening_rank`/`closing_rank` across `category`, `gender`, `quota`, and `round_name` for `CutoffPredictorAPIView`.
- **Facilities & Accreditations**: M2M relations on `College` (`Facility` and `Accreditation`).
- **Placements, Media, Reviews**: Child tables `Placement` (on `CollegeCourse`), `CollegeImage`, `CollegeVideo`, and `StudentReview` (on `College` + optional `Course`). *(Note: `Placement` duplicates salary/rate columns already present on `CollegeCourse`.)*

---

## 7. Institutional Database Architecture

`PathUp Institutional` (`campus` app / `PathUp Acadamix`) currently stores `Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, and `InstitutionDemoLead`. All institutional finance (`FeeStructure`, `FeePayment`, `Receipt`), `Timetable`, and `User`/`Membership`/`Role` tables remain **PROPOSED**.

### 7.1 Institution and Tenant Relationships
Three multi-tenant database architectures are evaluated for `PathUp Institutional`:

| Approach | Dev Complexity | Operational Cost | Data Isolation | Backup & Recovery | Scalability & Reporting | Recommended Fit |
|---|---|---|---|---|---|---|
| **1. Shared DB & Shared Schema (`institution_id` FK)** | Low (matches current `campus` app & Django ORM) | Lowest (single MySQL instance & migration set) | Logical isolation via mandatory ORM scoping + auth | Single backup; single-tenant restore requires filtered logical extract | Best for cross-tenant platform analytics; requires composite `(institution_id, ...)` indexes | **Recommended Near-Term Fit** for `Acadamix` MVP/pilots |
| **2. Shared DB, Separate Schemas per Tenant** | High (Django router / per-tenant migrations) | Medium (schema proliferation slows DDL) | Moderate (MySQL schema grants) | Per-schema logical dumps possible | Operational overhead grows poorly beyond ~100 tenants | Not recommended for Django + MySQL |
| **3. Separate Database per Institution** | High (dynamic connection routing, pool exhaustion) | High (per-tenant DB provisioning & monitoring) | Strongest physical isolation | Easy per-institution point-in-time restore | Difficult cross-tenant ops; overkill for small schools/coaching centers | Only if enterprise/govt compliance contract mandates it later |

*Decision status (`DATA-01`): Pending formal founder sign-off.*

### 7.2 Tenant Data Isolation
In the current codebase, **no tenant isolation exists at runtime**:
- `CampusStudent`, `AttendanceSession`, and `AttendanceRecord` do not carry a direct `institution_id` column—they resolve `institution` transitively through `AcademicBatch`.
- `CampusOverviewAPIView`, `MarkAttendanceAPIView`, and `AttendanceExportCSVAPIView` accept unauthenticated requests and resolve arbitrary `batch_id`s directly.

**Required Defense-in-Depth Isolation Controls (Before Real Student Data)**:
1. Introduce `User` <-> `InstitutionMembership` (binding `user_id`, `institution_id`, `role`, `is_active`, optional assigned `AcademicBatch` M2M for faculty).
2. Enforce tenant scoping in DRF permissions **and** custom QuerySet managers (`for_institution(membership.institution_id)`).
3. Consider adding denormalized `institution_id` FK (or composite FK) on high-volume child tables (`AttendanceSession`, future `FeePayment`, `Receipt`) to eliminate multi-hop joins and enable single-table tenant composite unique constraints.
4. Scope Celery background exports/alerts and Django Admin queryset filtering by tenant membership.

### 7.3 Institutional Data Ownership
- **Shared Public Data**: `colleges.College` profiles (public catalog).
- **Institution-Owned Operational Data**: `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, and future `FeeStructure`, `FeePayment`, `Receipt`—confidential to that tenant; **must never** join by name to public `colleges.College` or leak into Meilisearch/public SEO caches.
- **Platform B2B Sales Data**: `InstitutionDemoLead`—owned internally by PathUp onboarding staff.

---

## 8. CMS Database Architecture

- **Current Implementation**: No CMS-specific tables exist. `CollegeAdmin` manages `colleges` rows directly in MySQL; guides reside in static JS (`next_frontend/src/lib/data/guides.js`).
- **Proposed Schema (`05_PATHUP_CMS.md`, `08_DATABASE_DESIGN.md`)**:
  - Entities: `ContentCategory`, `ContentTag`, `MediaAsset` (with rights/alt-text), `Article` (stable ID + current `published_revision_id` pointer), `ArticleRevision` (immutable draft/approved payload, `author_id`, `reviewer_id`, `publisher_id`, `base_version` for optimistic locking), `ClaimCitation` (source URL, issue date, applicable year, verifier), `PublicationEvent` (audit log), and `SlugRedirect`.
  - **Co-location Recommendation**: Keep proposed CMS tables in the **same primary MySQL database** (`pathup_db`, separate Django app `cms` or Wagtail tables) rather than spinning up a separate database server, while enforcing via application contracts that CMS **only reads** `College.id`/`slug` and never mutates `colleges_*` tables. *(Platform choice `CMS-01`: Wagtail vs. custom Django remains open.)*

### 8.1 Article and revision fields for a published guide

This proposed design follows the [worked example in document 05, section 7.8](05_PATHUP_CMS_ARCHITECTURE.md#78-worked-example-updating-best-courses-after-12th-science). The guide starts at **A**, `/guides/best-courses-after-12th-science`, serving the approved **v1**. An author proposes **B**, `/guides/science-course-options-after-12th`, for **v2**. A reviewer rejects a draft claiming that Biotechnology, Bioinformatics, Environmental Science, and Forensic Science have identical entry requirements. The author keeps the list and replaces that claim with advice to check the current programme prospectus. Only the corrected snapshot receives approval for v2.

In the table, `Article` is the stable guide record called `EditorialArticle` in document 05. `ClaimCitation` holds the revision's `ClaimEvidence`. A draft can be edited until submission freezes its payload and evidence. Approval identifies the exact snapshot. While v2 is being drafted, reviewed, or privately previewed, readers still get v1 at A and a 404 at B.

| Field or relationship | Owner in the database | Publish the approved v2 | Roll the content back to approved v1 |
|---|---|---|---|
| Guide identity and editorial owner | Article: stable ID, content type, responsible editor | Keep the same guide ID and owner. Existing references still identify this guide. | Keep the same ID and current owner. |
| Live content selection | Article: `published_revision_id` | Move the pointer from v1 to v2. Both revisions belong to this guide. | Move the pointer from v2 to v1. Keep v2 available in history. |
| Requested and current public slug | Revision: `proposed_slug`. Article: current public `slug`. | Apply the reviewed rename from A to B. B serves v2. | B serves v1. The earlier slug recorded with v1 is historical and is never reapplied by content rollback. |
| Historic URLs | Article: related `SlugRedirect` records | Record A as a permanent alias. A returns a single HTTP 301 to B. | Keep A redirecting directly to B. |
| Title, summary, body blocks and FAQs | Revision: editorial payload | Show "Science Course Options After 12th", the four-field list and the prospectus advice. | Restore "Best Courses After 12th Science: A Complete Guide" and its original list. The added advice disappears. |
| Claim wording and evidence | Revision: claim in a body block, with `ClaimCitation` rows keyed to the claim and revision | Display the corrected claim with its reviewed sources. Keep the rejected wording and review note in editorial history. | Use v1's wording and evidence together after the publisher confirms they are still accurate. |
| SEO title, description and canonical URL | Revision: SEO copy. Article: public slug used to generate the canonical URL. | Render v2 metadata. Emit B in the canonical link and sitemap. | Render v1 metadata. The canonical link and sitemap still use B. |
| Category and tag assignments | Revision: selected category and tag IDs. The shared taxonomy owns the terms. Article-level listing data, if stored, reflects the live selection. | List the guide under v2's selected terms. Draft category edits never move the live listing. | Restore v1's selections using the current taxonomy records. |
| Images, captions and alt text | Revision: selected asset references and display text. Shared `MediaAsset`: file, rights and expiry. | Render v2's selected assets and captions, subject to current usage rights. | Restore v1's references and text. Check availability and current rights before reusing an older image. |
| College and course links | Revision: selected Core IDs and editorial link text. Core owns destination data and visibility. | Resolve v2's references against currently published Core records. | Restore v1's selections and check their current destinations. Core records keep their current values. |
| Reviewer, publisher and reason for change | Review decision belongs to the exact revision. `PublicationEvent` belongs to the article and identifies the actor and revision change. | Append a publish event recording the publisher, time, and v1 to v2 transition. | Append a rollback event recording the actor, time, reason, and v2 to v1 transition. Retain both events. |

**Database transaction.** For either action, lock the article row and check that its live pointer still matches the revision the publisher saw. Verify that the target revision belongs to this article and has approval. On a rename, also check the new slug against current addresses and reserved aliases. Commit the pointer, any URL changes, and the event together. A conflict leaves the existing page in place for the publisher to review.

**Public check after commit.** Refresh the affected page, redirects, listings, and sitemap. After publishing, A should redirect to B and B should show the prospectus advice. After rollback, A should still redirect to B and B should show the original list without that advice. A failed refresh leaves delivery pending for retry against the recorded change.

---

## 9. Intelligence Database Architecture

- **Current Implementation**: No research tables exist; `import_colleges.py` and `import_excel_data.py` write directly to `colleges_*` tables using `get_or_create`/`update_or_create`.
- **Proposed Schema (`07_PATHUP_INTELLIGENCE.md`, `08_DATABASE_DESIGN.md`)**:
  - Separate temporary/staging and provenance records from canonical Core tables:
    - `ResearchSource` (owner, URL, permitted method, cadence, active status)
    - `CollectionRun` (job ID, extractor version, timestamp, status)
    - `ObservationRecord` (raw excerpt/reference, capture timestamp, source link)
    - `CandidateFact` (target entity/field, normalized value, unit, applicable academic year, confidence, status: `pending`/`conflict`/`approved`/`rejected`)
    - `ReviewDecision` (reviewer ID, reason, timestamp, reopened flag)
    - `CoreHandoff` (idempotency key, target `College.id`, base version, applied/rejected outcome)
  - **Safety Rule**: Raw scrapes and LLM-extracted `CandidateFact`s must never write directly to `colleges_college` or `colleges_collegecourse` without human `ReviewDecision` approval and Core-side whitelist validation.

---

## 10. Insights and Analytical Data Architecture

- **Current Implementation**: Zero dedicated analytical SQL tables.
  - `FeeAtlasAPIView` computes state medians dynamically from `colleges_collegecourse` in Python.
  - `calculate_trending_scores` reads 7 daily Redis hashes (`college:views:daily:{date}`) and writes Redis ZSETs (`rankings:trending:*`).
  - `precompute_seo_aggregates` reads `College.published` SQL aggregates and caches JSON blobs in Redis (`seo:city:*`, `seo:state:*`).
- **Recommendation**: **Do not introduce a separate data warehouse** (ClickHouse/BigQuery/Redshift) at PathUp's current scale. Keep transactional truth in MySQL, continue using Redis/precomputed summary tables inside MySQL (e.g., an optional `SEOAggregateSnapshot` or `DailyMetricSummary` table if durability beyond Redis restarts is needed), and exclude student PII from all analytical events.

---

## 11. Entity Relationship Architecture

### 11.1 Core Educational Entities (IMPLEMENTED)

```mermaid
erDiagram
    University |o--o{ College : "affiliates (SET_NULL)"
    College }o--o{ Accreditation : "holds (M2M)"
    College }o--o{ Facility : "provides (M2M)"
    College ||--o{ CollegeImage : "has images (CASCADE)"
    College ||--o{ CollegeVideo : "has videos (CASCADE)"
    College ||--o{ CollegeCorrectionReport : "receives flags (CASCADE)"
    College ||--o{ StudentReview : "reviewed in (CASCADE)"
    College ||--o{ CollegeCourse : "offers (CASCADE)"
    Course |o--o{ StudentReview : "scoped review (SET_NULL)"
    Course }o--o{ Career : "prepares for (M2M)"
    Career }o--o{ Skill : "requires (M2M)"
    Career ||--o{ Job : "encompasses (CASCADE)"
```

### 11.2 College and Course Relationship Detail (IMPLEMENTED)

```mermaid
erDiagram
    Stream ||--o{ Specialization : "groups (CASCADE)"
    Specialization ||--o{ Course : "defines (CASCADE)"
    Degree ||--o{ Course : "classifies (CASCADE)"
    Course ||--o{ CollegeCourse : "offered via (CASCADE)"
    College ||--o{ CollegeCourse : "offers (CASCADE)"
    EntranceExam |o--o{ CollegeCourse : "required for (SET_NULL)"
    CollegeCourse ||--o{ Placement : "reports (CASCADE)"
    CollegeCourse ||--o{ ExamCutoff : "records cutoffs (CASCADE)"
    EntranceExam ||--o{ ExamCutoff : "governs (CASCADE)"
```

### 11.3 CMS Content Entities (PROPOSED)

```mermaid
erDiagram
    AuthUser ||--o{ ArticleRevision : "authors / reviews / publishes"
    ContentCategory ||--o{ Article : "categorizes"
    Article ||--|{ ArticleRevision : "retains immutable versions"
    Article ||--o| ArticleRevision : "published_revision pointer"
    ArticleRevision ||--o{ ClaimCitation : "evidenced by"
    ArticleRevision }o--o{ MediaAsset : "embeds"
    Article ||--o{ SlugRedirect : "preserves historic slugs"
    ArticleRevision }o--o{ CollegeRef : "references College.id (read-only)"
```

### 11.4 Intelligence Research Entities (PROPOSED)

```mermaid
erDiagram
    ResearchSource ||--o{ CollectionRun : "schedules"
    CollectionRun ||--o{ ObservationRecord : "captures"
    ObservationRecord ||--o{ CandidateFact : "extracts"
    CandidateFact ||--o{ ReviewDecision : "adjudicated by"
    ReviewDecision ||--o| CoreHandoff : "triggers idempotent update"
    CoreHandoff }o--|| College : "targets (via Core API)"
```

### 11.5 Institutional Entities (IMPLEMENTED + PROPOSED Extensions)

```mermaid
erDiagram
    Institution ||--o{ AcademicBatch : "owns (IMPLEMENTED)"
    AcademicBatch ||--o{ CampusStudent : "enrolls (IMPLEMENTED)"
    AcademicBatch ||--o{ AttendanceSession : "schedules (IMPLEMENTED)"
    AttendanceSession ||--o{ AttendanceRecord : "contains (IMPLEMENTED)"
    CampusStudent ||--o{ AttendanceRecord : "marked in (IMPLEMENTED)"
    Institution ||--o{ FeeStructure : "defines (PROPOSED)"
    CampusStudent ||--o{ FeePayment : "pays (PROPOSED)"
    FeeStructure ||--o{ FeePayment : "billed under (PROPOSED)"
    FeePayment ||--|| Receipt : "issues 1-to-1 (PROPOSED)"
```

*(Note: `InstitutionDemoLead` is a standalone B2B intake table not linked to `Institution` until converted during onboarding.)*

### 11.6 Shared Identity and Access Entities (PROPOSED)

```mermaid
erDiagram
    AuthUser ||--o{ InstitutionMembership : "belongs to (PROPOSED)"
    Institution ||--o{ InstitutionMembership : "scopes (PROPOSED)"
    Role ||--o{ InstitutionMembership : "grants permissions (PROPOSED)"
    InstitutionMembership }o--o{ AcademicBatch : "assigned batches (PROPOSED)"
    AuthUser ||--o{ EditorialRoleAssignment : "CMS permissions (PROPOSED)"
```

---

## 12. Database Normalization and Design Decisions

Assessment of the verified schema against 1NF, 2NF, and 3NF:

| Aspect | Current State & Normal Form Assessment | Trade-Off / Recommendation |
|---|---|---|
| **Academic Taxonomy (`Stream` -> `Specialization` -> `Course` <- `Degree`)** | **3NF Compliant**: Cleanly eliminates repeated stream/degree text from `College` and `CollegeCourse` (refactored in `colleges/0003`). | Keep normalized; expose via Django REST APIs to retire duplicate `coursesData.js`. |
| **Multi-Valued Fields in `Placement.major_recruiters`** | **1NF Violation**: `major_recruiters` is a comma-separated `TextField`. | Acceptable if only rendered as display tags; if recruiter-based filtering is needed later, extract a `Recruiter` M2M table. |
| **Duplicate Placement Metrics (`CollegeCourse` vs. `Placement`)** | **Denormalization / Update Anomaly Risk**: `average_salary`, `highest_salary`, and `placement_rate`/`placement_percentage` exist on both `CollegeCourse` and `Placement`. | **Recommended**: Designate `Placement` as the year-scoped historical record and either remove duplicates from `CollegeCourse` or treat them explicitly as cached latest-year rollups. |
| **Duplicate Cutoff Fields (`CollegeCourse.cutoff_rank` vs. `ExamCutoff`)** | **Legacy Redundancy**: `CollegeCourse.cutoff_rank` (Char 100) and `entrance_exam_requirements` (Text) overlap with normalized `ExamCutoff`. | Retain temporarily for backward compatibility with importers; migrate readers to `ExamCutoff` and deprecate legacy text field. |
| **Cached `College.rating` vs. `StudentReview.rating_score`** | **Intentional Denormalization**: `College.rating` is stored directly on `College` for fast sorting/filtering without `AVG()` joins. | Acceptable performance trade-off; add a background/signal recomputation rule when `StudentReview` moderation launches. |
| **Duplicate `aicte_id` on `CollegeCourse`** | **3NF Dependency Anomaly**: `CollegeCourse.aicte_id` replicates the institution's `College.aicte_id` (used by `import_excel_data.py`). | Remove or repurpose as programme-specific AICTE approval code if different from institute ID. |
| **Missing `institution_id` on `Campus` Child Tables** | **Normalized via `AcademicBatch`**, which increases join depth for tenant scoping on `AttendanceRecord` / `CampusStudent`. | Controlled denormalization of `institution_id` onto `AttendanceSession` (or mandatory `batch__institution_id` scoping) improves query safety and composite indexing. |

---

## 13. Primary Keys and Identifier Strategy

| Identifier Type | Where Used | Characteristics & Evaluation |
|---|---|---|
| **Auto-Increment `BigAutoField` (`id`)** | All 25 models in `colleges` and `campus` | Compact 8-byte integer PKs ideal for MySQL InnoDB clustered index and B-tree secondary indexes. Should **not** be exposed as sequential guessable IDs in sensitive institutional endpoints (`campus`). |
| **Public URL `SlugField` (`slug`, max 255)** | `College`, `Course`, `Degree`, `Stream`, `Specialization`, `EntranceExam`, `Career`, `Institution` | Auto-generated via `slugify()` + counter loop in `save()`. **Gap**: `slug` is mutable if edited and lacks a `SlugHistory` table for HTTP 301 redirects; `save()` loop has a tiny TOCTOU race under concurrent inserts. |
| **External Natural Key (`aicte_id`)** | `College.aicte_id` (`unique=True, null=True`), `CollegeCourse.aicte_id` | Enables idempotent Excel matching (`import_excel_data.py`), though nullable and limited to AICTE-regulated colleges (excludes medical, arts, law, and coaching). |
| **Business Code (`Institution.code`)** | `Institution.code` (`CharField(40), unique=True`) | Human-readable tenant code (e.g., `MEC-KOC`). |
| **Composite Natural Keys (`unique_together`)** | `Course(degree, specialization)`, `CollegeCourse(college, course)`, `AcademicBatch(institution, name, academic_year)`, `CampusStudent(batch, roll_number)`, `AttendanceSession(batch, date, subject_name, period_label)`, `AttendanceRecord(session, student)` | Strong domain uniqueness enforcement—except where nullable FKs (`Course`, `CollegeCourse`) undermine MySQL composite uniqueness (`NULL != NULL`). |
| **UUIDs / Public Opaque IDs** | **Not currently implemented** | **Proposed** for external-facing institutional/payment/receipt IDs (`Receipt`, `Payment`, preview tokens) and cross-product stable references if internal PKs should not leak. |

---

## 14. Constraints and Data Integrity

### 14.1 Primary Key Constraints
All 25 models use single-column `BigAutoField` primary keys.

### 14.2 Foreign Key Constraints
- **Cascade Deletes (`CASCADE`)**: Used for owned child compositions (`College` -> `CollegeImage`/`CollegeVideo`/`CollegeCourse`/`StudentReview`/`CollegeCorrectionReport`; `Institution` -> `AcademicBatch` -> `CampusStudent`/`AttendanceSession` -> `AttendanceRecord`). *Risk*: Deleting a `College` or `Institution` cascades through all reviews, cutoffs, correction reports, or attendance history!
- **Detach (`SET_NULL`)**: Used on `College.university`, `CollegeCourse.entrance_exam`, and `StudentReview.course_reference`.

### 14.3 Unique Constraints
Verified `unique=True` and `unique_together` constraints are listed in Section 5.
- **Defect**: `CollegeCourse.college` and `CollegeCourse.course` are `null=True`, allowing multiple `(NULL, course)` or `(college, NULL)` rows in MySQL despite `unique_together`. Same applies to `Course(degree, specialization)`.
- **Defect**: `Accreditation` has no `unique_together = ('body_name', 'grade')`, allowing duplicate `"NAAC" / "A++"` rows.

### 14.4 Check Constraints
**Currently NONE implemented in `models.py` or migrations.** Recommended DB-level `models.CheckConstraint` additions:
- `College.rating` between `0.0` and `5.0`
- `CollegeCourse.tuition_fee >= 0`, `hostel_fee >= 0`, `seat_intake >= 0`, `placement_rate` between `0` and `100`
- `ExamCutoff.opening_rank <= closing_rank` (when `opening_rank` is not null)
- `Institution.min_attendance_pct` between `0` and `100`

### 14.5 Nullability & 14.6 Default Values
- `College.status` defaults to `'draft'` (preventing accidental publication of incomplete records).
- `CollegeCourse.tuition_fee` defaults to `0.0` (meaning views like `FeeAtlasAPIView` must filter `tuition_fee__gt=0` because `0.0` conflates "free" with "unknown"—nullable `NULL` is semantically clearer for missing fees).
- `Institution.min_attendance_pct` defaults to `75.00`; `AcademicBatch.academic_year` defaults to `'2026-27'`.

### 14.7 Application Validation & 14.8 Transaction Integrity
- Model `save()` hooks generate unique slugs and optimize images.
- `MarkAttendanceAPIView` validates that all submitted `student_id`s belong to the target `batch` and wraps session + record upserts in `transaction.atomic()`.
- `import_colleges` and `import_excel_data` wrap imports in `@transaction.atomic` / `with transaction.atomic():`.
- `CollegeAdmin.bulk_publish` / `bulk_unpublish` loop without `transaction.atomic()`, risking partial status updates on interruption.

---

## 15. Indexing and Query Optimization

### Existing Indexes Verified in Source
- **Explicit `Meta.indexes`**:
  - `College`: `['name']` (`colleges_co_name_4cf9c9_idx`), `['state']` (`colleges_co_state_06f392_idx`), `['status']` (`colleges_co_status_5fc1f9_idx`).
  - `CollegeCourse`: `['tuition_fee']` (`colleges_co_tuition_2c45d3_idx`).
  - `ExamCutoff`: `['entrance_exam', 'category', 'gender', 'closing_rank']` (`colleges_ex_entranc_e77490_idx`), `['college_course', 'year']` (`colleges_ex_college_554be8_idx`).
- **Implicit Field Indexes (`db_index=True`, `unique=True`, `SlugField`, `ForeignKey`)**: `College` (`aicte_id`, `city`, `district`, `ownership_type`, `rating`, `slug`), `ExamCutoff` (`year`, `category`, `gender`, `quota`, `closing_rank`), `AttendanceSession` (`date`), `AttendanceRecord` (`status`), `CollegeCorrectionReport` (`status`), plus all FK columns.

### Query Pattern Evaluation & Optimization Opportunities

| Target Query / View | Current Implementation | Identified Bottleneck / N+1 Risk | Recommended Optimization |
|---|---|---|---|
| `CollegeListAPIView` (`GET /api/colleges/`) | `College.published.select_related('university').annotate(course_count=..., min_fee=...)` ordered by `-rating` | Single-column `status` and `rating` indexes; `icontains` filters (`%term%`) cannot use B-tree indexes; missing secondary sort `id` | Add composite index `(status, rating DESC, id)` for default paginated listing; route text queries to Meilisearch. |
| `FeeAtlasAPIView` (`GET /api/insights/fee-atlas/`) | Fetches all `CollegeCourse` where `college__status='completed' AND tuition_fee__gt=0` into Python to compute medians | Loads entire offering table into Python memory on every uncached request | Add composite index `(tuition_fee, course_id)` or cache degree/state summaries in Redis; aggregate via SQL where feasible. |
| `CutoffPredictorAPIView` (`GET /api/predictor/`) | Filters `ExamCutoff` on `(category, gender, entrance_exam)` ordered by `-year, closing_rank` | `ExamCutoff` composite index leads with `entrance_exam`, which is optional in `_predict()`; `OR` filter (`slug__iexact \| name__iexact`) can defeat index | Resolve `EntranceExam` first by `slug`/`name` before filtering `exam_id` so `colleges_ex_entranc_e77490_idx` is always usable. |
| `AttendanceSessionSerializer` (`campus/serializers.py`) | Calls `obj.records.filter(status=...).count()` **3 times per session** (`get_present_count`, `get_absent_count`, `get_late_count`) | **Classic N+1 query** (30 extra `COUNT(*)` SQL queries for 10 recent sessions in `CampusOverviewAPIView`) | Annotate `present_count`, `absent_count`, `late_count` using `Count('records', filter=Q(...))` in `CampusOverviewAPIView`. |
| `CampusOverviewAPIView` (`campus/views.py`) | Fetches `AttendanceRecord.objects.filter(session__batch=batch).values('student_id', 'status')` | Scans all historical records for a batch in Python on every view | Aggregate via SQL `VALUES('student_id', 'status').annotate(c=Count('id'))` and add index on `(institution_id, ...)` once tenantized. |

*(Every proposed index must be validated with MySQL `EXPLAIN` / `EXPLAIN ANALYZE` on representative data volume to weigh read gains against write/storage overhead.)*

---

## 16. Database Access Architecture

- **ORM-Centric Access**: Nearly all business queries run through Django ORM (`views.py`, `tasks.py`, `admin.py`, `management/commands/`). No repository abstraction layer is used—nor is one needed inside this modular monolith.
- **Custom Model Managers**: Only `College.published` (`PublishedCollegeManager`) exists today. Adding a tenant-scoping manager on `campus` models is strongly recommended.
- **Raw SQL**: Used **only** in `migrate_legacy_data.py` (`SELECT * FROM colleges`, `courses`, `college_courses`) for one-off legacy migration. No stored procedures or triggers exist.
- **Cross-App Access Today**: Currently `colleges` and `campus` do not import or mutate each other's models—a healthy boundary that must be preserved.

---

## 17. Database Transactions and Concurrency

- **Verified Atomic Blocks**:
  - `MarkAttendanceAPIView`: Wraps `AttendanceSession.objects.update_or_create` and `AttendanceRecord.objects.update_or_create` inside `with transaction.atomic():`.
  - `import_colleges.py` & `import_excel_data.py`: Wrap batch rows inside `transaction.atomic()`.
- **Concurrency & Race Conditions Identified**:
  1. **Slug Generation Race**: `College.save()`, `Course.save()`, `Institution.save()`, etc. check `Model.objects.filter(slug=slug).exists()` before `super().save()`, which can raise `IntegrityError` under concurrent creates.
  2. **Pre-Commit Signal Dispatch (`signals.py`)**: `post_save` dispatches Celery Meilisearch sync tasks before the enclosing DB transaction commits, risking workers reading stale or invisible rows; wrap with `transaction.on_commit(...)`.
  3. **Bulk Admin Status Loop**: `CollegeAdmin.bulk_publish` iterates row-by-row without an outer `transaction.atomic()`.
- **Future Institutional Financial Concurrency (PLANNED/PROPOSED)**:
  - `FeePayment` and `Receipt` creation must use `transaction.atomic()`, `select_for_update()` on student fee balances/receipt counters, and a tenant-scoped unique `idempotency_key` / `external_transaction_ref` so webhook or client retries never issue duplicate receipts.

---

## 18. Data Lifecycle and Retention

| Data Domain | Creation & Updates | Publication / Archival | Deletion & Retention State |
|---|---|---|---|
| **Core Educational Catalog** | Created via Admin/importers as `draft`; updated via Admin/importers. | Flipped to `completed` (`College.published`). No `archived` or `withdrawn` state yet (`04_PATHUP_CORE` proposes 5-state lifecycle). | Hard delete cascades across courses/images/cutoffs/reviews; soft-delete/archival + `SlugRedirect` recommended to preserve SEO links. |
| **Correction Reports** | Created by public users as `pending`; updated to `reviewed`/`resolved`. | Internal queue only. | Retention policy for `reporter_email` not yet defined (`DATA-03`). |
| **Institutional Attendance (`campus`)** | Created/upserted per session via API or Admin; `CampusStudent.is_active` supports soft deactivation. | Active per `academic_year`. | Hard delete cascades; **retention schedule & statutory/university audit retention periods require founder/legal definition (`DATA-03`)**. |
| **CMS & Intelligence (PROPOSED)** | Immutable `ArticleRevision`s & `ObservationRecord`s. | Atomic revision pointer switch (`CMS`). | Old revisions and expired raw captures need separate retention/redaction rules without erasing audit decisions. |

---

## 19. Auditability and Historical Changes

- **Implemented Audit Fields**:
  - Timestamps (`created_at`, `updated_at`) exist only on `Skill`, `Career`, `Job`, `Placement`, `StudentReview` (`colleges`), and `created_at` on `CollegeCorrectionReport`, `Institution`, `AttendanceSession`, `InstitutionDemoLead` (`campus`).
  - `AttendanceSession.marked_by` stores a free-text string (default `'Faculty'`), not a verified `auth_user` foreign key.
  - Django's built-in `django_admin_log` records admin UI actions, but CLI imports, API mutations, and background updates leave **zero** change history.
- **Critical Audit Gaps (Target Design)**:
  - No `created_by` / `updated_by`, old-vs-new field diff logs, or approval records exist for tuition fee edits, accreditation updates, attendance modifications, or future fee payments/receipts.
  - Proposed `AuditEvent` (`09_SECURITY_ARCHITECTURE.md`) should record `actor_id`, `tenant_id`, `action`, `target_model`, `target_id`, `before_summary`, `after_summary`, `reason`, and `timestamp` for all sensitive institutional, financial, correction, and publishing mutations.

---

## 20. Database Migration and Schema Evolution

### Verified Migration History
- **`colleges` (9 migrations)**:
  - `0001_initial` (`2026-03-01`): Initial flat `College`, `Course`, `CollegeCourse`.
  - `0002_college_slug`: Added nullable unique `slug`.
  - `0003_...`: Major normalization introducing `University`, `Facility`, `Accreditation`, `EntranceExam`, `Stream`, `Specialization`, `Degree`, `Skill`, `Career`, `Job`, `Placement`, `StudentReview`, `CollegeImage`; removed flat columns from `College`/`Course`/`CollegeCourse`.
  - `0004_...`: Added `aicte_id` to `College` and `CollegeCourse`.
  - `0005_add_status_field`: Added `College.status` (`draft`/`completed`) + index.
  - `0006_set_existing_colleges_completed`: Data migration promoting existing rows to `completed` (no-op reverse).
  - `0007_college_logo` & `0008_collegevideo`: Added media models.
  - `0009_collegecorrectionreport_examcutoff` (`2026-11-27`, untracked in `Path_Up` Git): Added `CollegeCorrectionReport` and `ExamCutoff` + composite indexes.
- **`campus` (1 migration)**:
  - `0001_initial` (`2026-11-27`, untracked in `Path_Up` Git): Created all 6 `campus` tables.

### Recommended Evolution Standards (Expand-Contract Pattern)

```mermaid
flowchart LR
    M1["1. Expand Schema\n(Add nullable col / new table)"] --> M2["2. Deploy Dual-Write / Backfill\n(Idempotent batched RunPython)"]
    M2 --> M3["3. Verify & Compare\n(Count + spot-check parity)"]
    M3 --> M4["4. Switch Readers\n(Deploy code reading new col)"]
    M4 --> M5["5. Contract Schema\n(Drop old col / tighten NOT NULL)"]
```

- Always commit migrations alongside model changes (reconcile untracked `colleges/0009` and `campus/0001`).
- Never edit already-applied historical migrations; create forward migrations with `SeparateDatabaseAndState` or expand-contract phases for zero-downtime MySQL DDL.
- Take a verified snapshot before running destructive or locking schema changes in production.

---

## 21. Database Security Architecture

- **Sensitive Data Categories**:
  - **Restricted PII**: `CampusStudent` (`full_name`, `email`, `phone`, `roll_number`), `AttendanceRecord` (behavioral attendance history), `InstitutionDemoLead` (`contact_name`, `email`, `phone`), `CollegeCorrectionReport.reporter_email`, future `FeePayment`/`Receipt`/`AuthUser` credentials.
  - **Public Data**: `College.published` catalog, `Course`, `ExamCutoff`, aggregated `FeeAtlas` stats.
- **Verified Gaps in Current Codebase**:
  1. Hardcoded MySQL credentials and Django `SECRET_KEY` fallback in `pathup_backend/settings.py` and `reset_db_script.py`.
  2. `campus/views.py` exposes student rosters, attendance marks, and CSV exports without authentication or tenant membership checks (`_csv_safe` only mitigates CSV formula injection).
  3. MySQL connection TLS (`OPTIONS: {'ssl': ...}`), least-privilege DB user grants, and network firewall rules are **NOT VERIFIED** in repo config.
  4. `settings.py` sets `send_default_pii=True` on Sentry when `SENTRY_DSN` is present.
- *(See `refference_docs/09_SECURITY_ARCHITECTURE.md` for full RBAC, secret rotation, and network isolation controls.)*

---

## 22. Backup and Disaster Recovery

- **Current Status**: **NOT VERIFIED**. No automated `mysqldump`, physical snapshot (Percona XtraBackup), binlog PITR config, media backup script, or restore test evidence exists in the repository.
- **Recovery Classification by Store**:
  - **Must Be Backed Up (Canonical / Non-Rebuildable)**: MySQL `pathup_db` (all `colleges`, `campus`, `auth`, and future `cms`/`intelligence` tables) + `MEDIA_ROOT` uploaded WebP images + environment secrets/configs.
  - **Rebuildable (Do Not Rely on Backups Alone)**: Meilisearch `colleges` index (rebuilt via `manage.py sync_search`), Redis DB 1 caches/SEO/trending (rebuilt via Celery Beat `precompute_seo_aggregates` & `calculate_trending_scores`, noting unpersisted 7-day view counters would reset unless Redis AOF/RDB snapshots are taken).
- **Target Requirements (Pending Owner Definition)**: Define formal RPO (Recovery Point Objective) and RTO (Recovery Time Objective) per product domain, verify encrypted off-host MySQL + media backups, and run isolated restore drills checking foreign-key parity and search index rebuilds (`10_INFRASTRUCTURE_DEPLOYMENT.md`).

---

## 23. Cache and Search Data Relationship

### 23.1 Redis

```mermaid
flowchart LR
    API["Django Views"] -->|"@cache_page (1h / 24h)"| RCache["Redis DB 1: HTTP Caches"]
    API -->|"SETEX 300s + HINCRBY"| RViews["Redis DB 1: view_guard & view_counts"]
    API -->|"ZREVRANGE / GET JSON"| ROut["Redis DB 1: rankings:trending:* & seo:*"]
    Signals["Django post_save / post_delete"] -->|"delete_pattern(*slug*, *colleges*)"| RCache
    Beat["Celery Beat (Every 6h)"] -->|"Read 7d hashes + MySQL"| RViews
    Beat -->|"ZADD / SET JSON"| ROut
```

- **Key Patterns**: `pathup:*` (DRF/Django view cache), `view_guard:{college_id}:{ip}` (300s TTL), `college:views:daily:{YYYY-MM-DD}` (7d rolling hashes cleaned up on day 8), `rankings:trending:global|city:{city}|state:{state}`, `seo:city:{city}|all`, `seo:state:{state}|all`.
- **Disposable vs. Stateful**: HTTP caches and SEO/ranking outputs are 100% rebuildable; `college:views:daily:*` is transient behavioral state lost on Redis flush unless RDB/AOF persistence is enabled.

### 23.2 Meilisearch

```mermaid
flowchart LR
    MySQL[("MySQL (College.published)")] -->|"post_save / post_delete (signals.py)"| Dispatch{"Celery Broker Up?"}
    Dispatch -->|"Yes"| Celery["Celery Task (search_indexing queue)"]
    Dispatch -->|"No (Sync Fallback)"| Direct["Direct Meili Client Push"]
    Celery -->|"add_documents / delete_document"| Meili[("Meilisearch 'colleges' Index")]
    Manual["manage.py sync_search / sync_meilisearch"] -->|"Full Rebuild / Index Swap"| Meili
    SearchAPI["CollegeSearchAPIView"] -->|"1. Search q -> ordered IDs"| Meili
    SearchAPI -->|"2. Hydrate IDs (College.published)"| MySQL
```

- Meilisearch stores flattened documents (`id`, `name`, `city`, `state`, `ownership_type`, `university_name`, `course_names`, `ranking_score`).
- **MySQL Remains Authoritative**: `CollegeSearchAPIView` always hydrates returned IDs from `College.published` in MySQL so draft/deleted colleges cannot render—even if the index lags.

### 23.3 Derived Data Consistency
- Database transactions and Redis/Meilisearch writes are **not atomic** (`transaction.on_commit()` is not yet used).
- `sync_meilisearch.py` currently queries `College.objects` instead of `College.published`, risking index drift (`draft` records indexed).
- Periodic reconciliation comparing `College.published` IDs vs. Meilisearch document IDs is **PROPOSED** (`reconcile_search_index`).

---

## 24. Data Import and Bulk Update Architecture

```mermaid
flowchart LR
    Src["CSV / Excel (.xlsx) / Legacy SQL"] --> Cmd["CLI Importer (import_colleges / import_excel_data)"]
    Cmd --> Parse["Clean strings, regex AICTE ID (1-\\d+), map ownership"]
    Parse --> Tx["transaction.atomic() -> get_or_create / update_or_create"]
    Tx --> DB[("MySQL (colleges_* tables)")]
    DB -->|"Signals fire per row"| Der["Redis invalidation + Meilisearch sync"]
    Prop["PROPOSED: Staging Table + Dry-Run Diff + Human Review"] -.->|"Replaces direct writes"| DB
```

- **`import_colleges.py` (CSV)**: Atomic `DictReader` loop using `get_or_create` on `(name, city, state)`—note bug on line 25–26 assigning `row.get('Location')` to **both** `city` and `state`! Auto-creates `"Unknown Array"`/`"Unknown Spec"`/`"Unknown Degree"` on blank values and silently skips updates on existing records.
- **`import_excel_data.py` (Excel)**: Uses `pandas.ExcelFile` for `'colleges'` and `'courses'` sheets, matching colleges by regex-extracted `aicte_id` (`1-\d+`) or `name` via `update_or_create`, and storing `adress[:100]` in `city`. Can report overall `"Data import completed successfully!"` even when one sheet was missing.
- **`migrate_legacy_data.py`**: One-time migration from legacy raw MySQL tables disconnecting signals during bulk insert; hardcodes `"Nursing"` as default `Stream`.
- **Root `enrich*.cjs` Scripts**: Modify frontend JS files (`careersData.js`, etc.) offline, outside MySQL.
- **Target Improvement**: Introduce an `ImportBatch` + `StagedImportRow` workflow with dry-run validation, duplicate detection, and explicit protection against overwriting human-verified canonical fields.

---

## 25. Cross-Product Data Sharing

```mermaid
flowchart TB
    Core[("PathUp Core Tables\n(College, Course, ExamCutoff, etc.)")]
    Campus[("PathUp Institutional Tables\n(Institution, AcademicBatch, CampusStudent, Attendance*)")]
    CMS[("PathUp CMS (PROPOSED)\n(Article, Revision, Citation)")]
    Intel[("PathUp Intelligence (PROPOSED)\n(Source, Observation, Candidate, Review)")]
    Insights[("PathUp Insights\n(Redis SEO/Aggregates + Proposed Analytics)")]

    Intel -->|"Versioned Whitelisted Handoff API"| Core
    Core -->|"Read-only Catalog Reference"| CMS
    CMS -->|"Approved Revision Pointer"| Insights
    Core -->|"Public Aggregates & Profile Links"| Insights
    Campus -.->|"STRICT ISOLATION (No Student PII Flow)"| Core
```

| Shared Domain | Canonical Owner | Pattern Recommended | Rationale |
|---|---|---|---|
| Public College & Course Catalog | **PathUp Core** | Shared Django ORM read-only service/manager (if co-deployed) or REST API (`13_API_ARCHITECTURE.md`) | Prevents `CMS` or `Intelligence` from bypassing `College.published` rules or overwriting verified fields directly. |
| Editorial Guides & Citations | **PathUp CMS** | Same MySQL instance (`cms` app), exposed via public read projection to `Insights` | Avoids unnecessary extra DB server while isolating editorial drafts/revisions from public reads. |
| Research Evidence & Candidates | **PathUp Intelligence** | Separate `intelligence` app/tables (or isolated DB if `ADR-01` Option B/C chosen) -> versioned Core handoff | Protects canonical catalog from noisy scrapes/LLM extractions and preserves raw provenance. |
| Institutional Student & Attendance PII | **PathUp Institutional** | Strictly tenant-scoped `campus` tables; zero cross-joins with Core/Insights | Required for student privacy and multi-tenant compliance. |

---

## 26. Data Quality and Governance

- **Implemented Mechanisms**: `College.status` (`draft`/`completed`), `CollegeCorrectionReport` intake queue, `AcademicBatch`/`Course`/`CollegeCourse` `unique_together` constraints, Pillow image validation/conversion.
- **Governance Gaps**: No `last_verified_at`, `source_url`, or `applicable_academic_year` columns on `CollegeCourse` or `College`; no automated completeness or staleness checks; `import_colleges.py` pollutes lookup tables with `"Unknown..."` entries; frontend tabs render hardcoded placeholder stats alongside real DB profiles.
- **Target Governance**: Require source URL + observation year for consequential fields (`tuition_fee`, `seat_intake`, `ExamCutoff`), enforce reviewer sign-off on `Intelligence` candidates, and run scheduled data-consistency checks for orphan records and index parity.

---

## 27. Database Performance and Scalability

- **Current Bottlenecks**:
  - No DB connection pooling (`CONN_MAX_AGE` unset, defaulting to `0`—opening a new MySQL TCP connection per request under WSGI).
  - `FeeAtlasAPIView` and `AttendanceSessionSerializer` perform in-Python aggregation / N+1 `COUNT(*)` queries.
  - `CollegeListAPIView` lacks composite `(status, rating, id)` index.
- **Scaling Path (Pragmatic, Not Premature)**:
  1. **Near-Term**: Fix N+1 in `AttendanceSessionSerializer`, enable `CONN_MAX_AGE` (or ProxySQL if scaling workers), add composite indexes verified by `EXPLAIN`, and cache Fee Atlas degree summaries in Redis.
  2. **Medium-Term**: As `AttendanceRecord` grows across institutions and academic years, index `(institution_id, date)` and consider date/academic-year partitioning or archival tables only once row counts justify it.
  3. **Long-Term**: Add a MySQL read replica for heavy reporting/SEO pre-aggregation if write/read contention appears. Do **not** introduce sharding or distributed SQL prematurely.

---

## 28. Testing and Database Quality Assurance

- **Verified Existing Tests**:
  - `colleges/tests.py`: `SmartRankingLogicTests` (3 tests mocking Redis) and `Phase2PlatformAPITests` (4 tests covering compare matrix, Fee Atlas, Cutoff Predictor bands/quotas, correction report creation).
  - `campus/tests.py`: `CampusAttendanceAPITests` (3 tests covering attendance marking + shortage calc, foreign-student batch rejection, CSV export + demo lead).
  - *Gap*: Current CI execution status and pass history are **NOT VERIFIED**; zero migration tests, constraint tests, concurrency tests, or tenant-isolation tests exist.
- **Required DB Test Additions**:
  - Multi-tenant isolation suite (two synthetic institutions verifying zero cross-tenant reads/writes/exports).
  - Migration forward/backward (`makemigrations --check --dry-run`) verification on CI.
  - Transaction rollback & idempotency tests (especially before `FeePayment`/`Receipt` launch).
  - Isolated synthetic backup-restore verification drill.

---

## 29. Current Implementation and Target Design Comparison

| Area | Current Implementation | Target Design | Status | Evidence / Rationale |
|---|---|---|---|---|
| **Database Engine** | MySQL (`pathup_db`, `settings.py`), no `CONN_MAX_AGE` | MySQL 8.0+ with TLS, least-privilege roles, pooled connections | **PARTIALLY IMPLEMENTED** | `settings.py`; prod version & TLS unverified |
| **Database Boundaries** | Single shared MySQL DB (`colleges` + `campus`) | Clear app/schema boundaries; `DATA-01` decides shared vs. isolated DBs | **PARTIALLY IMPLEMENTED** | `settings.py`, `03_SYSTEM_ARCHITECTURE.md` |
| **Educational Schema** | 19 models in `colleges/models.py` + static JS files | Unified MySQL-authoritative Course/Career/Exam + 5-state lifecycle + `SlugHistory` | **PARTIALLY IMPLEMENTED** | `colleges/models.py`, `coursesData.js` |
| **Institutional Schema** | 6 models in `campus/models.py` (attendance + leads) | Multi-tenant RBAC + `FeeStructure`, `FeePayment`, `Receipt`, `Timetable` | **PARTIALLY IMPLEMENTED** | `campus/models.py`, `modulesData.js` |
| **CMS Schema** | Django Admin on `colleges` + static `guides.js` | `Article`, immutable `Revision`, `Citation`, `Publication`, `SlugRedirect` | **PROPOSED** | `guides.js`, `05_PATHUP_CMS.md` |
| **Intelligence Data** | Stateless CSV/Excel CLI scripts & `enrich*.cjs` | `Source`, `Observation`, `CandidateFact`, `ReviewDecision`, `CoreHandoff` | **PROPOSED** | `import_*.py`, `07_PATHUP_INTELLIGENCE.md` |
| **Insights Data** | Live `FeeAtlasAPIView` + Redis SEO blobs | Privacy-minimized editorial discovery aggregates | **PARTIALLY IMPLEMENTED** | `views.py`, `tasks.py`, `06_PATHUP_INSIGHTS.md` |
| **Tenant Isolation** | None (`AnonRateThrottle` only on `/api/campus/*`) | Auth + `InstitutionMembership` + scoped ORM managers | **NOT IMPLEMENTED (CRITICAL)** | `campus/views.py`, `09_SECURITY_ARCHITECTURE.md` |
| **Indexing & Constraints** | Basic FK/single indexes + 2 `ExamCutoff` composites; no `CheckConstraint` | Composite list/cutoff/tenant indexes + `CheckConstraint` + `NOT NULL` fixes | **PARTIALLY IMPLEMENTED** | `colleges/models.py`, `campus/models.py` |
| **Auditability** | Partial timestamps (`created_at`/`updated_at` on 9 models) | Actor-attributed `AuditEvent` for sensitive/financial/editorial changes | **PARTIALLY IMPLEMENTED** | `models.py`, `09_SECURITY_ARCHITECTURE.md` |
| **Backup & Recovery** | No automated backups or restore drills verified | Encrypted automated MySQL + media backups + tested RPO/RTO drills | **NEEDS VERIFICATION** | `10_INFRASTRUCTURE_DEPLOYMENT.md` |
| **Cross-Product Access** | Separate Django apps with no imports between `colleges` and `campus` | Contracted service/API handoffs (`Intelligence -> Core`, `Core -> CMS`) | **PARTIALLY IMPLEMENTED** | `colleges/`, `campus/`, `03_SYSTEM_ARCHITECTURE.md` |

---

## 30. Implementation Status Matrix

| Database Component | Capability | Status | Evidence | Notes |
|---|---|---|---|---|
| **Primary DB (`pathup_db`)** | MySQL Django config & `colleges`/`campus` models | **IMPLEMENTED** | `settings.py`, `colleges/models.py`, `campus/models.py` | Production host/version/migrations **NEEDS VERIFICATION**. |
| **Core Educational Models** | `College`, `University`, `Course` taxonomy, `CollegeCourse`, `ExamCutoff`, `CollegeCorrectionReport` | **IMPLEMENTED** | `colleges/migrations/0001`–`0009` | `0009` is untracked in `Path_Up` Git. |
| **Core Secondary Models** | `Career`, `Skill`, `Job`, `Placement`, `StudentReview` | **PARTIALLY IMPLEMENTED** | `colleges/models.py` | Tables exist in Django/Admin, unused by public API/frontend. |
| **Institutional Attendance** | `Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, `InstitutionDemoLead` | **IMPLEMENTED** | `campus/models.py`, `campus/migrations/0001_initial.py` | `campus/` is untracked in `Path_Up` Git; lacks tenant auth. |
| **Institutional Finance & Auth** | `User`/`Membership`/`Role`, `FeeStructure`, `FeePayment`, `Receipt` | **PLANNED** / **PROPOSED** | `modulesData.js`, `08_DATABASE_DESIGN.md` | Zero DB models implemented. |
| **CMS Revision & Citation Schema** | `Article`, `Revision`, `Citation`, `SlugRedirect` | **PROPOSED** | `refference_docs/05_PATHUP_CMS.md` | Guides currently live in `guides.js`. |
| **Intelligence Provenance Schema** | `Source`, `Observation`, `CandidateFact`, `CoreHandoff` | **PROPOSED** | `refference_docs/07_PATHUP_INTELLIGENCE.md` | Current CLI scripts write directly to Core tables. |
| **Redis Cache, Guards & Rankings** | DB 1 cache, 300s IP guard, 7d view hashes, `ZSET` trending, `seo:*` JSON | **IMPLEMENTED** | `settings.py`, `colleges/views.py`, `colleges/tasks.py` | Live Redis/Celery Beat execution **NEEDS VERIFICATION**. |
| **Meilisearch Index** | `'colleges'` LMDB index + Celery/signal sync + CLI rebuild | **IMPLEMENTED** | `colleges/search_service.py`, `signals.py`, `sync_search.py` | `sync_meilisearch.py` indexes drafts (`College.objects`). |
| **DB Constraints & Transactions** | `unique_together` keys & `transaction.atomic()` in attendance/imports | **PARTIALLY IMPLEMENTED** | `models.py`, `campus/views.py` | Missing `CheckConstraint`s; nullable FKs weaken `unique_together`. |
| **Legacy Flat Schema (`colleges` raw table)** | Pre-Django raw MySQL tables migrated via `migrate_legacy_data.py` | **DEPRECATED** | `migrate_legacy_data.py`, `colleges/0003` | Replaced by normalized Django models. |
| **Backups & Restore Drills** | Automated MySQL + media snapshots & verified restores | **NEEDS VERIFICATION** | `refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md` | No backup scripts or artifacts in repository. |

---

## 31. Database Technical Debt and Limitations

| Category | Description | Evidence | Impact | Severity |
|---|---|---|---|---|
| **Tenant Isolation** | `campus` views lack authentication and tenant membership scoping; `CampusStudent` lacks direct `institution_id`. | `campus/views.py`, `campus/models.py` | Cross-tenant student PII & attendance exposure if used beyond demo. | **Critical** |
| **Git / Migration Drift** | `colleges/0009` and `campus/` are untracked in `Path_Up` Git; root `reset_db_script.py` & `settings.py` embed plaintext credentials. | `git -C Path_Up status`, `settings.py` | Reproducibility risk and credential exposure risk. | **Critical** |
| **Schema Redundancy** | Salary/placement metrics duplicated across `CollegeCourse` & `Placement`; cutoffs duplicated across `CollegeCourse.cutoff_rank` & `ExamCutoff`. | `colleges/models.py` | Conflicting figures and update anomalies. | **High** |
| **Nullability & Integrity** | Nullable FKs on `Course` and `CollegeCourse` bypass `unique_together`; `tuition_fee=0.0` conflates free vs. unknown; zero `CheckConstraint`s. | `colleges/models.py` | Orphan rows, duplicate null pairs, invalid negative/out-of-range metrics. | **High** |
| **Query Performance (N+1)** | `AttendanceSessionSerializer` runs 3 `COUNT(*)` queries per session; `settings.py` sets no `CONN_MAX_AGE`. | `campus/serializers.py`, `settings.py` | Latency spikes under concurrent dashboard or directory load. | **High** |
| **Importer Defects** | `import_colleges.py` maps `Location` to both `city` and `state` and creates `"Unknown..."` rows; `import_excel_data.py` writes `adress[:100]` to `city`. | `colleges/management/commands/` | Corrupts geographic filters and taxonomy lists. | **High** |
| **Search Consistency** | `signals.py` lacks `transaction.on_commit()`; `sync_meilisearch.py` uses `College.objects` instead of `College.published`. | `signals.py`, `sync_meilisearch.py` | Draft colleges leak into Meilisearch index; race conditions on commit. | **Medium** |
| **Audit & Provenance** | `College`, `CollegeCourse`, `ExamCutoff` lack `created_at`, `updated_at`, `last_verified_at`, and `source_url`; zero field-level audit logs. | `colleges/models.py` | Cannot prove data freshness or trace bad edits. | **Medium** |
| **Data Ownership Split** | Courses, Careers, Exams, and Guides live in frontend JS files instead of authoritative MySQL tables. | `next_frontend/src/data/*.js` | Prevents relational joins and editorial workflows. | **Medium** |

---

## 32. Database Evolution Roadmap

*(Sequenced without invented delivery dates.)*

1. **Current Priorities (Integrity, Security & Baseline Hygiene)**
   - Commit `colleges/0009` and `campus/` migrations, remove hardcoded DB passwords/secrets from `settings.py` and `reset_db_script.py` into environment variables, and verify applied MySQL schema + backups.
   - Add `User`/`InstitutionMembership`/`Role` models and enforce server-side tenant isolation across all `campus` views and serializers.
   - Fix N+1 counts in `AttendanceSessionSerializer`, wrap `signals.py` dispatches in `transaction.on_commit()`, fix `sync_meilisearch.py` (`College.published`), and fix `import_colleges.py` location/unknown-label bugs.
2. **Near-Term Improvements (Core Schema Hardening & Unification)**
   - Add `created_at`, `updated_at`, `last_verified_at`, `CheckConstraint`s, composite `(status, rating, id)` / `(institution_id, ...)` indexes, and `SlugHistory` redirects.
   - Expose `Course`, `Career`, `Skill`, `Job`, `EntranceExam`, `Placement`, and `StudentReview` via APIs and migrate `coursesData.js`, `careersData.js`, and `examsData.js` into MySQL.
   - Implement **PathUp CMS** tables (`Article`, immutable `ArticleRevision`, `ClaimCitation`) to migrate `guides.js` (pending `CMS-01`).
3. **Medium-Term Development (Institutional Expansion & Research Provenance)**
   - Implement tenant-scoped `FeeStructure`, `FeePayment` (with idempotency key + `select_for_update()`), and `Receipt` models after tenant isolation and restore drills are certified.
   - Implement **PathUp Intelligence** provenance tables (`ResearchSource`, `ObservationRecord`, `CandidateFact`, `ReviewDecision`, `CoreHandoff`) and retire direct Core-mutating import scripts.
4. **Long-Term Possibilities (Scale & Optimization)**
   - Add MySQL read replicas or partitioned historical tables (`AttendanceRecord`, `FeePayment`) if institutional volume scales significantly.
   - Add optional student user profiles, saved shortlists, and AI-vector/semantic search embeddings only after canonical datasets and privacy policies are established.

---

## 33. Architectural Risks and Open Questions

1. **Physical Database Topology (`DATA-01` — Founder Approval Needed)**: Will `Core`, `CMS`, `Intelligence`, and `Institutional` share one MySQL database (`pathup_db`) with strict logical/role separation, or will `Intelligence` and/or `Institutional` use separate database instances?
2. **Production Schema & Backup Reality**: What MySQL version is running on the Ubuntu VPS, are migrations `0001`–`0009` and `campus/0001` applied, and what automated backup/restore mechanism currently protects `pathup_db` and `MEDIA_ROOT`?
3. **Institutional Retention & Compliance (`DATA-03`)**: What are the required retention periods and deletion/anonymization rules for `CampusStudent` attendance records, `InstitutionDemoLead`, and future financial `Receipt` records?
4. **Course/Career Data Migration (`CORE-02`)**: Confirm migration path from `coursesData.js` / `careersData.js` / `examsData.js` to Django MySQL models without breaking existing frontend fields (e.g., `dayInTheLife`, `skillProgression`).
5. **Cascade Deletion Policy**: Should `College` and `Institution` disallow hard deletes when child `StudentReview`, `ExamCutoff`, or `AttendanceRecord` / `Receipt` rows exist (`PROTECT` / soft-archive instead of `CASCADE`)?
6. **Zero vs. Null Fee Semantics**: Confirm migrating `CollegeCourse.tuition_fee` default from `0.0` to `NULL` so unknown fees are never conflated with zero-tuition government programs.

---

## 34. Database Glossary

| Term | Definition |
|---|---|
| **Entity** | A distinct domain object modeled in the database (e.g., `College`, `Course`, `AcademicBatch`). |
| **Table** | The physical MySQL relation backing a Django model (e.g., `colleges_college`, `campus_attendancerecord`). |
| **Record** | A single row within a table representing one entity instance. |
| **Primary Key (PK)** | Unique row identifier; all PathUp models currently use 64-bit `BigAutoField` (`id`). |
| **Foreign Key (FK)** | Referential column linking a child record to a parent primary key with an enforced `on_delete` rule. |
| **Index** | B-tree data structure accelerating lookups, joins, and sorts at the cost of write/storage overhead. |
| **Constraint** | Database-enforced invariant (`PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL`, `CHECK`). |
| **Transaction** | Atomic unit of work (`transaction.atomic()`) ensuring all-or-nothing persistence across related tables. |
| **Normalization** | Structuring tables (1NF/2NF/3NF) to eliminate duplicate attributes and update anomalies (e.g., `Stream`/`Degree`/`Course`). |
| **Denormalization** | Deliberately storing redundant/pre-aggregated attributes (e.g., `College.rating`) to optimize read latency. |
| **Tenant** | An independent institutional customer (`campus.Institution`) whose operational records must be isolated from other tenants. |
| **Canonical Data** | Authoritative system-of-record data stored in MySQL (`pathup_db`). |
| **Derived Data** | Rebuildable projections or caches derived from canonical data (Redis caches, `rankings:trending:*`, Meilisearch index). |
| **Data Provenance** | Traceable metadata recording source URL, observation date, extractor version, and human verifier for a fact. |
| **Migration** | Versioned Django schema/data script (`migrations/0001_*.py`) evolving database structure over time. |
| **Referential Integrity** | Guarantee that every foreign key points to a valid existing parent record. |

---

## 35. References

- **Ecosystem & Subsystem Docs**: [01_PRODUCT_OVERVIEW.md](01_PRODUCT_OVERVIEW.md), [04_PATHUP_CORE_ARCHITECTURE.md](04_PATHUP_CORE_ARCHITECTURE.md), [02_EXISTING_SYSTEM_AUDIT.md](../refference_docs/02_EXISTING_SYSTEM_AUDIT.md), [03_SYSTEM_ARCHITECTURE.md](../refference_docs/03_SYSTEM_ARCHITECTURE.md), [05_PATHUP_CMS.md](../refference_docs/05_PATHUP_CMS.md), [06_PATHUP_INSIGHTS.md](../refference_docs/06_PATHUP_INSIGHTS.md), [07_PATHUP_INTELLIGENCE.md](../refference_docs/07_PATHUP_INTELLIGENCE.md), [08_DATABASE_DESIGN.md](../refference_docs/08_DATABASE_DESIGN.md), [09_SECURITY_ARCHITECTURE.md](../refference_docs/09_SECURITY_ARCHITECTURE.md), [10_INFRASTRUCTURE_DEPLOYMENT.md](../refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md), [13_API_ARCHITECTURE.md](../refference_docs/13_API_ARCHITECTURE.md), [14_QA_TESTING.md](../refference_docs/14_QA_TESTING.md).
- **Models & Migrations**: `Path_Up/pathup_backend/colleges/models.py`, `Path_Up/pathup_backend/colleges/migrations/0001_initial.py` through `0009_collegecorrectionreport_examcutoff.py`, `Path_Up/pathup_backend/campus/models.py`, `Path_Up/pathup_backend/campus/migrations/0001_initial.py`.
- **Configuration & Services**: `Path_Up/pathup_backend/pathup_backend/settings.py`, `celery.py`, `colleges/apps.py`, `campus/apps.py`, `colleges/views.py`, `colleges/serializers.py`, `colleges/seo_views.py`, `colleges/search_service.py`, `colleges/signals.py`, `colleges/tasks.py`, `campus/views.py`, `campus/serializers.py`.
- **Importers, Scripts & Tests**: `colleges/management/commands/import_colleges.py`, `import_excel_data.py`, `sync_meilisearch.py`, `sync_search.py`, `Path_Up/pathup_backend/migrate_legacy_data.py`, `reset_db_script.py`, `test_phase4.py`, `colleges/tests.py`, `campus/tests.py`, root `enrich*.cjs`, `next_frontend/src/data/*.js`, `next_frontend/src/lib/data/guides.js`.
