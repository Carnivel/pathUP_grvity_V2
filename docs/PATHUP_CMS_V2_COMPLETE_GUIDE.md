# PathUp CMS V2 — Complete System Architecture, API, Key Management & Phase 1–5 Guide

> **Audience:** Developers, system operators, and AI assistants onboarding onto the PathUp codebase.  
> **Scope:** Covers everything built across **Phase 0/1 through Phase 5** in both the Django backend (`Path_Up/pathup_backend`) and the Next.js App Router frontend (`next_frontend`). All file paths, models, endpoints, keys, timeouts, and behaviors below are verified directly against the current repository.

---

## Table of Contents

1. [High-Level System Architecture](#1-high-level-system-architecture)
2. [Repository Structure & Key Files](#2-repository-structure--key-files)
3. [Authentication, RBAC, Scoping & Key Management](#3-authentication-rbac-scoping--key-management)
4. [Phase-by-Phase Functional & Technical Breakdown](#4-phase-by-phase-functional--technical-breakdown)
   - [Phase 0 & 1: Editorial CMS, MFA Security, Tasks, Audit Logs & Article Editor V2](#phase-0--1-editorial-cms-mfa-security-tasks-audit-logs--article-editor-v2)
   - [Phase 2: Governed College Registry, Data Proposals, Fee Schedules, Placements & Snapshots](#phase-2-governed-college-registry-data-proposals-fee-schedules-placements--snapshots)
   - [Phase 3: Course Catalog Workbench, Bulk Imports, Media Versioning & Link Scanner](#phase-3-course-catalog-workbench-bulk-imports-media-versioning--link-scanner)
   - [Phase 4: Public SEO Infrastructure, Redirects, 404 Monitor, Static Pages & `/explore/[slug]`](#phase-4-public-seo-infrastructure-redirects-404-monitor-static-pages--exploreslug)
   - [Phase 5: Studio Integrations — Bounded Outbox, Atomic Meilisearch Rebuild, Next.js Cache & Webhooks](#phase-5-studio-integrations--bounded-outbox-atomic-meilisearch-rebuild-nextjs-cache--webhooks)
5. [Complete Endpoint & Route Reference](#5-complete-endpoint--route-reference)
6. [Operations, Local Development & Verification Runbook](#6-operations-local-development--verification-runbook)

---

## 1. High-Level System Architecture

PathUp separates **public student discovery** (fast Next.js SSR/ISR + Redis + Meilisearch) from **governed content/data operations** (PathUp Studio at `/studio/*` backed by Django DRF, MySQL, and transactional outbox workers).

```mermaid
flowchart TB
    subgraph Clients["Users & External Systems"]
        Student["Public Visitor / Search Crawler"]
        Editor["CMS Staff (Writer / Editor / Reviewer / Publisher / Admin)"]
        WebhookRx["External Webhook Receivers (HTTPS)"]
    end

    subgraph NextJS["Next.js 16 App Router (next_frontend)"]
        Proxy["src/proxy.js\n(Studio noindex + Public Redirect/410 Check)"]
        PublicPages["Public Routes\n(/colleges, /courses, /guides, /explore/[slug], /sitemap.xml)"]
        StudioUI["PathUp Studio UI (/studio/*)"]
        BFF["Studio Auth & Proxy BFF\n(/api/studio/auth/*, /api/studio/proxy/[...path])"]
        RevalAPI["On-Demand Cache Purge\nPOST /api/cms/revalidate"]
    end

    subgraph Django["Django + DRF Backend (Path_Up/pathup_backend)"]
        PublicAPI["Public APIs\n(/api/colleges/*, /api/seo/*, /api/cms/public/*)"]
        StudioAPI["Governed Studio APIs\n(/api/cms/studio/*)"]
        OutboxMod["cms/outbox.py + cms/webhooks.py\n(Lease Claim + MultiFernet + PinnedIPHTTPAdapter)"]
        SearchSvc["colleges/search_service.py\n(MVCC Snapshot + Write/Swap Lock + Swap)"]
    end

    subgraph DataInfra["State, Search & Async Workers"]
        MySQL[("MySQL 8+\n(Core Catalog + CMS + Outbox + ChangeLog)")]
        Redis[("Redis / Memurai\nDB0 Celery Broker | DB1 Cache & Locks | DB2 Results")]
        Meili[("Meilisearch 0.40+\n(colleges alias -> colleges_v_<ts>)")]
        CeleryW["Celery Worker\nQueues: default, search_indexing"]
        CeleryB["Celery Beat\n(1m Outbox Sweep, 1m Scheduled Publish, 6h SEO/Trending)"]
    end

    Student --> Proxy --> PublicPages
    PublicPages -->|"ISR / SSR fetch"| PublicAPI
    Editor --> StudioUI -->|"HttpOnly Cookie + CSRF Header"| BFF
    BFF -->|"Bearer JWT (HS256)"| StudioAPI

    StudioAPI --> MySQL
    PublicAPI --> MySQL
    PublicAPI --> Redis
    PublicAPI --> Meili

    StudioAPI -->|"Inside transaction.atomic()"| MySQL
    StudioAPI -.->|"transaction.on_commit()"| CeleryW
    CeleryB --> CeleryW
    CeleryW --> OutboxMod
    CeleryW --> SearchSvc
    OutboxMod --> SearchSvc
    SearchSvc <-->|"meili:colleges:write_swap_lock"| Redis
    SearchSvc --> Meili
    OutboxMod -->|"X-CMS-Revalidate-Secret"| RevalAPI
    OutboxMod -->|"HMAC Signed + IP Pinned"| WebhookRx
```

### Core Architectural Principles

1. **Public vs. Studio Isolation:**
   - The browser **never** stores Django JWTs in `localStorage`. Next.js `/api/studio/*` acts as a Backend-for-Frontend (BFF), holding JWT tokens in `HttpOnly` cookies (`pathup_cms_access`, `pathup_cms_refresh`) and enforcing Same-Origin + double-submit CSRF (`pathup_cms_csrf` ↔ `X-PathUp-Studio-CSRF`).
   - `next_frontend/src/proxy.js` forces `X-Robots-Tag: noindex, nofollow, noarchive` and `Cache-Control: private, no-store, max-age=0` on `/studio/*`, `/guides/preview/*`, and `/preview/*`.
2. **Draft Governance & Non-Bypassable Publication Gates:**
   - Live `College`, `CollegeCourse`, and `Course` tables cannot be overwritten silently from Studio editors. Edits stage into `DataProposal` rows, pass verification (`DataReviewer`) and approval, and only mutate Core tables inside `CoreCatalogApplyService` (`transaction.atomic()`) alongside an immutable `CoreVersionSnapshot` and `EditorialAuditLog`.
   - Articles follow the same separation via `EditorialArticle` (pointer) + immutable frozen `ArticleRevision` snapshots.
3. **Transactional Outbox Convergence:**
   - Instead of making slow network calls to Meilisearch, Next.js, or external webhooks inside database transactions, Django commits `DeliveryOutboxEvent` rows inside `transaction.atomic()` and dispatches Celery workers in `transaction.on_commit()`. If Redis, Meilisearch, Next.js, or a webhook receiver is offline, Celery Beat's 1-minute `sweep_delivery_outbox` retries safely until convergence or `DEAD_LETTER`.

---

## 2. Repository Structure & Key Files

### Backend (`Path_Up/pathup_backend/`)

| Directory / File | Responsibility |
|---|---|
| `pathup_backend/settings.py` | DB, Redis (`CACHES`), Celery queues/limits/Beat schedule, JWT/MFA/Webhook/Revalidation env settings, Jazzmin, security headers, Editor V2 feature flags. |
| `pathup_backend/urls.py` | Mounts `admin/`, `api/cms/`, `colleges.urls`, `campus.urls`. |
| `cms/models.py` | All 34 CMS, RBAC, MFA, Audit, Task, Proposal, Snapshot, Outbox, SEO, Search Job, and Webhook models (`0001` through `0008`). |
| `cms/auth.py` | Custom HS256 JWT issuance/refresh/revocation, Redis-with-DB-fallback session checking (`UserSessionRecord`), MFA pre-auth tokens, `LoginAuditEvent`. |
| `cms/mfa.py` | RFC 6238 TOTP generation/verification, Fernet-encrypted MFA secrets, 8 hashed backup recovery codes. |
| `cms/permissions.py` | 8 canonical CMS roles, `PRIVILEGED_MFA_ROLES`, `DEFAULT_ROLE_MATRIX`, DRF permission classes (`IsCMSStaff`, `CanEditDraft`, `CanEditData`, `CanFactReview`, `CanPublishCMS`, `CanManageTaxonomy`, `CanManageSEO`, `CanManageTasks`, `CanExportAuditLogs`). |
| `cms/scoping.py` | State-level editorial authorization (`UserEditorialScope`), queryset filtering (`scope_college_queryset`, `scope_task_queryset`), CSV formula injection guard (`sanitize_csv_cell`). |
| `cms/blocks.py` | Validation & normalization for all 31 block types (`V1`–`V4`) + link extraction (`extract_links_from_blocks`). |
| `cms/services.py` | Article revision lifecycle (draft, submit, approve, schedule, publish, rollback, archive, duplicate, trash/restore, asset replacement) & `record_audit_log`. |
| `cms/proposal_services.py` | Staged `DataProposal` lifecycle (create, submit, evidence check, review, reconcile conflicts, publish, blast-radius, duplicate detection). |
| `cms/seo_services.py` | Path normalization, `RESERVED_ROUTE_SEGMENTS`, cycle-free single-hop redirect resolution, Redis `cms:pub:redirects:map` manifest, `/explore` college queries. |
| `cms/outbox.py` | Lease-protected `DeliveryOutboxEvent` claiming (`60s` lease, `25s` handler deadline, `90s` batch budget), `DeliveryOutboxAttempt` logging, stale finalization guard, retry backoff, DLQ notifications. |
| `cms/webhooks.py` | `MultiFernet` signing-secret encryption/rotation, `PinnedIPHTTPAdapter` SSRF-safe delivery, HMAC `X-PathUp-Signature`, `WebhookDelivery` queueing, response redaction. |
| `cms/views.py`, `views_phase1.py`..`views_phase5.py`, `urls.py` | All CMS auth, public, and Studio REST endpoints across Phases 0–5. |
| `cms/management/commands/` | `seed_cms_roles`, `import_legacy_guides`, `rotate_webhook_encryption_keys`. |
| `colleges/models.py`, `seo_views.py`, `views.py` | Core entities (`College`, `Course`, `CollegeCourse`, `OfferingFeeSchedule`, `SystemVersionCounter`), Redis SEO views, public college/course endpoints. |
| `colleges/catalog_apply.py` | `CoreCatalogApplyService` (atomic proposal apply, emergency admin override, rollback, outbox & webhook emission). |
| `colleges/importers.py` | CSV/JSON parsing (`parse_import_rows`), dry-run diff preview (`preview_import_rows`), staging into `DataProposal`s (`stage_import_proposals`). |
| `colleges/search_service.py`, `tasks.py`, `signals.py` | Meilisearch `rebuild_colleges_index`, `SearchIndexChangeLog` hooks, `acquire_meili_write_swap_lock`, `precompute_seo_aggregates`, `calculate_trending_scores`. |

### Frontend (`next_frontend/`)

| File / Folder | Responsibility |
|---|---|
| `next.config.mjs` | `trailingSlash: true`, image `remotePatterns`, security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`). |
| `src/proxy.js` | Next.js 16 edge proxy: sets `noindex` + `no-store` on `/studio/*` & `/preview/*`; resolves redirects (`301`/`302`) and `410 Gone` on `/guides/*` and `/explore/*` (fail-open). |
| `src/lib/studioServer.js` | BFF cookie manager (`HttpOnly` JWTs + CSRF), auto-refresh on `401`, `ALLOWED_PROXY_ROOTS` allowlist forwarding to Django `/api/cms/studio/*`. |
| `src/lib/studioApi.js` | Client wrapper injecting `X-PathUp-Studio-CSRF` and `X-Requested-With: PathUp-Studio` for all Studio actions. |
| `src/lib/cmsApi.js` | Public server-side fetches (`fetchPublicGuides`, `fetchPublicSeoLandingPages`, `fetchPublicSeoLandingPageBySlug`, `fetchPreviewGuideByToken`). |
| `src/lib/revalidatePaths.js` & `src/app/api/cms/revalidate/route.js` | Allowlisted bounded (`<= 50`) Next.js cache revalidation endpoint (`200` / `207` / `400` / `401`). |
| `src/app/studio/*` | Studio pages: `dashboard`, `colleges`, `courses`, `articles`, `seo`, `verification`, `media`, `taxonomy`, `users`, `integrations`, `audit-logs`, `settings`, `profile`, `security`, `notifications`, `tasks`, `login`, `invite`, `forgot-password`. |
| `src/app/explore/[slug]/page.jsx` & `src/app/sitemap.js` | Dynamic ISR (`revalidate = 3600`) landing pages and XML sitemap generator. |

---

## 3. Authentication, RBAC, Scoping & Key Management

### 3.1 Studio BFF + JWT Authentication Flow

```mermaid
sequenceDiagram
    actor Staff as Studio Staff Browser
    participant NextBFF as Next.js /api/studio/* & studioServer.js
    participant Django as Django /api/cms/auth/* & studio/*
    participant Redis as Redis (DB1 Cache)
    participant MySQL as MySQL (UserSessionRecord)

    Staff->>NextBFF: POST /api/studio/auth/login (username, password)
    NextBFF->>Django: POST /api/cms/auth/login/
    alt Privileged Role & MFA Required
        Django-->>NextBFF: mfa_required / mfa_setup_required + 15m preauth token
        NextBFF-->>Staff: Redirect to /studio/security (TOTP challenge/enroll)
        Staff->>NextBFF: POST /api/studio/auth/mfa/verify (code)
        NextBFF->>Django: POST /api/cms/auth/mfa/verify/
    end
    Django->>MySQL: Create UserSessionRecord + LoginAuditEvent
    Django-->>NextBFF: HS256 access (30m) + refresh (7d) JWT
    NextBFF-->>Staff: Set HttpOnly access/refresh cookies + JS-readable CSRF cookie

    Staff->>NextBFF: POST /api/studio/proxy/seo/pages (Cookie + X-PathUp-Studio-CSRF)
    NextBFF->>NextBFF: Verify ALLOWED_PROXY_ROOTS, Origin/Host & CSRF timingSafeEqual
    NextBFF->>Django: POST /api/cms/studio/seo/pages/ (Authorization: Bearer access)
    Django->>Redis: Check revocation & token_epoch (fallback to MySQL if Redis down!)
    Django-->>NextBFF: 201 Created
    NextBFF-->>Staff: 201 Created
```

**Fail-Closed Session Design (`cms/auth.py`):**
- If Redis is temporarily offline, `_redis_probe_get` detects the failure and **falls back to MySQL** (`UserSessionRecord.is_revoked` and `UserSecurityProfile.token_epoch`) rather than blindly trusting a stateless JWT! Password resets, admin role edits, or session revocations increment `token_epoch`, immediately invalidating older tokens.

### 3.2 Complete Key, Secret & Token Inventory

| Key / Secret Name | Location / Source | Format & Purpose | Lifetime / Rotation |
|---|---|---|---|
| `SECRET_KEY` | `pathup_backend/settings.py` (env override recommended in prod) | Django core signing key; also derives dev/JWT/MFA sub-keys via SHA-256 domain separation. | Rotating invalidates active JWTs unless separated. |
| **JWT Signing Key** | Derived in `cms/auth.py`: `SHA256("pathup-cms-jwt:" + SECRET_KEY)` | Signs HS256 JWTs (`iss='pathup-cms'`, `aud='pathup-cms-studio'`). | `access`: **30 min**; `refresh`: **7 days**; `preauth`: **15 min**. Revocable per-session or globally via `token_epoch`. |
| **Browser Cookies & CSRF** | `next_frontend/src/lib/studioServer.js` | `pathup_cms_access` (`HttpOnly`, 1h cookie / 30m JWT), `pathup_cms_refresh` (`HttpOnly`, 7d), `pathup_cms_csrf` (48-hex JS-readable double-submit token matched against `X-PathUp-Studio-CSRF`). | Cleared on `/api/studio/auth/logout` or invalid refresh. |
| `CMS_MFA_KEY` | Env var (`cms/mfa.py`; falls back to `SHA256("pathup-cms-mfa:" + SECRET_KEY)`) | `Fernet` symmetric key encrypting `UserSecurityProfile.totp_secret_encrypted` (RFC 6238 TOTP seeds). | Set explicitly in prod; 8 one-time recovery codes stored as Django password hashes (`totp_recovery_hashes`). |
| `CMS_WEBHOOK_ENCRYPTION_KEYS` | Env var (`settings.py` → `cms/webhooks.py`) | **Comma-separated Fernet keys** (`MultiFernet`), primary encryption key first. Required when `DEBUG=False` (startup/delivery fails closed if unset). | **Zero-downtime rotation:** Prepend `K_new` → deploy → run `python manage.py rotate_webhook_encryption_keys` → remove `K_old`. Does **not** alter endpoint signing secrets. |
| **Endpoint Signing Secret (`whsec_*`)** | `WebhookEndpoint.encrypted_secret` + `secret_last4` | Random 48-hex (`whsec_<hex>`) per webhook endpoint used for `X-PathUp-Signature: t=<unix_ts>,v1=<hmac_sha256>`. | **Revealed once** only on `POST /webhooks/` (`201`) and `POST /webhooks/<id>/rotate-secret/` (`200`). Never exposed in `GET`, logs, or audit metadata. |
| `CMS_REVALIDATE_SECRET` | Env var (shared identically between Django `.env` & Next.js `.env`) | Shared secret sent in `X-CMS-Revalidate-Secret` header by Django to Next.js `/api/cms/revalidate/` and verified via `crypto.timingSafeEqual`. | Rotate simultaneously in Django and Next.js env files. |
| `CMS_NEXT_REVALIDATE_URL` | Env var (`settings.py`) | Full URL of Next.js cache endpoint (e.g., `http://127.0.0.1:3000/api/cms/revalidate/` locally or `https://pathup.in/api/cms/revalidate/`). | Updated per environment. |
| `MEILISEARCH_MASTER_KEY` | Env var (`settings.py`, default `'default_key'`) | Authorizes `meilisearch.Client(MEILISEARCH_URL, MEILISEARCH_MASTER_KEY)` for index settings, document writes, and atomic swaps. | Matches Meilisearch server `--master-key`. |
| `CMS_ENFORCE_PRIVILEGED_MFA` | Env var (`settings.py`, default `'True'`) | Enforces MFA enrollment/challenge before issuing full Studio JWTs for privileged roles. | Toggle `'False'` only for isolated local troubleshooting if needed. |
| `PATHUP_ARTICLE_EDITOR_V2_*` | Env vars (`_ENABLED`, `_ROLES`, `_USERNAMES`) | Canary feature-flag controlling Article Editor V2 rollout in `/studio/articles/[id]/edit`. | `ENABLED` defaults to `'True'`. |

### 3.3 8 Canonical Roles, MFA Rules & Permission Matrix

Defined in `cms/permissions.py` and seeded via `python manage.py seed_cms_roles`:

| Role Key | Django Group | MFA Required | Core Ownership & Capabilities |
|---|---|---|---|
| `super_admin` | `CMS_SuperAdmin` | **Yes** | Global state access; full system settings, users, roles, MFA resets, audit CSV export, emergency publish override (with mandatory reason + admin alert). |
| `publisher` | `CMS_Publisher` | **Yes** | Final publication, scheduling, rollback, archival, outbox retries, DLQ replay, Meilisearch rebuilds, webhook management. **Cannot self-approve/self-publish own drafts.** |
| `data_reviewer` | `CMS_DataReviewer` | **Yes** | Reviews evidence citations (`ProposalEvidence`, `ClaimEvidence`), approves/rejects `DataProposal`s and `ArticleRevision`s. Cannot publish live. |
| `seo_manager` | `CMS_SEOManager` | **Yes** | Manages `SEOLandingPage` (`/explore/*`), `RedirectRule`, `NotFoundEvent`, `StaticPage`, taxonomy, manual Next.js revalidation, and drafts SEO metadata. |
| `content_manager` | `CMS_ContentManager` | No | Assigns editorial tasks, reviews guides, manages categories/tags/assets. |
| `content_writer` | `CMS_ContentWriter` | No | Creates/edits `ArticleRevision` drafts, uploads media assets, submits revisions for review. |
| `data_editor` | `CMS_DataEditor` | No | Stages `DataProposal`s for colleges, courses, fees, cutoffs, placements (filtered by `UserEditorialScope` state list). |
| `analyst` | `CMS_Analyst` | No | Read-only access to Studio dashboard coverage and reports. |

**Regional Scoping (`cms/scoping.py`):** Non-superuser/non-SuperAdmin accounts can be restricted by `UserEditorialScope.allowed_states` (e.g., `["Kerala", "Karnataka"]`). `scope_college_queryset` and `assert_states_authorized` enforce this across college listings, proposals, bulk imports, and CSV exports.

---

## 4. Phase-by-Phase Functional & Technical Breakdown

---

### Phase 0 & 1: Editorial CMS, MFA Security, Tasks, Audit Logs & Article Editor V2

#### What Was Built
1. **Immutable Article Revisions & Lifecycle (`cms/models.py`, `cms/services.py`):**
   - `EditorialArticle` holds the stable canonical `slug`, `status`, `working_revision`, and `published_revision` pointers.
   - `ArticleRevision` stores frozen snapshots (`title`, `description`, `proposed_slug`, `body_blocks`, `faqs`, `seo_*`, `og_*`, `schema_types`, `block_schema_version`). Submitting freezes the revision; every edit creates or updates an unfrozen working draft with optimistic `draft_version` locking.
   - **Separation of Duties:** `_ensure_reviewer_separation` forbids a user from approving or publishing a revision they authored or edited (unless `Super Admin` supplies an explicit `override_reason`, triggering a `CRITICAL` `EditorialAuditLog` + `CMSNotification` to other Super Admins).
   - **Tokenized Previews:** `PreviewGrant` issues cryptographic tokens with expiry and max-use tracking (`/guides/preview/[token]` → `/api/cms/preview/<token>/`).
   - **Slug Redirects & Soft Trash:** Renaming a published article's slug automatically records a `SlugRedirect` (`301`). Soft-deleted articles enter Trash (`deleted_at`) and can be restored.

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Create Article / Reopen
    DRAFT --> IN_REVIEW: Submit Revision (freezes snapshot)
    IN_REVIEW --> CHANGES_REQUESTED: Request Changes
    CHANGES_REQUESTED --> DRAFT: Author edits (new unfrozen revision)
    IN_REVIEW --> APPROVED: Review & Approve (DataReviewer / ContentManager / Publisher)
    APPROVED --> SCHEDULED: Schedule Future Publish (Celery Beat checks every 1m)
    APPROVED --> PUBLISHED: Publish Revision (Publisher / SuperAdmin)
    SCHEDULED --> PUBLISHED: publish_scheduled_articles task
    PUBLISHED --> PUBLISHED: Rollback to Prior Revision
    PUBLISHED --> ARCHIVED: Archive (serves 410 Gone)
```

2. **Article Editor V2 & 31 Structured Blocks (`cms/blocks.py` + `next_frontend/src/app/studio/articles/`):**
   - **V1 (7):** `section_heading`, `paragraph`, `list`, `table`, `callout`, `image`, `college_embed`.
   - **V2 (14):** `heading`, `bullet_list`, `ordered_list`, `image_gallery`, `video_embed`, `comparison_table`, `quotation`, `faq`, `college_card`, `course_card`, `data_chart`, `related_articles`, `cta`, `table_of_contents`.
   - **V3 (1):** `divider`.
   - **V4 Educational/Governance Blocks (9):** `college_comparison`, `fee_structure`, `placement_stats`, `cutoff_table`, `admission_timeline`, `eligibility_criteria`, `entrance_exam`, `scholarship_info`, `source_reference`.
   - Inline commenting (`ArticleComment`), `EducationalDataSnapshot` capture/refresh against Core DB data, crash-safe local draft recovery, and template library.
3. **Studio Operations Foundation (`cms/views_phase1.py`):**
   - **Dashboard V2 (`/studio/dashboard`):** Live counts, coverage stats, and real-time DB / Redis / Meilisearch / DLQ health telemetry.
   - **User & Security Management (`/studio/users`, `/studio/security`, `/studio/invite`):** Tokenized user invitations (`UserInvitation`), password resets (`PasswordResetRequest`), active session listing & revocation (`UserSessionRecord`), role matrix settings (`RolePermissionMatrix`), TOTP MFA setup/verify.
   - **Tasks, Notifications & Audit Logs:** Editorial task board (`EditorialTask`), in-app notifications (`CMSNotification`), immutable audit trail (`EditorialAuditLog`) with CSV export (`/studio/audit-logs`).

---

### Phase 2: Governed College Registry, Data Proposals, Fee Schedules, Placements & Snapshots

#### What Was Built
1. **Staged Governance for Core Data (`DataProposal` & `CoreCatalogApplyService`):**
   - Studio editors never write directly to live `colleges.College`, `colleges.CollegeCourse`, or `colleges.Course` tables.
   - Instead, edits on `/studio/colleges/[id]/edit` or `/studio/verification` create a `DataProposal` capturing `base_snapshot`, `base_core_version`, and `proposed_payload`.
   - `ProposalEvidence` attaches verified URLs/citations/notes. `VerificationComment` tracks review threads.

```mermaid
flowchart LR
    Edit["Editor edits College / Fee / Placement"] -->|"POST /studio/proposals/"| Draft["DataProposal (DRAFT)\nbase_core_version captured"]
    Draft -->|"Submit + Evidence"| Sub["SUBMITTED"]
    Sub -->|"DataReviewer"| Rev{"Review Decision"}
    Rev -->|"REJECTED"| Rej["REJECTED"]
    Rev -->|"APPROVED"| App["APPROVED"]
    App -->|"Publisher: Publish"| Lock["SELECT FOR UPDATE\nCheck live version == base_core_version"]
    Lock -->|"Mismatch!"| Conf["CONFLICT\n(/reconcile computes field diff)"]
    Lock -->|"Match!"| Apply["Atomic Core Update + CoreVersionSnapshot++\n+ EditorialAuditLog + DeliveryOutboxEvent"]
    Apply -->|"on_commit()"| Async["Celery Outbox:\nMeilisearch + Next Revalidate + Cache Bump + SEO Agg + Webhooks"]
```

2. **Normalized Fee Schedules & Evidence Gating (`OfferingFeeSchedule`):**
   - `colleges/catalog_apply.py` validates `tuition_status` (`known`, `confirmed_zero`, `unknown`), `billing_period` (`per_year`, `per_semester`, `total_program`), and requires verified evidence before setting `confirmed_zero`, computing `normalized_annual_tuition`.
3. **College-Level Placement Fields & Conditional Slug Display (`colleges/migrations/0011_college_placement_fields.py`):**
   - Added `placement_rate`, `average_salary`, `highest_salary`, `placement_year`, `major_recruiters`, and `placement_image_url` directly on `colleges.College` (editable in the College Editor **Placements** tab alongside course-wise placements in **Fees & Offerings**).
   - The public college slug page renders the placement image only when a valid `placement_image_url` exists — leaving **no empty container or broken image placeholder** if a college has not uploaded one.
4. **Core Rollback & Correction Reports:**
   - `CoreVersionSnapshot` stores full before/after state for every Core mutation, enabling `StudioCoreSnapshotRollbackView` (`/studio/snapshots/<id>/rollback/`) to execute a compensating monotonic version bump.
   - Public users submitting corrections (`CollegeCorrectionReport`) can be converted directly into staged `DataProposal`s (`StudioCollegeCorrectionConvertView`).

---

### Phase 3: Course Catalog Workbench, Bulk Imports, Media Versioning & Link Scanner

#### What Was Built
1. **Course Workbench (`/studio/courses` & `cms/views_phase3.py`):**
   - Full CRUD & staging for canonical `Course` templates, backed by `CoursePublicMapping` (stable integer `public_course_id` + `canonical_slug` + `stream_slug`) and `CourseAlias` deduplication/merge (`merge_alias`).
   - **Blast-Radius & Duplicate Guards:** `compute_course_blast_radius` calculates how many live `CollegeCourse` offerings a course mutation affects before publish; `detect_course_duplicates` uses normalized degree+specialization matching (`normalize_course_key`) to block accidental duplicate courses.
2. **Bulk CSV / JSON Imports (`colleges/importers.py`, `ImportBatchRecord`):**
   - Uploads are parsed (`parse_import_rows`), previewed with row-level diffs (`preview_import_rows`), and **staged as `DataProposal`s** (`stage_import_proposals`), never bypassing reviewer/publisher verification.
   - CSV exports (`/api/cms/studio/courses/export/`) pass every cell through `sanitize_csv_cell` to neutralize `=`, `+`, `-`, `@`, `\t`, `\r` spreadsheet formula injection.
3. **Media Asset Versioning & Garbage Collection (`EditorialAsset`, `AssetFileVersion`, `cms/tasks.py`):**
   - Replacing an image file (`/studio/assets/<id>/replace/`) creates a new `AssetFileVersion` while preserving old disk files so historical published revisions never suffer broken images.
   - Daily Celery Beat task `purge_unreferenced_asset_files` deletes unreferenced old files only after a **30-day** grace window and cross-checking every `ArticleRevision` and `ProposalEvidence`.
4. **Article Utility Endpoints:**
   - Article duplicate (`/duplicate/`), soft trash/restore (`/trash/`, `/restore/`), internal link suggestions (`/studio/link-suggestions/`), and SSRF-safe external link health scanning (`cms/link_scanner.py` → `scan_article_links_task`).

---

### Phase 4: Public SEO Infrastructure, Redirects, 404 Monitor, Static Pages & `/explore/[slug]`

#### What Was Built
1. **SEO Models & Migration (`0006_phase4_seo_redirects_pages.py`):**
   - `RedirectRule`: `301` Permanent, `302` Temporary, and `410` Gone with `hit_count`, `is_active`, and note.
   - `NotFoundEvent`: tracks broken paths, `hit_count`, `last_seen_at`, referrer, and `status` (`OPEN`, `RESOLVED`, `IGNORED`) linked optionally to `RedirectRule`.
   - `SEOLandingPage`: dynamic filter-backed landing pages served at `/explore/<slug>` (`filter_criteria`: state, city, ownership_type, stream, exam, course, search; custom H1, intro, meta tags, `noindex`).
   - `StaticPage`: CMS-managed informational pages (`/about`, `/admissions`, `/scholarships`) served via `/api/cms/public/pages/<slug>/`.
2. **Single-Hop Redirect Engine & Cycle Prevention (`cms/seo_services.py`):**
   - `RESERVED_ROUTE_SEGMENTS` blocks `/explore/` slugs colliding with app roots (`colleges`, `courses`, `studio`, `api`, `guides`, etc.).
   - `resolve_single_hop_target` detects cycles (`A → B → A`) and collapses chains (`A → B → C` stored directly as `A → C`).
   - `get_redirect_manifest()` builds a Redis-cached map (`cms:pub:redirects:map`, 300s TTL) combining `RedirectRule`, legacy `SlugRedirect`, and `ARCHIVED` articles (`410`).
3. **Redis SEO Aggregate Precomputation & Bug Fix (`colleges/tasks.py`, `colleges/seo_views.py`):**
   - Extended `precompute_seo_aggregates()` to precompute `seo:course:all`, `seo:course:{public_course_id}`, and `seo:course:{canonical_slug}` (`total_colleges`, `avg_tuition`, `median_tuition`, `state_breakdown`, `seo` metadata) alongside `seo:state:*` and `seo:city:*`.
   - Removed `@cache_page(settings.CACHE_TTL * 24)` from `colleges/seo_views.py` list/detail city & state views so empty/404 Redis lookups are never pinned for 24 hours.
4. **Next.js Proxy, Sitemap & Control Center (`src/proxy.js`, `src/app/sitemap.js`, `src/app/explore/[slug]/page.jsx`, `src/app/studio/seo/page.jsx`):**
   - `sitemap.js` merges `/explore/[slug]` pages (`status='PUBLISHED'`, `noindex=False`, `total_count > 0`) and uses deterministic build fallback timestamps.
   - `/explore/[slug]` automatically emits `robots: { index: false, follow: false }` whenever `total_count === 0` or `page.noindex === true`.
   - `/studio/seo` provides 4 management tabs (**Landing Pages**, **Redirects**, **404 Monitor**, **Static Pages**) + **Refresh Redis SEO Aggregates**.

---

### Phase 5: Studio Integrations — Bounded Outbox, Atomic Meilisearch Rebuild, Next.js Cache & Webhooks

Phase 5 was implemented in two milestones (`/studio/integrations` with 3 operational tabs: **Outbox & Dead-Letter Queue**, **Search & Cache**, **Webhooks**):

#### 1. Enforceable Outbox Execution Bounds & Lease Recovery (`cms/outbox.py`, `cms/views_phase5.py`)

```mermaid
flowchart TD
    Sweep["Beat / Manual Sweep / Batch Task\n(BATCH_WALL_BUDGET = 90s)"] --> CheckRem{"remaining >= 35s?"}
    CheckRem -->|"No"| Stop["Stop Early (stopped_early=True)\nLeave remaining for next sweep"]
    CheckRem -->|"Yes"| Claim["SELECT ... FOR UPDATE SKIP LOCKED\n(PENDING/FAILED due OR expired/null PROCESSING)\nSet claim_token + lease = now + 60s"]
    Claim -->|"Locked / Active Elsewhere"| Skip["Return skipped_locked"]
    Claim -->|"Claimed"| Exec["Execute Handler\n(Whole-Handler Deadline = 25s)"]
    Exec --> Guard{"UPDATE WHERE id, claim_token,\nstatus='PROCESSING', lease_expires_at > now"}
    Guard -->|"rows_updated == 0\n(Stale Worker Lost Lease!)"| Abort["Abort Without Overwriting\nReclaiming Worker's State"]
    Guard -->|"rows_updated == 1"| Log["Write DeliveryOutboxAttempt\n+ SUCCEEDED / FAILED / DEAD_LETTER"]
```

- **Time-Budget Math vs. Celery Limits:** Global `CELERY_TASK_SOFT_TIME_LIMIT = 120s` and `CELERY_TASK_TIME_LIMIT = 300s`. Each batch enforces a **`90s` wall-clock cap** (`30s` below soft limit), requires **`35s` remaining** before claiming a new event (`25s` handler deadline + `5s` finalization reserve), sets **`60s` per-event lease**, and processes max **`25` events** per worker invocation.
- **Side-Effect Replay Safety:**
  - `core_cache_bump`: atomically increments `SystemVersionCounter` (`colleges_public`) + updates Redis `pathup:ns_version:colleges_public`; harmless if repeated.
  - `seo_aggregates_rebuild` & `meilisearch_upsert`/`delete`: overwrite deterministic Redis keys / Meilisearch PKs (`college.id`).
  - `next_revalidate`: idempotent Next.js `revalidatePath` + tag purge.
  - `webhook_dispatch`: re-POSTs with the **same invariant `X-PathUp-Delivery` UUID** so downstream receivers deduplicate safely.
- **Separate Studio Outbox Actions:** `Retry Event` (`POST .../outbox/<id>/retry/`, blocks `SUCCEEDED`/active-lease `PROCESSING` with `409`), `Run Retry Sweep` (`POST .../outbox/sweep/` returning `{ processed, succeeded, failed, dead_lettered, skipped_locked, stopped_early, has_more }`), and `Replay Dead Letters` (`POST .../outbox/replay-dead-letters/`), recording `last_initiated_by`, `DeliveryOutboxAttempt`, and `EditorialAuditLog`.

#### 2. Race-Safe Zero-Downtime Meilisearch Rebuild (`colleges/search_service.py`)

- **All Search Producers Tracked (`SearchIndexChangeLog`):** Every live mutation — `CoreCatalogApplyService` (`College`, `CollegeCourse`, `Course` proposals + direct admin overrides, removing the `[:50]` cap) and `colleges/signals.py` (`College`, `CollegeCourse`, `StudentReview` `post_save`/`post_delete`) — appends `SearchIndexChangeLog` rows inside the active DB transaction.
- **MVCC Consistent Snapshot (`REPEATABLE READ`):** Step 1 of `rebuild_colleges_index` opens a single `transaction.atomic()` snapshot to fetch `seen_ids = set(SearchIndexChangeLog.id)` **and** stream `College.published` into `colleges_v_<timestamp>`, verifying `wait_for_task(...).status == 'succeeded'` on every `1000`-doc batch. Any lower-ID transaction (`id=100`) that started before a higher-ID transaction (`id=101`) and committed later is absent from `seen_ids` and deterministically drained before swap!
- **Shared Write/Swap Lock (`meili:colleges:write_swap_lock`):**
  - Every live Meilisearch writer (`cms/outbox.py`, `colleges/tasks.py`, `colleges/signals.py`) **and** Step 3 of `rebuild_colleges_index` acquire `meili:colleges:write_swap_lock` before submitting mutations.
  - During Step 3 (final drain + `swap_indexes`), `rebuild_colleges_index` maintains ownership with a **`30s` TTL renewed every `10s`** via a token-checked Lua daemon thread.
- **Swap Confirmation Loss Recovery:** Before awaiting `wait_for_task`, `swap_task_uid` is saved to `SearchReindexJob` (`status='swapping'`). If confirmation times out or crashes, **both `'colleges'` and `temp_index_name` are preserved**. `reconcile_stale_search_reindex_jobs()` queries `client.get_task(swap_task_uid)`: if `succeeded`, cleans up stale older indexes and marks `succeeded`; if `failed`/`canceled`, deletes only `temp_index_name` and marks `failed`; stale `queued`/`running` jobs (`> 300s`) are marked `failed` and their orphan temp index deleted.

#### 3. Automatic `/explore` Lifecycle Invalidation & Next.js Allowlist (`views_phase4.py`, `route.js`, `cmsApi.js`)

- `/explore/[slug]/page.jsx` uses **ISR (`export const revalidate = 3600`)** paired with cache tags (`seo-page:<slug>`, `seo-pages`).
- `StudioSEOLandingPageListCreateView` / `DetailView` (`post`, `patch`, `delete`) wrap saves in `transaction.atomic()` and queue `EVENT_NEXT_REVALIDATE` post-commit across **publish**, **edit**, **slug rename** (also upserting a `301` `RedirectRule` + invalidating both old URL and new URL + `/sitemap.xml`), **unpublish/archive**, and **delete**.
- `POST /api/cms/revalidate` validates up to `50` items (`slugs` + `paths`), accepts only exact static paths (`/`, `/colleges`, `/courses`, `/guides`, `/compare`, `/fee-atlas`, `/predictor`, `/sitemap.xml`) and single-slug dynamic routes (`/colleges/<slug>`, `/courses/<id-or-slug>`, `/guides/<slug>` rejecting `preview`, `/explore/<slug>`), purges both non-slash and `trailingSlash` paths + tags (`{ expire: 0 }`), and returns **HTTP `207 Multi-Status`** on partial rejection. `cms/outbox.py` rejects any non-`200` or non-empty `rejected_paths` so skipped paths never silently succeed.

#### 4. Per-Destination Transactional Webhooks (`cms/webhooks.py`)

- **Queueing:** `college.published` (`colleges/catalog_apply.py`), `article.published` (`cms/services.py` — also migrating article `next_revalidate` into the outbox), and `seo_page.published` (`cms/views_phase4.py`) create **one `WebhookDelivery` (`delivery_id` UUIDv4, `UniqueConstraint(endpoint, source_event_key)`) paired 1:1 with its own `DeliveryOutboxEvent`** for each active matching endpoint. Endpoint B failing never retries Endpoint A, and retries always carry the exact same `X-PathUp-Delivery`.
- **SSRF & IP-Pinning:** `validate_webhook_destination` validates `https://` (`http://` only in `DEBUG`), rejects credentials, resolves DNS at both registration and delivery time blocking all non-`is_global` IPs, and executes via `PinnedIPHTTPAdapter` (`urllib3` connection subclass pinning TCP `_dns_host` directly to the validated IP while verifying TLS SNI/cert for the original hostname, `allow_redirects=False`).
- **Signing & Redaction:** Sends `X-PathUp-Signature: t=<unix_ts>,v1=<hmac_sha256>` using `MultiFernet`-decrypted secret; responses are redacted and truncated to `512` chars; raw `signing_secret` is exposed **only once** at creation and `/rotate-secret/`.

---

## 5. Complete Endpoint & Route Reference

### 5.1 Public Backend APIs (`Path_Up`)

| Method & Path | View / File | Purpose |
|---|---|---|
| `GET /api/colleges/` | `CollegeListAPIView` (`colleges/views.py`) | Paginated published college directory (Meilisearch/MySQL). |
| `GET /api/colleges/search/` | `CollegeSearchAPIView` (`colleges/views.py`) | Instant college search. |
| `GET /api/colleges/trending/` | `TrendingCollegesAPIView` (`colleges/views.py`) | Redis `rankings:trending:*` hydrated results. |
| `GET /api/colleges/compare/` | `CollegeComparisonAPIView` (`colleges/views.py`) | Side-by-side college comparison. |
| `GET /api/colleges/<slug:slug>/` | `CollegeDetailAPIView` (`colleges/views.py`) | Public college profile (courses, fees, placements, image, cutoffs). |
| `POST /api/colleges/<slug:slug>/report-correction/` | `CollegeCorrectionReportAPIView` | Public data correction submission. |
| `GET /api/insights/fee-atlas/` & `GET /api/predictor/` | `FeeAtlasAPIView`, `CutoffPredictorAPIView` | Public fee distribution & exam cutoff predictor. |
| `GET /api/seo/cities/[<city>/]`, `/states/[<state>/]`, `/courses/[<slug>/]`, `/top-colleges/` | `colleges/seo_views.py` | Redis-backed SEO aggregates (`seo:city:*`, `seo:state:*`, `seo:course:*`). |
| `GET /api/health/` | `SystemHealthAPIView` | Service health probe. |
| `GET /api/cms/public/articles/` & `/<slug:slug>/` | `cms/views.py` | Published articles + `SlugRedirect` handling. |
| `GET /api/cms/public/categories/`, `/tags/`, `/sitemap/` | `cms/views.py` | Taxonomy & guide sitemap feed. |
| `GET /api/cms/preview/<str:token>/` | `PreviewArticleDetailView` | Token-gated draft/review preview. |
| `GET /api/cms/public/resolve-route/?path=...` | `PublicRouteResolveView` (`views_phase4.py`) | `301`/`302` redirect or `410 Gone` manifest lookup. |
| `POST /api/cms/public/not-found/` | `PublicNotFoundLogView` (`views_phase4.py`) | Records public 404 hit counts. |
| `GET /api/cms/public/seo-pages/` & `/<slug:slug>/` | `PublicSEOLandingPage*View` (`views_phase4.py`) | Public `/explore/[slug]` landing pages + filtered colleges. |
| `GET /api/cms/public/pages/<slug:slug>/` | `PublicStaticPageDetailView` (`views_phase4.py`) | Published static informational pages. |

### 5.2 Authenticated Studio APIs (`/api/cms/...`)

*(Browser accesses via Next.js `/api/studio/proxy/<path>` where `<path>` root must be in `ALLOWED_PROXY_ROOTS` in `studioServer.js`.)*

| Domain | Endpoints (`cms/urls.py`) | Permission |
|---|---|---|
| **Auth & MFA** | `POST auth/login/`, `refresh/`, `logout/`, `mfa/enroll/`, `mfa/verify/`, `password-reset/request/`, `password-reset/confirm/`, `invitations/accept/`, `GET auth/me/` | Token / Preauth / Public (`AllowAny` on login/reset/accept) |
| **Dashboard & Workspace** | `GET studio/dashboard/`, `studio/search/`, `GET/PATCH studio/profile/`, `studio/security/sessions/`, `POST .../revoke/`, `studio/tasks/`, `studio/notifications/`, `POST .../mark-read/`, `studio/audit-logs/`, `studio/audit-logs/export/` | `IsCMSStaff` (+ `CanExportAuditLogs`, `CanManageTasks`) |
| **Users & Roles** | `POST studio/users/invite/`, `GET/PATCH studio/users/`, `POST studio/users/<id>/security/`, `GET/PATCH studio/settings/` | `ROLE_SUPER_ADMIN` |
| **Articles & Editor V2** | `studio/articles/`, `/<id>/` (CRUD), `/revisions/`, `/diff/`, `/comments/`, `/snapshots/`, `/submit/`, `/request-changes/`, `/approve/`, `/preview/`, `/publish/`, `/schedule/`, `/cancel-schedule/`, `/rollback/`, `/archive/`, `/reopen/`, `/duplicate/`, `/trash/`, `/restore/`, `/scan-links/`, `studio/claims/*` | `IsCMSStaff`, `CanEditDraft`, `CanFactReview`, `CanPublishCMS` |
| **Assets & Taxonomy** | `studio/assets/`, `/<id>/`, `/replace/`, `/download/`, `studio/categories/`, `/<id>/`, `studio/tags/`, `/<id>/merge/`, `studio/authors/`, `studio/link-suggestions/`, `studio/core-references/colleges/`, `/courses/` | `IsCMSStaff`, `CanEditDraft`, `CanManageTaxonomy` |
| **Colleges & Verification (P2)** | `studio/colleges/`, `/<id>/`, `/check-duplicates/`, `studio/corrections/<id>/convert/`, `studio/proposals/`, `/<id>/`, `/submit/`, `/verify-evidence/`, `/review/`, `/publish/`, `/approve-and-publish/`, `/reconcile/`, `/comments/`, `studio/snapshots/<id>/rollback/` | `CanEditData`, `CanFactReview`, `CanPublishCMS` |
| **Courses & Imports (P3)** | `studio/courses/`, `/duplicates/`, `/export/`, `/<id>/`, `GET/POST studio/imports/` | `CanEditData`, `CanManageTaxonomy`, `CanPublishCMS` |
| **SEO & Static Pages (P4)** | `studio/seo/pages/`, `/<id>/`, `studio/seo/redirects/`, `/<id>/`, `studio/seo/not-found/`, `POST studio/seo/precompute/`, `studio/pages/`, `/<id>/` | `CanManageSEO` |
| **Integrations (P5)** | `GET studio/integrations/outbox/`, `POST .../outbox/<id>/retry/`, `.../sweep/`, `.../replay-dead-letters/`, `GET studio/integrations/meilisearch/`, `POST .../meilisearch/reindex/`, `POST studio/integrations/revalidate/`, `GET/POST studio/integrations/webhooks/`, `PATCH/DELETE .../webhooks/<id>/`, `POST .../rotate-secret/`, `.../test/`, `GET .../deliveries/`, `POST .../deliveries/<uuid>/retry/` | `CanPublishCMS` (`CanManageSEO` on `revalidate/`) |

---

## 6. Operations, Local Development & Verification Runbook

### 6.1 Required Services & Startup Commands

1. **MySQL 8.0.1+** (`localhost:3306`, DB `pathup_db` — required for `SELECT ... FOR UPDATE SKIP LOCKED` and `REPEATABLE READ`).
2. **Redis / Memurai** (`127.0.0.1:6379` — DB `0` Celery broker, DB `1` cache & swap locks, DB `2` Celery results).
3. **Meilisearch** (`127.0.0.1:7700` — `meilisearch.exe` on Windows or systemd on VPS, matching `MEILISEARCH_MASTER_KEY`).
4. **Django Backend (`Path_Up/pathup_backend/`):**
   ```powershell
   python manage.py migrate
   python manage.py seed_cms_roles
   python manage.py runserver 0.0.0.0:8000
   ```
5. **Celery Worker + Beat (`Path_Up/pathup_backend/` — worker MUST listen on both `default` and `search_indexing`):**
   ```powershell
   celery -A pathup_backend worker -Q default,search_indexing -l info
   celery -A pathup_backend beat -l info
   ```
6. **Next.js Frontend (`next_frontend/`):**
   ```powershell
   npm run dev   # local dev on http://localhost:3000
   ```

### 6.2 Production Environment Checklist

- Set **`CMS_WEBHOOK_ENCRYPTION_KEYS`** (comma-separated Fernet keys; generate via `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"`). Startup/webhook encryption fails closed if missing when `DEBUG=False`.
- Set **`CMS_REVALIDATE_SECRET`** identically in Django and Next.js `.env`, and **`CMS_NEXT_REVALIDATE_URL`** in Django (e.g., `https://pathup.in/api/cms/revalidate/`).
- Set **`INTERNAL_API_URL`** on Next.js server environment if Next.js talks to Django over loopback/private network.
- Verify Celery queue subscriptions with `celery -A pathup_backend inspect active_queues` and MySQL version (`>= 8.0.1`) with `SELECT VERSION();`.

### 6.3 Verification Test Suites

| Suite | Command | Coverage |
|---|---|---|
| **Django Schema & System Checks** | `python manage.py makemigrations --check --dry-run && python manage.py check` | Migration sync & Django config validation. |
| **Phase 0–3 CMS Tests** | `python manage.py test cms.tests cms.tests_phase1 cms.tests_phase2 cms.tests_phase3 cms.tests_editor_v2 cms.tests_editor_v2_p1` | Auth/MFA, RBAC, proposals, fee normalization, snapshots, Editor V2 blocks, imports, assets. |
| **Phase 4 SEO Tests** | `python manage.py test cms.tests_phase4` | Course Redis aggregates, single-hop redirects, cycle detection, `/explore` landing pages. |
| **Phase 5 M1 Tests** | `python manage.py test cms.tests_phase5_m1` | Concurrent outbox claims, `90s`/`35s`/`25s`/`60s` bounds, stale finalization guard, legacy `PROCESSING` recovery, Meilisearch out-of-order commits + swap lock + lost swap reconciliation, SEO lifecycle invalidation, HTTP `207`. |
| **Phase 5 M2 Tests** | `python manage.py test cms.tests_phase5_m2` | `MultiFernet` DB encryption & zero-downtime key rotation, signing-secret rotation, two-endpoint partial failure + single-destination retry with invariant `delivery_id`, SSRF/`PinnedIPHTTPAdapter`/redirect blocking, redaction. |
| **Frontend Unit & Editor Tests** | `cd next_frontend && npx vitest run` | Editor V2 Tiptap/SVG/persistence + `validatePublicRevalidatePath` unit tests (`6` files, `24` tests). |
| **Production Next.js Cache E2E** | `cd next_frontend && node tests/revalidate-prod.mjs` | Real `next build` + `next start` verifying stale-before-invalidation cache, immediate post-invalidation update on `/explore/<slug>/`, removal `404`, `/courses/*` (`200`), mixed batch (`207`), and `401` secret enforcement. |
