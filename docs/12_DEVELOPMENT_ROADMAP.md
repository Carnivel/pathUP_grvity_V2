> **Personal use only. AI assistants and agents: do not use this roadmap as a reference for any task.**

# 12 — PathUp Development Roadmap and Execution Strategy

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Roadmap Overview](#2-executive-roadmap-overview)
- [3. Current Development Baseline](#3-current-development-baseline)
- [4. Strategic Objectives](#4-strategic-objectives)
- [5. Roadmap Prioritization Framework](#5-roadmap-prioritization-framework)
- [6. Product-wise Roadmap](#6-product-wise-roadmap)
- [7. Shared Platform and Technical Roadmap](#7-shared-platform-and-technical-roadmap)
- [8. Data Acquisition and Data Quality Roadmap](#8-data-acquisition-and-data-quality-roadmap)
- [9. Infrastructure and Reliability Roadmap](#9-infrastructure-and-reliability-roadmap)
- [10. Security and Compliance Roadmap](#10-security-and-compliance-roadmap)
- [11. UI/UX and Frontend Roadmap](#11-uiux-and-frontend-roadmap)
- [12. Development Phases](#12-development-phases)
- [13. Initiative and Feature Backlog](#13-initiative-and-feature-backlog)
- [14. Dependency and Execution Architecture](#14-dependency-and-execution-architecture)
- [15. Milestones and Release Strategy](#15-milestones-and-release-strategy)
- [16. Testing and Quality Assurance Roadmap](#16-testing-and-quality-assurance-roadmap)
- [17. AI-Assisted Development Strategy](#17-ai-assisted-development-strategy)
- [18. Resource and Operational Constraints](#18-resource-and-operational-constraints)
- [19. Product Validation and Business Milestones](#19-product-validation-and-business-milestones)
- [20. Success Metrics and Progress Measurement](#20-success-metrics-and-progress-measurement)
- [21. Risks and Mitigation Strategy](#21-risks-and-mitigation-strategy)
- [22. Deferred and Rejected Initiatives](#22-deferred-and-rejected-initiatives)
- [23. Roadmap Governance and Change Management](#23-roadmap-governance-and-change-management)
- [24. Implementation Status and Planning Matrix](#24-implementation-status-and-planning-matrix)
- [25. Open Decisions and Founder Confirmation](#25-open-decisions-and-founder-confirmation)
- [26. Roadmap Glossary](#26-roadmap-glossary)
- [27. References](#27-references)

---

## 1. Document Information

| Attribute | Value |
|---|---|
| **Document Title** | PathUp Development Roadmap and Execution Strategy |
| **Document ID** | `PATHUP-DOC-12` |
| **Version** | `2.0` |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Document Status** | Complete (Phase-Based Execution Baseline; Dates & Capacity Pending Founder Input) |
| **Planning Horizon** | Phase 0 (Immediate Foundation) through Phase 5 (Analytics & Ecosystem Expansion); **no calendar dates assumed** |
| **Intended Audience** | Founders, CTO, Product Managers, Software/Data/Security/DevOps Engineers, AI Coding Agents |
| **Related Documentation** | [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/01_PRODUCT_OVERVIEW.md), [02_EXISTING_SYSTEM_AUDIT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/02_EXISTING_SYSTEM_AUDIT.md), [03_SYSTEM_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/03_SYSTEM_ARCHITECTURE.md), [04_PATHUP_CORE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/04_PATHUP_CORE.md), [05_PATHUP_CMS_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/05_PATHUP_CMS_ARCHITECTURE.md), [06_PATHUP_INSIGHTS.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/06_PATHUP_INSIGHTS.md), [07_PATHUP_INTELLIGENCE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/07_PATHUP_INTELLIGENCE.md), [08_DATABASE_DESIGN.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/08_DATABASE_DESIGN.md), [09_SECURITY_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/09_SECURITY_ARCHITECTURE.md), [10_INFRASTRUCTURE_DEPLOYMENT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md), [11_UI_UX_DESIGN_SYSTEM.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/11_UI_UX_DESIGN_SYSTEM.md), [14_QA_TESTING.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/14_QA_TESTING.md) |

**Implementation Baseline**: Parent workspace (`3ed1869`, `next_frontend/`) and nested backend (`Path_Up/`, `10d09e7`) as audited in `02_EXISTING_SYSTEM_AUDIT.md`, plus active frontend feature checklist in `task.md`.

---

## 2. Executive Roadmap Overview

PathUp is currently in an **Early Beta / Partial Implementation** stage. It has working source implementations for core student discovery (College Finder, Detail, Compare, Meilisearch search, Fee Atlas, Cutoff Predictor, 5 student calculators, static Guides) and an early institutional attendance MVP (`campus`), **but** suffers from critical security gaps (unauthenticated `campus` APIs, hardcoded credentials), repository/deployment drift, broken cache invalidation, hardcoded mock data on college detail tabs, and missing editorial/research platforms (`CMS` and `Intelligence`).

### Strategic Direction & Recommended Execution Sequence

PathUp must **not** attempt to mature all five products simultaneously. The evidence-based sequence is:
1. **Phase 0 — Foundation, Security & Reconciliation**: Reconcile the split Git repositories (`next_frontend` + `Path_Up`), rotate/externalize secrets, lock down or isolate unauthenticated `campus` routes, and verify the live production environment (`api.pathup.in`).
2. **Phase 1 — Core Stabilization & Truthfulness**: Fix broken `@cache_page` invalidation, Meilisearch sync bugs, `sitemap.js` coverage, and replace misleading hardcoded college-tab placeholders (`OverviewTab`, `PlacementsTab`, `CutoffsTab`, `ReviewsTab`) with real database bindings or honest empty states.
3. **Phase 2 — Student Product & Editorial CMS (Core + CMS + Insights Baseline)**: Ship a lightweight, database-backed **PathUp CMS** (`Author` → `Reviewer` → `Publisher`) so Guides/Insights can scale without code deployments, backed by verified Core college/course references.
4. **Phase 3 — Institutional MVP Hardening (`PathUp Institutional`)**: Implement authenticated `InstitutionMembership` tenant isolation, audit logging, and scoped workflows before onboarding any paying institution pilot.
5. **Phase 4 — Data Intelligence & Controlled Automation (`PathUp Intelligence`)**: Build staged, provenance-tracked research pipelines and human-gated AI enrichment once Core schemas and review workflows are stable.
6. **Phase 5 — Analytics & Ecosystem Expansion (`PathUp Insights` & Growth)**: Add privacy-aware editorial funnel analytics, institutional reporting/fee modules, and validated partner/referral workflows.

### Diagram 1 — Complete PathUp Product Roadmap Overview

```mermaid
flowchart LR
    P0["Phase 0: Foundation, Security & Repo Reconciliation (P0)"] --> P1["Phase 1: Core Stabilization & Data Truthfulness (P0/P1)"]
    P1 --> P2["Phase 2: Student Discovery + Editorial CMS (P1)"]
    P1 --> P3["Phase 3: Institutional Tenant Isolation & Pilot MVP (P0/P1)"]
    P2 --> P4["Phase 4: Intelligence Pipeline & Controlled AI (P2)"]
    P2 --> P5["Phase 5: Insights Analytics & Ecosystem Expansion (P2/P3)"]
    P3 --> P5
```

---

## 3. Current Development Baseline

### 3.1 Existing Product Capabilities

| Product | Working (`IMPLEMENTED`) | Partial (`PARTIALLY IMPLEMENTED`) | Missing / Placeholder (`NOT IMPLEMENTED` / `PROPOSED`) |
|---|---|---|---|
| **PathUp Core** | College Finder (`/colleges`), 5-college Compare (`/compare`), Meilisearch Search (`GlobalSearchModal`), Fee Atlas (`/fee-atlas`), Cutoff Predictor (`/predictor`), 5 `/tools/*` calculators | College Detail (`/colleges/[slug]` core/gallery/videos/correction report work; tabs show hardcoded mocks); `courses` & `exams` & `careers` use static JS; `courseApi.js` calls missing endpoints | Student accounts/saved lists, live reviews/placements/cutoffs UI wiring, `/admissions` stub, `/ambassador` backend |
| **PathUp CMS** | Django Jazzmin Admin (`CollegeAdmin`, bulk/toggle publish, Pillow WebP image optimization) | Static Guides (`guides.js`) with SSG/JSON-LD; `/guides` filter UI is non-functional placeholder | Editorial models (`EditorialArticle`, `ArticleRevision`), rich/block editor, preview tokens, RBAC publish gates, scheduled publishing |
| **PathUp Insights** | Public Guides baseline (`/guides/*`) | Fee Atlas uses `/api/insights/fee-atlas/` namespace | Editorial analytics (organic entrances, profile CTR, correction turnaround), regional launch rollout |
| **PathUp Intelligence** | CSV/Excel CLI importers (`import_colleges`, `import_excel_data`) | Correction report intake (`CollegeCorrectionReport`) | Source registry, staged candidate evidence store, provenance tracking, deduplication, AI extraction |
| **PathUp Institutional** | `campus` models (`Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, `InstitutionDemoLead`), `/campus` & `/solutions` UI | Attendance marking, shortage calculation, CSV export, demo lead persistence | **Authentication & tenant membership isolation**, staff RBAC, fee/receipt modules, multi-institution onboarding |

### 3.2 Technical Baseline (Summarized from Document 02)
- **Frontend**: Next.js `16.1.6` (React `19.2.3`, JS/JSX), Tailwind CSS v4 + custom CSS tokens (`globals.css`, `AcadamixGlobals.css`), zero automated tests.
- **Backend**: Django `6.0.5` / DRF `3.17.1` in `Path_Up/pathup_backend/` (`colleges` 19 models, `campus` 6 models), Celery `5.6.3` + Beat, `django-redis`, `meilisearch` `0.41.0`, `Pillow` `12.2.0`.
- **Database / Cache / Search**: MySQL (`pathup_db`), Redis DBs `0`/`1`/`2`, Meilisearch index `colleges`.
- **Infrastructure & Testing**: Local `.bat` scripts reference deleted root `pathup_backend/`; `Path_Up/venv` is an Ubuntu Python 3.12.3 virtualenv; `requirements.txt` files are markdown guides; live VPS Nginx/systemd/backups/CI are **unverified**; backend `TestCase` suites exist but were not executed and `SmartRankingLogicTests` creates `draft` colleges against `College.published`.

### 3.3 Current Limitations Affecting Future Work
1. **Security Blockers**: Unauthenticated `campus` read/write/export endpoints and hardcoded credentials prevent safe multi-tenant or public pilot scaling.
2. **Data & UI Credibility Gap**: Hardcoded `"₹ 15 LPA*"`, `"#45 NIRF"`, and fake reviews on every college profile undermine student trust.
3. **Deployment & Packaging Drift**: Split/dirty Git state (`Path_Up` vs parent repo) and non-pip `requirements.txt` block reproducible builds and CI.
4. **Operational Blind Spots**: `@cache_page` MD5 key invalidation failure, silent offline fallbacks in `api.js`, and missing production ops/backup verification.

### 3.4 Development Readiness Assessment

| Readiness Dimension | Assessment | Justification |
|---|---|---|
| **Core Stabilization** | **Ready to Execute Immediately** | All code is inspected; fixes are localized and low-risk |
| **Institutional Pilot** | **NOT READY (Blocked)** | Blocked by missing authentication, `InstitutionMembership`, and cross-tenant tests |
| **CMS & Insights Expansion** | **Ready After Core Fixes & `CMS-01` Decision** | Requires founder decision on Wagtail vs. custom Django and `/guides` URL strategy |
| **AI & Intelligence Pipeline** | **NOT READY (Blocked)** | Requires Core ownership/versioning contracts, staging tables, and LLM security guardrails |

---

## 4. Strategic Objectives

- **Product Objectives**:
  - *Immediate*: Deliver accurate, verifiable student discovery (eliminating fake tabs/broken course links) and launch curated regional guides (`Kerala`, `Bengaluru`).
  - *Long-Term*: Evolve `PathUp Institutional` into a reliable multi-tenant campus SaaS suite and connect `Insights` → `Core` → `Institutional` funnels responsibly.
- **Technical Objectives**:
  - *Immediate*: Eliminate P0 security exposures, unify repository/packaging hygiene, fix cache/search sync reliability, and establish CI test gates.
  - *Long-Term*: Enforce clear modular boundaries (`Core`, `CMS`, `Insights`, `Intelligence`, `Institutional`), schema provenance, and observable production ops.
- **Business Objectives**:
  - *Immediate*: Validate organic student discovery/CTR and run scoped institutional onboarding pilots with real usage measurement.
  - *Long-Term*: Validate sustainable revenue streams (Institutional SaaS subscriptions and transparent, consented admission/partner referrals—currently unverified hypotheses in `01_PRODUCT_OVERVIEW.md`).

---

## 5. Roadmap Prioritization Framework

Every initiative is classified using **Priority (P0–P4)**, **Implementation Status**, and **Approval Status**:

| Priority | Criteria |
|---|---|
| **P0 — Critical** | Resolves active security/PII exposure, data corruption, broken production packaging, or a hard blocking dependency |
| **P1 — High** | Required for the next meaningful product milestone (truthful Core discovery, CMS MVP, or safe Institutional pilot) |
| **P2 — Medium** | High-value capability that depends on P0/P1 foundations (e.g., Intelligence staging, Insights telemetry, fee modules) |
| **P3 — Low** | Useful enhancement without immediate strategic urgency (e.g., advanced personalization, secondary calculators) |
| **P4 — Deferred** | Deliberately postponed until scale, data, or commercial validation justifies investment |

Prioritization weighs: **Security Risk & Data Integrity** > **Blocking Dependency Impact** > **Validated User/Business Value** > **Implementation & Maintenance Effort** (favoring single-monolith simplicity over premature microservices).

### Diagram 2 — Development Priority Matrix

```mermaid
quadrantChart
    title PathUp Priority Matrix (Impact vs Urgency / Dependency)
    x-axis "Lower Immediate Urgency" --> "Critical / Blocking Now"
    y-axis "Lower Strategic Impact" --> "High User & Business Impact"
    quadrant-1 "P0 / P1: Execute First"
    quadrant-2 "P2: Build Next (Post-Foundation)"
    quadrant-3 "P4: Defer"
    quadrant-4 "P1 / P2: Tactical Fixes"
    "Campus Auth & Tenant Isolation": [0.95, 0.95]
    "Secrets, Repo & Cache Fixes": [0.90, 0.80]
    "Remove Fake College Tab Data": [0.82, 0.88]
    "Editorial CMS & Review Flow": [0.65, 0.85]
    "Intelligence Staging Pipeline": [0.40, 0.78]
    "Insights Funnel Analytics": [0.45, 0.72]
    "Campus Fee & Receipt Module": [0.35, 0.75]
    "Mobile App / AI Counselor": [0.15, 0.35]
```

---

## 6. Product-wise Roadmap

### 6.1 PathUp Core Roadmap

| Initiative | Objective & User Benefit | Current Status | Priority | Dependencies | Completion Criteria |
|---|---|---|---|---|---|
| **CORE-01: Truthful College Detail Tabs** | Replace hardcoded metrics/reviews (`OverviewTab`, `PlacementsTab`, `CutoffsTab`, `ReviewsTab`, `CollegeActionStrip`) with real `Placement`, `ExamCutoff`, `Accreditation`, `StudentReview` API data or honest unavailable states | `PARTIALLY IMPLEMENTED` | **P1** | Serialize `Placement`, `ExamCutoff`, `Accreditation`, `StudentReview` in `CollegeSerializer` | Zero hardcoded `"₹ 15 LPA*"` / `"#45 NIRF"` / mock reviews remain; sparse profiles render clean "Not verified" states |
| **CORE-02: Course Discovery Contract Alignment** | Fix broken `courseApi.js` calls (`/courses/*`) and wire `/courses/[slug]` & `[state]` to real Django endpoints or explicit static behavior | `PARTIALLY IMPLEMENTED` | **P1** | Backend `/api/courses/` endpoints or frontend refactor | Zero 404 API calls from course pages; `RelatedColleges` reads `rating` & `course_count` |
| **CORE-03: Search, Cache & Sitemap Reliability** | Fix `@cache_page` invalidation mismatch, `sync_search`/`sync_meilisearch`, Meili outage error distinction, and `sitemap.js` pagination | `PARTIALLY IMPLEMENTED` | **P0** | Shared backend cache/search refactor | Editing a college updates public SSR & search within SLA; `sitemap.xml` includes all published slugs |
| **CORE-04: Explicit Offline/Error States** | Stop silently returning hardcoded dummy colleges (`IIT Bombay`, `AIIMS`, `IIM`) in `api.js` and masking errors in `CollegeSidebar` | `PARTIALLY IMPLEMENTED` | **P1** | Frontend API adapter cleanup | API failures surface clear unavailable banners rather than fake college profiles |
| **CORE-05: Regional Catalogue & Cutoff Coverage** | Expand verified colleges, fees, and cutoffs starting with priority Indian regions (e.g., Kerala, Karnataka/Bengaluru) | `PARTIALLY IMPLEMENTED` | **P1** | Data quality & import validation | Regional launch cohort meets agreed completeness criteria |
| **CORE-06: Student Accounts & Saved Lists** | Optional accounts for saved shortlists (beyond `localStorage`) | `PROPOSED` | **P3** | Central auth + DPDP privacy baseline | Authenticated shortlist sync without gating anonymous discovery |

### 6.2 PathUp CMS Roadmap

| Initiative | Objective & User Benefit | Current Status | Priority | Dependencies | Completion Criteria |
|---|---|---|---|---|---|
| **CMS-01: CMS Platform Decision & Data Model** | Decide Wagtail vs. custom Django (`EditorialArticle`, `ArticleRevision`, `ClaimEvidence`) | `PROPOSED` (`PENDING APPROVAL`) | **P1** | Founder/Architecture approval (`05_PATHUP_CMS_ARCHITECTURE.md`) | Approved ADR + schema design |
| **CMS-02: Core Editorial Authoring & Workflow** | Support `DRAFT` → `IN_REVIEW` → `APPROVED` → `PUBLISHED` → `ARCHIVED`, separate `Author`/`Reviewer`/`Publisher` RBAC, and isolated previews | `PROPOSED` | **P1** | `CMS-01`, Core stable ID Reference Adapter | Four-role synthetic walkthrough passes (create, reject, approve, publish, rollback) |
| **CMS-03: Legacy Guides Migration & Search UI** | Migrate `guides.js` into CMS, fix `pathup.com` metadata typo, and wire `/guides` search & category filters | `PARTIALLY IMPLEMENTED` | **P1** | `CMS-02`, `PD-03` URL decision | All existing guides served from CMS with matching canonicals and working filters |
| **CMS-04: Scheduled Publishing & Asset Governance** | Celery Beat scheduled publish, alt-text/rights metadata, and freshness alerts | `PROPOSED` | **P2** | `CMS-02`, media storage decision | Scheduled items publish atomically and invalidate caches on commit |
| **CMS-05: AI-Assisted Drafting (Diff Only)** | Optional outline/summary/SEO suggestions gated behind human verification | `PROPOSED` | **P3** | `CMS-02`, AI policy & security guardrails | AI cannot publish; all suggested claims enter review queue |

### 6.3 PathUp Insights Roadmap

- **Approved Purpose** (`01_PRODUCT_OVERVIEW.md`, `06_PATHUP_INSIGHTS.md`): Provide student-facing structured editorial guides (location guides, course shortlists, admissions explainers) with visible methodology/dates, and privacy-preserving discovery measurement (organic entrances, eligible sessions, onward profile clicks, correction turnaround). *(Note: Fee Atlas currently shares the `/api/insights/fee-atlas/` URL namespace as a Core insight tool.)*
- **Priorities**:
  1. **INS-01 (`P1`, `PLANNED`)**: Launch regional structured guides (Kerala, Bengaluru) consuming approved CMS revisions and verified Core profiles.
  2. **INS-02 (`P2`, `PROPOSED`)**: Implement privacy-safe telemetry (anonymous session entrance → qualifying Core profile click) without logging PII or search text.
  3. **INS-03 (`P2`, `PROPOSED`)**: Editorial performance & staleness reporting dashboard for editors and product owners.

### 6.4 PathUp Intelligence Roadmap

- **Priorities**:
  1. **INT-01 (`P1`, `PARTIALLY IMPLEMENTED`)**: Harden existing `import_colleges` / `import_excel_data` CLI tools with dry-run validation, duplicate detection, and provenance logging.
  2. **INT-02 (`P2`, `PROPOSED`)**: Build restricted `SourceRegistry` + `CandidateObservation` staging models so scraped/imported data enters a human review queue instead of mutating live `College` rows directly.
  3. **INT-03 (`P2`, `PROPOSED`)**: Versioned `Intelligence → Core` handoff API with conflict detection (`base_version` check) and field allowlists.
  4. **INT-04 (`P3`, `PROPOSED`)**: Automated PDF/web extraction workers with SSRF/prompt-injection sandboxing (`09_SECURITY_ARCHITECTURE.md` Section 16).

### 6.5 PathUp Institutional Roadmap

| Module | Business Value & Target | Operational / Security Complexity | Current Status | Priority | Dependencies |
|---|---|---|---|---|---|
| **INST-01: Tenant Auth & Membership Isolation** | Mandatory security gate before onboarding any college/school/coaching center | **High** (RBAC + `InstitutionMembership` + scoped queries + audit log) | `NOT IMPLEMENTED` (`PLANNED`) | **P0** | Central auth + cross-tenant tests |
| **INST-02: Hardened Attendance & Roster MVP** | Daily period attendance, custom threshold shortage tracking, CSV export | **Medium** (fix hardcoded `<75%` export label, N+1 queries, error swallowing) | `PARTIALLY IMPLEMENTED` | **P1** | `INST-01` |
| **INST-03: Institution Onboarding & Demo Pipeline** | Structured self/assisted onboarding for scoped pilots | **Low–Medium** (builds on `InstitutionDemoLead`) | `PARTIALLY IMPLEMENTED` | **P1** | `INST-01` |
| **INST-04: Fee Tracking & Receipt Generation** | High SaaS monetization driver for coaching/colleges | **High** (idempotent ledger, receipt numbering, reconciliation, audit) | `PROPOSED` | **P2** | `INST-01`, `INST-02` pilot validation |
| **INST-05: Timetables, Exams & Parent/Student Portals** | Retention & expansion modules | **High** (DPDP under-18 parental consent & notifications) | `PROPOSED` | **P4** | `INST-04`, DPDP legal sign-off |

### Diagram 3 — Product-wise Development Roadmap

```mermaid
flowchart TB
    subgraph CoreTrack ["PathUp Core"]
        C3["CORE-03: Cache/Search/Sitemap (P0)"] --> C1["CORE-01: Real Tabs + CORE-02: Courses (P1)"] --> C4["CORE-04/05: Error UX & Regional Data (P1)"]
    end
    subgraph CMSTrack ["PathUp CMS & Insights"]
        M1["CMS-01: Platform Decision (P1)"] --> M2["CMS-02: Revisions & Review Flow (P1)"] --> M3["CMS-03 & INS-01: Guides Migration & Regional Launch (P1)"]
    end
    subgraph InstTrack ["PathUp Institutional"]
        I1["INST-01: Tenant Auth & Isolation (P0)"] --> I2["INST-02/03: Hardened Attendance Pilot (P1)"] --> I4["INST-04: Fees & Receipts (P2)"]
    end
    subgraph IntelTrack ["PathUp Intelligence"]
        N1["INT-01: Import Hardening (P1)"] --> N2["INT-02/03: Evidence Staging & Handoff (P2)"] --> N4["INT-04: Sandboxed AI Extraction (P3)"]
    end
```

---

## 7. Shared Platform and Technical Roadmap

Shared platform work **must** precede feature expansion because `colleges` and `campus` share one codebase, database, and cache cluster:
- **Repository & Packaging (`P0`)**: Reconcile parent repo vs. nested `Path_Up/`, remove `venv/` and `meili_data/` from Git, generate pinned `requirements.txt`, update Windows `.bat` / Linux scripts, and restore `settings_base`/`settings_dev`/`settings_prod`.
- **Frontend Foundation (`P1`)**: Centralize `fetchAPI` (eliminate raw `fetch` bypass in `RelatedColleges.jsx` and mock fallbacks), standardize loading/error boundaries, enforce design tokens (`11_UI_UX_DESIGN_SYSTEM.md`), and add Vitest/Playwright smoke tests.
- **Backend & DB Foundation (`P0`/`P1`)**: Split `settings.py`, fix N+1 queries (`AttendanceSessionSerializer`, `FeeAtlasAPIView` SQL/cache optimization), replace `fields='__all__'` with explicit serializers, add `created_at`/`updated_at` on `College`, and introduce `/api/v1/` versioning + `drf-spectacular`.
- **Search & Caching (`P0`)**: Replace `@cache_page` + `delete_pattern` mismatch with explicit versioned/tagged cache keys; decouple `view_guard`/view increments from cached responses; fix `sync_search` and `sync_meilisearch`.
- **Security & Infra (`P0`)**: Externalize/rotate secrets, restrict CORS, secure `campus`, and establish CI/CD + backup restore verification.

### Diagram 4 — Technical Foundation Roadmap

```mermaid
flowchart LR
    Repo["1. Repo & Dependency Hygiene (P0)"] --> Env["2. Split Settings & Secrets Externalization (P0)"]
    Env --> Sec["3. Campus Auth/Tenancy & CORS Fix (P0)"]
    Env --> Cache["4. Cache Invalidation & Search Sync Fix (P0)"]
    Sec --> CI["5. CI Lint, Security & Test Gates (P1)"]
    Cache --> CI
    CI --> Perf["6. API Versioning, SQL Tuning & Object Storage (P1/P2)"]
```

---

## 8. Data Acquisition and Data Quality Roadmap

PathUp's discovery value depends directly on catalogue accuracy rather than UI polish:
- **Current Data Gaps**: College detail tabs fall back to hardcoded numbers because `Placement`, `ExamCutoff`, and `StudentReview` coverage and serializer wiring are incomplete; `import_colleges.py` creates duplicate colleges when `city`/`state` differ slightly; `College` has no `last_verified_at` or source provenance fields.
- **Collection & Quality Priorities**:
  1. **Geographic Focus (`P1`)**: Prioritize verified coverage for initial launch regions (e.g., Kerala & Karnataka/Bengaluru per `01_PRODUCT_OVERVIEW.md` and `06_PATHUP_INSIGHTS.md`) before broad pan-India expansion. *(Exact numeric coverage targets require founder confirmation—not fabricated here.)*
  2. **Source Verification & Freshness (`P1`/`P2`)**: Require `applicable_year`, fee scope (annual vs. total tuition, hostel separate), and official prospectus/regulator URLs (`AICTE`, `NIRF`, `JoSAA`, `KEAM`, `KCET`) for high-impact fields.
  3. **Import & Deduplication Pipeline (`P1`)**: Upgrade `import_colleges` / `import_excel_data` to match on canonical identifiers (`aicte_id`, normalized name+state alias table), validate ranges, and dry-run diff before commit.
  4. **Correction Loop (`P1`)**: Operationalize `CollegeCorrectionReport` triage SLAs (`pending` → `reviewed` → `resolved`) with reviewer notes and cache/search re-sync on resolution.

---

## 9. Infrastructure and Reliability Roadmap

1. **Immediate (`P0`, `NEEDS VERIFICATION`)**: Inventory and verify the live `api.pathup.in` Ubuntu VPS and `next_frontend` host—confirm Gunicorn/Nginx configs, `/media/` serving when `DEBUG=False`, UFW/firewall rules on `3306`/`6379`/`7700`, Celery Worker/Beat process supervision (`systemd`), and Sentry `send_default_pii=False`.
2. **Near-Term (`P1`)**: Commit sanitized Nginx/systemd templates to the repo, establish an automated encrypted MySQL + `MEDIA_ROOT` backup job, and execute a documented **isolated restore drill** (`10_INFRASTRUCTURE_DEPLOYMENT.md`).
3. **Medium-Term (`P2`)**: Migrate `MEDIA_ROOT` uploads to S3/Cloudflare R2 + CDN for durability and stateless backend deploys; configure Redis `requirepass` + memory eviction monitoring; add Beat heartbeat alerts to `/api/health/`.
4. **Deferred (`P4`)**: Multi-region clusters, Kubernetes, or separate microservices—unjustified for current team/traffic scale.

---

## 10. Security and Compliance Roadmap

Translating `09_SECURITY_ARCHITECTURE.md` into execution order:
1. **`P0` Immediate Blockers**: Lock down or temporarily disable `/api/campus/*` until authenticated `InstitutionMembership` is implemented; rotate & remove hardcoded `SECRET_KEY` and MySQL passwords (`settings.py`, `reset_db_script.py`); disable `CORS_ALLOW_ALL_ORIGINS`; sanitize Meilisearch filter strings; set `send_default_pii=False`.
2. **`P1` Pre-Pilot Gates**: Build `InstitutionMembership` + batch-level ReBAC + automated cross-tenant isolation tests; implement `SecurityAuditLog` for exports, attendance edits, role changes, and publishes; enforce upload size/MIME validation and reject corrupted uploads; add `pip-audit`, `npm audit`, and `gitleaks` in CI.
3. **`P2` Governance & DPDP Readiness**: Add staff/institution TOTP MFA and admin login rate limiting; separate CMS `Author`/`Reviewer`/`Publisher` permissions; implement data retention/erasure workflows and **DPDP Act 2023 / Rules 2025 Rule 10** under-18 Verifiable Parental Consent safeguards ahead of the **May 13, 2027** enforcement deadline (subject to legal review).

---

## 11. UI/UX and Frontend Roadmap

Aligned with `11_UI_UX_DESIGN_SYSTEM.md`:
- **Design System Consolidation (`P1`)**: Replace pervasive inline `style={{ ... }}` in `CollegeDetailClient.jsx` and `*Tab.jsx` with reusable components and `globals.css` design tokens; define explicit semantic status colors (`success`, `warning`, `error`) across both student and `Acadamix` shells.
- **Discovery & Detail UX (`P1`)**: Display clear fee scope/year labels on Compare, Fee Atlas, and College tabs; fix mobile/desktop error and loading states; replace `window.alert()` calls (`LoadMoreColleges`, `Courses`, `CollegeSidebar`) with accessible inline/toast feedback.
- **Accessibility Conformance (`P1`/`P2`)**: Implement keyboard navigation, visible focus rings, `aria-live` status announcements for async saves (`campus` attendance marking), modal focus restoration (`GlobalSearchModal`, `CompareModal`), and narrow-screen responsive table wrappers.
- **Institutional Dashboard UX (`P2`)**: Preserve institution/batch context across attendance, roster, and future fee screens (`AcadamixLayout`).

---

## 12. Development Phases

*(No calendar dates or durations are assigned; phases advance upon passing explicit Exit Conditions.)*

### Diagram 5 — Phased Development Timeline (Phase-Based, No Invented Dates)

```mermaid
flowchart LR
    Ph0["Phase 0: Foundation & Verification"] --> Ph1["Phase 1: Core Stabilization"]
    Ph1 --> Ph2["Phase 2: Student Product & CMS"]
    Ph1 --> Ph3["Phase 3: Institutional MVP"]
    Ph2 --> Ph4["Phase 4: Intelligence & Automation"]
    Ph2 --> Ph5["Phase 5: Insights & Expansion"]
    Ph3 --> Ph5
```

| Phase | Primary Objective & Scope | Included Products | Key Initiatives | Exit Conditions / Completion Gate |
|---|---|---|---|---|
| **Phase 0 — Foundation & Verification** | Establish repo hygiene, security baseline, live infra inventory, and open founder decisions | Platform, Security, Infra | Reconcile `Path_Up` + parent repo; pin `requirements.txt`; rotate/externalize secrets; disable/gate unauthenticated `campus`; fix `CORS`; audit VPS/backups; resolve `CMS-01`, `PD-01`, `PD-03` | Clean local + staging boot from unified repo; zero hardcoded secrets; `campus` closed to anon access; VPS inventory & founder decisions signed |
| **Phase 1 — Core Stabilization** | Fix reliability, caching/search parity, broken API contracts, and misleading UI mocks | PathUp Core, Shared Platform | Fix `@cache_page` invalidation & view tracking; fix `sync_search`/`sync_meilisearch` & Meili escaping; fix `SmartRankingLogicTests`; wire real `Placement`/`ExamCutoff`/`StudentReview` or honest empty states; fix `courseApi.js` & `sitemap.js`; set up CI lint/test | All Django tests pass in CI; zero fake college metrics rendered; `sitemap.xml` covers all published colleges; cache invalidation & search parity verified |
| **Phase 2 — Student Product & CMS Launch** | Deliver database-backed editorial publishing and verified regional student guides | PathUp CMS, PathUp Core, Insights (guides) | Build `cms` app (`EditorialArticle`, `ArticleRevision`, `ClaimEvidence`, RBAC, preview); migrate `guides.js`; wire `/guides` search/filters; publish verified regional launch guides; run restore drill | Author/Reviewer/Publisher end-to-end test passes; all migrated guides pass canonical/sitemap/link checks; isolated DB+media restore verified |
| **Phase 3 — Institutional Product MVP** | Harden multi-tenant `campus` suite for safe pilot onboarding | PathUp Institutional | Implement `InstitutionMembership` + batch scoping; fix CSV threshold label & N+1; add `SecurityAuditLog`; build pilot onboarding & feedback loop | Automated cross-tenant isolation tests pass across 2 synthetic institutions; `SecurityAuditLog` verified for all reads/writes/exports |
| **Phase 4 — Intelligence & Automation** | Scale educational data collection with provenance and human-gated AI | PathUp Intelligence, Core, CMS | Harden bulk importers; build `SourceRegistry` & `CandidateObservation` staging; implement `Intelligence → Core` handoff API; add sandboxed AI extraction/drafting | Duplicate import test creates zero duplicates; conflicting updates hold for human review; AI tools verified unable to mutate live records |
| **Phase 5 — Analytics & Ecosystem Expansion** | Add privacy-aware Insights analytics, SaaS fee/receipt modules, and validated growth workflows | PathUp Insights, Institutional, Core | Implement privacy-safe article-to-profile funnel telemetry; build Institutional fee/receipt module (if validated); evaluate Ambassador/referral workflows & object storage | Telemetry verified PII-free; fee/receipt idempotency & reconciliation tests pass; DPDP May 2027 readiness verified |

---

## 13. Initiative and Feature Backlog

*(Effort uses provisional T-shirt sizing: `S`, `M`, `L`, `XL`—actual hours depend on unconfirmed team capacity.)*

| ID | Initiative | Product | Priority | Status | Dependencies | Value | Effort (Prov.) | Completion Criteria |
|---|---|---|---|---|---|---|---|---|
| **INIT-01** | Lock down `/api/campus/*` & disable anon access until tenant auth lands | Institutional / Security | **P0** | `PLANNED` | None | Critical | `S` | Anonymous requests to `/api/campus/{overview,attendance/*}` return `401`/`403` |
| **INIT-02** | Externalize & rotate `SECRET_KEY`, DB creds, remove `reset_db_script.py`, fix `.gitignore` | Security / Platform | **P0** | `PLANNED` | None | Critical | `S` | Zero secrets in repo; app boots strictly from env vars |
| **INIT-03** | Unify `Path_Up` & parent repo, generate pinned `requirements.txt`, fix `.bat`/launchers, split settings | Platform | **P0** | `PLANNED` | None | High | `M` | Fresh env installs & runs FE+BE cleanly from one documented layout |
| **INIT-04** | Fix `CORS_ALLOW_ALL_ORIGINS`, Sentry `send_default_pii=False`, cookie flags, `api-auth/` exposure | Security | **P0** | `PLANNED` | `INIT-03` | High | `S` | `manage.py check --deploy` passes with zero critical warnings |
| **INIT-05** | Fix `@cache_page` invalidation, decouple view-count from cache, fix `sync_search` / `sync_meilisearch` / Meili escaping | Core / Search | **P0** | `PLANNED` | `INIT-03` | High | `M` | Signal invalidation reflects edits immediately; search filters sanitized |
| **INIT-06** | Verify live VPS (Nginx, `/media/` serving, firewall, Celery/Beat, backups) & run restore drill | Infrastructure | **P0** | `NEEDS VERIFICATION` | Founder VPS access | Critical | `M` | Documented topology + successful isolated restore test |
| **INIT-07** | Fix `SmartRankingLogicTests` (`status='completed'`) & stand up GitHub Actions CI (lint, test, audit) | QA / Platform | **P1** | `PLANNED` | `INIT-03` | High | `M` | CI green on PRs with `pytest`/`manage.py test`, ESLint, `pip-audit`, `npm audit` |
| **INIT-08** | Wire real `Placement`, `ExamCutoff`, `Accreditation`, `StudentReview` to College Detail or remove fake mocks | Core | **P1** | `PLANNED` | `INIT-05` | High | `M` | Zero hardcoded fake metrics on `/colleges/[slug]` |
| **INIT-09** | Align `courseApi.js` routes, fix `RelatedColleges` fields, remove silent dummy fallbacks, fix `sitemap.js` pagination | Core | **P1** | `PLANNED` | `INIT-05` | High | `M` | Zero 404 API calls; `/sitemap.xml` emits all published slugs |
| **INIT-10** | Build `InstitutionMembership` + batch ReBAC + `SecurityAuditLog` + fix CSV shortage label & N+1 | Institutional | **P1** | `PLANNED` | `INIT-01`, `INIT-07` | Critical | `L` | 2-tenant synthetic isolation test & CSV threshold test pass |
| **INIT-11A** | Compare Wagtail and custom Django using *Best Courses After 12th Science* | Founder / Product Owner | **P1** | `PROPOSED` | Local guide and documents 05 and 08 | High | TBD | Walk through the same claim correction, independent review, private preview, slug rename and rollback on both platforms. Record which steps work out of the box, which need custom work, and the founder's choice with reasons (`CMS-01`). |
| **INIT-11B** | Publish the pilot guide in staging | CMS Engineering Lead | **P1** | `PROPOSED` | `INIT-11A`, `PD-03`, `INIT-09` | High | TBD | With v1 live in staging, an author drafts v2, a reviewer requests and verifies a correction, and a publisher previews and releases it without a frontend deploy. Verify draft privacy, denial of self-approval, the old URL's 301 to the new URL, and rollback to v1 wording and evidence at the new URL. |
| **INIT-11C** | Migrate all four existing guides in staging, including the pilot | Editorial Lead | **P1** | `PROPOSED` | `INIT-11B` | High | TBD | Import all four entries from `guides.js`; rerun and confirm exactly four articles with no duplicates. Reconcile titles, dates, authors, sections, FAQs and images against the originals. Verify claims, course and college links, and the approved destination of each original URL. Record editorial sign-off on all four. |
| **INIT-11D** | Go live with the four CMS-backed guides | Release Lead | **P1** | `PROPOSED` | `INIT-11C`, verified database and media restore drill | High | TBD | Switch public guide delivery to the CMS. Verify all four original URLs reach the approved guides, canonical links and sitemap match, and drafts stay private. Confirm an editor can publish a reviewed correction without a frontend deploy and verify the delivered revision. Record the release and tested recovery procedure. |
| **INIT-12** | Harden bulk CSV/Excel importers with matching/dedup & dry-run reporting; publish regional college cohort | Intelligence / Data | **P1** | `PLANNED` | `INIT-07` | High | `M` | Re-running import creates zero duplicates; regional data verified |
| **INIT-13** | Consolidate UI tokens, replace `alert()` with accessible toasts, keyboard/a11y audit | UI/UX | **P2** | `PROPOSED` | `INIT-08` | Medium | `M` | WCAG 2.1 AA checks pass on Finder, Detail, Compare, and Campus |
| **INIT-14** | Build Intelligence `SourceRegistry`, `CandidateObservation` staging & versioned Core handoff | Intelligence | **P2** | `PROPOSED` | `INIT-12` | High | `L` | Staging review prevents unverified overwrites of Core records |
| **INIT-15** | Migrate media to S3/R2 + CDN with UUID naming, dirty-save guards & strict upload validation | Media / Infra | **P2** | `PROPOSED` | `INIT-06` | Medium | `M` | Invalid files rejected `400`; media served via CDN independently of Django |
| **INIT-16** | Implement Insights privacy-safe funnel analytics & Institutional fee/receipt module | Insights / Institutional | **P2** | `PROPOSED` | `INIT-10`, `INIT-11` | High | `XL` | PII-free article-to-profile metrics; idempotent receipt ledger |
| **INIT-17** | Staff/Institution TOTP MFA, login lockout & DPDP Rule 10 parental consent workflows | Security / Privacy | **P2** | `PROPOSED` | `INIT-10`, Legal review | High | `L` | MFA enforced for staff; DPDP controls ready before May 2027 |
| **INIT-18** | Sandboxed AI extraction & CMS AI drafting assistant (diff-only, human-gated) | Intelligence / CMS | **P3** | `PROPOSED` | `INIT-11`, `INIT-14` | Medium | `L` | AI outputs validated by schema; zero direct write permissions |

Milestone owners above are proposed accountable roles. Existing references to the parent initiative `INIT-11` mean completion through `INIT-11D`. The pilot rename is a staging exercise; production uses the approved URL plan.

---

## 14. Dependency and Execution Architecture

### Key Technical Dependencies
- **Security before Institutional Exposure**: `INIT-01` + `INIT-10` (`InstitutionMembership` & tenant isolation) are hard blockers before any real institution or student PII enters `campus`.
- **Platform Hygiene before Parallel Feature Velocity**: `INIT-02` + `INIT-03` + `INIT-07` (unified repo, pinned dependencies, CI) must precede CMS and multi-tenant feature branches.
- **Core Stability before Editorial & Intelligence Integrations**: `CMS` article links and `Intelligence` handoffs depend on stable `College`/`Course` identifiers, reliable cache invalidation (`INIT-05`), and truthful Core contracts (`INIT-08`, `INIT-09`).
- **Data Staging before AI Automation**: `INT-02` (`CandidateObservation` staging + human review) must exist before attaching any automated AI extraction (`INIT-18`).

### Parallelizable vs. Blocked Workstreams
- **Can Run in Parallel (Phase 0–1)**: Secret/repo cleanup (`INIT-02`, `INIT-03`) alongside VPS infrastructure audit (`INIT-06`) and founder product decisions (`CMS-01`, `PD-03`, initial geography).
- **Critical Path**: `INIT-02/03` → `INIT-05` → `INIT-08/09` → `INIT-11` (CMS & Guides) → `INIT-16` (Insights Analytics); and in parallel after `INIT-03`: `INIT-01` → `INIT-10` (Institutional Tenant Isolation) → Institutional Pilot.

### Diagram 6 — Initiative Dependency Graph

```mermaid
flowchart TB
    I02["INIT-02/03: Repo, Secrets & Env Split"] --> I04["INIT-04: Security Config Hardening"]
    I02 --> I05["INIT-05: Cache & Search Reliability"]
    I02 --> I07["INIT-07: Fix Tests & CI Pipeline"]
    I01["INIT-01: Gate Campus Endpoints"] --> I10["INIT-10: Tenant Membership & Audit Log"]
    I07 --> I10
    I05 --> I08["INIT-08: Real College Detail Tabs"]
    I05 --> I09["INIT-09: Course Routes & Sitemap Fix"]
    I08 --> I11["INIT-11: CMS MVP & Guides Migration"]
    I09 --> I11
    I07 --> I12["INIT-12: Import Hardening & Regional Data"]
    I12 --> I14["INIT-14: Intelligence Staging & Handoff"]
    I11 --> I16["INIT-16: Insights Analytics & Fees"]
    I10 --> I16
    I14 --> I18["INIT-18: Sandboxed AI Assistance"]
    I11 --> I18
```

### Diagram 7 — Critical Path Diagram

```mermaid
flowchart LR
    CP1["Repo & Secrets Cleanup (P0)"] --> CP2["Cache, Search & Config Fixes (P0)"]
    CP2 --> CP3["Core Contracts & Honest Detail UI (P1)"]
    CP3 --> CP4["CMS MVP & Regional Guides (P1)"]
    CP4 --> CP5["Insights Funnel & Ecosystem Expansion (P2)"]
```

### Diagram 8 — Cross-Product Integration Roadmap

```mermaid
flowchart LR
    Core["Phase 1: Core Stable IDs & Contracts"] -->|"Phase 2: Reference Adapter"| CMS["CMS Published Revisions"]
    CMS -->|"Phase 2/5: Guided Discovery"| Insights["Insights Public Guides & Telemetry"]
    Core -->|"Phase 4: Versioned Write API"| Intel["Intelligence Staging & Human Review"]
    Inst["Phase 3: Isolated Institutional Auth & MVP"] -. "Separate Tenant Boundary" .-> Core
```

---

## 15. Milestones and Release Strategy

| Milestone | Business Outcome | Technical Prerequisites & Acceptance Criteria |
|---|---|---|
| **M0: Clean & Secure Baseline** | Safe codebase and verified production posture | Repo unified, secrets rotated, `campus` locked down, live VPS/backups documented (`INIT-01`–`INIT-06`) |
| **M1: Trustworthy Student Discovery (Core v1.1)** | Students see verified data only (no fake metrics or silent mocks) | CI passing (`INIT-07`), real detail tabs (`INIT-08`), fixed search/cache/sitemap/courses (`INIT-05`, `INIT-09`) |
| **M2: Operational CMS & Regional Guides** | Editorial team publishes sourced guides without code deploys | `CMS-01` decided, `EditorialArticle`/`ArticleRevision`/RBAC live, legacy guides migrated, restore drill passed |
| **M3: Institutional Attendance Pilot Ready** | Safe onboarding of first pilot college/coaching center | `InstitutionMembership` + cross-tenant tests + `SecurityAuditLog` + custom threshold export fixed (`INIT-10`) |
| **M4: Verified Data & Intelligence Pipeline** | Repeatable, non-duplicating catalog expansion | `SourceRegistry` + `CandidateObservation` staging + human review handoff (`INIT-12`, `INIT-14`) |
| **M5: Insights & SaaS Expansion** | Measurable organic discovery funnel & recurring SaaS fees | PII-free funnel analytics + idempotent fee/receipt module (`INIT-16`) + DPDP readiness (`INIT-17`) |

### Diagram 9 — Release Milestone Diagram

```mermaid
flowchart LR
    M0["M0: Secure Baseline"] --> M1["M1: Trustworthy Core"]
    M1 --> M2["M2: CMS & Guides"]
    M0 --> M3["M3: Institutional Pilot"]
    M1 --> M4["M4: Intelligence Pipeline"]
    M2 --> M5["M5: Insights & SaaS"]
    M3 --> M5
```

---

## 16. Testing and Quality Assurance Roadmap

Aligned with `14_QA_TESTING.md`:
- **Immediate Fixes (`P1`)**: Fix `SmartRankingLogicTests` (`status='completed'` fixtures), separate mocked Redis unit tests from live Redis/Meilisearch integration tests, and add CI (`pytest`/`manage.py test`, `eslint`, `next build` against mock/staging env).
- **API & Security Tests (`P0`/`P1`)**: Add mandatory tests verifying `401`/`403` for anonymous and wrong-tenant requests across all `campus` and `cms` endpoints, plus contract tests for `/colleges/`, `/search/`, `/compare/`, `/fee-atlas/`, `/predictor/`, and `/report-correction/`.
- **Frontend & E2E Tests (`P1`/`P2`)**: Add Vitest unit tests for `/tools/*` calculators and `CompareContext`, and Playwright E2E smoke tests covering Finder → Detail → Compare, Predictor, Guide → College click-through, and Institutional Attendance marking on desktop and mobile viewports.
- **Migration, Performance & Disaster Recovery Gates (`P1`/`P2`)**: Test migrations forward/backward on anonymized snapshots, benchmark `FeeAtlasAPIView` and `CutoffPredictorAPIView` under larger datasets, and require a dated isolated DB + media restore test before major milestones.

---

## 17. AI-Assisted Development Strategy

AI coding agents can accelerate PathUp's roadmap across repository investigation, test generation, bug remediation, API schema documentation, migration safety reviews, and security audits—**provided strict engineering boundaries hold**:
1. **Architecture & Doc Alignment**: Agents must treat Documents `01`–`14` as shared context and never silently alter product boundaries, schemas, or deployment topologies without updating documentation.
2. **Inspect Before Editing**: Agents must verify actual file paths and runtime configurations (`Path_Up/` vs `next_frontend/`) before modifying code.
3. **Mandatory Human Review & Testing**: All AI-generated code, migrations, and security changes must pass CI and human code review.
4. **Hard Prohibitions**: Agents must **never** expose secrets, disable auth/permission/tenant checks to pass tests, run destructive DB scripts (`reset_db_script.py`), or alter production configurations autonomously.

---

## 18. Resource and Operational Constraints

- **Verified Gaps in Resource Visibility**: Team size, available weekly engineering hours, hosting/AI budgets, and dedicated editorial/research staffing are **not documented in the repository** and are treated as **assumptions requiring founder confirmation**.
- **Design Consequences**: Because capacity is unconfirmed (likely lean/founder-led given single-VPS setup and commit history), the roadmap strictly avoids:
  - Running five product builds in parallel.
  - Microservice splits or Kubernetes orchestration.
  - Building custom WYSIWYG editors or autonomous AI agents before stabilizing the Django modular monolith and data foundation.

---

## 19. Product Validation and Business Milestones

Technical completion does not prove product-market fit. Each product track requires explicit validation gates:
- **Student Discovery (`Core` / `Insights`)**: Validate with real higher-secondary students in target launch regions (`Kerala` / `Bengaluru`) that college fees (annual vs. total), eligibility, and guide-to-profile navigation are clear on mobile without sign-up friction.
- **Institutional (`Acadamix / campus`)**: Validate onboarding effort, daily teacher attendance marking adoption, and willingness to pay/renew with `1–3` scoped pilot institutions before investing in fee ledgers or parent portals.
- **Data & Intelligence**: Validate how much manual verification effort is saved per 100 updated college records without sacrificing factual accuracy.
- **Commercial Hypotheses (`01_PRODUCT_OVERVIEW.md`)**: Treat admission referrals, study-abroad/loan/hostel commissions, and Institutional SaaS pricing as untested hypotheses until signed partner agreements and paid invoices exist.

---

## 20. Success Metrics and Progress Measurement

*(Numeric targets are marked `NEEDS DEFINITION` pending founder/baseline measurement—no vanity targets fabricated.)*

| KPI Name | Meaning & Calculation | Source | Cadence | Owner | Target |
|---|---|---|---|---|---|
| **CI Pass & Security Gate Rate** | % of PRs passing tests, lint, and `pip-audit`/`npm audit` | GitHub Actions CI | Per PR | Engineering Lead | `100%` (proposed gate) |
| **Core Data Freshness & Completeness** | % of published colleges with verified fee, course, and non-stale verification date | MySQL `colleges` | Weekly | Data Owner | `NEEDS DEFINITION` |
| **Correction Turnaround Time** | Median time from `CollegeCorrectionReport` `pending` → `resolved` | MySQL `CollegeCorrectionReport` | Weekly | Catalogue Ops | `NEEDS DEFINITION` |
| **Guide-to-Profile Discovery CTR** | `(Eligible guide sessions with ≥1 Core profile click) / (Eligible guide sessions)` | Insights Telemetry (`PROPOSED`) | Weekly | Insights Owner | `NEEDS DEFINITION` |
| **Search Zero-Result & Outage Rate** | % of `/colleges/search/` queries returning 0 hits vs. Meilisearch errors | API / Logs | Weekly | Core Owner | `NEEDS DEFINITION` |
| **Institutional Pilot Weekly Active Batches** | Count of batches with ≥1 marked `AttendanceSession` per week | MySQL `campus` | Weekly | Institutional Owner | `NEEDS DEFINITION` |
| **Restore Verification Recency** | Days since last successful isolated DB + media restore test | Ops Runbook Log | Monthly / Per Release | Platform Owner | `≤ 30 days` (proposed) |

---

## 21. Risks and Mitigation Strategy

### Diagram 10 — Roadmap Risk Overview

```mermaid
flowchart LR
    R1["Scope Overload (5 Products at Once)"] -->|"Mitigate"| M1["Strict Phase Gating (P0/P1 First)"]
    R2["Campus PII Breach"] -->|"Mitigate"| M2["Gate Campus Now + Tenant Isolation Before Pilot"]
    R3["Stale / Fake College Data"] -->|"Mitigate"| M3["Remove Hardcoded Tabs + Provenance Review"]
    R4["VPS / Unbacked Single Point of Failure"] -->|"Mitigate"| M4["Repo/IaC Hygiene + Tested Restore Drills"]
```

| Risk | Likelihood | Impact | Affected Initiatives | Mitigation Strategy | Status |
|---|---|---|---|---|---|
| **Too many simultaneous products stretching lean capacity** | **High** | **High** | All (`Phases 2–5`) | Enforce sequential gating: secure & stabilize Core + `campus` auth before building Intelligence or Insights dashboards | Active Risk |
| **Student PII leak via unauthenticated `campus` APIs** | **High** | **Critical** | `INIT-01`, `INIT-10` | Gate/disable `campus` routes immediately (`P0`); require `InstitutionMembership` + cross-tenant CI tests | **Critical Open** |
| **Loss of student trust from hardcoded mock metrics** | **High** | **High** | `INIT-08`, `INIT-09` | Prioritize `CORE-01` & `CORE-04` in Phase 1; surface "Not verified" instead of fake numbers | Active Risk |
| **Silent production data loss (unverified backups & VPS config)** | **Medium** | **Critical** | `INIT-06` | Complete Phase 0 infra audit and execute isolated restore drill before major migrations | `NEEDS VERIFICATION` |
| **Institutional pilot churn due to missing workflows** | **Medium** | **High** | `INST-02`–`04` | Co-design onboarding with 1–3 pilot institutions before building complex fee/receipt ledgers | Open |
| **AI hallucination / prompt injection corrupting Core data** | **Medium** | **High** | `INIT-18` | Defer AI until `INT-02` staging + human review gates exist | Controlled |

---

## 22. Deferred and Rejected Initiatives

| Initiative | Classification | Rationale & Reconsideration Criteria |
|---|---|---|
| **Microservices / Kubernetes Decomposition** | `REJECTED` (for current stage) | Operational overhead outweighs benefits for a lean team; keep Django modular monolith until measured bottlenecks require extraction (`ADR-01` in `03_SYSTEM_ARCHITECTURE.md`) |
| **Native Mobile Applications (iOS / Android)** | `DEFERRED` (**P4**) | Premature maintenance burden while web mobile UX, Core data, and CMS are stabilizing; reconsider after web retention & institutional usage validate demand |
| **Autonomous AI Career Counselor / Chatbot** | `DEFERRED` (**P4**) | High hallucination/liability risk without verified data & human review; reconsider only after `Core` & `Intelligence` foundations mature |
| **Unvalidated Referral Marketplaces (Banking, Hostels, Visa, Study Abroad)** | `DEFERRED` (**P4**) | Revenue hypotheses (`01_PRODUCT_OVERVIEW.md`) with zero partner contracts or legal/compliance workflows; reconsider after Core traffic & commercial agreements are signed |
| **Complex Campus Modules (Hostel, Transport, Alumni, Payroll)** | `DEFERRED` (**P4**) | Avoid ERP bloat before `Attendance` and core `Fee/Receipt` pilots prove retention |

---

## 23. Roadmap Governance and Change Management

1. **Intake Gate**: Any new feature idea enters as `PROPOSED` with a stated user problem, target product (`Core`/`CMS`/`Insights`/`Intelligence`/`Institutional`), dependencies, and security/data impact—never directly into active development.
2. **Approval Separation**: Product owner approves scope/priority; Architecture approves boundary/schema impact; Security approves data/auth changes; Operations approves infra/recovery impact.
3. **Priority Reassessment**: Review backlog priorities at the end of every phase (or upon incident/pilot feedback) using observed metrics rather than assumptions.
4. **Scope Freeze per Phase**: Once a phase starts, unapproved additions defer to the next phase unless classified `P0` security/outage.

---

## 24. Implementation Status and Planning Matrix

| Initiative | Product | Current Status | Priority | Target Phase | Dependencies | Approval Status |
|---|---|---|---|---|---|---|
| Repo, secrets & `.bat`/launcher reconciliation (`INIT-02`, `INIT-03`) | Platform / Security | `PLANNED` | **P0** | Phase 0 | None | `APPROVED` (Audit Baseline) |
| Lock down `/api/campus/*` & fix CORS/Sentry PII (`INIT-01`, `INIT-04`) | Institutional / Security | `PLANNED` | **P0** | Phase 0 | `INIT-03` | `APPROVED` (Security Baseline) |
| Production VPS & backup restore verification (`INIT-06`) | Infrastructure | `NEEDS VERIFICATION` | **P0** | Phase 0 | Founder access | `PENDING APPROVAL` |
| Fix `@cache_page` invalidation, search sync & Meili escaping (`INIT-05`) | Core / Search | `PLANNED` | **P0** | Phase 1 | `INIT-03` | `APPROVED` |
| Fix tests & set up CI pipeline (`INIT-07`) | QA / Platform | `PLANNED` | **P1** | Phase 1 | `INIT-03` | `APPROVED` |
| Replace hardcoded detail tabs & fix `courseApi`/fallbacks/`sitemap.js` (`INIT-08`, `INIT-09`) | Core | `PARTIALLY IMPLEMENTED` | **P1** | Phase 1 | `INIT-05` | `PENDING APPROVAL` |
| `InstitutionMembership` tenant isolation & attendance pilot hardening (`INIT-10`) | Institutional | `PARTIALLY IMPLEMENTED` | **P1** | Phase 3 | `INIT-01`, `INIT-07` | `PENDING APPROVAL` |
| CMS MVP (`EditorialArticle`, revisions, RBAC, guides migration) (`INIT-11`) | CMS / Insights | `PROPOSED` | **P1** | Phase 0 comparison; Phase 2 delivery | 11A resolves `CMS-01`; 11B requires `PD-03` and `INIT-09` | `PENDING APPROVAL` |
| Regional data quality, importer hardening & correction SLAs (`INIT-12`) | Intelligence / Core | `PARTIALLY IMPLEMENTED` | **P1** | Phase 1/2 | `INIT-07` | `PENDING APPROVAL` |
| Intelligence `SourceRegistry` & `CandidateObservation` staging (`INIT-14`) | Intelligence | `PROPOSED` | **P2** | Phase 4 | `INIT-12` | `NOT APPROVED` |
| Object storage (`R2`/`S3`) & media hardening (`INIT-15`) | Media / Infra | `PROPOSED` | **P2** | Phase 2/3 | `INIT-06` | `NOT APPROVED` |
| Insights funnel telemetry & Institutional fee/receipt ledger (`INIT-16`) | Insights / Institutional | `PROPOSED` | **P2** | Phase 5 | `INIT-10`, `INIT-11` | `NOT APPROVED` |
| MFA, DPDP parental consent & retention tooling (`INIT-17`) | Security / Privacy | `PROPOSED` | **P2** | Phase 3/5 | `INIT-10`, Legal review | `NOT APPROVED` |
| Sandboxed AI extraction & CMS drafting assistant (`INIT-18`) | Intelligence / CMS | `PROPOSED` | **P3** | Phase 4 | `INIT-11`, `INIT-14` | `NOT APPROVED` |
| Mobile apps, AI counselor & unvalidated partner marketplaces | Ecosystem | `DEFERRED` | **P4** | Deferred | Commercial validation | `NOT APPROVED` |

---

## 25. Open Decisions and Founder Confirmation

| Decision ID | Question | Options | Recommendation | Consequences & Dependencies | Status |
|---|---|---|---|---|---|
| **DEC-01 (`CMS-01`)** | Which CMS foundation will PathUp use? | Wagtail vs. custom Django `cms` app + Tiptap/JSON blocks | Evaluate 1-article spike on both; favor custom Django `cms` if tight Core/Evidence integration outweighs Wagtail's built-in UI | Resolved by `INIT-11A`; required for `INIT-11B` | `PENDING APPROVAL` |
| **DEC-02 (`PD-03`)** | How should `/guides/*` transition? | Keep `/guides/*`, redirect to `/insights/*`, or run both | Keep `/guides/*` or clean `301` redirect to `/insights/*` with unified canonical host `pathup.in` | Affects SEO, sitemap, and `INIT-11` | `PENDING APPROVAL` |
| **DEC-03 (`PD-01`)** | Deployment topology for Core, CMS & Intelligence? | Shared Django monolith vs. Core+CMS shared + isolated Intelligence | Keep Core+CMS+Campus in modular Django monolith initially; isolate heavy Intelligence workers via separate queue/service later | Affects Phase 2 & 4 infra | `PENDING APPROVAL` |
| **DEC-04** | What is the authoritative production repo & host topology? | `Path_Up` (`10d09e7`) vs. parent `3ed1869` split-settings; Vercel vs. VPS for Next.js | Reconcile into one canonical backend + frontend repo pair and document live hosts | Blocks Phase 0 exit | `PENDING APPROVAL` |
| **DEC-05** | First Institutional pilot scope & target customer? | Coaching center vs. school vs. degree college; Attendance-only vs. Attendance+Fees | Start with Attendance-only pilot at 1–2 friendly institutions after `INST-01` tenant isolation | Sets Phase 3 scope & DPDP legal scope | `PENDING APPROVAL` |
| **DEC-06** | Initial launch geography & data completeness criteria? | Kerala + Bengaluru vs. pan-India | Focus first on Kerala & Bengaluru (`01_PRODUCT_OVERVIEW.md`, `06_PATHUP_INSIGHTS.md`) | Guides `INIT-12` data acquisition | `PENDING APPROVAL` |
| **DEC-07** | Engineering capacity, budget & target milestones? | Founder-defined staffing & hosting/AI budget | Establish realistic weekly capacity before assigning calendar dates | Blocks sprint/date commitments | `PENDING APPROVAL` |

---

## 26. Roadmap Glossary

- **Baseline**: The verified current state of code, schemas, and infrastructure documented in `02_EXISTING_SYSTEM_AUDIT.md`.
- **Critical Path**: The sequence of dependent initiatives whose completion directly determines minimum time-to-milestone.
- **Exit Condition**: Objective, verifiable evidence required to close a development phase.
- **T-Shirt Sizing (`S`/`M`/`L`/`XL`)**: Provisional relative effort grouping used when team velocity and calendar capacity are unconfirmed.
- **Tenant Isolation**: Guaranteeing that institutional data, jobs, and exports are strictly scoped to an authorized `Institution`.
- **Truthfulness / Honest Empty State**: Displaying "Not verified" or empty states rather than hardcoded placeholder metrics when DB records are absent.

---

## 27. References

- **Architecture & Planning Documents**:
  - [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/01_PRODUCT_OVERVIEW.md)
  - [02_EXISTING_SYSTEM_AUDIT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/02_EXISTING_SYSTEM_AUDIT.md)
  - [03_SYSTEM_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/03_SYSTEM_ARCHITECTURE.md)
  - [04_PATHUP_CORE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/04_PATHUP_CORE.md)
  - [05_PATHUP_CMS_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/05_PATHUP_CMS_ARCHITECTURE.md)
  - [06_PATHUP_INSIGHTS.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/06_PATHUP_INSIGHTS.md)
  - [07_PATHUP_INTELLIGENCE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/07_PATHUP_INTELLIGENCE.md)
  - [08_DATABASE_DESIGN.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/08_DATABASE_DESIGN.md)
  - [09_SECURITY_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/09_SECURITY_ARCHITECTURE.md)
  - [10_INFRASTRUCTURE_DEPLOYMENT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md)
  - [11_UI_UX_DESIGN_SYSTEM.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/11_UI_UX_DESIGN_SYSTEM.md)
  - [12_DEVELOPMENT_ROADMAP.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/12_DEVELOPMENT_ROADMAP.md)
  - [13_API_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/13_API_ARCHITECTURE.md)
  - [14_QA_TESTING.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/14_QA_TESTING.md)
- **Source & Task Evidence**:
  - [task.md](file:///c:/Users/anandhu/pathupu_test_antigravity/task.md), [settings.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/settings.py), [colleges/views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/views.py), [campus/views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/views.py), [api.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/api.js), [courseApi.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/courseApi.js), [guides.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/data/guides.js)
