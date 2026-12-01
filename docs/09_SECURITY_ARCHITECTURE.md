# 09 — PathUp Security Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Security Overview](#2-executive-security-overview)
- [3. Security Scope and System Boundaries](#3-security-scope-and-system-boundaries)
- [4. Users, Roles and Trust Boundaries](#4-users-roles-and-trust-boundaries)
- [5. Security Threat Model](#5-security-threat-model)
- [6. Identity and Authentication Architecture](#6-identity-and-authentication-architecture)
- [7. Authorization and Permission Architecture](#7-authorization-and-permission-architecture)
- [8. Institutional Multi-Tenant Security](#8-institutional-multi-tenant-security)
- [9. Student Privacy and Personal Data Protection](#9-student-privacy-and-personal-data-protection)
- [10. Database Security Architecture](#10-database-security-architecture)
- [11. API Security Architecture](#11-api-security-architecture)
- [12. Frontend Security Architecture](#12-frontend-security-architecture)
- [13. Input Validation and Injection Protection](#13-input-validation-and-injection-protection)
- [14. File Upload and Media Security](#14-file-upload-and-media-security)
- [15. External Integration Security](#15-external-integration-security)
- [16. AI and Research Security Architecture](#16-ai-and-research-security-architecture)
- [17. Infrastructure and Network Security](#17-infrastructure-and-network-security)
- [18. Secrets and Configuration Management](#18-secrets-and-configuration-management)
- [19. Logging, Monitoring and Security Auditing](#19-logging-monitoring-and-security-auditing)
- [20. Application and Dependency Security](#20-application-and-dependency-security)
- [21. Secure Development Lifecycle](#21-secure-development-lifecycle)
- [22. Backup and Recovery Security](#22-backup-and-recovery-security)
- [23. Security Incident Response](#23-security-incident-response)
- [24. Security Testing and Verification](#24-security-testing-and-verification)
- [25. Threat and Risk Register](#25-threat-and-risk-register)
- [26. Security Implementation Status Matrix](#26-security-implementation-status-matrix)
- [27. Security Technical Debt and Limitations](#27-security-technical-debt-and-limitations)
- [28. Security Roadmap](#28-security-roadmap)
- [29. Compliance and Standards Mapping](#29-compliance-and-standards-mapping)
- [30. Security Glossary](#30-security-glossary)
- [31. References](#31-references)

---

## 1. Document Information

| Attribute | Value |
|---|---|
| **Document Title** | PathUp Security Architecture |
| **Document ID** | `PATHUP-DOC-09` |
| **Version** | `2.0` |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Document Status** | Complete (Evidence-Based Baseline & Target Security Architecture) |
| **Security Review Scope** | Full PathUp ecosystem: `next_frontend/`, `Path_Up/pathup_backend/` (`colleges`, `campus`, `pathup_backend`), MySQL, Redis, Meilisearch, media handling, deployment scripts, and planned CMS / Insights / Intelligence / Institutional expansions |
| **Intended Audience** | Security Architects, Software Architects, Backend/Frontend Developers, DevOps Engineers, Database Engineers, AI Engineers, Security Reviewers, AI Coding Agents |
| **Related Documentation** | [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/01_PRODUCT_OVERVIEW.md), [02_EXISTING_SYSTEM_AUDIT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/02_EXISTING_SYSTEM_AUDIT.md), [03_SYSTEM_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/03_SYSTEM_ARCHITECTURE.md), [04_PATHUP_CORE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/04_PATHUP_CORE.md), [05_PATHUP_CMS_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/05_PATHUP_CMS_ARCHITECTURE.md), [06_PATHUP_INSIGHTS.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/06_PATHUP_INSIGHTS.md), [07_PATHUP_INTELLIGENCE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/07_PATHUP_INTELLIGENCE.md), [08_DATABASE_DESIGN.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/08_DATABASE_DESIGN.md), [09_SECURITY_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/09_SECURITY_ARCHITECTURE.md) |

**Repositories & Configurations Inspected**:
- Parent workspace (`c:\Users\anandhu\pathupu_test_antigravity`, commit `3ed1869`): `next_frontend/`, `.gitignore`, Windows launch scripts (`run website.bat`, `run_backend.bat`).
- Nested backend repository (`Path_Up/`, commit `10d09e7`): `pathup_backend/settings.py`, `urls.py`, `celery.py`, `colleges/`, `campus/`, `.gitignore`, `clear_redis_cache.sh`, `reset_db_script.py`, `Path_Up/venv` package inventory.

---

## 2. Executive Security Overview

PathUp operates across two distinct sensitivity tiers: **anonymous public educational discovery** (`PathUp Core` & static `Guides`) and **identifiable institutional & operational records** (`PathUp Institutional / campus`, admin accounts, lead submissions, and future CMS/Intelligence workflows).

### Core Security Objectives
1. **Strict Tenant & Student Record Isolation**: Guarantee zero cross-institution data access and enforce authenticated, role-scoped access to all `campus` student rosters, attendance marks, and exports.
2. **Confidentiality of Secrets & Credentials**: Eliminate hardcoded credentials from repositories, enforce environment/secret-manager injection, and keep restricted tokens out of client bundles and telemetry.
3. **Integrity of Canonical Educational Data**: Ensure neither public users, unverified external sources, nor AI research assistants can modify published college/cutoff facts without authorized human review.
4. **Student Privacy & Data Minimization**: Allow anonymous discovery without sign-up walls, minimize collection of personal data (especially for under-18 higher-secondary students), and prepare technical controls for India's DPDP Act, 2023 and DPDP Rules, 2025.

### Current Security Posture (Verified Baseline)
- **Implemented Controls**: Django session authentication & CSRF protection on `/admin/`; `SecurityMiddleware`, `X_FRAME_OPTIONS = 'DENY'`, `SECURE_CONTENT_TYPE_NOSNIFF = True`, `SECURE_REFERRER_POLICY`, and `SECURE_PROXY_SSL_HEADER` in `settings.py`; matching security headers in `next.config.mjs`; DRF `AnonRateThrottle` / `UserRateThrottle` and `SearchRateThrottle`; Redis IP-based view-count guard (`view_guard`); CSV formula-injection escaping (`_csv_safe`) in `AttendanceExportCSVAPIView`; Pillow re-encoding for uploaded images.
- **Critical & High Security Concerns**:
  1. **Unauthenticated Institutional APIs**: All `campus` routes (`/api/campus/overview/`, `/api/campus/attendance/mark/`, `/api/campus/attendance/export/`) execute with no authentication or tenant permission checks (`AllowAny`).
  2. **Hardcoded Secrets in Source**: `Path_Up/pathup_backend/pathup_backend/settings.py` contains a hardcoded `SECRET_KEY` and MySQL database password; `reset_db_script.py` contains a hardcoded MySQL `root` password; `Path_Up/.gitignore` ignores `pathup_backend/.env` rather than `Path_Up/pathup_backend/.env` due to directory nesting.
  3. **Permissive CORS in Production Mode**: `CORS_ALLOW_ALL_ORIGINS = True` is active alongside `DEBUG = False`.
  4. **Unescaped Search Filter Construction**: `CollegeSearchAPIView` interpolates `city`, `state`, and `course` query parameters directly into Meilisearch filter strings.
  5. **Unverified Production Perimeter**: Live Ubuntu VPS firewall rules, Nginx reverse proxy config, TLS termination, SSH hardening, Redis/Meilisearch port binding, and backup encryption are absent from the repository and **NEEDS VERIFICATION**.

---

## 3. Security Scope and System Boundaries

| Product / Layer | Primary Data Assets | Trust Zone | Current Security Boundary |
|---|---|---|---|
| **PathUp Core** (`colleges` + `next_frontend`) | Public college profiles, courses, fees, cutoffs, correction reports | Public Web ↔ Public API | `College.published` manager; read-only GETs + throttled correction POST |
| **PathUp CMS** (`Django Admin` + `PROPOSED cms`) | Draft/published articles, taxonomy, editorial media, audit logs | Restricted Staff Boundary | Currently Django `/admin/` (`is_staff`) + static `guides.js`; RBAC & preview isolation `PROPOSED` |
| **PathUp Insights** (`guides` + `PROPOSED analytics`) | Public guides, aggregated click/session telemetry | Public Read / Aggregated Metrics | Static pages today; privacy-aware aggregated telemetry `PROPOSED` |
| **PathUp Intelligence** (`PROPOSED` + CLI importers) | External source URLs, raw prospectuses, candidate facts | Isolated Research Boundary | Currently manual `import_colleges`/`import_excel_data` CLI; sandboxed extraction `PROPOSED` |
| **PathUp Institutional** (`campus` + `/campus`, `/solutions`) | `Institution`, `AcademicBatch`, `CampusStudent` PII, `AttendanceRecord`, `InstitutionDemoLead` | Restricted Multi-Tenant Boundary | **Gap**: Currently unauthenticated in `campus/views.py`; strict tenant auth `PLANNED` |
| **Shared Data & Workers** (MySQL, Redis, Meilisearch, Celery, Media) | Relational source of truth, cache/ZSETs, search index, WebP uploads | Private Internal Tier | Host/network isolation `NEEDS VERIFICATION`; shared Redis DB 1 risks key collision |
| **External Integrations** (Sentry, Cloudflare, Ngrok, AI `PROPOSED`) | Error traces, HTTP traffic, LLM prompts/responses | External Egress / Edge | `SENTRY_DSN` conditional (`send_default_pii=True` risk); AI boundaries `PROPOSED` |

**Cross-Product Blast Radius**: Because `colleges` and `campus` share one Django process, one MySQL database (`pathup_db`), and one Redis instance (`127.0.0.1:6379`), a compromise of Django `SECRET_KEY`, database credentials, or an unauthenticated `campus` write path affects the shared runtime unless logical, permission, and credential boundaries are enforced.

---

## 4. Users, Roles and Trust Boundaries

| Identity Type | Category | Resources Accessed | Permitted Actions | Authentication & Authorization |
|---|---|---|---|---|
| **Public Visitor / Anonymous Student** | Public | Core pages, Fee Atlas, Predictor, Compare, `/tools/*`, Guides | Read published data; submit correction report or demo lead | None (`AllowAny` + `AnonRateThrottle`) |
| **Authenticated Student** (`PROPOSED`) | Human (External) | Own saved lists/profile; own Campus attendance view (if institutional) | Read/update own profile & consent preferences | `PROPOSED` session/token + object-ownership check |
| **Parent / Guardian** (`PROPOSED`) | Human (External) | Verifiable consent flow & permitted ward attendance summary | Grant/revoke DPDP consent for under-18 child | `PROPOSED` verified guardian identity + ward link |
| **Teacher / Institutional Staff** (`PROPOSED`) | Human (Tenant) | Assigned `AcademicBatch` rosters and `AttendanceSession`s | Mark/edit attendance & export CSV for assigned batches only | `PROPOSED` institutional auth + batch membership |
| **Institution Admin** (`PROPOSED`) | Human (Tenant) | Own `Institution` batches, students, staff roles, thresholds | Manage tenant roster, staff roles, and attendance exports | `PROPOSED` institutional auth + `institution_admin` role |
| **CMS Author / Editor / Reviewer / Publisher** (`PROPOSED`) | Human (Internal) | Draft articles, media library, review queues | Separated by duty: Author drafts; Reviewer approves facts; Publisher publishes | `PROPOSED` internal staff auth + granular Django RBAC |
| **Data Researcher** (`PROPOSED`) | Human (Internal) | Intelligence staging workspace & source registry | Collect/verify candidate facts; submit Core handoff proposals | `PROPOSED` restricted internal auth (no direct prod DB write) |
| **Platform Operator / Super Admin** | Human (Privileged) | Django `/admin/`, VPS/DB/Redis/Meilisearch ops | System config, user/role admin, audited break-glass tenant support | Django `is_staff`/`is_superuser` (`IMPLEMENTED`); MFA & audit `PROPOSED` |
| **Celery Workers & Beat** | Service Identity | MySQL, Redis (DB 0/1/2), Meilisearch | Execute indexing, trending ZSET rebuilds, SEO precompute | Internal broker/network (`NEEDS VERIFICATION`); scoped service creds `PROPOSED` |

### Diagram 1 — Complete PathUp Security Boundary Diagram

```mermaid
flowchart TB
    subgraph UntrustedZone ["Untrusted Public Zone"]
        Visitor["Public Visitor / Student"]
        TenantUser["Institution Staff (PROPOSED Auth)"]
        AdminBrowser["Internal Staff / Admin Browser"]
    end

    subgraph EdgeZone ["Edge & Frontend Zone"]
        CF["Cloudflare / TLS Edge (Inferred)"]
        NextFE["Next.js 16 Frontend (SSR + Client)"]
        Proxy["Nginx Reverse Proxy (Unverified)"]
    end

    subgraph AppZone ["Application Trust Boundary (Django 6 + DRF)"]
        PublicAPI["Public Core & SEO APIs (colleges)"]
        CampusAPI["Campus APIs (CURRENTLY UNAUTHENTICATED - CRITICAL GAP)"]
        AdminPanel["Django Admin + Jazzmin (/admin/)"]
        ProposedAuth["PROPOSED Auth, RBAC & Tenant Membership Layer"]
        CeleryW["Celery Worker & Beat"]
    end

    subgraph DataZone ["Restricted Data & Storage Zone"]
        MySQL[("MySQL: pathup_db")]
        Redis[("Redis DB 0/1/2")]
        Meili[("Meilisearch :7700")]
        Media["Local Disk MEDIA_ROOT"]
    end

    subgraph ExternalZone ["External Services"]
        Sentry["Sentry (send_default_pii=True if DSN set)"]
        AIProvider["PROPOSED AI Provider (Isolated)"]
    end

    Visitor -->|"HTTPS"| CF --> NextFE
    TenantUser -->|"HTTPS"| CF --> NextFE
    AdminBrowser -->|"HTTPS"| CF --> Proxy --> AdminPanel
    NextFE -->|"REST JSON"| Proxy
    Proxy --> PublicAPI
    Proxy --> CampusAPI
    CampusAPI -. "PLANNED Guard" .-> ProposedAuth
    PublicAPI --> MySQL
    PublicAPI --> Redis
    PublicAPI --> Meili
    CampusAPI --> MySQL
    AdminPanel --> MySQL
    AdminPanel --> Media
    CeleryW --> MySQL
    CeleryW --> Redis
    CeleryW --> Meili
    AppZone -. "Conditional" .-> Sentry
    CeleryW -. "PROPOSED Research" .-> AIProvider
```

---

## 5. Security Threat Model (STRIDE)

**Primary Assets**:
1. `CampusStudent` PII & `AttendanceRecord` / `InstitutionDemoLead` data (`campus` DB).
2. Hardcoded/runtime credentials (`SECRET_KEY`, MySQL creds, Meilisearch master key, Sentry DSN).
3. Canonical catalogue integrity (`College`, `CollegeCourse`, `ExamCutoff` in `colleges` DB).
4. Admin & future CMS editorial accounts (`auth.User`, sessions).
5. Availability of APIs, Redis, MySQL, and Meilisearch.

### Diagram 2 — PathUp Threat Model Overview

```mermaid
flowchart LR
    T1["External Attacker"] -->|"No Auth on /api/campus/*"| A1["Campus Student PII & Attendance"]
    T2["Repo / Secret Exposure"] -->|"Hardcoded SECRET_KEY & DB Creds"| A2["Session Forgery & Direct DB Access"]
    T3["Abusive Bot / Scraper"] -->|"Unescaped Meili Filter / Low Throttles"| A3["Search Manipulation & SSR 429 DoS"]
    T4["Compromised Staff / Author"] -->|"No Publish RBAC or Audit Log"| A4["Unauthorized Profile/Guide Tampering"]
    T5["Untrusted External Web / PDF"] -->|"PROPOSED Prompt Injection"| A5["Corrupted Candidate Facts / Tool Abuse"]
```

| Threat & STRIDE Category | Target Asset | Attack Scenario & Preconditions | Potential Impact | Existing Control | Recommended Mitigation | Residual Risk (Post-Mitigation) |
|---|---|---|---|---|---|---|
| **T-01: Unauthenticated Campus Access** (Information Disclosure / Tampering) | `CampusStudent`, `AttendanceRecord` | External user calls `GET /api/campus/overview/`, `GET /api/campus/attendance/export/?batch_id=1`, or `POST /api/campus/attendance/mark/` directly. No auth required. | Full student roster leak and unauthorized attendance tampering across all institutions. | `AnonRateThrottle` (`100/day`) only; `mark` checks `student in batch`. | Require DRF auth + active `InstitutionMembership` + role permission on every `campus` endpoint immediately. | **Low** |
| **T-02: Hardcoded Secrets & Weak Gitignore** (Elevation of Privilege) | `SECRET_KEY`, MySQL creds, `reset_db_script.py` | Anyone with repo read access obtains Django `SECRET_KEY` (enabling session/token forgery if cookies leaked) and DB credentials (`pathup_user`, `root`). | Session forgery, direct DB compromise, or accidental DB drop. | None in `Path_Up/settings.py`. | Move all secrets to env/secrets manager, rotate exposed keys, delete `reset_db_script.py`, fix `.gitignore` paths. | **Low** |
| **T-03: Permissive CORS + Missing Cookie Flags** (Spoofing / Info Disclosure) | User/Admin API responses & sessions | `CORS_ALLOW_ALL_ORIGINS = True` allows any malicious origin to make cross-origin requests; `SESSION_COOKIE_SECURE` not set. | Cross-origin data reading; session cookie risk over non-HTTPS hops. | `CSRF_TRUSTED_ORIGINS` set; `X_FRAME_OPTIONS = 'DENY'`. | Set `CORS_ALLOW_ALL_ORIGINS = False`, whitelist exact frontend domains, enable `SESSION_COOKIE_SECURE` & `CSRF_COOKIE_SECURE`. | **Low** |
| **T-04: Meilisearch Filter Injection & Unhandled Int Cast** (Tampering / DoS) | `CollegeSearchAPIView` | Caller sends quotes in `?city=Pune' OR ...` or non-integer `?limit=abc`. | Malformed search filter evaluation or unhandled `500 ValueError`. | `SearchRateThrottle` (`30/min`); `try/except` around `index.search`. | Allowlist/escape filter values; safely parse `limit`/`offset` with bounds and `400` response. | **Low** |
| **T-05: Unaudited Admin / CMS Mutations** (Repudiation / Tampering) | `College.status`, future `EditorialArticle` | Any `is_staff` user toggles `toggle_status_view` without granular publish permission or immutable audit trail. | Unreviewed or malicious publication of false college data/deadlines. | Django admin login & basic `django_admin_log`. | Enforce `can_publish` permission, review workflow, and immutable audit log. | **Low–Medium** |
| **T-06: Prompt Injection & Unverified AI Output** (`PROPOSED` Tampering) | PathUp Intelligence & Core records | Malicious text on scraped college site instructs AI extractor to alter fees/links or invoke write tools. | Poisoned college data published to students. | AI pipeline not yet implemented. | Treat retrieved text as untrusted data, restrict AI tools to read/propose-only, require human approval before Core write. | **Medium** |

---

## 6. Identity and Authentication Architecture

### Current Implementation (Verified)
- **Backend Identity Model**: Default `django.contrib.auth.models.User` and `Group`. No custom user model, student account model, or institution user model exists.
- **Mechanisms**:
  - `/admin/`: Django `SessionMiddleware` + `AuthenticationMiddleware` (username/password login, PBKDF2 default password hashing, Django `AUTH_PASSWORD_VALIDATORS` enabled in `settings.py:132-145`).
  - `/api-auth/`: `rest_framework.urls` mounted in `urls.py:26` (DRF browsable API session login).
  - **API Endpoints**: `REST_FRAMEWORK` in `settings.py` defines no `DEFAULT_AUTHENTICATION_CLASSES` (DRF defaults to `SessionAuthentication` and `BasicAuthentication`). Next.js (`src/lib/api.js`) sends **no** auth headers or cookies.
  - **MFA / Password Reset / Lockout**: Not configured in `settings.py` or installed packages (`django-allauth`, `simplejwt`, `django-axes`, `django-otp` are absent).

### 6.1 Authentication Strategy (`PROPOSED`)
- **Single Identity Core, Scoped Sessions/Tokens**: Keep Django's centralized `User` identity (migrated to a custom `AbstractUser` or linked `UserProfile` before scaling user accounts) rather than deploying fragmented auth servers per product.
- **Staff / CMS / Intelligence Auth**: Django session cookies (`HttpOnly`, `Secure`, `SameSite=Lax`) over HTTPS + mandatory **TOTP/WebAuthn MFA** (`django-otp` or `allauth` MFA) for all privileged staff (`is_staff`, CMS publishers, Intelligence reviewers).
- **Institutional (`campus`) Auth**: Short-lived JWTs (`djangorestframework-simplejwt` with refresh rotation & token blacklisting) or `HttpOnly` SameSite cookies via Next.js server proxy, bound to active `InstitutionMembership`.
- **Public Core Discovery**: Remain **100% authentication-free** for reading colleges, courses, fee atlas, predictor, and guides (`01_PRODUCT_OVERVIEW.md`).

### 6.2 Credential & Token Protection
- Store passwords using Django's `PBKDF2PasswordHasher` or `Argon2PasswordHasher` (`PROPOSED` upgrade).
- Never store JWT access/refresh tokens in `localStorage` (mitigates XSS token theft); prefer `HttpOnly`, `Secure`, `SameSite=Lax` cookies.
- Password reset tokens must be single-use, time-limited (`PASSWORD_RESET_TIMEOUT`), and transmitted solely via TLS.

### 6.3 Authentication Abuse Protection
- **Current**: None on `/admin/login/` (no brute-force lockout or login rate limiting; DRF throttles do not apply to Django Admin views).
- **Recommended (`PROPOSED`)**: Rate-limit login endpoints (Nginx/Cloudflare rate limit + `django-axes` or Redis exponential backoff), alert on repeated failed admin logins, and invalidate all active sessions on password reset or role revocation.

### Diagram 3 — Identity and Authentication Architecture (`CURRENT` vs `PROPOSED`)

```mermaid
flowchart LR
    subgraph CurrentAuth ["CURRENT Implemented"]
        Staff["Staff User"] -->|"Username + Password"| AdminLogin["/admin/ Session Auth"]
        Public["Public / Campus User"] -->|"Unauthenticated"| APIs["DRF APIs (AllowAny)"]
    end

    subgraph ProposedAuth ["PROPOSED Target Auth"]
        Staff2["Internal Staff / CMS / Ops"] -->|"Password + MFA (TOTP)"| AuthCore["Central Auth Service (Django)"]
        InstUser["Institution Admin / Teacher"] -->|"Login + Short-lived Token / HttpOnly Cookie"| AuthCore
        AuthCore -->|"Verified Identity"| TenantCtx["InstitutionMembership Resolver"]
        AuthCore -->|"Verified Identity"| StaffRBAC["Staff RBAC & Audit Context"]
    end
```

---

## 7. Authorization and Permission Architecture

- **Authoritative Backend Boundary**: Next.js route checks (`AppProviders.jsx` pathname switching) are UI routing only and provide **zero** security. Every read, write, and export check **must** execute in Django views/permissions before returning or mutating data.
- **Why RBAC Alone Is Insufficient**: RBAC grants *function-level* rights (e.g., "can mark attendance"), whereas PathUp requires **Relationship-Based / Attribute-Based Access Control (ReBAC/ABAC)** for:
  1. **Tenant Scoping**: A teacher at Institution A may mark attendance **only** for `AcademicBatch` rows belonging to Institution A (`batch__institution_id == active_membership.institution_id`).
  2. **Separation of Duties (CMS)**: An `Author` can edit their own `DRAFT`, not someone else's locked review, and **never** approve/publish.
  3. **Visibility Scoping (Core)**: Public APIs must enforce `College.published` (`status='completed'`) uniformly—currently `sync_meilisearch.py` breaks this by indexing `College.objects.all()`.

### Role and Permission Matrix (`CURRENT` vs `PROPOSED`)

| Role | Status | Accessible Resources | Allowed Actions | Restricted Actions |
|---|---|---|---|---|
| **Public Visitor** | `IMPLEMENTED` | Published `College`, `CollegeCourse`, `ExamCutoff`, Guides, Tools | Read public GETs; POST correction report / demo lead | Unpublished `draft` colleges; all `campus` endpoints (once secured) |
| **Teacher** | `PROPOSED` | Assigned `AcademicBatch`, `CampusStudent`, `AttendanceSession` | Read roster, mark attendance, export assigned batch CSV | Other batches/institutions; modifying institution settings or deleting students |
| **Institution Admin** | `PROPOSED` | Own `Institution` records & staff memberships | Manage batches, students, teachers, thresholds, exports | Other institutions' data; Core global college catalogue; platform admin |
| **CMS Author** | `PROPOSED` | Assigned `EditorialArticle` working drafts | Create/edit drafts, attach candidate sources, upload candidate media | Approving fact checks, publishing, editing Core canonical records |
| **CMS Fact Reviewer** | `PROPOSED` | `IN_REVIEW` revisions & `ClaimEvidence` | Verify claims, approve revision or return `CHANGES_REQUESTED` | Self-approving own draft; direct production DB edits |
| **CMS Publisher** | `PROPOSED` | `APPROVED` revisions | Publish, schedule, unpublish, rollback `published_revision` | Modifying Core canonical records without Core role |
| **Intelligence Researcher** | `PROPOSED` | Research source registry & candidate observation staging | Collect/normalize candidate facts, submit Core change proposals | Direct writes to `College`/`CollegeCourse` (`completed`) without review |
| **Super Admin / Operator** | `IMPLEMENTED` (`is_superuser`) | Django Admin, system config | Full platform admin (`PROPOSED`: audited break-glass tenant access only) | Unlogged direct mutations of tenant student records |

### Diagram 4 — Authorization and Role Hierarchy (`PROPOSED` Target)

```mermaid
flowchart TB
    Req["Incoming Authenticated Request"] --> FuncAuth["1. Function-Level RBAC (DRF Permission Class)"]
    FuncAuth -->|"Denied"| E403["HTTP 403 Forbidden + Security Audit Log"]
    FuncAuth -->|"Allowed"| ScopeCheck{"2. Context / Scope Check"}
    ScopeCheck -->|"Public Core"| PubFilter["Filter status='completed'"]
    ScopeCheck -->|"Campus Tenant"| TenantFilter["Verify Active InstitutionMembership + Batch Assignment"]
    ScopeCheck -->|"CMS Editorial"| WorkflowCheck["Verify Draft Ownership & State Transition Authority"]
    PubFilter --> Exec["Execute Scoped Query / Mutation"]
    TenantFilter --> Exec
    WorkflowCheck --> Exec
```

---

## 8. Institutional Multi-Tenant Security

Currently, `campus` models (`Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`) establish a clean hierarchical foreign-key tree (`Institution` ← `AcademicBatch` ← `CampusStudent` / `AttendanceSession` ← `AttendanceRecord`), **but zero tenant-isolation enforcement exists in `campus/views.py`**:
- `CampusOverviewAPIView` returns **all** `Institution` records in the database (`Institution.objects.all()`) and resolves `batch_id` globally (`AcademicBatch.objects.filter(id=int(batch_id_raw)).first()`) even if the batch belongs to a different institution.
- `MarkAttendanceAPIView` validates that students belong to `batch_id`, but never checks whether the caller is authorized for `batch.institution`.
- `AttendanceExportCSVAPIView` exports any `batch_id` to any anonymous caller.

### 8.1 Tenant Identity (`PLANNED`)
- Introduce an `InstitutionMembership` model linking `User` ↔ `Institution` with `role` (`owner`, `admin`, `teacher`, `staff`), `is_active`, `assigned_batches` (M2M for teachers), `granted_by`, and `expires_at`.
- Multi-institution users (e.g., visiting faculty or group-level admins) hold explicit separate `InstitutionMembership` rows and must operate under one explicitly selected active `institution_id` per request/token context.

### 8.2 Tenant Data Isolation (Required Controls Across Layers)
Adding a `tenant_id` / `institution_id` column is **never sufficient on its own**:
1. **Database Query Scoping**: Every `campus` query must derive `institution_id` from the authenticated user's verified `InstitutionMembership` (never trust a client-supplied `institution_id` or `batch_id` without ownership verification: `get_object_or_404(AcademicBatch, pk=batch_id, institution_id=request.active_institution.id)`).
2. **Object-Level Permissions**: Validate `student.batch.institution_id == session.batch.institution_id == active_institution.id` on every write and export.
3. **Background Task Isolation**: Pass `institution_id` and `actor_id` explicitly into Celery tasks and re-verify active membership/tenant scope inside the worker before executing exports or notifications.
4. **Cache Key & Search Isolation**: Never store institutional rosters or reports under shared unscoped cache keys (`@cache_page` without `Vary` / tenant prefix); prefix every tenant cache key with `tenant:{institution_id}:...` and exclude all `campus` data from Meilisearch.
5. **File Storage Separation**: Store any future institutional uploads/exports under private, non-public storage paths (`private/tenants/{institution_id}/...`) served only via authenticated signed URLs or streaming responses—never under public `MEDIA_ROOT`.

### 8.3 Cross-Tenant Failure Scenarios Prevented
- **Batch ID Enumeration (`IDOR`)**: Accessing `/api/campus/attendance/export/?batch_id=2` from Institution 1 returns `403`/`404` when scoped by `institution=request.active_institution`.
- **Batch-to-Institution Mismatch in `CampusOverviewAPIView`**: Eliminate fallback to `AcademicBatch.objects.filter(id=...)` outside `active_inst.batches`.
- **CSV Export Leaks**: Ensure CSV rows filter strictly on `batch__institution_id=active_institution.id` and retain `_csv_safe` formula escaping.

### 8.4 Tenant Administration (Break-Glass Access)
Platform operators supporting an institution must **not** share institutional logins. Any support access must require an explicit time-limited support grant/approval, read-only default, and mandatory `SecurityAuditLog` entries recording `operator_id`, `target_institution_id`, `reason`, and timestamp.

### Diagram 5 — Institutional Tenant-Isolation Architecture (`PLANNED` Target)

```mermaid
flowchart LR
    Req["Authenticated User Request"] --> Resolve["Resolve Active InstitutionMembership (DB Lookup)"]
    Resolve -->|"No Active Membership"| Deny["403 Forbidden"]
    Resolve -->|"Valid Membership + Role"| ScopedORM["Scoped ORM Query (WHERE institution_id = membership.institution_id)"]
    ScopedORM --> ObjCheck["Verify batch / student belongs to institution_id"]
    ObjCheck -->|"Mismatch"| Deny
    ObjCheck -->|"Match"| Action["Read / Mark / CSV Export + Audit Log"]
    Action -.->|"If Async"| Job["Celery Task (receives & re-validates institution_id)"]
```

---

## 9. Student Privacy and Personal Data Protection

### Current Data Inventory (Verified)

| Data Category | Stored Where | Collected Today? | Owner | Sensitivity | Retention & Deletion Status |
|---|---|---|---|---|---|
| **Public Discovery Browsing & Search** | None persistent; IP transiently in Redis `view_guard:{id}:{ip}` (TTL `300s`) | Yes (IP guard only) | PathUp Core | Low (transient IP) | Auto-expires in 5 minutes (`timeout=300`) |
| **Correction Reports** (`reporter_email`, `notes`) | MySQL `CollegeCorrectionReport` | Yes (optional email) | PathUp Core | Medium (contact PII) | **No retention/deletion policy defined** |
| **Institutional Student Records** (`full_name`, `roll_number`, `email`, `phone`, attendance) | MySQL `CampusStudent`, `AttendanceRecord` | Yes (schema & API exist) | Client Institution (Data Fiduciary) | **High** (Student PII; potential minors) | **No retention, deletion, or consent model** |
| **Institution Demo Leads** (`contact_name`, `email`, `phone`) | MySQL `InstitutionDemoLead` | Yes | PathUp Ops | Medium (business contact PII) | **No retention/deletion policy defined** |
| **Sentry Telemetry** (`send_default_pii=True`) | Sentry (if `SENTRY_DSN` configured) | Conditional | PathUp Ops | **High risk if active** (captures user IP/headers/bodies) | **Needs redaction & retention review** |
| **Student Accounts / Saved Lists / Reviews** | `localStorage` (`pathup_compare_basket_v1`); `StudentReview` (no user FK) | Client-side basket only | Student (browser) | Low | Cleared by user browser |

### Privacy Principles & Protection of Under-18 Users
- **Data Minimization & Anonymous Discovery**: Higher-secondary students (many aged 15–18) can browse colleges, fees, predictors, calculators, and guides without creating accounts (`01_PRODUCT_OVERVIEW.md`). Retain this zero-login boundary for discovery.
- **No PII in Telemetry/Logs**: Disable `send_default_pii=True` in `settings.py:232` and scrub `email`, `phone`, `full_name`, and search query strings containing personal identifiers from logs and Sentry events.
- **Applicable Indian Legal Framework (Verified Status as of Nov 2026 — Architectural Summary, Not Legal Advice)**:
  - **Enacted Law**: India's **Digital Personal Data Protection (DPDP) Act, 2023** and the **DPDP Rules, 2025** (notified by MeitY in November 2025 via G.S.R. 846(E)).
  - **Phased Enforcement Status**:
    - *November 2025*: Definitions, rule-making powers, and Data Protection Board of India (DPBI) provisions took effect.
    - *November 13, 2026*: Consent Manager registration/framework provisions took effect.
    - *May 13, 2027*: Full substantive Data Fiduciary obligations—including notice, consent, data-principal rights (access, correction, erasure), reasonable security safeguards, breach notification, and **Section 9 / Rule 10 children's data obligations** (defining a child as **under 18 years**, requiring **Verifiable Parental Consent (VPC)**, and prohibiting tracking, behavioral monitoring, or targeted advertising directed at children)—become legally binding.
  - **Questions Requiring Qualified Legal Review**:
    1. For `campus`, whether the client institution is the primary Data Fiduciary and PathUp acts as a **Data Processor** under a Data Processing Agreement (DPA), and how VPC is obtained for school/coaching students under 18.
    2. Whether anonymous `view_guard` IP caching (`300s` TTL) or correction-report emails trigger notice/retention requirements.
    3. Exact breach-notification timelines and erasure workflows required prior to May 13, 2027.

### Diagram 6 — Student Data Protection Flow

```mermaid
flowchart LR
    PublicStudent["Public Student (No Login)"] -->|"Anonymous Discovery"| CoreWeb["Next.js + Core APIs (No PII Stored)"]
    CoreWeb -->|"300s Ephemeral IP Guard"| RedisGuard["Redis TTL 300s (Auto-Purge)"]
    CampusStudent["Institutional Student (Potentially <18)"] -->|"Enrolled by Institution"| InstBoundary["Institution Tenant Boundary"]
    InstBoundary -->|"PROPOSED: Consent / DPA & Scoped Auth"| CampusDB[("Restricted Campus DB (PII Isolated)")]
    CampusDB -. "Scrubbed / Redacted" .-> AuditLogs["Audit & Error Telemetry (Zero Raw PII)"]
```

---

## 10. Database Security Architecture

- **Current Implementation (`settings.py:91-99` & `reset_db_script.py`)**:
  - Single MySQL connection (`pathup_db`, user `pathup_user`, `localhost`) with password hardcoded in `settings.py`.
  - `reset_db_script.py` connects as MySQL `root` with a hardcoded password and executes `DROP DATABASE IF EXISTS pathup_db`.
  - No TLS (`OPTIONS: {'ssl': ...}`) or `CONN_MAX_AGE` is configured; no separate read-only or migration user exists.
- **Target Database Security Controls (`PROPOSED`)**:
  1. **Least-Privilege Accounts**: Separate MySQL accounts for runtime web/worker (`SELECT, INSERT, UPDATE, DELETE` only—no `DROP`, `ALTER`, or `GRANT`), schema migrations (`DDL` during deployments only), and read-only analytics/backups.
  2. **Credential & Network Hygiene**: Remove hardcoded passwords from `settings.py` and delete `reset_db_script.py`; bind MySQL to `127.0.0.1` or private VPC subnet only; enforce TLS if DB is hosted on a separate node.
  3. **SQL Injection Prevention**: Use parameterized Django ORM queries exclusively. Prohibit string-formatted raw SQL (`cursor.execute(f"...")`); any future raw query must use bound parameters (`cursor.execute(sql, [params])`).
  4. **Application + DB Defense in Depth**: Enforce tenant filtering in shared helper managers/repositories so missing `institution_id` filters fail closed.
  *(See Document 08 `08_DATABASE_DESIGN.md` for full table/index structures.)*

### Diagram 7 — Database Access Security Diagram (`PROPOSED` Target)

```mermaid
flowchart LR
    AppRuntime["Django Web & Celery Workers"] -->|"App User (DML Only, No DDL)"| MySQL[("MySQL: pathup_db (Private Subnet / Localhost)")]
    Migrator["Deploy Job (CI/CD or Release Operator)"] -->|"Migration User (DDL)"| MySQL
    BackupJob["Backup Service"] -->|"Backup User (Read-Only + LOCK)"| MySQL
    DBA["Admin / Break-Glass"] -->|"Bastion / SSH Tunnel + Audit"| MySQL
```

---

## 11. API Security Architecture

### Current State & OWASP API Security Top 10 (2023) Mapping

| OWASP API Risk (2023) | Current PathUp Exposure | Evidence | Required Control (`PLANNED` / `PROPOSED`) |
|---|---|---|---|
| **API1: Broken Object Level Authorization (BOLA)** | **CRITICAL** | `CampusOverviewAPIView`, `MarkAttendanceAPIView`, `AttendanceExportCSVAPIView` accept arbitrary `batch_id`/`institution_slug` without auth or ownership checks | Enforce authenticated `InstitutionMembership` + scoped object lookups |
| **API2: Broken Authentication** | **HIGH** | No API authentication configured on `campus` endpoints; no token expiry/rotation or login throttling | Implement JWT/session auth with rotation, MFA for staff, and login rate limits |
| **API3: Broken Object Property Level Authorization** | **LOW–MEDIUM** | `CollegeSerializer` uses `fields = '__all__'`; `CollegeCorrectionReportSerializer` properly sets `read_only_fields` | Replace `fields = '__all__'` with explicit allowlisted field lists |
| **API4: Unrestricted Resource Consumption** | **MEDIUM** | Global `AnonRateThrottle = '100/day'` (breaks SSR if shared IP) while `TopColleges`, `SEO*`, `Sitemap*`, `SystemHealth` set `throttle_classes = []`; `FeeAtlasAPIView` loads all `CollegeCourse` rows in RAM; unvalidated `int()` casts on `limit`/`offset` | Add bounded pagination/query limits, validate `int()` bounds safely, configure proxy-aware per-endpoint throttles |
| **API5: Broken Function Level Authorization** | **CRITICAL** | `MarkAttendanceAPIView` and `AttendanceExportCSVAPIView` callable by any unauthenticated user | Require explicit role permissions (`IsInstitutionStaff`, `IsTeacher`) |
| **API6: Unrestricted Access to Sensitive Business Flows** | **MEDIUM** | Public POSTs (`/report-correction/`, `/campus/leads/`) rely only on `100/day` IP throttle | Add CAPTCHA/honeypot or stricter burst throttling + spam validation |
| **API7: Server-Side Request Forgery (SSRF)** | **LOW (Current) / HIGH (`PROPOSED`)** | No server-side user-URL fetching today; `PROPOSED` Intelligence crawlers & remote media fetchers introduce SSRF risk | Allowlist approved source domains, block RFC1918/loopback/metadata IPs, disable HTTP redirects |
| **API8: Security Misconfiguration** | **HIGH** | `CORS_ALLOW_ALL_ORIGINS = True` with `DEBUG = False`; hardcoded `SECRET_KEY`; `SystemHealthAPIView` leaks `str(e)` for Celery errors | Strict CORS allowlist, env-based secrets, sanitized error messages |
| **API9: Improper Inventory Management** | **MEDIUM** | No `/api/v1/` versioning, no OpenAPI spec, frontend calls unimplemented `/courses/*` routes | Introduce `/api/v1/` versioning and `drf-spectacular` contract checks |
| **API10: Unsafe Consumption of APIs** | **LOW (Current) / MEDIUM (`PROPOSED`)** | Meilisearch `index.search` catches all exceptions and returns empty `200`; `PROPOSED` AI/external connectors | Validate external payloads strictly; distinguish service outages (`503`) from empty results where appropriate |

### Diagram 8 — Secure API Request Flow (`PROPOSED` Target)

```mermaid
flowchart LR
    Client["Client / Next.js SSR"] -->|"HTTPS"| Edge["Cloudflare / Nginx (Rate Limit + TLS)"]
    Edge --> CORS["CORS Allowlist + Security Headers"]
    CORS --> Auth["DRF Auth (Public AllowAny vs. Token/Session)"]
    Auth --> Throttle["Endpoint-Specific Rate Throttle"]
    Throttle --> Perm["RBAC + Tenant Membership Check"]
    Perm --> Val["Serializer / Query Schema Validation"]
    Val --> Exec["Parameterized ORM / Meilisearch / Redis"]
    Exec --> Out["Explicit Response Serializer + Audit Log"]
```

---

## 12. Frontend Security Architecture (`next_frontend/`)

- **Security Headers (`next.config.mjs:29-40`)**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin` on `/:path*`. **Gap**: `Content-Security-Policy` (CSP) and `Strict-Transport-Security` (HSTS) are not configured.
- **Environment Variable Exposure**: Only `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` are in `.env.local` (public client values; no secrets exposed in `next_frontend/`). Never place private API keys or admin tokens in `NEXT_PUBLIC_*` variables.
- **Unsafe HTML / JSON-LD Rendering**:
  - `guides/[slug]/page.jsx` renders `section.content` via `dangerouslySetInnerHTML`. Currently safe only because `guides.js` is developer-authored; once CMS-backed, HTML must be replaced by structured blocks or sanitized server-side (`bleach`/allowlist).
  - `colleges/[slug]/page.jsx`, `courses/[slug]/page.jsx`, `exams/[slug]/page.jsx`, and `guides/[slug]/page.jsx` inject `JSON.stringify(jsonLd)` via `dangerouslySetInnerHTML` without escaping `<` (e.g., `.replace(/</g, '\\u003c')`), which could allow `</script>` breakout if untrusted strings ever enter DB fields.
- **Browser Storage**: `CompareContext.jsx` stores up to 5 college objects in `localStorage` (`pathup_compare_basket_v1`). Acceptable for public non-sensitive catalog items; **never** store auth tokens or student PII in `localStorage`.
- **Route Guards & Error Handling**: `AppProviders.jsx` layout switching is purely presentational. `SolutionsPage` and `CollegeSidebar` catch submission errors and display success states—this masks failures and must be corrected.

---

## 13. Input Validation and Injection Protection

- **API & Form Validation**:
  - `CollegeCorrectionReportAPIView` and `InstitutionDemoLeadAPIView` validate payloads using DRF `ModelSerializer` (`is_valid(raise_exception=True)`).
  - `MarkAttendanceAPIView` manually parses JSON dict fields (`batch_id`, `date`, `subject_name`, `records`), validating `student_id in valid_student_ids` and `status in {'Present', 'Absent', 'Late'}`, **but** does not validate `date` format via a DRF serializer (relying on DB `DateField` error handling) and casts `int()` without validation in `CollegeSearchAPIView` / `TrendingCollegesAPIView`.
- **Injection Controls**:
  - **SQL Injection**: Django ORM parameterizes queries (`CollegeFilter`, views). One minor code-quality/logic risk: `CutoffPredictorAPIView:579` uses `qs.filter(...) | qs.filter(...)` instead of `Q(...)`.
  - **Meilisearch Filter Injection**: `CollegeSearchAPIView:155` builds `f"{search_key} = '{val}'"`. Quote characters or filter operators in `city`, `state`, or `course` can break or alter the Meilisearch filter expression. Escape quotes/backslashes or pass structured filter arrays after strict validation.
  - **CSV Formula Injection**: `campus/views.py:61-65` implements `_csv_safe(val)` prepending `'` to values starting with `=`, `+`, `-`, `@`. **Enhancement**: Also prefix `\t` and `\r` per OWASP CSV injection guidance, and apply to any future exports.
  - **Bulk Imports (`import_colleges.py`, `import_excel_data.py`)**: Validate schema, numeric bounds, and encoding before inserting; restrict CLI execution to authorized operators.

---

## 14. File Upload and Media Security

- **Current Implementation (`colleges/models.py`, `colleges/image_utils.py`)**:
  - Uploads accepted via Django Admin (`College.logo`, `CollegeImage.image`).
  - `optimize_image()` opens uploads with Pillow (`Image.open`), strips metadata/re-encodes as `WEBP` (`200x200` for logos, `1200x800` for gallery), and saves to `MEDIA_ROOT`. Re-encoding via Pillow neutralizes polyglot payloads inside valid raster images.
- **Verified Gaps**:
  1. **Silent Fallback on Invalid Files**: If `Image.open()` raises an exception, `optimize_image()` returns `None` and `College.save()`/`CollegeImage.save()` **still saves the original unvalidated file** to disk!
  2. **No Size or Extension/MIME Limits**: No `FileExtensionValidator`, MIME magic-byte verification, or strict upload size cap beyond Django's default `2.5 MB` `DATA_UPLOAD_MAX_MEMORY_SIZE`.
  3. **Filename Collision**: `CollegeImage.save()` uses `existing_count + 1` instead of UUIDs/PKs, risking overwrites.
  4. **No Private vs. Public Storage Separation**: `MEDIA_ROOT` assumes public files; no private signed-URL bucket exists for future student documents, institutional imports, or Intelligence PDFs.

### Diagram 9 — Secure File Upload Workflow (`CURRENT` + `PROPOSED` Hardening)

```mermaid
flowchart LR
    Upload["Authenticated Upload (Admin / Tenant / CMS)"] --> Validate["Validate Size, Extension & Magic-Byte MIME"]
    Validate -->|"Invalid / SVG / Oversized"| Reject["Reject Request (HTTP 400) - Do Not Save"]
    Validate -->|"Valid Raster Image"| Pillow["Pillow Decode & Re-encode to WebP (Strips EXIF/Payloads)"]
    Pillow -->|"Public Catalogue / Editorial"| PubStore["Public Media / CDN (UUID Filename)"]
    Validate -->|"Private Document / PDF (PROPOSED)"| Scan["Malware Scan + Quarantine Storage"]
    Scan --> PrivStore["Private Object Storage (Signed URL Access Only)"]
```

---

## 15. External Integration Security

| Integration | Status | Data Exchanged | Auth Mechanism & Storage | Network & Privacy Requirements | Failure Behaviour |
|---|---|---|---|---|---|
| **Meilisearch** | `IMPLEMENTED` | College names, cities, states, courses, ratings | Master key (`MEILISEARCH_MASTER_KEY` in `.env`) | Localhost `:7700` only; **must never be exposed publicly**; use search-only key for read queries (`PROPOSED`) | Search returns `{"results": [], "count": 0}`; sync retries 5x |
| **Redis / Memurai** | `IMPLEMENTED` | HTTP cache, `view_guard` IPs, ZSETs, SEO JSON, Celery tasks | Localhost `:6379` (no password in URL) | Localhost/private subnet only; enable `requirepass` + ACLs (`PROPOSED`) | Cache fails open (`IGNORE_EXCEPTIONS=True`); Celery halts |
| **Sentry** | `PARTIALLY IMPLEMENTED` | Unhandled exceptions, traces | `SENTRY_DSN` env var | **Set `send_default_pii=False`** and `traces_sample_rate < 1.0` in prod; strip student PII | Silent no-op if `SENTRY_DSN` unset |
| **Cloudflare** | `NEEDS VERIFICATION` | All public HTTP/HTTPS traffic | Edge TLS (`SECURE_PROXY_SSL_HEADER`) | Enable Strict SSL, WAF, bot protection; verify origin IP is firewalled to Cloudflare IPs only | Edge outage blocks public site |
| **Ngrok** | `IMPLEMENTED` (Dev only) | Local port `8000` dev traffic | Local CLI (`run website.bat`) | Remove `*.ngrok-*` from production `CSRF_TRUSTED_ORIGINS` | Dev tunnel unavailable |
| **AI Providers / Cloud Storage / Email / Payments** | `PROPOSED` | Draft prompts, media, notifications, SaaS billing | Env/secrets manager API keys; webhook HMAC | Strict data minimization; zero student PII in AI prompts; signed webhooks | Graceful degradation; queue retries |

### Diagram 10 — External Integration Security Diagram

```mermaid
flowchart LR
    Django["Django + Celery Core"] -->|"Localhost + Auth Token (PROPOSED)"| Meili["Meilisearch (Private Port)"]
    Django -->|"Localhost + ACL Password (PROPOSED)"| Redis["Redis (Private Port)"]
    Django -. "Scrubbed Errors (send_default_pii=False)" .-> Sentry["Sentry Cloud"]
    Django -. "PROPOSED: Anonymized Text Only" .-> AI["AI Provider API"]
    Django -. "PROPOSED: Scoped IAM / Signed URLs" .-> R2["Private & Public Object Storage"]
```

---

## 16. AI and Research Security Architecture (`PathUp Intelligence` & `PROPOSED` AI)

PathUp Intelligence (`07_PATHUP_INTELLIGENCE.md`) and AI-assisted CMS drafting are **not yet implemented** in code, making it critical to establish security controls before building them:

### 16.1 Prompt Injection
External college websites, downloaded prospectuses, and PDFs are **adversarial untrusted inputs**. Hidden text or HTML comments may attempt to hijack extraction prompts (e.g., instructing an agent to inflate rankings, insert spam URLs, or invoke write tools).

### 16.2 Untrusted Content Isolation
- Treat all scraped web text, PDFs, and user-submitted correction notes strictly as **data, never instructions**.
- Enforce structured extraction pipelines where untrusted text is enclosed in clear delimiters and passed to models with **zero** tool-execution privileges during parsing.

### 16.3 Tool Permissions & 16.4 Data Access
- Apply **least-privilege tool scoping** (mitigating OWASP LLM03 *Excessive Agency*):
  - Research extraction agents may **read** approved external URLs (via SSRF-hardened fetcher) and **write** only to isolated `CandidateObservation` staging records.
  - AI agents **must never** hold permissions to update `College`, `CollegeCourse`, `ExamCutoff`, `EditorialArticle` live pointers, or read `campus` student tables.

### 16.5 Output Validation & 16.6 Human Approval
- Validate all AI outputs against strict **JSON Schemas** (types, numeric fee/rank bounds, valid URL schemes).
- Reject unsupported claims lacking a traceable `source_url` and `applicable_year`.
- **Mandatory Human Gate**: Consequential educational facts and AI-assisted article drafts require explicit human reviewer approval before Core handoff or CMS publication.

### 16.7 AI Provider Privacy
- Never transmit student PII, `CampusStudent` records, `InstitutionDemoLead` contacts, or internal credentials to external LLM APIs.
- Use enterprise/zero-data-retention API tiers where available and verify provider retention policies before sending non-public drafts.

### Diagram 11 — AI and Research Security Architecture (`PROPOSED`)

```mermaid
flowchart LR
    ExtWeb["Untrusted External Websites & PDFs"] -->|"SSRF-Hardened Fetcher (Allowlist + IP Block)"| Sandbox["Quarantined Extraction Sandbox"]
    Sandbox -->|"Untrusted Text (No Write Tools)"| LLM["AI Extractor / Drafting Assistant"]
    LLM --> SchemaVal["Strict Schema & Bounds Validator"]
    SchemaVal --> Staging[("Intelligence Candidate Staging DB")]
    Staging -->|"Human Fact Review & Approval"| Reviewer["Human Reviewer"]
    Reviewer -->|"Approved Diff Only"| CoreCMS["PathUp Core / CMS (Production DB)"]
```

---

## 17. Infrastructure and Network Security

- **Verified Implementation**:
  - `Path_Up/venv` indicates an **Ubuntu Python 3.12.3** environment; `gunicorn` (`26.0.0`) is installed; `clear_redis_cache.sh` targets Linux VPS.
  - `settings.py` sets `DEBUG = False`, `ALLOWED_HOSTS = ['api.pathup.in', 'localhost', '127.0.0.1']`, `SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')`, `X_FRAME_OPTIONS = 'DENY'`, `SECURE_CONTENT_TYPE_NOSNIFF = True`, `SECURE_REFERRER_POLICY = 'strict-origin-when-cross-origin'`.
  - Redis (`127.0.0.1:6379`) and Meilisearch (`127.0.0.1:7700`) are configured on loopback in `settings.py`.
- **Unverified Controls (`NEEDS VERIFICATION`)**:
  - Nginx reverse proxy configuration (and `/media/` serving when `DEBUG=False`).
  - UFW / cloud firewall rules (confirming ports `3306`, `6379`, `7700`, and `8000` are blocked from public internet and only Nginx `80`/`443`—ideally restricted to Cloudflare edge IPs—and key-only SSH are exposed).
  - TLS certificate enforcement (Cloudflare Full Strict mode), SSH hardening (`PermitRootLogin no`, `PasswordAuthentication no`), OS unattended security updates, and systemd non-root service accounts.

### Diagram 12 — Infrastructure Network Security Diagram (`CURRENT` Inferred + `PROPOSED` Hardening)

```mermaid
flowchart LR
    Internet["Public Internet"] -->|"HTTPS 443"| CF["Cloudflare CDN / WAF"]
    CF -->|"HTTPS (Cloudflare IPs Only)"| Nginx["Ubuntu VPS: Nginx Reverse Proxy"]
    Ops["Operators"] -->|"SSH Key Only (Restricted IP)"| VPS["Ubuntu VPS Host"]
    subgraph PrivateLoopback ["VPS Private / Loopback Boundary (Non-Root Users)"]
        Nginx -->|"Unix Socket / Localhost"| Gunicorn["Gunicorn -> Django"]
        Gunicorn --> MySQL[("MySQL :3306 (Loopback)")]
        Gunicorn --> Redis[("Redis :6379 (Loopback + Auth)")]
        Gunicorn --> Meili[("Meilisearch :7700 (Loopback + Key)")]
        Celery["Celery Worker & Beat"] --> Redis
        Celery --> MySQL
        Celery --> Meili
    end
```

---

## 18. Secrets and Configuration Management

### Verified Risks in Current Repository
1. **Hardcoded Production Secrets**: `Path_Up/pathup_backend/pathup_backend/settings.py` hardcodes Django `SECRET_KEY` (line 31) and MySQL `PASSWORD` (line 96). `reset_db_script.py` hardcodes the MySQL `root` password (line 5). *(Actual secret values are intentionally omitted from this document.)*
2. **Broken `.gitignore` Paths**: `Path_Up/.gitignore` lists `pathup_backend/.env`, `pathup_backend/venv/`, and `pathup_backend/media/`, which match the root layout rather than `Path_Up/pathup_backend/`—resulting in `venv/` and `meili_data/` already being committed to `Path_Up` Git history!
3. **Permissive Dev Defaults in Shared Settings**: `CORS_ALLOW_ALL_ORIGINS = True` and `*.ngrok-*` `CSRF_TRUSTED_ORIGINS` reside in the active `settings.py` alongside `DEBUG = False`.

### Required Secret Management Standards (`PLANNED` / `PROPOSED`)
- **Zero Secrets in Git**: Externalize `SECRET_KEY`, `DB_PASSWORD`, `REDIS_URL` (with auth), `MEILISEARCH_MASTER_KEY`, `SENTRY_DSN`, and future AI/storage keys strictly via environment variables or a secrets manager (e.g., Vault / AWS/GCP Secrets Manager / systemd `EnvironmentFile` with `0600` permissions). Fail startup (`ImproperlyConfigured`) if `SECRET_KEY` or DB password is missing when `DEBUG=False`.
- **Rotation & Incident Response**: Immediately rotate the exposed Django `SECRET_KEY`, `pathup_user` password, MySQL `root` password, and any Meilisearch key previously committed or shared; purge `venv/` and `meili_data/` from repo tracking and install `gitleaks`/`detect-secrets` pre-commit hooks.
- **Environment Separation**: Restore strict `settings_base.py` / `settings_dev.py` / `settings_prod.py` separation (as attempted in parent commit `3ed1869`) so dev flags (`CORS_ALLOW_ALL_ORIGINS`, ngrok origins) can never leak into production.

---

## 19. Logging, Monitoring and Security Auditing

- **Current Implementation**:
  - `settings.py:237-258` configures JSON console logging (`celery_json` formatter) for the `celery.task` logger only.
  - `settings.py:224-234` initializes `sentry_sdk` (`DjangoIntegration`, `CeleryIntegration`) if `SENTRY_DSN` is set, with `traces_sample_rate=1.0` and `send_default_pii=True`.
  - No structured HTTP security logging, Django Admin audit trail beyond default `LogEntry`, or alerting rules exist.
- **Target Security Monitoring & Audit Logging (`PROPOSED`)**:
  - **Distinguish App Logs from Security Audit Logs**: Write tamper-evident `SecurityAuditLog` database/append-only records for: admin/staff logins & failures, role/permission grants/revocations, `InstitutionMembership` changes, attendance corrections, CSV/data exports, CMS publish/rollback events, and `CorrectionReport` resolutions.
  - **Mandatory Audit Fields**: `event_id` (UUID), `timestamp_utc`, `actor_id`, `actor_role`, `tenant_id` (if applicable), `action`, `target_resource`, `target_id`, `outcome` (`allow`/`deny`/`error`), `source_ip`, `correlation_id`.
  - **Strict Log Redaction**: Never log passwords, `Authorization` headers, cookies, CSRF tokens, or raw student PII/request bodies. Set `send_default_pii=False` in Sentry.

### Diagram 13 — Security Monitoring and Incident Response Flow (`PROPOSED`)

```mermaid
flowchart LR
    Events["Auth Failures / 403s / Exports / Role Changes / Publish"] --> AuditStore[("Append-Only Security Audit Log")]
    Errors["App Exceptions (PII-Scrubbed)"] --> Sentry["Sentry / Log Aggregator"]
    AuditStore --> Alerts["Anomaly & Threshold Alerts (Spike in 401/403, Bulk Export)"]
    Sentry --> Alerts
    Alerts --> Triage["Operator Triage & Severity Classification"]
    Triage --> Contain["Contain (Revoke Tokens, Disable Account/Tenant, Block IP)"]
    Contain --> Recover["Investigate, Rotate Secrets, Restore & Post-Mortem"]
```

---

## 20. Application and Dependency Security

- **Frontend (`next_frontend/`)**: Uses `npm` with `package-lock.json` (`next@16.1.6`, `react@19.2.3`, `eslint@9`). No automated `npm audit`, Dependabot, or Renovate scanning is configured.
- **Backend (`Path_Up/`)**: **Critical packaging gap**—both root and `Path_Up/requirements.txt` are markdown instruction files rather than pinned dependency manifests; dependencies are frozen only inside a committed Linux `Path_Up/venv` (`Django==6.0.5`, `djangorestframework==3.17.1`, `celery==5.6.3`, `pillow==12.2.0`, `gunicorn==26.0.0`, etc.).
- **Required Practices (`PROPOSED`)**:
  - Generate pinned `requirements.txt` (with hashes or `pip-compile` / `uv.lock`) and remove `Path_Up/venv/` from Git.
  - Run `pip-audit` / `safety` and `npm audit --audit-level=high` in CI on every PR and weekly schedule; track framework security advisories (Django, Next.js, Pillow, Gunicorn).

---

## 21. Secure Development Lifecycle

- **Development**: Enforce PR code reviews, pre-commit secret scanning (`gitleaks`), ESLint, and Python linting (`ruff`/`bandit`). Never commit `.env` or local data directories.
- **Testing**: Require unit and integration tests covering authentication, RBAC, cross-tenant isolation (`2` synthetic institutions), input validation, and CSV export escaping on every PR.
- **Deployment**: Enforce environment separation (`dev` vs `staging` vs `prod`), backward-compatible DB migrations, secret availability checks, and documented rollback plans (`10_INFRASTRUCTURE_DEPLOYMENT.md`).
- **Mandatory Rules for AI Coding Agents Working on PathUp**:
  1. Never read, print, or commit production secrets, `.env` values, or private keys.
  2. Never weaken or bypass authentication, permission classes, tenant filters, CSRF, or rate limits to make tests pass.
  3. Never modify production databases or run destructive scripts (`reset_db_script.py`) autonomously.
  4. Never remove audit logging or validation checks without explicit security-approved justification.

---

## 22. Backup and Recovery Security

- **Current Status**: **`NEEDS VERIFICATION`**. No backup scripts, encryption configuration, retention policies, off-site storage definitions, or restore verification records exist in the repository (`02_EXISTING_SYSTEM_AUDIT.md`, `10_INFRASTRUCTURE_DEPLOYMENT.md`).
- **Required Controls (`PROPOSED`)**:
  - Encrypt automated MySQL (`mysqldump` / physical snapshots) and `MEDIA_ROOT` backups at rest using separate KMS/encryption keys (never store decryption keys alongside backups).
  - Restrict backup bucket/storage access with write-once/append-only immutability to protect against ransomware or compromised VPS root access.
  - Scrub or encrypt student PII in non-production restores (never restore production `campus` PII into developer laptops).
  - Conduct periodic isolated restore drills pairing MySQL snapshots with `MEDIA_ROOT` assets and Meilisearch rebuilds.

---

## 23. Security Incident Response

*(Note: PathUp does not currently have a formal incident response team or tested playbook in source.)*

### Severity Classification & Response Lifecycle (`PROPOSED`)
- **Severity 1 (Critical)**: Confirmed student PII leak (`campus`), cross-tenant access, admin/VPS/DB compromise, or leaked production credentials.
- **Severity 2 (High)**: Unauthorized College/CMS mutation, malicious file upload persisted, or external integration compromise.
- **Severity 3 (Medium/Low)**: Availability degradation, throttle bypass, or minor configuration drift.

**Standard Response Steps**:
1. **Identify & Triage**: Detect via alerts/user reports; assign incident owner and severity.
2. **Contain**: Immediately revoke compromised tokens/sessions, rotate exposed keys (`SECRET_KEY`, DB, Meilisearch), disable compromised accounts or affected `campus` endpoints/features, and block malicious IPs at Cloudflare/Nginx.
3. **Preserve Evidence**: Snapshot restricted `SecurityAuditLog`, Nginx access logs, and DB state before cleanup.
4. **Investigate & Remediate**: Determine affected tenants, student records, and entry vector; deploy and verify fix.
5. **Notify & Post-Mortem**: Notify affected institutions/users and regulators (per DPDP Act/Rules timelines once applicable) under legal guidance; update tests and controls.

---

## 24. Security Testing and Verification

- **Current State**: Zero security-specific automated tests exist (`colleges/tests.py` and `campus/tests.py` test functional logic only; `campus/tests.py` tests cross-batch student rejection but not unauthenticated/cross-tenant isolation; no SAST/DAST/dependency scanning in CI).
- **Recommended Safe Verification Plan (`PROPOSED`)**:
  - **Static & Dependency**: `bandit` / `semgrep`, `gitleaks`, `pip-audit`, `npm audit` in CI on synthetic/codebase targets.
  - **Automated AuthZ & Tenant Isolation Tests**: Pytest/Django tests asserting `401`/`403` for anonymous users and cross-tenant calls across every `campus` and `cms` endpoint.
  - **API & Input Security Tests**: Fuzzing/negative tests for Meilisearch filter strings, oversized payloads, invalid file types (e.g., `.svg`, `.html` disguised as `.png`), and CSV formula injection.
  - **Pre-Release Review**: Staging configuration check (`python manage.py check --deploy`), header verification, and authorized periodic penetration testing before institutional/public milestones.

---

## 25. Threat and Risk Register

**Rating Criteria**: Qualitative `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` based on verified exploitability (current exposure in source) × business/privacy impact.

| ID | Risk | Affected Component | Likelihood | Impact | Current Controls | Recommended Mitigation | Status |
|---|---|---|---|---|---|---|---|
| **R-01** | Unauthenticated read, write & CSV PII export of student attendance | `campus/views.py` (`overview`, `mark`, `export`) | **HIGH** | **CRITICAL** | `AnonRateThrottle` (`100/day`) only | Require auth + `InstitutionMembership` + role permission on all `campus` views | **OPEN (Critical)** |
| **R-02** | Hardcoded `SECRET_KEY` and MySQL passwords in Git-tracked/repo files | `settings.py`, `reset_db_script.py` | **HIGH** | **CRITICAL** | None | Move secrets to env/secrets manager, rotate all creds, delete `reset_db_script.py` | **OPEN (Critical)** |
| **R-03** | Wildcard `CORS_ALLOW_ALL_ORIGINS = True` with `DEBUG = False` & missing cookie security flags | `settings.py` | **MEDIUM** | **HIGH** | `CSRF_TRUSTED_ORIGINS` set | Restrict `CORS_ALLOWED_ORIGINS`, set `SESSION_COOKIE_SECURE` & `CSRF_COOKIE_SECURE` | **OPEN (High)** |
| **R-04** | Unverified VPS network perimeter (MySQL/Redis/Meilisearch/SSH/backups) | Production Ubuntu VPS | **MEDIUM** | **CRITICAL** | Loopback URLs in `settings.py` | Audit firewall, Nginx TLS, Redis auth, and encrypted off-site backups | **NEEDS VERIFICATION** |
| **R-05** | Missing granular RBAC & audit logging in Django Admin / future CMS | `colleges/admin.py` | **MEDIUM** | **HIGH** | Staff login only | Add `can_publish` permissions, MFA, review gates, and `SecurityAuditLog` | **OPEN (High)** |
| **R-06** | Sentry `send_default_pii=True` leaking user PII/headers if DSN enabled | `settings.py:232` | **MEDIUM** | **HIGH** | `SENTRY_DSN` currently unset | Set `send_default_pii=False` and scrub request bodies/PII | **OPEN (High)** |
| **R-07** | Meilisearch filter string interpolation & unvalidated integer casts | `colleges/views.py:144-155` | **MEDIUM** | **MEDIUM** | `SearchRateThrottle` (`30/min`) | Escape/allowlist filter values; validate numeric query params | **OPEN (Medium)** |
| **R-08** | Invalid upload fallback saves unoptimized/unvalidated file; no file size/MIME checks | `colleges/image_utils.py`, `models.py` | **LOW** | **MEDIUM** | Pillow re-encoding on valid images | Reject non-images at serializer/form validation; enforce size limits | **OPEN (Medium)** |
| **R-09** | Unpinned backend deps & missing CI vulnerability scanning | `requirements.txt`, `Path_Up/venv` | **MEDIUM** | **MEDIUM** | `next_frontend/package-lock.json` | Generate pinned `requirements.txt`, enable `pip-audit`/`npm audit` in CI | **OPEN (Medium)** |
| **R-10** | Prompt injection & SSRF in future AI/Intelligence research pipelines | `PROPOSED` Intelligence | **HIGH** (if built unguarded) | **HIGH** | Not yet implemented | Sandboxed fetchers, schema validation, read/propose-only tools, human gate | **PROPOSED** |

---

## 26. Security Implementation Status Matrix

| Security Domain | Control | Status | Evidence | Risk / Notes |
|---|---|---|---|---|
| **Authentication** | Django Admin session auth & password validators | `IMPLEMENTED` | `settings.py:132-145`, `urls.py:23` | No MFA or admin login rate-limiting |
| **Authentication** | API authentication (`campus`, student, staff) | `NOT IMPLEMENTED` (`PLANNED`) | `settings.py:212-220`, `campus/views.py` | `campus` endpoints default to `AllowAny` |
| **Authorization** | Public catalog visibility manager (`College.published`) | `IMPLEMENTED` | `colleges/models.py:147-150` | Bypassed by `sync_meilisearch.py` |
| **Authorization** | Institutional tenant isolation (`InstitutionMembership`) | `NOT IMPLEMENTED` (`PLANNED`) | `campus/views.py` | Critical cross-tenant & public PII gap |
| **Authorization** | Granular CMS RBAC (Author / Reviewer / Publisher) | `PROPOSED` | `05_PATHUP_CMS_ARCHITECTURE.md` | Not implemented |
| **API Security** | DRF Rate Throttling (`Anon`, `User`, `Search`) | `IMPLEMENTED` | `settings.py:212-220`, `views.py:130-140` | `100/day` anon limit risks breaking SSR; SEO routes bypass throttling |
| **API Security** | Strict CORS origin allowlist | `PARTIALLY IMPLEMENTED` | `settings.py:117-123` | `CORS_ALLOW_ALL_ORIGINS = True` overrides allowlist |
| **Transport & Headers** | `X_FRAME_OPTIONS`, `nosniff`, `Referrer-Policy`, `SECURE_PROXY_SSL_HEADER` | `IMPLEMENTED` | `settings.py:357-363`, `next.config.mjs:29-40` | Missing HSTS, CSP, and `SESSION_COOKIE_SECURE` |
| **Input & Export** | CSV formula injection escaping (`_csv_safe`) | `IMPLEMENTED` | `campus/views.py:61-65,196-197` | Add `\t` and `\r` prefix checks |
| **Input & Export** | Meilisearch filter sanitization | `NOT IMPLEMENTED` | `colleges/views.py:155` | Direct string interpolation |
| **Media Security** | Pillow WebP re-encoding for uploaded images | `IMPLEMENTED` | `colleges/image_utils.py` | Returns `None` on failure and saves raw file |
| **Secrets Mgmt** | Env-based secret injection without repo credentials | `PARTIALLY IMPLEMENTED` | `settings.py:31,96,174-179`, `reset_db_script.py` | `MEILISEARCH_MASTER_KEY` uses `.env`; `SECRET_KEY` & DB creds hardcoded |
| **Monitoring** | Conditional Sentry SDK & Celery JSON logging | `PARTIALLY IMPLEMENTED` | `settings.py:224-258` | `send_default_pii=True`; no security audit log |
| **Infrastructure** | Production firewall, TLS, Redis/Meili auth, encrypted backups | `NEEDS VERIFICATION` | Absent from repository | No Nginx/UFW/systemd/backup configs in repo |
| **AI Security** | Prompt injection, SSRF & human-approval gates | `PROPOSED` | `07_PATHUP_INTELLIGENCE.md` | Not yet implemented |

---

## 27. Security Technical Debt and Limitations

- **Identity & Auth**: No API authentication mechanism; no MFA or login lockout on `/admin/`; `api-auth/` (`rest_framework.urls`) mounted in production `urls.py`.
- **Authorization & Tenant Isolation**: `campus` APIs allow anonymous access to all institutions' student rosters and attendance writes; `CollegeAdmin` grants publish toggle to any `is_staff` user.
- **Student Privacy**: `SENTRY_DSN` block sets `send_default_pii=True`; no data retention or deletion workflow for `CollegeCorrectionReport`, `InstitutionDemoLead`, or `CampusStudent`; under-18 DPDP VPC controls not yet built.
- **Database & Secrets**: Hardcoded `SECRET_KEY`, MySQL `pathup_user` password, and MySQL `root` password (`reset_db_script.py`); broken `Path_Up/.gitignore` paths exposing `venv/` and `meili_data/`.
- **API & Frontend**: `CORS_ALLOW_ALL_ORIGINS = True` in `settings.py` with `DEBUG = False`; unescaped Meilisearch filter interpolation; `fields = '__all__'` on `CollegeSerializer`; missing CSP and HSTS; unescaped `JSON.stringify` in `dangerouslySetInnerHTML` JSON-LD scripts.
- **File Security**: `optimize_image()` silently falls back to saving invalid files; no upload size/MIME validation.
- **Infrastructure, Deps & Ops**: Unverified VPS network/TLS/backup state; markdown-only `requirements.txt` without pinned hashes; zero CI security scanning, zero security tests, and no incident response runbook.

---

## 28. Security Roadmap

- **Immediate Priorities (`PLANNED` / Urgent Remediation)**:
  1. **Lock Down `campus` APIs**: Add authentication, `InstitutionMembership`, and batch-scoped permissions—or disable public `campus` routes in production until auth lands.
  2. **Rotate & Externalize Secrets**: Remove hardcoded `SECRET_KEY` and MySQL passwords from `settings.py`, delete `reset_db_script.py`, rotate all exposed credentials, and fix `Path_Up/.gitignore`.
  3. **Fix Misconfigurations**: Disable `CORS_ALLOW_ALL_ORIGINS`, remove `api-auth/` from prod URLs, set `send_default_pii=False`, enable `SESSION_COOKIE_SECURE` / `CSRF_COOKIE_SECURE` / HSTS, and sanitize Meilisearch filter inputs.
  4. **Verify Production Perimeter**: Audit live Ubuntu VPS ports (`3306`, `6379`, `7700`), Nginx TLS, `/media/` serving, and encrypted backup/restore drills.
- **Near-Term Improvements (`PLANNED`)**:
  1. Build central `User` + `InstitutionMembership` + RBAC permission framework with automated cross-tenant isolation tests.
  2. Implement `SecurityAuditLog` for sensitive admin, export, role, and publish actions.
  3. Pin backend dependencies (`requirements.txt`), harden file upload validation, and add `pip-audit`/`npm audit`/`gitleaks` to CI.
- **Medium-Term Controls (`PROPOSED`)**:
  1. Enforce TOTP MFA and login rate limiting for all staff and institution admins.
  2. Introduce CMS `Author`/`FactReviewer`/`Publisher` separation of duties, CSP headers, and private object storage (signed URLs) for institutional files.
  3. Implement DPDP Act/Rules privacy workflows (retention schedules, erasure/correction tooling, and Verifiable Parental Consent hooks ahead of May 2027).
- **Long-Term Security Capabilities (`PROPOSED`)**:
  1. Sandboxed PathUp Intelligence ingestion with SSRF protection, prompt-injection isolation, and human-gated Core handoffs.
  2. Automated DAST/SAST pipelines and scheduled external penetration testing.

---

## 29. Compliance and Standards Mapping

*(Note: Mapping below reflects architectural alignment targets—PathUp holds **no** formal security certification or legal compliance sign-off today.)*

| Standard / Regulation | Version / Legal Status (Verified) | Relevance to PathUp | Current Alignment & Required Work |
|---|---|---|---|
| **OWASP Top 10 (Web)** | **2025 Edition** (Active) | Baseline web/application risks (`A01` Broken Access Control, `A02` Security Misconfiguration, `A03` Software Supply Chain Failures, `A05` Injection, `A07` Authentication Failures, `A09` Logging/Alerting) | Gaps in `A01` (`campus`), `A02` (CORS/secrets), `A03` (unpinned Python deps), `A09` (no audit logs) |
| **OWASP API Security Top 10** | **2023 Edition** (Active) | REST API risks (`API1` BOLA, `API2` Auth, `API4` Resource Consumption, `API5` BFLA, `API8` Misconfiguration) | Critical gaps in `API1`/`API2`/`API5` on `campus`; `API4`/`API8` on `colleges` |
| **OWASP ASVS** | **5.0.0** (Released May 2025) | Verification baseline for authentication, session management, access control, validation, and error handling | Target ASVS Level 1 for Core public APIs; Level 2 for `campus`, CMS, and staff boundaries |
| **OWASP Top 10 for LLM Apps** | **2026 Edition** (Released Aug 2026) | Governs `PROPOSED` AI research & drafting (`LLM01` Prompt Injection, `LLM03` Excessive Agency, `LLM06` Unbounded Consumption, `LLM08` Hidden Context Exposure) | Guides Section 16 sandboxed extraction & human-approval architecture |
| **ISO/IEC 27001** | **2022 Edition** (Concepts) | Conceptual ISMS structure (access control, asset classification, logging, supplier/backup governance) | Reference framework only; formal certification **not** in scope |
| **India DPDP Act, 2023 & DPDP Rules, 2025** | Enacted; Rules notified **Nov 2025**; Consent Managers **Nov 2026**; Full enforcement **May 13, 2027** | Governs processing of digital personal data in India, including under-18 students (`Rule 10` Verifiable Parental Consent, ban on child tracking/targeted ads, security safeguards, breach notice) | Legal review required for `campus` Data Fiduciary/Processor roles, retention, and VPC before May 2027 enforcement |

---

## 30. Security Glossary

- **Authentication**: Verifying the claimed identity of a user or service.
- **Authorization**: Determining what an authenticated (or anonymous) identity is permitted to access or execute.
- **RBAC (Role-Based Access Control)**: Assigning permissions to named roles rather than individual users.
- **ABAC / ReBAC**: Access control evaluated using entity attributes or relationships (e.g., user's active `InstitutionMembership` or batch assignment).
- **Tenant Isolation**: Architectural controls guaranteeing one institution's data, jobs, caches, and exports cannot be accessed or altered by another institution.
- **Least Privilege**: Granting only the minimum permissions required to perform an intended task.
- **Defense in Depth**: Layering independent security controls across edge, frontend, API, business logic, database, and host.
- **Encryption at Rest / in Transit**: Protecting stored data on disk/backups vs. data moving over networks (TLS).
- **Threat Model**: Structured enumeration of assets, threat actors, attack surfaces, and mitigations.
- **Attack Surface**: All exposed endpoints, inputs, interfaces, and ports reachable by potential attackers.
- **Prompt Injection**: Adversarial input embedded in untrusted content attempting to override an AI model's system instructions or tool behavior.
- **Audit Trail**: Immutable, chronological log of security-relevant actions attributable to an actor and target.
- **Sensitive Information**: Credentials, secrets, personal data (student PII), and restricted institutional/operational records.
- **Security Incident**: An actual or suspected breach of confidentiality, integrity, or availability requiring containment and response.

---

## 31. References

- **PathUp Architecture & Audit Docs**:
  - [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/01_PRODUCT_OVERVIEW.md), [02_EXISTING_SYSTEM_AUDIT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/02_EXISTING_SYSTEM_AUDIT.md), [03_SYSTEM_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/03_SYSTEM_ARCHITECTURE.md), [04_PATHUP_CORE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/04_PATHUP_CORE.md), [05_PATHUP_CMS_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/05_PATHUP_CMS_ARCHITECTURE.md), [08_DATABASE_DESIGN.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/08_DATABASE_DESIGN.md), [09_SECURITY_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/09_SECURITY_ARCHITECTURE.md)
- **Inspected Source & Config Files**:
  - Backend: [settings.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/settings.py), [urls.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/urls.py), [colleges/views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/views.py), [colleges/models.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/models.py), [colleges/image_utils.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/image_utils.py), [campus/views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/views.py), [campus/models.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/models.py), [reset_db_script.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/reset_db_script.py), [Path_Up/.gitignore](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/.gitignore)
  - Frontend: [next.config.mjs](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/next.config.mjs), [api.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/api.js), [AppProviders.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/components/AppProviders.jsx), [CompareContext.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/context/CompareContext.jsx), [guides/[slug]/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/guides/%5Bslug%5D/page.jsx), [colleges/[slug]/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/colleges/%5Bslug%5D/page.jsx)
- **Authoritative External Standards & Legal References**:
  - OWASP Top 10:2025, OWASP API Security Top 10 (2023), OWASP ASVS 5.0.0 (2025), OWASP Top 10 for LLM Applications (2026)
  - India Digital Personal Data Protection Act, 2023 & DPDP Rules, 2025 (MeitY Gazette Notification, Nov 2025; phased enforcement through May 13, 2027)
