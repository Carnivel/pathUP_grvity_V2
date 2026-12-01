# 03 — PathUp Master System Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Architecture Executive Summary](#2-architecture-executive-summary)
- [3. Architecture Goals and Constraints](#3-architecture-goals-and-constraints)
- [4. PathUp Ecosystem Architecture](#4-pathup-ecosystem-architecture)
- [5. High-Level System Architecture](#5-high-level-system-architecture)
- [6. Application and Service Boundaries](#6-application-and-service-boundaries)
- [7. Product Interaction Architecture](#7-product-interaction-architecture)
- [8. Data Architecture Overview](#8-data-architecture-overview)
- [9. API and Communication Architecture](#9-api-and-communication-architecture)
- [10. Identity and Access Architecture](#10-identity-and-access-architecture)
- [11. Background Processing Architecture](#11-background-processing-architecture)
- [12. Search and Discovery Architecture](#12-search-and-discovery-architecture)
- [13. Media and File Architecture](#13-media-and-file-architecture)
- [14. Security Architecture Overview](#14-security-architecture-overview)
- [15. Infrastructure and Deployment Architecture](#15-infrastructure-and-deployment-architecture)
- [16. Reliability and Failure Management](#16-reliability-and-failure-management)
- [17. Scalability and Performance Architecture](#17-scalability-and-performance-architecture)
- [18. Environment and Configuration Architecture](#18-environment-and-configuration-architecture)
- [19. Architecture Decision Records](#19-architecture-decision-records)
- [20. Architecture Evolution and Migration Strategy](#20-architecture-evolution-and-migration-strategy)
- [21. Architectural Risks and Open Questions](#21-architectural-risks-and-open-questions)
- [22. Architecture Glossary](#22-architecture-glossary)
- [23. References](#23-references)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp Master System Architecture |
| **Document ID** | `PATHUP-DOC-03` |
| **Version** | `2.0` (Grounded in verified codebase and baseline audit) |
| **Date** | `2026-11-30` |
| **Status** | Baseline Draft — Pending Founder & Architecture Owner Sign-Off |
| **Scope** | Complete PathUp ecosystem (`PathUp Core`, `PathUp CMS`, `PathUp Insights`, `PathUp Intelligence`, and `PathUp Institutional`), encompassing presentation, application, data, asynchronous processing, search, security, and deployment boundaries. |
| **Intended Audience** | Principal & Systems Architects, Backend/Frontend Engineers, Security & Platform Owners, Product Owners, AI Coding Agents |
| **Related Documents** | `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `Path_Up/backend_architecture.md`, and subsystem volumes `04`–`14` (archived in `refference_docs/`). |

### Status Classification Legend

| Status | Meaning |
|---|---|
| **IMPLEMENTED** | Verified in the current codebase (`next_frontend/` or `Path_Up/pathup_backend/`). |
| **PARTIALLY IMPLEMENTED** | Some functionality exists in source, but the complete design or boundary is not implemented. |
| **PLANNED** | Approved in roadmap or UI navigation, but not yet implemented in backend/runtime. |
| **PROPOSED** | Suggested architectural direction awaiting founder/architecture owner approval. |
| **DEPRECATED** | No longer intended for use (e.g., deleted root `pathup_backend/` referenced by `run website.bat`). |
| **NEEDS VERIFICATION** | Insufficient evidence in accessible source to establish live/runtime status. |

Architecture Decision Records (Section 19) additionally use **ACCEPTED**, **PROPOSED**, **REJECTED**, and **SUPERSEDED**.

---

## 2. Architecture Executive Summary

This document defines the master technical architecture for **PathUp**, a two-sided Indian education technology ecosystem combining public student discovery (`PathUp Core` & `PathUp Insights`) with B2B institutional operations (`PathUp Institutional`, coded as `PathUp Campus` / `PathUp Acadamix`), supported by internal content (`PathUp CMS`) and data pipelines (`PathUp Intelligence`).

### Current Architectural Maturity (**PARTIALLY IMPLEMENTED**)

At source level, PathUp operates as a **headless modular monolith** paired with a **hybrid Next.js presentation tier**:
- **Frontend (`next_frontend/`)**: A Next.js `16.1.6` / React `19.2.3` App Router application that serves both the student discovery portal and the institutional `Acadamix` shell (`AppProviders.jsx` switches layout by pathname for `/solutions` and `/campus`). Several discovery pages (`/courses`, `/exams`, `/careers`, `/scholarships`, `/guides`) currently read static JavaScript files (`src/data/*.js`, `src/lib/data/guides.js`) rather than backend APIs.
- **Backend (`Path_Up/pathup_backend/`)**: A single Django `6.0.2` / Django REST Framework project (`pathup_backend`) containing two Django apps: `colleges` (Core catalog, Fee Atlas, Cutoff Predictor, SEO pre-aggregation, search sync, admin) and `campus` (Institutional batches, attendance, CSV export, demo leads).
- **Data & Async Tier**: MySQL serves as the canonical relational store (`pathup_db`), Redis serves three logical roles (cache on DB `/1`, Celery broker on DB `/0`, Celery result backend on DB `/2`, plus sorted sets and daily view hashes), Meilisearch provides typo-tolerant search over a denormalized projection, and Celery + Celery Beat execute async search indexing, 6-hourly trending calculations, and 6-hourly SEO pre-aggregations.

### Target Architectural Direction (**PROPOSED**)

Without introducing unnecessary microservices or orchestration overhead today, the target architecture focuses on:
1. **Strict Security & Tenant Boundaries**: Enforcing authentication, RBAC, and server-side institution-scoped queries on all `/api/campus/*` endpoints before real student records enter the system, and removing hardcoded secrets/permissive CORS from `settings.py`.
2. **Authoritative Data Ownership**: Unifying static frontend datasets (`coursesData.js`, `guides.js`, `careersData.js`, `examsData.js`) with authoritative backend models, while preserving MySQL as the canonical source of truth and Redis/Meilisearch as rebuildable derivatives.
3. **Controlled Modular Evolution**: Keeping Core, CMS, and Institutional inside a cleanly bounded Django modular monolith (`ADR-01`) with explicit module interfaces, while evaluating an isolated boundary for `PathUp Intelligence` (data collection/LLM extraction) only when workload or security isolation justifies it.

---

## 3. Architecture Goals and Constraints

### 3.1 Architectural Goals

1. **Clear Product vs. Deployment Boundaries**: Separate logical product ownership (`Core`, `CMS`, `Insights`, `Intelligence`, `Institutional`) without prematurely splitting into distributed microservices.
2. **Zero-Friction Public Discovery**: Keep student discovery, comparison, Fee Atlas, Cutoff Predictor, and calculators fast, SEO-indexable, and ungated.
3. **Strict Institutional Data Isolation**: Ensure identifiable student attendance, batch, and future fee/receipt records in `PathUp Institutional` cannot leak across tenants or into public discovery surfaces.
4. **Rebuildable Derived Stores**: Maintain MySQL as the authoritative relational record while ensuring Redis caches, leaderboards, and Meilisearch indexes can be rebuilt cleanly from SQL.
5. **Failure Isolation & Graceful Degradation**: Prevent background indexing, analytics counting, or Meilisearch outages from crashing core page loads or silently masquerading as empty/fake production data.
6. **Incremental Evolution**: Support regional-to-national scale and new B2B modules (fees, timetables, notifications) through modular expansion and schema-safe migrations.

### 3.2 Non-Functional Requirements

> [!NOTE]
> Numerical Service-Level Objectives (SLOs), RTO/RPO targets, and concurrency benchmarks are **NOT VERIFIED** in the codebase and require founder/engineering definition.

| Attribute | Architectural Requirement & Current Baseline |
|---|---|
| **Performance** | Public catalog reads must avoid N+1 queries (`CollegeListAPIView` uses SQL `Count`/`Min` annotations) and leverage Redis response caching (`@cache_page` 1h–24h) and precomputed SEO blobs. *Target p95 latencies: Requiring definition.* |
| **Availability** | Public Core discovery should remain available even if Celery workers or trending jobs lag. Health endpoint (`/api/health/`) checks MySQL, Redis, Meilisearch, and Celery (`200` vs `503`). *Target uptime SLA: Requiring definition.* |
| **Scalability** | Read-heavy student discovery scales via Redis caching, Next.js ISR/SSR, and stateless Gunicorn/Next.js processes. Write-heavy view tracking uses Redis `HINCRBY` rather than synchronous SQL updates. |
| **Security** | **Critical Gap**: `campus` endpoints currently lack authentication and tenant isolation; `settings.py` has hardcoded `SECRET_KEY`, DB credentials, and `CORS_ALLOW_ALL_ORIGINS = True`. Target requires least-privilege RBAC, fail-closed env config, and PII-redacted telemetry. |
| **Maintainability** | Enforced via modular Django apps (`colleges`, `campus`), shared Next.js `AppProviders` and `fetchAPI` adapter, and explicit data-ownership rules. Requires unifying parent (`next_frontend/`) and nested (`Path_Up/`) Git repositories. |
| **Reliability** | Atomic transactions (`transaction.atomic()`) for attendance marking; Celery `acks_late=True` and exponential backoff retries for Meilisearch bulk sync. *Backup/restore drills: Requiring definition and verification.* |
| **Observability** | Conditional Sentry SDK (`DjangoIntegration`, `CeleryIntegration`), structured JSON logging for `celery.task`, and `/api/health/`. Target requires correlation IDs, queue-lag metrics, and PII scrubbing (`send_default_pii=False` or filtered). |
| **Data Consistency** | Strong ACID consistency in MySQL for canonical records; eventual consistency (via signals/Celery and 6h Beat schedules) for Meilisearch, trending leaderboards, and SEO aggregates. |
| **Extensibility** | New B2B ERP modules and public entities (`Course`, `Career`, `Scholarship`) should plug into existing Django domains and SEO pre-aggregation without breaking URL compatibility. |

### 3.3 Architectural Constraints

#### Verified Constraints (Observed in Codebase)
- **Existing Stack**: Next.js `16.1.6` (React `19.2.3`), Tailwind CSS v4, Django `6.0.2` + DRF, MySQL (`django.db.backends.mysql`), Redis (`django_redis` + Celery broker/backend), Meilisearch, Pillow (WebP conversion), Jazzmin Admin.
- **Repository Split**: Parent repo (`HEAD 3ed1869`) holds `next_frontend/` and root scripts, while `Path_Up/` is a nested Git checkout (`HEAD 10d09e7`) holding `pathup_backend/`. Root `run website.bat` still references a deleted root `pathup_backend/` directory (**DEPRECATED**).
- **Windows Dev vs. Linux Prod Split**: Local scripts use Windows `.bat` + Memurai/Redis + `meilisearch.exe` + `ngrok` (`run website.bat`), whereas `README.md` and `settings.py` target an Ubuntu VPS (`api.pathup.in`, `pathup.in`).
- **Missing Automated Verification**: No Next.js test suite exists; `colleges/tests.py` and `campus/tests.py` execution status in CI is **NEEDS VERIFICATION**.

#### Assumed Constraints (Requiring Confirmation)
- **Team Capacity & Budget**: Small engineering team operating on a single/modest VPS or managed PaaS budget—justifying a modular monolith over distributed microservices or Kubernetes.
- **Data Freshness Burden**: Manual CSV/Excel imports and editorial updates constrain how rapidly 10,000+ college profiles can be verified.

---

## 4. PathUp Ecosystem Architecture

PathUp is organized into five logical product areas. **Product boundaries (domain ownership) and deployment boundaries (runtime processes) are intentionally decoupled.**

```mermaid
flowchart TB
    subgraph PublicUsers["Public Users (Unauthenticated)"]
        Student["Students & Applicants"]
        Parent["Parents & Guardians"]
    end

    subgraph B2BUsers["Institutional Users (Tenant Auth PROPOSED)"]
        InstAdmin["Institution Admins"]
        Faculty["Teachers & Staff"]
    end

    subgraph InternalUsers["Internal PathUp Operators"]
        Editors["Editors & Reviewers"]
        DataOps["Data Researchers & Admins"]
    end

    subgraph Ecosystem["PathUp Ecosystem"]
        Core["PathUp Core\n(Discovery, Search, Compare,\nFee Atlas, Predictor, Tools)\n[IMPLEMENTED / PARTIAL]"]
        Insights["PathUp Insights\n(Static /guides & SEO Aggregates IMPLEMENTED;\nEditorial Hub & Click Analytics PROPOSED)"]
        CMS["PathUp CMS\n(Django/Jazzmin Admin IMPLEMENTED;\nEditorial Revisions & Citations PROPOSED)"]
        Intel["PathUp Intelligence\n(Importers, enrich*.cjs, Celery Scoring IMPLEMENTED;\nProvenance & AI Extraction PROPOSED)"]
        Inst["PathUp Institutional\n(Campus / Acadamix: Attendance, Batches, CSV, Leads\nIMPLEMENTED; Auth, Fees, Timetables PLANNED)"]
    end

    Student --> Core
    Student --> Insights
    Parent --> Core
    Insights -.->|"Onward discovery (PROPOSED tracking)"| Core

    Editors -->|"Curate catalog (IMPLEMENTED)"| CMS
    Editors -.->|"Author/Approve guides (PROPOSED)"| CMS
    CMS -->|"Publish colleges (IMPLEMENTED)"| Core
    CMS -.->|"Publish articles (PROPOSED)"| Insights

    DataOps -->|"CSV/Excel & enrich scripts"| Intel
    Intel -->|"Populate MySQL & Meilisearch"| Core
    Intel -.->|"Versioned handoff (PROPOSED)"| Core

    InstAdmin --> Inst
    Faculty --> Inst
    Inst -.->|"Verified profile sync (PROPOSED)"| Core
```

### 4.1 PathUp Core
- **Purpose**: Public, student-facing college discovery, comparison, affordability analysis, rank prediction, and academic utilities.
- **Architectural Responsibility**: Authoritative owner of public institution catalog visibility (`PublishedCollegeManager`: `status='completed'`), comparison, Fee Atlas, Cutoff Predictor, and public correction intake.
- **Major Capabilities**: Directory & 10-tab profiles (`/colleges`, `/colleges/[slug]`), Meilisearch instant search (`/api/colleges/search/`), Redis trending (`/api/colleges/trending/`), 5-college Compare (`/compare`), Fee Atlas (`/fee-atlas`), Cutoff Predictor (`/predictor`), 5 client-side calculators (`/tools`), static Courses/Exams/Careers/Scholarships pages, and correction reports.
- **Owned Data**: `College`, `University`, `Course`, `Degree`, `Specialization`, `Stream`, `CollegeCourse`, `Facility`, `Accreditation`, `EntranceExam`, `ExamCutoff`, `Placement`, `StudentReview`, `CollegeImage`, `CollegeVideo`, `CollegeCorrectionReport`. *(Note: `Career`, `Skill`, `Job` exist in `colleges/models.py` but lack mounted APIs; frontend reads `src/data/*.js`.)*
- **Dependencies**: MySQL, Redis, Meilisearch, Celery (`colleges.tasks`), `PathUp CMS` (publishing), `PathUp Intelligence` (data intake).
- **External Interfaces**: Public REST APIs (`/api/colleges/*`, `/api/insights/fee-atlas/`, `/api/predictor/`) and Next.js App Router pages.
- **Current Status**: **IMPLEMENTED** (Colleges, Search, Compare, Fee Atlas, Predictor, Tools) / **PARTIALLY IMPLEMENTED** (Courses/Careers/Exams static; `/admissions` placeholder; `/ambassador` UI-only).
- **Target Direction**: Unify static JS catalogs with Django APIs; replace binary `draft`/`completed` with 5-state lifecycle (`Draft` -> `Review` -> `Approved` -> `Published` -> `Withdrawn`); eliminate silent mock fallbacks in production error paths.

### 4.2 PathUp CMS
- **Purpose**: Internal authoring, curation, fact verification, and publishing system for catalog records and editorial content.
- **Architectural Responsibility**: Govern content lifecycle states, media optimization, review sign-offs, and publication triggers without exposing unpublished drafts to Core/Insights.
- **Major Capabilities**: Currently Django Admin + Jazzmin (`PathUpAdminSite`) with inline editing, WebP image optimization (`image_utils.py`), bulk publish/unpublish, and correction-report review. Proposed: block editor, immutable revisions, author/reviewer/publisher separation, signed preview tokens, scheduled publishing, and rollback.
- **Owned Data**: Currently operates directly on `colleges` models; editorial articles live in `next_frontend/src/lib/data/guides.js`. Proposed: versioned article/revision/citation models.
- **Dependencies**: `PathUp Core` (stable college/course IDs), `PathUp Insights` (publication target), `PathUp Intelligence` (fact evidence).
- **External Interfaces**: `/admin/` (Django Admin); future internal editorial API/UI.
- **Current Status**: **IMPLEMENTED** (Django/Jazzmin catalog admin) / **PROPOSED** (Dedicated editorial CMS; platform choice `CMS-01` Wagtail vs. custom Django remains open).
- **Target Direction**: Introduce role-separated editorial workflow and migrate `guides.js` into database-backed revisions.

### 4.3 PathUp Insights
- **Purpose**: Attract students via structured educational guides and regional/budget analytics, converting organic search traffic into Core discovery.
- **Architectural Responsibility**: Deliver verified editorial guides, programmatic city/state/course SEO metadata, Schema.org JSON-LD, and fee affordability summaries.
- **Major Capabilities**: Public `/guides` and `/guides/[slug]` (reading from `guides.js`), `/api/insights/fee-atlas/`, programmatic SEO endpoints (`/api/seo/*`, `/api/sitemap/*`, `/api/robots/`), and Next.js `sitemap.js` / `robots.js`.
- **Owned Data**: Currently `guides.js` (frontend) and Redis `seo:city:*` / `seo:state:*` projections; proposed onward discovery analytics.
- **Dependencies**: `PathUp CMS` (article content), `PathUp Core` (college/fee data for SEO aggregates and Fee Atlas).
- **External Interfaces**: `/guides/*`, `/api/seo/*`, `/api/insights/fee-atlas/`.
- **Current Status**: **PARTIALLY IMPLEMENTED** (Static guides, Fee Atlas API, Redis SEO aggregates implemented; structured editorial hub, citation badges, and click analytics **PROPOSED**).
- **Target Direction**: Resolve naming conflict between editorial "Insights" and `/api/insights/fee-atlas/` (`INS-01`), unify Django and Next.js sitemaps, and back guides with CMS revisions.

### 4.4 PathUp Intelligence
- **Purpose**: Educational data collection, normalization, enrichment, verification, and behavioral/AI-assisted processing.
- **Architectural Responsibility**: Transform raw external data and user engagement signals into clean, structured datasets and rankings without corrupting live Core records.
- **Major Capabilities**: CLI bulk importers (`import_colleges.py`, `import_excel_data.py`), Node.js enrichment scripts (`enrich*.cjs`), zero-downtime Meilisearch index swap (`sync_meilisearch.py`), and Celery Beat tasks (`calculate_trending_scores`, `precompute_seo_aggregates`). Proposed: source registry, web/PDF extraction, entity matching, human conflict-review UI, and LLM-assisted candidate extraction.
- **Owned Data**: Currently ephemeral Redis view hashes (`college:views:daily:*`), sorted sets (`rankings:trending:*`), and root CSV/JS enrichment inputs. Proposed: provenance/observation store.
- **Dependencies**: `PathUp Core` (target catalog), Redis, MySQL, Meilisearch.
- **External Interfaces**: Internal CLI commands and Celery tasks today; proposed versioned handoff API to Core.
- **Current Status**: **PARTIALLY IMPLEMENTED** (Importers, `enrich*.cjs`, Meilisearch sync, Celery scoring **IMPLEMENTED**; automated extraction, provenance store, and AI features **PROPOSED**).
- **Target Direction**: Gate automated/AI-extracted facts behind human conflict review and versioned, idempotent Core handoffs (`ADR-01`).

### 4.5 PathUp Institutional (`PathUp Campus` / `PathUp Acadamix`)
- **Purpose**: B2B SaaS operational software for Indian colleges, schools, coaching institutes, and polytechnics.
- **Architectural Responsibility**: Manage tenant-scoped academic operations—batches, student rosters, period-wise attendance, 75% eligibility tracking, CSV registers, and future fees/timetables/alerts—strictly isolated from public Core data.
- **Major Capabilities**: `/solutions` landing & demo lead capture (`POST /api/campus/leads/`), `/campus` attendance portal (`/api/campus/overview/`, `/api/campus/attendance/mark/`, `/api/campus/attendance/export/`). Marketed on `/solutions` (`modulesData.js`) but unbuilt in backend: Timetables, Fee & Receipt Tracking, Shortage Notifications, Parent Portal, Biometric/RFID, Placement Cell.
- **Owned Data**: `Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, `InstitutionDemoLead` (`campus/models.py`).
- **Dependencies**: Shares Next.js shell (`AcadamixLayout`), Django runtime, and MySQL instance; logically isolated from `colleges` and Meilisearch.
- **External Interfaces**: `/solutions`, `/campus`, `/api/campus/*`.
- **Current Status**: **PARTIALLY IMPLEMENTED** (Attendance MVP & demo leads **IMPLEMENTED** as unauthenticated sandbox; tenant auth/RBAC and additional ERP modules **PLANNED** / **PROPOSED**).
- **Target Direction**: Enforce authenticated multi-tenant RBAC before onboarding real institutions; add fee/receipt tracking (with idempotent transaction keys) and notification pipelines.

---

## 5. High-Level System Architecture

PathUp follows a **7-layer conceptual architecture** across its Next.js frontend and Django backend.

| Layer | Responsibility | Current Implementation | Target Enhancements (**PROPOSED**) |
|---|---|---|---|
| **1. Presentation Layer** | Rendering UI, SSR/ISR, client state, routing, SEO metadata. | Next.js `16.1.6` App Router; `AppProviders.jsx` switches between student shell (`Navbar`/`Footer`) and institutional shell (`AcadamixLayout`). | Remove static-data divergence; replace silent mock fallbacks with explicit degraded-state UI; enforce auth guards on `/campus`. |
| **2. Application Layer** | HTTP routing, request parsing, throttling, serialization, caching, auth. | Django `urls.py`, DRF `APIView`/`GenericAPIView`, `LimitOffsetPagination`, `@cache_page`, `AnonRateThrottle`/`UserRateThrottle`. | Add API versioning (`/api/v1/`), uniform error envelope, OpenAPI schema, and mandatory RBAC/tenant permissions on `/api/campus/*`. |
| **3. Domain & Business Logic Layer** | Core rules: `PublishedCollegeManager`, Fee Atlas aggregation, Cutoff banding, 75% attendance calculation, trending decay math. | Split across `colleges/views.py`, `colleges/models.py`, `colleges/tasks.py`, and `campus/views.py`. | Extract complex domain logic (predictor, fee atlas, attendance summary) from views into dedicated service modules for testability. |
| **4. Integration Layer** | Connecting to search, external APIs, and async workers. | `colleges/search_service.py` (Meilisearch client), `colleges/signals.py` (Celery dispatch + sync fallback), `next_frontend/src/lib/api.js`. | Dispatch Celery tasks via `transaction.on_commit()`, add circuit-breaker/timeout budgets, and isolate future LLM/scraper connectors. |
| **5. Data Layer** | Persistent relational storage, in-memory cache/rankings, search projections, media files. | MySQL (`pathup_db`), Redis (DB `0` broker, `1` cache, `2` results), Meilisearch (`colleges` index), local `MEDIA_ROOT`. | Add read replicas if needed at scale, external object storage (S3-compatible) for media, and provenance tables for Intelligence. |
| **6. Infrastructure Layer** | Process hosting, reverse proxy, DNS/TLS, task workers, scheduling. | Local `.bat` + `ngrok` in dev; Ubuntu VPS + Gunicorn + Celery Worker/Beat + WhiteNoise documented for prod (**NEEDS VERIFICATION**). | Unified Docker/systemd manifests, Nginx reverse proxy, Cloudflare CDN, automated encrypted MySQL/media backups, and restore drills. |
| **7. Cross-Cutting Security & Observability** | Auth, CORS/CSRF, throttling, logging, error tracking, health checks. | Conditional Sentry SDK, JSON logger (`celery.task`), `/api/health/`, security headers in `next.config.mjs`. | Externalize all secrets to env, restrict CORS origins, scrub PII from Sentry, add request correlation IDs and queue-depth alerts. |

### Current vs. Target System Architecture

```mermaid
flowchart TB
    subgraph Clients["1. Presentation & Clients"]
        Browser["Student / Parent / Admin Browser"]
        NextJS["Next.js 16 App Router\n(SSR/ISR + Client Components + Static JS Data)"]
    end

    subgraph AppTier["2-4. Django Modular Monolith (pathup_backend)"]
        DRF["DRF API Layer\n(colleges + campus endpoints)"]
        Admin["Django + Jazzmin Admin\n(/admin/)"]
        Signals["Django Signals\n(post_save / post_delete)"]
        CeleryW["Celery Worker\n(queue: search_indexing)"]
        CeleryB["Celery Beat\n(6h Trending & SEO)"]
    end

    subgraph DataTier["5. Data & Search Tier"]
        MySQL[("MySQL (pathup_db)\nCanonical Entities")]
        Redis[("Redis\nDB0: Broker | DB1: Cache & Views | DB2: Results")]
        Meili[("Meilisearch\nRebuildable College Index")]
        Media["Local Disk (MEDIA_ROOT)\nWebP Logos & Gallery"]
    end

    subgraph Obs["7. Cross-Cutting"]
        Sentry["Sentry SDK (Conditional)"]
    end

    Browser --> NextJS
    Browser --> Admin
    NextJS -->|"REST JSON (NEXT_PUBLIC_API_URL)"| DRF
    DRF --> MySQL
    DRF --> Redis
    DRF --> Meili
    Admin --> MySQL
    Admin --> Media
    MySQL -.->|"Signals"| Signals
    Signals -->|"Async Task (or sync fallback)"| CeleryW
    CeleryB -->|"Cron Schedule"| CeleryW
    CeleryW --> MySQL
    CeleryW --> Redis
    CeleryW --> Meili
    DRF -.-> Sentry
    CeleryW -.-> Sentry
```

**Material Differences in Target Architecture (PROPOSED)**:
1. **Tenant Auth & RBAC Gate**: An authentication & institutional-membership layer sits in front of `/api/campus/*` and future student/editorial routes.
2. **CMS & Unified Catalog**: Static `src/data/*.js` and `guides.js` migrate behind Django APIs (`colleges` / `cms` module).
3. **Intelligence Isolation (`ADR-01`)**: Heavy web/PDF scraping and LLM extraction run in an isolated worker/service boundary submitting reviewed diffs to Core rather than writing directly to `pathup_db`.
4. **Object Storage + CDN**: `MEDIA_ROOT` moves from local VPS disk to S3-compatible object storage behind CDN.

---

## 6. Application and Service Boundaries

PathUp currently uses a **Modular Monolith** inside `Path_Up/pathup_backend/` paired with a single Next.js frontend (`next_frontend/`).

### Current Applications & Modules

| Application / Component | Responsibility | Internal Modules | Public Interfaces | Owned Data | Dependencies |
|---|---|---|---|---|---|
| **`next_frontend` (Next.js)** | Public discovery UI, calculators, static guides/courses, institutional `Acadamix` UI. | `app/`, `components/`, `context/` (`CompareContext`, `SearchContext`), `lib/` (`api.js`, `courseApi.js`, `guides.js`), `data/*.js`, `pathup_Acadamix/`. | HTTP pages (`/`, `/colleges`, `/fee-atlas`, `/predictor`, `/tools`, `/guides`, `/solutions`, `/campus`, etc.), `sitemap.js`, `robots.js`. | Browser `localStorage` (compare basket), static JS catalogs (temporary). | `pathup_backend` REST APIs. |
| **`colleges` (Django App)** | Core college catalog, search, comparison, Fee Atlas, Cutoff Predictor, SEO pre-aggregation, admin curation. | `models.py`, `views.py`, `seo_views.py`, `seo_schema.py`, `serializers.py`, `search_service.py`, `signals.py`, `tasks.py`, `image_utils.py`, `admin.py`, `management/commands/`. | `/api/colleges/*`, `/api/seo/*`, `/api/insights/fee-atlas/`, `/api/predictor/`, `/api/health/`, `/api/sitemap/*`, `/api/robots/`. | All `colleges.*` MySQL tables, Redis `seo:*`, `rankings:trending:*`, `college:views:*`, Meilisearch `colleges` index, `media/colleges/`. | MySQL, Redis, Meilisearch, Celery. |
| **`campus` (Django App)** | Institutional batch, student roster, attendance marking, CSV export, demo lead intake. | `models.py`, `views.py`, `serializers.py`, `urls.py`, `admin.py`. | `/api/campus/overview/`, `/api/campus/attendance/mark/`, `/api/campus/attendance/export/`, `/api/campus/leads/`. | `Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, `InstitutionDemoLead`. | MySQL. *(Isolated from Redis/Meilisearch.)* |
| **`pathup_backend` (Project Core)** | Settings, root URL routing, Celery app, Jazzmin admin site customization. | `settings.py`, `urls.py`, `celery.py`, `admin_site.py`, `wsgi.py`, `asgi.py`, `apps.py`. | `/admin/`, `/api-auth/`. | Django `auth_*`, `django_session` tables. | MySQL, Redis, Sentry. |

### Modular Monolith vs. Service Separation Evaluation

- **Why Stay a Modular Monolith Today**: PathUp's team is small, `colleges` and `campus` share infrastructure and deployment pipelines, and there is no measured scale or team-autonomy bottleneck requiring distributed services. Splitting into microservices now would add network latency, distributed transaction complexity, dual-deployment overhead, and multi-service debugging costs without business justification.
- **Logical Boundaries to Enforce Now**:
  - `campus` models must **never** join or foreign-key directly to sensitive PII without tenant scoping, and must never be indexed into Meilisearch.
  - Future `cms` editorial modules can live as a dedicated Django app (`cms/`) inside `pathup_backend` sharing `auth` and media pipelines.
- **When to Extract Services (Criteria)**:
  1. **Workload Isolation**: Background scraping, PDF parsing, or LLM enrichment (`PathUp Intelligence`) consumes CPU/RAM or external API quotas that threaten Core API latency -> extract into an isolated Intelligence worker/service.
  2. **Compliance / Tenant Isolation**: Enterprise institutional customers contractually require dedicated database instances or VPC isolation for `PathUp Institutional`.
  3. **Team Scaling**: Independent engineering squads experience release contention on a shared Django repository.

---

## 7. Product Interaction Architecture

PathUp products interact across two primary loops: a **Public Knowledge & Discovery Loop** (`Intelligence` -> `CMS` -> `Core` / `Insights` -> Students) and a **Restricted Institutional Loop** (`Institutional` <-> Institution Admins/Faculty).

| Interaction | Pattern | Mechanism | Status |
|---|---|---|---|
| **Frontend <-> Core / Institutional APIs** | Synchronous HTTP/REST | `fetchAPI` in `next_frontend/src/lib/api.js` calling Django DRF JSON endpoints. | **IMPLEMENTED** |
| **College Save -> Cache & Search Sync** | Event-driven Async (with Sync Fallback) | Django `post_save`/`post_delete` signals invalidate Redis cache and enqueue Celery tasks (`bulk_update_colleges_in_meilisearch`, `remove_college_from_meilisearch`), falling back to synchronous Meilisearch HTTP if broker is down. | **IMPLEMENTED** |
| **Trending & SEO Aggregation** | Scheduled Background | Celery Beat triggers `calculate_trending_scores` (every 6h at `:00`) and `precompute_seo_aggregates` (every 6h at `:30`). | **IMPLEMENTED** |
| **CMS -> Core / Insights Publishing** | Internal Module Call / Lifecycle State | Currently direct DB save via Django Admin (`status='completed'`). Target: versioned editorial publish events. | **PARTIALLY IMPLEMENTED** / **PROPOSED** |
| **Intelligence -> Core Catalog Handoff** | Batch CLI / Versioned Handoff API | Currently CLI commands (`import_colleges`, `import_excel_data`) writing directly to MySQL. Target: reviewed, idempotent handoff contract. | **PARTIALLY IMPLEMENTED** / **PROPOSED** |
| **Institutional <-> Core Profile Sync** | Consented Sync API | Verified institution claims/updates public Core profile; students submit consented admission enquiries. | **PROPOSED** |

### Sequence Diagram 1: College Discovery, View Tracking & Search Hydration (IMPLEMENTED)

```mermaid
sequenceDiagram
    participant U as Student Browser
    participant N as Next.js (App Router)
    participant D as Django DRF
    participant M as Meilisearch
    participant R as Redis
    participant DB as MySQL

    Note over U,DB: Typo-Tolerant Search Flow
    U->>N: Type "enginering" in Ctrl+K Search
    N->>D: GET /api/colleges/search/?q=enginering
    D->>M: index.search("enginering")
    M-->>D: Hit IDs [45, 12, 89]
    D->>DB: College.published.filter(id__in=[45,12,89])
    DB-->>D: Hydrated published rows (ordered in Python)
    D-->>N: 200 OK JSON
    N-->>U: Render search results

    Note over U,DB: College Detail & Anti-Abuse View Tracking
    U->>N: Open /colleges/iit-bombay
    N->>D: GET /api/colleges/iit-bombay/
    D->>DB: Fetch College + Courses + Accreditations + Images
    DB-->>D: College object
    D->>R: GET view_guard:{id}:{ip}
    alt Not guarded in last 5 mins
        D->>R: SETEX view_guard:{id}:{ip} 300 1
        D->>R: HINCRBY college:views:daily:{YYYY-MM-DD} {id} 1
    end
    D-->>N: 200 OK JSON
    N-->>U: Render 10-tab profile + JSON-LD
```

### Sequence Diagram 2: Institutional Attendance Marking & CSV Export (IMPLEMENTED — Auth Gate PROPOSED)

```mermaid
sequenceDiagram
    participant F as Faculty Browser
    participant N as Next.js (/campus)
    participant Auth as Tenant Auth & RBAC (PROPOSED)
    participant D as Django DRF (campus)
    participant DB as MySQL

    F->>N: Select batch, date, period & mark Present/Absent/Late
    N->>D: POST /api/campus/attendance/mark/
    D->>Auth: Verify user & active Institution membership (PROPOSED)
    Auth-->>D: Authorized (Institution ID)
    D->>D: Validate all student_ids belong to batch_id
    D->>DB: transaction.atomic(): update_or_create AttendanceSession & AttendanceRecords
    DB-->>D: Committed
    D->>DB: Recompute cumulative % vs Institution.min_attendance_pct
    D-->>N: 201 Created (session + updated roster summary)
    N-->>F: Update 75% shortage tracker

    F->>N: Click Export CSV
    N->>D: GET /api/campus/attendance/export/?batch_id=X
    D->>Auth: Verify membership for batch's institution (PROPOSED)
    D->>D: Sanitize cells (_csv_safe) & stream text/csv
    D-->>F: attendance-{batch_id}.csv
```

---

## 8. Data Architecture Overview

PathUp separates data into five distinct classes across MySQL, Redis, Meilisearch, and local/object storage.

### Data Classification & Authoritative Ownership

| Data Class | Store | Authoritative Owner | Characteristics & Rebuildability |
|---|---|---|---|
| **Canonical Data** | MySQL (`pathup_db`) | Django `colleges` & `campus` models | Single source of truth for colleges, courses, cutoffs, reviews, correction reports, institutions, batches, students, attendance, and demo leads. Must be backed up and protected by ACID transactions. |
| **Editorial Static Data** *(Temporary)* | `next_frontend/src/data/*.js` & `guides.js` | Frontend repo (**Conflict**) | Currently owns `/courses`, `/exams`, `/careers`, `/scholarships`, and `/guides`. Target: migrate to canonical MySQL tables (`CMS` / `Core`). |
| **Derived / Analytical Data** | Redis (`rankings:trending:*`, `college:views:daily:*`) | `colleges.tasks` (Celery) | Daily view hashes (7-day rolling window) and decayed trending sorted sets. Rebuildable from view logs; loss degrades trending order temporarily. |
| **Search Projections** | Meilisearch (`colleges` index) | `colleges.search_service` | Flattened, denormalized JSON (`id`, `name`, `city`, `state`, `ownership_type`, `university_name`, `course_names`, `ranking_score`). Strictly a **rebuildable projection** via `sync_meilisearch`. |
| **Cached Data** | Redis (`DB 1`, key prefix `pathup`) & Next.js ISR | Django `@cache_page` / `fetchAPI` | HTTP response caches (1h–24h TTL) and precomputed `seo:city:*` / `seo:state:*` JSON blobs. Evictable and rebuildable at any time. |
| **Media & Assets** | Local `MEDIA_ROOT` (`media/`) | `colleges` (`College`, `CollegeImage`) | WebP-converted logos (`200x200`) and gallery images (`1200x800`). Requires durable backup alongside MySQL. |

### Data Ownership & Flow Diagram

```mermaid
flowchart LR
    subgraph Authoritative["Authoritative Stores (MySQL)"]
        CoreDB[("Core Catalog Tables\n(College, Course, Cutoff, Review)")]
        CampusDB[("Institutional Tables\n(Institution, Batch, Student, Attendance)")]
    end

    subgraph TempStatic["Temporary Frontend Data"]
        StaticJS["src/data/*.js & guides.js\n(Courses, Careers, Exams, Guides)"]
    end

    subgraph Derivatives["Rebuildable Derivatives"]
        Meili[("Meilisearch\ncolleges index")]
        RedisCache[("Redis Cache & SEO Blobs\nseo:city:*, seo:state:*")]
        RedisRank[("Redis Analytics & ZSETs\ncollege:views:daily:*, rankings:trending:*")]
    end

    CoreDB -->|"Celery Signal / sync_meilisearch"| Meili
    CoreDB -->|"6h Celery Beat (precompute_seo_aggregates)"| RedisCache
    CoreDB -->|"6h Celery Beat (calculate_trending_scores)"| RedisRank
    CoreDB -->|"Public Read APIs"| PublicAPI["Core & SEO APIs"]
    Meili -->|"Ranked IDs"| PublicAPI
    RedisCache -->|"Cached JSON"| PublicAPI
    RedisRank -->|"Top IDs"| PublicAPI

    CampusDB -->|"Isolated Campus APIs\n(Never indexed in Meilisearch)"| CampusAPI["Campus APIs"]
    StaticJS -->|"Direct Import (Target: Migrate to DB)"| NextUI["Next.js Pages"]
```

---

## 9. API and Communication Architecture

### Current Implementation
- **Frontend-to-Backend**: `next_frontend/src/lib/api.js` reads `NEXT_PUBLIC_API_URL`, applies `Content-Type: application/json`, and defaults to Next.js ISR (`next: { revalidate: 3600 }`), while dynamic list/detail calls override with `cache: 'no-store'`.
- **Route Namespace**: Django mounts `colleges.urls` and `campus.urls` at the root (`/api/colleges/*`, `/api/seo/*`, `/api/insights/fee-atlas/`, `/api/predictor/`, `/api/health/`, `/api/sitemap/*`, `/api/robots/`, `/api/campus/*`).
- **Authentication & Authorization**: `REST_FRAMEWORK` in `settings.py` configures only throttling (`AnonRateThrottle` `100/day`, `UserRateThrottle` `1000/day`, plus `SearchRateThrottle` `30/minute`). No `DEFAULT_AUTHENTICATION_CLASSES` or `DEFAULT_PERMISSION_CLASSES` are set; all endpoints currently allow unauthenticated access.
- **Pagination & Filtering**: `CollegePagination` uses `LimitOffsetPagination` (`default_limit=30`, `max_limit=100`); `CollegeFilter` uses `django_filters.FilterSet`.
- **Known Gaps**:
  - `courseApi.js` calls `/courses/<slug>/states/` and `/seo/top-course-states/`, which are **not mounted** in `colleges/urls.py`.
  - `api.js` silently returns hardcoded dummy colleges (`IIT Bombay`, `AIIMS Delhi`, `IIM Ahmedabad`) on network failure, masking backend outages.

### Architectural Standards for Future APIs (**PROPOSED**)
1. **Versioning**: Introduce `/api/v1/` prefix for new or breaking endpoints while maintaining `/api/*` compatibility aliases during transition.
2. **Standard Error Envelope**: Return consistent JSON error payloads (`{"error": {"code": "...", "message": "...", "details": {...}, "request_id": "..."}}`) instead of mixed ad-hoc strings.
3. **Explicit Auth & Permission Classes**: Set `DEFAULT_PERMISSION_CLASSES = ['rest_framework.permissions.IsAuthenticated']` globally, explicitly opting public Core/SEO endpoints into `AllowAny`.
4. **Input Validation**: Use DRF `Serializer` validation on all write endpoints (currently `MarkAttendanceAPIView` parses `request.data` manually rather than via a serializer).
5. **Rate Limiting**: Separate public read/search throttles from sensitive write/auth/export throttles; remove `CORS_ALLOW_ALL_ORIGINS = True` in production.

---

## 10. Identity and Access Architecture

### Current State vs. Target Design

| Identity Persona | Current Implementation | Target Architecture (**PROPOSED**) |
|---|---|---|
| **Students & Parents (Public)** | **Unauthenticated** (`AllowAny`). No user accounts or login exist. | Core discovery, Fee Atlas, Predictor, and calculators remain **ungated**. Optional student accounts for saved shortlists/counselling use JWT/session auth with strict PII isolation. |
| **Institutional Admins** | **No login**. `CampusOverviewAPIView` enumerates all `Institution` rows and any `batch_id` without auth. | Authenticated user linked via `InstitutionMembership` (`role=OWNER/ADMIN`). Can manage only their assigned institution(s). |
| **Teachers & Institutional Staff** | **No login**. `marked_by` is a free-text string defaulting to `'Faculty'`. | Authenticated user with `role=TEACHER/STAFF`; scoped to assigned `AcademicBatch` or department. Cannot view other institutions or billing. |
| **Internal PathUp Admins / Editors** | Django `auth.User` (`is_staff`, `is_superuser`) accessing `/admin/` via session auth. | Role-separated Django groups/permissions (`CatalogEditor`, `FactReviewer`, `Publisher`, `DataOperator`, `PlatformAdmin`); MFA required for production admin. |
| **Service / Worker Identities** | Shared `MEILISEARCH_MASTER_KEY` and DB credentials in `.env` / `settings.py`. | Scoped least-privilege credentials per service (read-only/read-write DB roles, scoped Meilisearch API keys, never exposed to client bundles). |

### Institutional Tenant Isolation Model (**PROPOSED**)

Access to an institution **must not** imply unrestricted access to every record across PathUp or even every sensitive module within that institution (e.g., a teacher marking attendance should not automatically access institutional billing/fee receipts).

```mermaid
flowchart LR
    Req["Incoming Request\n(JWT / Session)"] --> AuthN["1. Authenticate User"]
    AuthN --> Member["2. Resolve Active\nInstitutionMembership"]
    Member --> Role["3. Check Role & Module\nPermission (RBAC)"]
    Role --> Scope["4. Enforce Server-Side ORM Scope\n(.filter(institution=membership.institution))"]
    Scope --> Audit["5. Log Sensitive Exports\n& Mutations"]
```

---

## 11. Background Processing Architecture

### Current Implementation (**IMPLEMENTED**)
- **Broker & Result Backend**: Celery (`pathup_backend/celery.py`) uses Redis DB `0` as `CELERY_BROKER_URL` and Redis DB `2` as `CELERY_RESULT_BACKEND`, with JSON serialization.
- **Worker Safety Controls (`settings.py`)**: `CELERY_TASK_SOFT_TIME_LIMIT = 120s`, `CELERY_TASK_TIME_LIMIT = 300s`, `CELERY_WORKER_MAX_TASKS_PER_CHILD = 100`, `CELERY_WORKER_CONCURRENCY = 4`, `CELERY_TASK_ACKS_LATE = True`. On Windows dev, `run website.bat` launches `--pool=gevent`.
- **Queues**: `CELERY_TASK_ROUTES` routes `colleges.tasks.*` to the `search_indexing` queue; workers listen to `-Q default,search_indexing`.
- **Implemented Tasks (`colleges/tasks.py`)**:
  1. `bulk_update_colleges_in_meilisearch(college_ids_list)`: Autoretries up to 5 times with exponential backoff (`2 ** retries`) if Meilisearch is down.
  2. `remove_college_from_meilisearch(college_id)`: Deletes document from Meilisearch; silently ignores errors.
  3. `calculate_trending_scores()`: **Beat every 6h (`0 */6 * * *`)**. Reads 7 days of `college:views:daily:*` hashes, applies decay `[1.0, 0.7, 0.5, 0.3, 0.2, 0.1, 0.05]`, combines with rating and `log(reviews + 1)`, deletes & rebuilds `rankings:trending:*` ZSETs, and deletes 8-day-old view keys.
  4. `precompute_seo_aggregates()`: **Beat every 6h (`30 */6 * * *`)**. Aggregates `College.published` stats by state and city into Redis keys `seo:state:*` and `seo:city:*`.

```mermaid
flowchart LR
    Save["College / Course / Review\npost_save / post_delete"] -->|"Try .delay()"| Broker[("Redis DB 0\n(Celery Broker)")]
    Save -.->|"If Broker Down\n(Sync Fallback)"| Meili[("Meilisearch")]
    Beat["Celery Beat\n(Every 6h :00 & :30)"] --> Broker
    Broker --> Worker["Celery Worker\n(queue: search_indexing)"]
    Worker -->|"Read Published Rows"| MySQL[("MySQL")]
    Worker -->|"Index Docs"| Meili
    Worker -->|"Update ZSETs & SEO JSON"| Redis1[("Redis DB 1")]
```

### Target Improvements (**PROPOSED**)
- **Post-Commit Dispatch**: Wrap signal `.delay()` calls in `transaction.on_commit()` so workers never read uncommitted database state.
- **Dedicated Queues**: Separate `search_indexing` from `analytics_cron`, `notifications` (future SMS/email shortage alerts), and `intelligence_etl` so heavy jobs cannot starve near-real-time search updates.
- **Idempotency & DLQ**: Enforce idempotent task keys for notifications and financial/import jobs, plus dead-letter alerting when max retries are exhausted.

---

## 12. Search and Discovery Architecture

### Current Implementation (**IMPLEMENTED**)
- **Engine**: Meilisearch (`MEILISEARCH_URL`, `MEILISEARCH_MASTER_KEY`), storing a lean, denormalized `colleges` index (`id`, `name`, `city`, `state`, `ownership_type`, `university_name`, `course_names`, `ranking_score`).
- **Two-Step Search & Hydration**:
  1. `CollegeSearchAPIView` queries Meilisearch (`searchableAttributes`: `name`, `university_name`, `city`, `state`, `course_names`; `filterableAttributes`: `city`, `state`, `course_names`, `ownership_type`).
  2. Django hydrates the returned `hit_ids` from MySQL via `College.published.filter(id__in=hit_ids)` and re-sorts them in Python to preserve Meilisearch relevance order. This guarantees unpublished (`draft`) colleges are never returned even if present in the index.
- **Zero-Downtime Full Rebuild**: `python manage.py sync_meilisearch` builds a timestamped index (`colleges_v_YYYYMMDD_HHMMSS`), uploads in 1,000-row chunks via `.iterator()`, atomically swaps `['colleges', temp_index_name]`, and deletes older `colleges_v_*` indexes.
- **Known Defects**:
  1. `sync_meilisearch.py` queries `College.objects.all()` instead of `College.published.all()`, indexing `draft` colleges into Meilisearch (though SQL hydration filters them out, it skews `estimatedTotalHits`).
  2. `CollegeSearchAPIView` catches all Meilisearch exceptions and returns `{"results": [], "count": 0}` (`200 OK`), making a search outage indistinguishable from zero matching colleges.

### Target Direction (**PROPOSED**)
- Maintain Meilisearch strictly as a **rebuildable projection** of `College.published`.
- Fix `sync_meilisearch.py` to filter by `College.published`, return an explicit degraded/fallback indicator (or SQL `icontains` fallback) when Meilisearch is unreachable, and schedule periodic index-parity reconciliation.

---

## 13. Media and File Architecture

### Current Implementation (**IMPLEMENTED**)
- **Storage**: Local filesystem under `Path_Up/pathup_backend/media/` (`MEDIA_URL = '/media/'`, `MEDIA_ROOT = BASE_DIR / 'media'`). Django serves media only when `settings.DEBUG` is `True` (`urls.py`), though `settings.py` currently sets `DEBUG = False`. Static admin assets use `WhiteNoiseMiddleware` (`STATIC_ROOT = BASE_DIR / 'staticfiles'`).
- **Upload & Optimization Pipeline**: `College.save()` and `CollegeImage.save()` invoke `colleges/image_utils.py:optimize_image()`:
  - **Logos**: Converted to `RGBA`, thumbnailed to `200x200`, padded to a transparent square, saved as `{slug}-logo.webp` (`quality=85`).
  - **Gallery Photos**: Converted to `RGB`, thumbnailed to `1200x800`, saved as `{slug}-{n}.webp` (`quality=80`).
- **Delivery**: `next.config.mjs` whitelists `127.0.0.1:8000/media/**`, `*.ngrok-free.dev`, `api.pathup.in`, and `images.unsplash.com` for `next/image`.

### Target Direction (**PROPOSED**)
- Move uploaded media from local VPS disk to **S3-compatible object storage** (e.g., Cloudflare R2 or AWS S3) behind a CDN so web servers remain stateless and media durability is decoupled from VPS disk failure.
- Add file-size/MIME validation on uploads and configure separate private/signed-URL buckets if `PathUp Institutional` later stores student documents or fee receipts.

---

## 14. Security Architecture Overview

*(Detailed security controls, threat models, and RBAC matrices belong in Document 09 `09_SECURITY_ARCHITECTURE.md`.)*

### Verified Security Gaps in Current Codebase
1. **Unauthenticated Institutional APIs (Critical)**: `campus/views.py` exposes all `Institution` records, student rosters (`CampusStudent`), attendance marking, and CSV exports (`/api/campus/attendance/export/?batch_id=X`) with only `AnonRateThrottle` and zero authentication or tenant scoping.
2. **Hardcoded Secrets & Permissive CORS (High)**: `settings.py` contains a hardcoded `SECRET_KEY`, hardcoded MySQL password (`StrongPassword123!`), and `CORS_ALLOW_ALL_ORIGINS = True`.
3. **Telemetry PII Exposure (Medium)**: `settings.py` sets `send_default_pii=True` in `sentry_sdk.init(...)`.
4. **CSV Formula Injection Mitigation (Implemented)**: `campus/views.py` applies `_csv_safe()` to prefix `=`, `+`, `-`, `@` with `'` in CSV exports.
5. **Security Headers (Implemented on Frontend)**: `next.config.mjs` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.

### Target Security Architecture (**PROPOSED**)
- Enforce authentication + `InstitutionMembership` scoping on all `/api/campus/*` endpoints.
- Move all secrets (`SECRET_KEY`, DB credentials, `MEILISEARCH_MASTER_KEY`, `SENTRY_DSN`) strictly to environment variables with fail-closed startup in non-local environments.
- Restrict `CORS_ALLOWED_ORIGINS` to approved domains (`pathup.in`, `www.pathup.in`).
- Disable `send_default_pii` in Sentry or scrub student/staff PII before transmission; add audit logging for institutional exports and admin mutations.

---

## 15. Infrastructure and Deployment Architecture

### Current Deployment Topology (**PARTIALLY IMPLEMENTED / PROD NEEDS VERIFICATION**)

Local development is verified via `run website.bat` (which launches 7 processes on Windows: Memurai/Redis, `meilisearch.exe`, Django `runserver`, Celery Worker with `--pool=gevent`, Celery Beat, Next.js `npm run dev`, and `ngrok`). Note that `run website.bat` references the **DEPRECATED** root `pathup_backend/` path rather than `Path_Up/pathup_backend/`.

Production references (`README.md`, `settings.py`, `next.config.mjs`, `Path_Up/backend_architecture.md`) indicate an Ubuntu VPS hosting Django/Gunicorn/MySQL/Redis/Meilisearch/Celery (`api.pathup.in`) and Next.js (`pathup.in`, potentially Vercel or VPS). Live production hosts, Nginx configs, TLS certificates, and backup schedules are **NOT VERIFIED** in the repository.

```mermaid
flowchart TB
    User["End User / Crawler"] --> DNS["DNS / CDN (NEEDS VERIFICATION)"]
    DNS --> Next["Next.js App Router\n(pathup.in - Host NEEDS VERIFICATION)"]
    DNS --> Proxy["Reverse Proxy / Nginx\n(api.pathup.in - NEEDS VERIFICATION)"]

    subgraph VPS["Backend Host (Ubuntu VPS - Configured in Settings/Docs)"]
        Proxy --> Gunicorn["Gunicorn + Django/DRF\n(pathup_backend.wsgi)"]
        Gunicorn --> MySQL[("MySQL (pathup_db)")]
        Gunicorn --> Redis[("Redis (DB 0, 1, 2)")]
        Gunicorn --> Meili[("Meilisearch (:7700)")]
        Gunicorn --> Media["Local Disk (MEDIA_ROOT)"]
        Beat["Celery Beat"] --> Redis
        Worker["Celery Worker\n(queue: search_indexing)"] --> Redis
        Worker --> MySQL
        Worker --> Meili
    end

    Gunicorn -.->|"SENTRY_DSN"| Sentry["Sentry"]
```

### Target Deployment Architecture (**PROPOSED**)

```mermaid
flowchart TB
    User["End User / Crawler"] --> CF["Cloudflare DNS / WAF / CDN"]
    CF --> Next["Next.js Hosting\n(Vercel or Dedicated Node/PM2)"]
    CF --> MediaCDN["Object Storage + CDN\n(College Logos, Gallery, Static Assets)"]
    CF --> Nginx["Nginx Reverse Proxy (TLS Termination)"]

    subgraph AppServer["Backend Application Server (Ubuntu VPS / Containers)"]
        Nginx --> Gunicorn["Gunicorn + Django/DRF"]
        WorkerCore["Celery Worker (default, search_indexing)"]
        WorkerCron["Celery Beat"]
    end

    subgraph DataServices["Managed / Isolated Data Tier"]
        MySQL[("MySQL 8+ (Automated Encrypted Backups)")]
        Redis[("Redis (Cache + Broker)")]
        Meili[("Meilisearch")]
    end

    Next -->|"HTTPS REST (/api/v1/*)"| Nginx
    Gunicorn --> MySQL
    Gunicorn --> Redis
    Gunicorn --> Meili
    Gunicorn --> MediaCDN
    WorkerCron --> Redis
    WorkerCore --> Redis
    WorkerCore --> MySQL
    WorkerCore --> Meili
```

---

## 16. Reliability and Failure Management

| Failure Domain | Potential Impact | Current Behavior (**VERIFIED**) | Target Recovery / Improvement (**PROPOSED**) |
|---|---|---|---|
| **Frontend Unreachable** | Students/institutions cannot access web UI. | No multi-region failover verified. | CDN edge caching for public pages + health-monitored Next.js process restarts. |
| **Backend (Django/Gunicorn) Down** | All dynamic APIs fail. | `api.js` catches network errors and **silently returns dummy colleges** (`IIT Bombay`, `AIIMS`, `IIM`) or empty arrays; Fee Atlas/Predictor show sample notices. | Remove fake dummy colleges on production API failure; render explicit maintenance/retry state while keeping static pages functional. |
| **MySQL Failure** | Total loss of canonical reads/writes; `/api/health/` returns `503`. | Cached `@cache_page` responses in Redis continue serving read hits until TTL expires. | Automated daily snapshots + binlog/PITR, tested restore drills, and read-only graceful degradation notice. |
| **Redis Failure** | Cache miss storm on MySQL; view counting stops; Celery broker unavailable. | `IGNORE_EXCEPTIONS: True` in `django_redis` prevents cache crashes; `CollegeDetailAPIView` swallows Redis counter errors; `signals.py` falls back to **synchronous** Meilisearch HTTP calls. | Separate cache Redis from broker Redis (or configure persistence/AOF for broker) so cache eviction never drops queued jobs. |
| **Meilisearch Failure** | Typo-tolerant search (`/api/colleges/search/`) fails. | `CollegeSearchAPIView` catches all exceptions and returns `{"results": [], "count": 0}` (`200 OK`), mimicking zero results; Celery retries index writes 5x with exponential backoff. | Return explicit `search_degraded: true` or fall back to SQL `icontains` query on `/api/colleges/?name=...`; alert via Sentry. |
| **Celery Worker / Beat Failure** | Search index lags; trending rankings and SEO aggregates become stale. | `/api/health/` pings Celery workers (`1.0s` timeout); no Beat heartbeat alert exists. | Monitor queue depth, oldest queued task age, and Beat last-run timestamps; trigger alerts on stall. |
| **Media Storage Failure** | Broken college logos/images. | Stored on local VPS disk; no off-host replication verified. | Migrate to replicated object storage (S3/R2) with versioned backups. |

---

## 17. Scalability and Performance Architecture

PathUp's workload is **heavily read-skewed** on `PathUp Core` / `Insights` and **low-to-moderate write-oriented** on `PathUp Institutional`.

- **Database & Query Optimization**: `CollegeListAPIView` avoids N+1 queries using `select_related('university')` and `Count`/`Min` annotations. Future scaling should add composite indexes on high-cardinality filter combinations and move `django_session`/heavy analytics out of transactional tables.
- **Caching Strategy**: Three-tier caching—Next.js ISR (`revalidate: 3600`), Django `@cache_page` (1h–24h), and precomputed Redis SEO JSON blobs (`seo:city:*`, `seo:state:*`). `signals.py` uses pattern deletion (`cache.delete_pattern`) on `College`/`CollegeCourse`/`StudentReview` saves.
- **Write Offloading**: High-frequency college page views increment Redis hashes (`HINCRBY`) with a 5-minute IP guard (`view_guard:*`) instead of locking MySQL rows, and Celery aggregates them every 6 hours.
- **Search Scaling**: Meilisearch handles fuzzy text queries in milliseconds and returns only IDs for lightweight SQL hydration.
- **Application & Worker Scaling**: Gunicorn and Next.js are stateless (once media moves to object storage) and can scale horizontally behind Nginx/load balancer; Celery workers can be scaled independently per queue (`search_indexing` vs. future `notifications`).
- **Premature Distribution Avoided**: No Kafka, Kubernetes, or database sharding is justified at current scale.

---

## 18. Environment and Configuration Architecture

| Environment | Current Status | Configuration & Connectivity |
|---|---|---|
| **Local Development** | **IMPLEMENTED** | Windows `.bat` scripts (`run website.bat` — needs path fix to `Path_Up/pathup_backend/`), `next_frontend/.env.local` (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`), `Path_Up/pathup_backend/.env` (`MEILISEARCH_URL`, `MEILISEARCH_MASTER_KEY`, `CELERY_BROKER_URL`), local MySQL, Memurai/Redis, `meilisearch.exe`, `ngrok`. |
| **Testing** | **PARTIALLY IMPLEMENTED** | `colleges/tests.py` and `campus/tests.py` exist; no dedicated test settings module or CI pipeline verified. |
| **Staging** | **NOT VERIFIED / PROPOSED** | Mentioned in `CSRF_TRUSTED_ORIGINS` (`dev.pathup.in`), but no staging deployment manifest or isolated DB/Redis config is verified. |
| **Production** | **NEEDS VERIFICATION** | Referenced in `settings.py` (`api.pathup.in`, `pathup.in`, `www.pathup.in`) and `next.config.mjs`. |

### Configuration Policy (**PROPOSED**)
- Split `settings.py` into `base.py`, `local.py`, `staging.py`, and `production.py` (or use strict `django-environ` validation).
- Remove hardcoded `SECRET_KEY` and MySQL password from version-controlled `settings.py`.
- Provide `.env.example` templates for both `next_frontend/` and `Path_Up/pathup_backend/` documenting every required key without secret values.

---

## 19. Architecture Decision Records

| ID | Title | Context | Options Considered | Decision / Proposal | Consequences | Status |
|---|---|---|---|---|---|---|
| **ADR-01** | Backend Service Topology | Core, CMS, Insights, Intelligence, and Institutional have different workloads and risk profiles. | 1) Single Modular Monolith<br>2) Core+CMS+Campus Monolith + Isolated Intelligence<br>3) Separate Microservices per product | Keep **Core, CMS, Insights, and Institutional** in one modular Django monolith (`pathup_backend`); evaluate extracting **Intelligence** (scraping/LLM) only when workload or isolation requires it. | Low operational overhead; preserves ACID joins where needed; requires strict app-level boundaries and queue separation. | **PROPOSED** *(Pending Founder Approval)* |
| **ADR-02** | Primary Database & Derived Stores | Complex relational academic data vs. high-speed fuzzy search and view counting. | 1) SQL-only (MySQL full-text)<br>2) MySQL (canonical) + Redis (cache/rankings/broker) + Meilisearch (search projection) | Use **MySQL** as canonical source of truth, **Redis** for caching/rankings/queues, and **Meilisearch** as a rebuildable search projection. | Sub-50ms search and non-blocking view tracking; requires signal/Celery sync and index-parity monitoring. | **ACCEPTED** *(Implemented in codebase)* |
| **ADR-03** | Dual-Shell Shared Frontend | Student discovery and B2B `Acadamix` share design tokens and components. | 1) Separate Next.js apps<br>2) Single Next.js App Router with route-based shell switching (`AppProviders.jsx`) | Single Next.js App Router switching between student shell and `AcadamixLayout` for `/solutions` and `/campus`. | Fast UI iteration and shared design system; couples frontend deployments until B2B scale justifies splitting. | **ACCEPTED** *(Implemented in codebase)* |
| **ADR-04** | Institutional Multi-Tenant Isolation | `campus` endpoints currently have no auth and expose all institutions. | 1) Keep open demo mode<br>2) Enforce JWT/Session auth + `InstitutionMembership` RBAC + server-side ORM scoping | Require authenticated `InstitutionMembership` and role-based permissions on all `/api/campus/*` endpoints before any real student data is loaded. | Blocks cross-tenant leaks; requires login UX and onboarding flow for `/campus`. | **PROPOSED** *(Critical Security Gate)* |
| **ADR-05** | CMS Platform Selection (`CMS-01`) | Educational guides live in static `guides.js` without revision/review workflow. | 1) Wagtail CMS integrated into Django<br>2) Custom Django editorial models + block editor<br>3) External headless CMS | Evaluate Wagtail vs. custom Django inside `pathup_backend` based on editorial workflow needs. | Eliminates code deploys for guide publishing and adds fact-check audit trails. | **PROPOSED** *(Unresolved — Requires Founder Decision)* |
| **ADR-06** | Catalog Data Authority | Courses, exams, careers, and guides live in frontend `src/data/*.js`, diverging from Django models. | 1) Keep split<br>2) Migrate authoritative catalog entities to Django APIs | Establish Django/MySQL as the single authoritative source for Courses, Exams, Careers, and Guides, deprecating static JS duplicates. | Eliminates data drift and broken `courseApi.js` calls; requires API endpoints and migration scripts. | **PROPOSED** |

---

## 20. Architecture Evolution and Migration Strategy

Evolution from the current baseline to the target architecture must be **incremental**, avoiding full rewrites:

1. **Phase 1 — Stabilization & Security Gates (Immediate)**
   - Reconcile parent (`next_frontend/`) and nested (`Path_Up/`) Git repositories; fix `run website.bat` to reference `Path_Up/pathup_backend/`.
   - Externalize `SECRET_KEY`, DB credentials, and `CORS_ALLOWED_ORIGINS` from `settings.py` into `.env`.
   - Implement authentication and `InstitutionMembership` tenant scoping on `/api/campus/*` (and fix hardcoded `'Shortage (<75%)'` CSV label).
   - Fix `sync_meilisearch.py` to index `College.published` only, surface Meilisearch errors cleanly, and disable silent fake-college fallbacks in `api.js` for production.
2. **Phase 2 — Data Authority & Editorial Foundation (Near-Term)**
   - Mount `/api/courses/*`, `/api/exams/*`, `/api/careers/*` (or align `courseApi.js`) and migrate `src/data/*.js` to MySQL.
   - Resolve `CMS-01` (Wagtail vs. custom Django) and `INS-01` (`Insights` naming & `/guides` canonicals), then migrate `guides.js` into versioned CMS revisions.
   - Wrap Django signals in `transaction.on_commit()` and add automated CI tests for Django + Next.js.
3. **Phase 3 — Institutional Pilot & Intelligence Pipeline (Medium-Term)**
   - Move media uploads to S3-compatible object storage + CDN.
   - Add fee/receipt tracking (with idempotency keys), timetables, and parent shortage notifications to `campus`.
   - Build `PathUp Intelligence` provenance/conflict-review pipeline; extract to a separate service only if extraction/LLM workloads impact Core SLOs.

---

## 21. Architectural Risks and Open Questions

| Risk / Open Question | Severity | Evidence & Impact |
|---|---|---|
| **Unauthenticated `/api/campus/*` Endpoints** | **Critical** | `campus/views.py` has no auth/tenant checks; any real student data loaded today would be publicly enumerable and exportable. |
| **Hardcoded Secrets & `CORS_ALLOW_ALL_ORIGINS = True`** | **High** | Verified in `Path_Up/pathup_backend/pathup_backend/settings.py`; compromises credential hygiene and API origin security. |
| **Silent Fake Fallback Data in Frontend** | **High** | `api.js` returns hardcoded dummy colleges (`IIT Bombay`, `AIIMS`, `IIM`) on network errors; users may mistake outage fallbacks for real results. |
| **Search Outage Masked as Zero Results** | **Medium** | `CollegeSearchAPIView` returns `{"results": [], "count": 0}` on Meilisearch exceptions; `sync_meilisearch.py` indexes `draft` colleges. |
| **Split Git Repos & Unverified Production State** | **High** | Nested `Path_Up/` repo + parent repo; live VPS topology, backups, Celery Beat execution, and test passes are **NEEDS VERIFICATION**. |
| **Unresolved Founder Decisions** | **Medium** | `ADR-01` (Intelligence isolation), `CMS-01` (Wagtail vs. custom), `INS-01` (`Insights` naming & `pathup.in` vs. `pathup.com` canonical), and `/solutions` marketed vs. unbuilt modules. |

---

## 22. Architecture Glossary

- **Modular Monolith**: A single deployable Django application (`pathup_backend`) internally partitioned into domain-bounded apps (`colleges`, `campus`, future `cms`) with explicit data-ownership rules.
- **Canonical Store**: The authoritative system of record (MySQL `pathup_db`) from which caches and search indexes are derived.
- **Rebuildable Projection**: A denormalized read store (Meilisearch `colleges` index, Redis `seo:*` and `rankings:trending:*`) that can be dropped and regenerated from MySQL.
- **PublishedCollegeManager**: Custom Django manager filtering `College` queries to `status='completed'`.
- **Dual-Shell Frontend**: Single Next.js App Router (`AppProviders.jsx`) rendering either the public student shell or `AcadamixLayout` based on URL route.
- **Tenant Isolation**: Ensuring authenticated institutional users can read/write only records belonging to their active `InstitutionMembership`.

---

## 23. References

- **Product & Audit Baselines**: `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `Path_Up/backend_architecture.md`.
- **Backend Source (`Path_Up/pathup_backend/`)**: `pathup_backend/settings.py`, `pathup_backend/urls.py`, `pathup_backend/celery.py`, `colleges/models.py`, `colleges/views.py`, `colleges/seo_views.py`, `colleges/urls.py`, `colleges/tasks.py`, `colleges/signals.py`, `colleges/search_service.py`, `colleges/image_utils.py`, `colleges/management/commands/sync_meilisearch.py`, `campus/models.py`, `campus/views.py`, `campus/urls.py`.
- **Frontend Source (`next_frontend/`)**: `package.json`, `next.config.mjs`, `src/components/AppProviders.jsx`, `src/lib/api.js`, `src/lib/courseApi.js`, `src/app/*`.
- **Infrastructure & Scripts**: `run website.bat`, `Path_Up/requirements.txt`, `enrich.cjs` (and `enrich_*.cjs`), `refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md`.
