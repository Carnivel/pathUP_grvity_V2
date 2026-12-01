# 05 — PathUp CMS: Content Management and Publishing Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Overview](#2-executive-overview)
- [3. CMS Vision and Objectives](#3-cms-vision-and-objectives)
- [4. CMS Functional Domain Overview](#4-cms-functional-domain-overview)
- [5. Content Domain and Information Architecture](#5-content-domain-and-information-architecture)
- [6. Content Creation and Editing Architecture](#6-content-creation-and-editing-architecture)
- [7. Editorial Workflow Architecture](#7-editorial-workflow-architecture)
- [8. Content Versioning and Revision Management](#8-content-versioning-and-revision-management)
- [9. User Roles and Permission Architecture](#9-user-roles-and-permission-architecture)
- [10. College and Educational Information Administration](#10-college-and-educational-information-administration)
- [11. Media and Asset Management](#11-media-and-asset-management)
- [12. SEO Management Architecture](#12-seo-management-architecture)
- [13. Content Publishing and Delivery Architecture](#13-content-publishing-and-delivery-architecture)
- [14. AI-Assisted Content Operations](#14-ai-assisted-content-operations)
- [15. Content Quality and Governance](#15-content-quality-and-governance)
- [16. Content Analytics and Performance](#16-content-analytics-and-performance)
- [17. Frontend and Administrative Interface Architecture](#17-frontend-and-administrative-interface-architecture)
- [18. Backend and Application Architecture](#18-backend-and-application-architecture)
- [19. Database and Content Storage Architecture](#19-database-and-content-storage-architecture)
- [20. Background Processing and Automation](#20-background-processing-and-automation)
- [21. Security and Audit Logging](#21-security-and-audit-logging)
- [22. Reliability and Error Handling](#22-reliability-and-error-handling)
- [23. Integration with Other PathUp Products](#23-integration-with-other-pathup-products)
- [24. Implementation Status Matrix](#24-implementation-status-matrix)
- [25. Technical Debt and Limitations](#25-technical-debt-and-limitations)
- [26. Future Evolution Roadmap](#26-future-evolution-roadmap)
- [27. Open Questions and Dependencies](#27-open-questions-and-dependencies)
- [28. Glossary](#28-glossary)
- [29. References](#29-references)

---

## 1. Document Information

| Attribute | Value |
|---|---|
| **Document Title** | PathUp CMS: Content Management and Publishing Architecture |
| **Document ID** | `PATHUP-DOC-05` |
| **Version** | `2.1` |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-12-01` |
| **Document Status** | Updated for Implemented `cms` Studio & Article Editor V2 (`P0`) |
| **Intended Audience** | Software Architects, Backend Developers, Frontend Developers, CMS Engineers, Content Administrators, Product Managers, AI Coding Agents |
| **Scope** | Internal architecture of PathUp CMS, documenting the implemented `Path_Up/pathup_backend/cms` editorial platform, PathUp Studio (`/studio/*`), Article Editor V2 (`P0`, `block_schema_version = 3`), public `/guides/*` SSR delivery, and remaining `P1`/`P2` roadmap items. |
| **Related Documentation** | [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/01_PRODUCT_OVERVIEW.md), [02_EXISTING_SYSTEM_AUDIT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/02_EXISTING_SYSTEM_AUDIT.md), [03_SYSTEM_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/03_SYSTEM_ARCHITECTURE.md), [04_PATHUP_CORE_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/04_PATHUP_CORE_ARCHITECTURE.md), [13_ARTICLE_EDITOR_V2_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md) |

---

## 2. Executive Overview

**PathUp CMS** is the content authoring, editorial governance, media management, and publication subsystem of the PathUp ecosystem. Its responsibility is to enable internal teams to create, verify, approve, and publish educational articles, guides, and curated editorial resources while maintaining strict separation from canonical structured catalogue records owned by **PathUp Core**.

### Current Implementation State (`2026-12-01`)

PathUp CMS is actively implemented across two coordinated surfaces:
- **Editorial CMS & PathUp Studio (`IMPLEMENTED` — `cms` app + `next_frontend/src/app/studio/*`)**: Database-backed editorial authoring built on `EditorialArticle`, immutable `ArticleRevision` (`block_schema_version` `1`/`2`/`3`), `ClaimEvidence`, `EditorialAsset`, `ContentCategory`/`ContentTag`, `EditorialAuthorProfile`, `PreviewGrant`, `SlugRedirect`, and `EditorialAuditLog`, protected by JWT cookies, CSRF verification, optional/enforced RFC-6238 TOTP MFA, RBAC separation of duties, and regional scoping.
- **Article Editor V2 (`IMPLEMENTED` `P0` — behind `PATHUP_ARTICLE_EDITOR_V2_ENABLED`)**: A document-first authoring workspace powered by open-source MIT Tiptap (`/studio/articles/new` with deferred article creation and `/studio/articles/[id]/edit`), formal Schema v3 rich-text runs, 22 formalized block types, serialized single-flight autosave with `409 Conflict` safeguards, scoped offline local recovery, responsive public preview parity, and a safe read-only Legacy fallback guard. See [13_ARTICLE_EDITOR_V2_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md) for complete P0 specs.
- **Structured Catalogue Administration (`IMPLEMENTED` — `colleges/admin.py`)**: Internal staff continue using **Django Admin** themed with **Django Jazzmin** (`PathUpAdminSite`) and Studio Core pages for structured relational catalogue records (`College`, `Course`, `CollegeCourse`, `ExamCutoff`, etc.). Static fallback data in `next_frontend/src/lib/data/guides.js` remains strictly as a resilience fallback when the backend API is unreachable.

### Product Boundaries

| System | Primary Responsibility | Boundary with PathUp CMS |
|---|---|---|
| **PathUp CMS** | Editorial content authoring, review, approval, revisioning, editorial media, SEO metadata, and publishing | Owns editorial lifecycle and delivers approved revisions/snapshots to Core/web |
| **PathUp Core** | Canonical college/course/cutoff catalogue, search, comparison, fee atlas, predictor, and public presentation | Consumes published CMS content; owns canonical `College`/`Course` IDs referenced by articles |
| **PathUp Intelligence** | Evidence collection, normalization, and candidate fact extraction | Supplies sourced candidate data/draft inputs; **cannot** auto-publish unverified facts |
| **PathUp Insights** | Public editorial experience (`/guides` / `/insights`), article taxonomy UX, and editorial discovery metrics | Defines public article structure and consumes published CMS revisions & analytics |
| **PathUp Institutional** | `campus` attendance, batches, student rosters, and institution demo leads | Operates independently; must **not** depend on editorial CMS workflows |

---

## 3. CMS Vision and Objectives

### 3.1 Purpose

PathUp requires a dedicated CMS so editorial teams can publish timely, verifiable Indian higher-education guides (location shortlists, course comparisons, admissions timelines, exam explainers) without engineering deployments, while guaranteeing that consequential claims (tuition fees, eligibility rules, deadlines, accreditations) pass human source verification before reaching students.

### 3.2 Objectives

**Approved Objectives** (derived from `01_PRODUCT_OVERVIEW.md` and `05_PATHUP_CMS.md`):
1. **Reliable Educational Publishing**: Enforce brief → draft → fact review → approval → publish → verify workflows for public articles.
2. **Editorial Quality Control**: Separate authoring from fact review and publication authority; attach source references and verification dates to consequential claims.
3. **Reusable Structured References**: Bind articles to canonical PathUp Core `College` and `Course` identifiers rather than duplicating unmaintained entity data.
4. **Search-Engine Discoverability**: Manage canonical URLs, meta titles/descriptions, Open Graph tags, Schema.org JSON-LD, and sitemaps cleanly.
5. **Content Lifecycle Management & Rollback**: Maintain immutable revisions and support rapid retraction/correction of stale deadlines or errors.

**Architectural Recommendations (`PROPOSED`)**:
6. **Efficient Content Creation**: Provide a structured/block-based editor with autosave, collision detection, and isolated preview links.
7. **Centralized Media & Governance**: Manage editorial images with alt-text, rights/attribution, and CDN-ready WebP derivatives.
8. **Future Automation & AI Assistance**: Support AI-assisted outlining, summarization, and metadata suggestions strictly gated behind human review.

### 3.3 Target Users

| Role | Status | Responsibilities & Expected Interactions |
|---|---|---|
| **Super Administrator** | `IMPLEMENTED` (Django `is_superuser`) | Full system/Django Admin access, user/group management, emergency overrides |
| **Catalogue / Content Administrator** | `PARTIALLY IMPLEMENTED` (Django `is_staff` + model perms) | Manages `College`, `Course`, `ExamCutoff`, `CollegeImage`, `CollegeVideo`, and `CollegeCorrectionReport` in Jazzmin Admin |
| **Author** | `PROPOSED` | Creates/edits assigned article drafts, attaches candidate sources, uploads candidate media; **cannot** approve or publish |
| **Fact Reviewer** | `PROPOSED` | Verifies consequential claims (fees, dates, eligibility) against primary sources; approves or returns revisions with feedback |
| **Publisher / Editor-in-Chief** | `PROPOSED` | Grants final publication sign-off, schedules publication, triggers retractions/rollbacks |
| **SEO Manager** | `PROPOSED` | Reviews canonicals, slugs, `noindex` rules, internal links, and metadata completeness |
| **Research Contributor** | `PROPOSED` | Supplies verified evidence packets from PathUp Intelligence into drafts without direct publish rights |

---

## 4. CMS Functional Domain Overview

1. **Content Creation (`PROPOSED` for articles; `IMPLEMENTED` via Django Admin for catalogue)**: Initializes content records, selects type/template, and captures required metadata.
2. **Content Editing (`PROPOSED` rich/block editor; `IMPLEMENTED` form/inline editing in Admin)**: Edits structured sections, body blocks, and entity references.
3. **Content Management (`PARTIALLY IMPLEMENTED`)**: Lists, filters, searches, and bulk-manages content (`CollegeAdmin` has search/filters/bulk publish; articles are static JS).
4. **Content Classification (`PARTIALLY IMPLEMENTED`)**: Assigns categories/tags/streams (`Stream`, `Degree`, `Specialization` in DB; string `category` in `guides.js`).
5. **Editorial Review (`PROPOSED`)**: Routes drafts to reviewers, records evidence checks, and captures change requests.
6. **Publishing (`PARTIALLY IMPLEMENTED`)**: `College.status` (`draft`/`completed`) toggles visibility; revision-pinned atomic article publishing is `PROPOSED`.
7. **Scheduling (`PROPOSED`)**: Future `publish_at` / `unpublish_at` execution via Celery Beat.
8. **Media Management (`PARTIALLY IMPLEMENTED`)**: Pillow WebP optimization for `College.logo` and `CollegeImage`; editorial article asset library is `PROPOSED`.
9. **SEO Management (`PARTIALLY IMPLEMENTED`)**: Auto-slugs, `seo_views.py` Redis aggregates, `seo_schema.py` JSON-LD, and Next.js metadata; per-article SEO governance is `PROPOSED`.
10. **Content Versioning (`NOT IMPLEMENTED` / `PROPOSED`)**: Immutable revision snapshots, diffs, and rollback.
11. **Content Governance (`PARTIALLY IMPLEMENTED`)**: `CollegeCorrectionReport` intake exists; freshness review cycles and source-evidence models are `PROPOSED`.
12. **Content Analytics (`NOT IMPLEMENTED` / `PROPOSED`)**: Redis college view counters exist in Core; editorial session/CTR analytics belong to PathUp Insights integration.
13. **AI-Assisted Content Operations (`PROPOSED`)**: Optional drafting/metadata assistant producing diff proposals only.

```mermaid
flowchart TB
    subgraph CurrentDomain ["Current Implemented Scope"]
        AdminUI["Django Admin + Jazzmin"]
        CatModels["Catalogue Models (College, Course, ExamCutoff)"]
        MediaOpt["Pillow WebP Optimizer"]
        StaticFiles["Source-Controlled Guides & Data (guides.js)"]
    end

    subgraph ProposedCMS ["PROPOSED PathUp CMS Domain"]
        Editor["Structured / Block Editor + Autosave"]
        Taxonomy["Controlled Taxonomy (Categories & Tags)"]
        Revisions["Immutable Revision Store"]
        Workflow["Review & Approval Engine"]
        Scheduler["Scheduled Publisher (Celery Beat)"]
        SEOGov["SEO & Canonical Validator"]
        AssetLib["Editorial Media & Rights Library"]
        AIAssist["AI Drafting Assistant (Diff Only)"]
    end

    AdminUI --> CatModels
    AdminUI --> MediaOpt
    Editor --> Revisions
    Taxonomy --> Revisions
    AssetLib --> Revisions
    AIAssist -. "Candidate Diff" .-> Editor
    Revisions --> Workflow
    SEOGov --> Workflow
    Workflow --> Scheduler
    StaticFiles -. "Migrate To" .-> Revisions
```

---

## 5. Content Domain and Information Architecture

### 5.1 Content Types

| Content Type | Current Status | Structure & Fields | Publishing & SEO Requirements |
|---|---|---|---|
| **Educational Guides (`/guides/[slug]`)** | `IMPLEMENTED` (static `guides.js`) / `PROPOSED` (DB-backed) | Required: `slug`, `title`, `description`, `category`, `publishDate`, `author` (`name`, `bio`, `avatar`), `featuredImage`, `contentSections` (`id`, `heading`, `content` HTML). Optional: `readingTime`, `isFeatured`, `isPopular`, `faqs`, `relatedCourses`, `relatedColleges`, `relatedGuides`. | `generateStaticParams`, `Article` + `FAQPage` JSON-LD, OpenGraph, canonical `/guides/{slug}`. |
| **College Profile (Canonical + Editorial)** | `IMPLEMENTED` (`colleges.College`) | Required: `name`, `ownership_type`, `status`. Optional: `slug`, `city`, `district`, `state`, `university`, `aicte_id`, `rating`, `logo`, `website_url`, `email`, `phone_number`, `accreditations`, `facilities`. | Only `status='completed'` exposed via `College.published`; `CollegeOrUniversity` JSON-LD in Next.js. |
| **Course / Exam / Career Guides** | `IMPLEMENTED` (static `coursesData.js`, `examsData.js`, `careersData.js`) | Structured JS objects (`id`, `name`/`title`, `about`/`description`, `highlights`, `duration`, `avgSalary`, etc.). | SSG + ISR (`revalidate = 3600`), `Course` / `Event` JSON-LD. |
| **Landing / Informational Pages** | `IMPLEMENTED` (hardcoded JSX) | `/about`, `/admissions` (stub), `/ambassador`, `/solutions`, `/scholarships`. | Static Next.js routes; no CMS backing. |
| **News / Announcements** | `PROPOSED` | `Home` page currently uses hardcoded `articles` and `notifications` arrays (`page.jsx:51-75`). | Proposed migration to time-bound CMS content type with expiry. |

### 5.2 Content Taxonomy

- **Implemented Structured Taxonomy (`colleges` DB)**: `Stream` → `Specialization` → `Course` ← `Degree`; `Facility`; `Accreditation`; `EntranceExam`.
- **Implemented Editorial Taxonomy (Frontend)**: Hardcoded category arrays (`guides/page.jsx`: `["All", "Courses", "Career Advice", "College Admission", "Entrance Exams", "Scholarships"]`; `examsData.js`, `careersData.js`, `coursesData.js` category lists).
- **Proposed CMS Taxonomy**: Controlled `Category` (navigational hierarchy, stable public slug, redirect support on merge) and `Tag` (cross-cutting facets like `KEAM`, `Bengaluru`, `Low Fee`).

### 5.3 Content Relationships

- **Current**: `guides.js` references colleges and courses using **unvalidated string slugs** (`relatedCourses`, `relatedColleges`, `relatedGuides`). There is no foreign-key integrity check—if a college slug changes or is unpublished, guide links silently 404.
- **Target (`PROPOSED`)**: Editorial revisions bind to **Core stable IDs** (`college_id`, `course_id`, `exam_id`) via a read-only Reference Adapter (`04_PATHUP_CORE.md`). Articles resolve current display names and visibility dynamically or freeze dated snapshots with explicit status handling when a college is withdrawn.

### 5.4 Content Modeling

**Existing Backend Models (`colleges/models.py`)**:
- `College`: `id`, `name`, `slug` (`unique`), `aicte_id` (`unique`), `status` (`draft`/`completed`), `logo`, `university` (FK), `accreditations` (M2M), `facilities` (M2M).
- `CollegeImage`: `college` (FK), `image`, `caption`, `is_primary`.
- `CollegeVideo`: `college` (FK), `video_url`, `title`.
- `CollegeCorrectionReport`: `college` (FK), `field_name`, `current_value`, `suggested_value`, `source_url`, `notes`, `reporter_email`, `status` (`pending`/`reviewed`/`resolved`), `created_at`.
- `StudentReview`: `college_reference` (FK), `course_reference` (FK), `rating_score`, sub-ratings, `review_text`, `reviewer_role`.

**Recommended Future CMS Models (`PROPOSED` — conceptual only, full schema in Document 08)**:
- `EditorialArticle` (stable `id`, current public `slug`, `content_type`, `current_published_revision_id`, `status`, `category`, `tags`, `owner`)
- `ArticleRevision` (immutable `article` FK, `version_number`, `proposed_slug`, `title`, `summary`, `body_blocks` JSON, `seo_metadata`, `author`, `created_at`, `base_revision_id`)
- `ClaimEvidence` (`revision` FK, `claim_key`, `source_url`, `source_type`, `applicable_year`, `verified_by`, `verified_at`, `status`)
- `EditorialAsset` (file, `alt_text`, `attribution`, `rights_expiry`, `derivatives`)

---

## 6. Content Creation and Editing Architecture

### Implemented Editorial Architecture (`cms` + Article Editor V2 P0)
- **Editorial Articles (`IMPLEMENTED` — Article Editor V2 & Legacy Compatibility)**:
  - **Custom Django + Tiptap Studio Editor (`CMS-01` resolved)**: PathUp CMS runs a dedicated `cms` Django application paired with **PathUp Studio** (`/studio/articles/new`, `/studio/articles/[id]/edit`).
  - **Structured Block Format (`block_schema_version = 3`)**: Validated JSON blocks covering **22 formalized block types** (`7` v1 + `14` v2 + `1` v3 `divider`) plus `9` inline formatting marks (`bold`, `italic`, `underline`, `strike`, `code`, `superscript`, `subscript`, `link`, `cite`), authoritative server plain-text mirror regeneration, and typed React SSR rendering via `GuideBlockRenderer` and `RichTextRenderer` (zero `dangerouslySetInnerHTML`).
  - **Serialized Autosave, Offline Recovery & Concurrency (`IMPLEMENTED`)**: `useSerializedAutosave.js` guarantees single-flight serialized draft PATCHes with coalesced pending edits, `expected_draft_version` optimistic locking (`409 Conflict` side-by-side resolution modal with no force-merge), and user+article+revision-scoped 24h TTL local recovery swept on sync and logout.
  - **Deferred Creation & Rollback Safety (`IMPLEMENTED`)**: `/studio/articles/new` keeps writing local until meaningful content exists before issuing `POST /api/cms/articles/`, avoiding orphan draft rows. Feature flags (`PATHUP_ARTICLE_EDITOR_V2_ENABLED`, role/username overrides, `?editor=legacy`) safely route back to `LegacyArticleEditor`, which enforces a read-only compatibility lock on Schema v3 content so zero formatting or blocks are silently dropped.
  - **Catalogue Records (`IMPLEMENTED`)**: Structured catalogue entities continue using Django Admin (`CollegeAdmin`) and Studio Core tools (`colleges`, `courses`).
  - See [13_ARTICLE_EDITOR_V2_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md) for complete schemas, endpoints, test results, and rollback runbooks.

---

## 7. Editorial Workflow Architecture

### Current State Machine
- **College Catalogue (`IMPLEMENTED`)**: Binary two-state flag on `College.status`: `draft` ↔ `completed`. Any `is_staff` user with `change_college` permission can toggle status directly via `list_editable`, `bulk_publish`/`bulk_unpublish`, or the one-click `toggle_status_view` button in `CollegeAdmin`.
- **Editorial Guides (`IMPLEMENTED` via Git)**: No application-level state machine; governed by Git commits and frontend builds.

### Target Editorial State Machine (`PROPOSED`)

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Author creates brief/draft
    DRAFT --> IN_REVIEW : Submit for fact review
    IN_REVIEW --> CHANGES_REQUESTED : Reviewer flags evidence gap
    CHANGES_REQUESTED --> DRAFT : Author revises
    IN_REVIEW --> APPROVED : Reviewer approves frozen snapshot
    APPROVED --> DRAFT : Start new draft (requires fresh approval)
    APPROVED --> SCHEDULED : Publisher sets publish_at
    APPROVED --> PUBLISHED : Publisher publishes immediately
    SCHEDULED --> PUBLISHED : Celery Beat publishes at publish_at
    PUBLISHED --> ARCHIVED : Publisher archives / withdraws
    ARCHIVED --> DRAFT : Reopen for update
```

- **7.1 Authoring**: Authors create `DRAFT` revisions, attach `ClaimEvidence` references, and cannot self-approve or publish.
- **7.2 Editorial Review**: Fact reviewers verify fees, eligibility, and deadlines against primary sources; rejecting returns the draft to `CHANGES_REQUESTED` with mandatory notes.
- **7.3 Approval**: Submission freezes the content and its evidence for review. Approval records the decision against that exact snapshot. A later edit starts a new draft requiring fresh approval. The original snapshot and decision remain in history.
- **7.4 Publishing**: Only a **Publisher** role can atomically point `EditorialArticle.published_revision` to an `APPROVED` revision.
- **7.5 Unpublishing**: Emergency withdrawal transitions `PUBLISHED` → `ARCHIVED` (or `DRAFT`), returning HTTP `404`/`410` or a retraction notice and purging caches immediately.
- **7.6 Archiving**: Retains historical revisions for auditability while removing the item from active listings, sitemaps, and search indexes.
- **7.7 Scheduled Publishing**: `SCHEDULED` items store `publish_at` (UTC) and are promoted atomically by a periodic Celery Beat task.

### 7.8 Worked example: updating Best Courses After 12th Science

**Proposed CMS behavior.** Today this guide comes from `next_frontend/src/lib/data/guides.js`. Its "Emerging Interdisciplinary Careers" section lists Biotechnology, Bioinformatics, Environmental Science, and Forensic Science as options. For this example, assume a reviewer has checked that wording and a publisher has released it as **v1** in the CMS. The edits below illustrate the proposed workflow.

Both paths are under `/guides/`. **A** is the existing slug, `best-courses-after-12th-science`. **B** is the proposed slug, `science-course-options-after-12th`. This example leaves the wider Guides/Insights naming decision open.

| Step and actor | What happens to the claim | Live page and public URLs |
|---|---|---|
| 1. Author opens a draft | The author copies v1, including the four-field list and its evidence, then proposes the title "Science Course Options After 12th" and slug B. | A serves v1 with its original title and list. B returns 404. Autosave changes only the working draft. |
| 2. Author submits for review | The author adds a sentence claiming all four fields have identical entry requirements. Submission freezes the exact wording, proposed slug, and attached evidence. | A still serves v1. B still returns 404. Only the editorial team sees the new sentence. |
| 3. Reviewer requests a correction | The reviewer records that one programme prospectus cannot support a claim across four fields. In a new draft the author removes the generalization, keeps the list, and adds "Check the current prospectus for the programme you plan to apply to." The rejected wording and review note stay in history. | A continues to show the original list. B remains unpublished. |
| 4. Reviewer approves; publisher previews | On resubmission, the reviewer checks the retained examples and sources and approves the corrected snapshot as v2. The publisher opens a private, expiring preview of that exact revision. | The preview shows the new title and advice. Readers still see v1 at A and a 404 at B. |
| 5. Publisher releases v2 | The published pointer moves to the approved v2 wording and evidence. The rejected sentence never becomes public. | B serves v2 with the new title, list, and prospectus advice. A redirects directly to B with HTTP 301. The guide listing, canonical link, and sitemap use B. |
| 6. Publisher rolls back the content | Suppose the new layout renders poorly. The publisher confirms v1 is still accurate, selects it, and records the reason. The original title, list, and evidence return. The added advice disappears. The v2 snapshot and its review history remain available. | B serves the restored v1 content and remains canonical. A keeps its 301 to B. Readers following either link reach the restored guide. |

**Why rollback keeps B.** The slug is proposed and reviewed with the text. Publishing an approved rename promotes it to the article's public address. Content rollback restores the earlier editorial payload while retaining that address. Reversing a permanent redirect could send readers with a cached A-to-B redirect into a loop. A later URL change requires a separately reviewed rename. If an earlier claim has become inaccurate, publish a correction or withdraw the guide.

**Publication check.** Commit the revision selection, any approved rename and redirect, and the audit entry together. After commit, refresh affected caches and check both URLs, the displayed claim, the canonical link, and the sitemap as a public reader. If refresh fails, show verification as pending and retry delivery of the recorded revision.

---

## 8. Content Versioning and Revision Management

- **Current Status**: **`NOT IMPLEMENTED`**. Neither `colleges` models nor `guides.js` maintain database revision history, edit diffs, author attribution per field change, or rollback capability. (Git tracks code changes to `guides.js`, and Django's built-in `django_admin_log` records only basic action summaries without field-level snapshots or restore.)
- **Target Architecture (`PROPOSED`)**:
  - Every save creates or updates a working `ArticleRevision`; submission for review **freezes** its payload, proposed slug, and evidence.
  - `EditorialArticle` holds a pointer (`published_revision_id`) to the currently live revision, allowing authors to draft v2 safely without altering live public output.
  - Content rollback atomically selects a previously approved revision of the same article and logs the reason. It retains the current public slug and redirect map (section 7.8). After commit, refresh caches and verify the restored page.
  - Note: Content versioning is strictly distinct from Django schema migrations (`colleges/migrations/*`) and Git source control.

---

## 9. User Roles and Permission Architecture

- **Current Implementation**:
  - Uses Django's `auth.User` and `auth.Group` for `/admin/` access (`is_staff`, `is_superuser`, model-level `add`/`change`/`delete`/`view` permissions).
  - In `colleges/admin.py`, `CollegeAdmin` exposes `toggle_status_view` and bulk publish/unpublish actions to any user who passes `self.admin_site.admin_view(...)` (i.e., any active staff user) without a separate `can_publish_college` permission check.
  - Public DRF endpoints (`colleges` and `campus`) have **no** authentication or role enforcement (`AllowAny`).
- **Target CMS Authorization (`PROPOSED`)**:
  - Enforce distinct Django permissions/groups for `Author`, `FactReviewer`, `Publisher`, `SEOManager`, and `CMSAdmin` at both the **API/backend write boundary** and the **UI layer** (never rely on hiding UI buttons alone).
  - Enforce separation of duties: an author cannot approve or publish their own draft; an AI assistant service identity has draft-write scope only and zero publish permission.
  - Refer to **Document 09 (`09_SECURITY_ARCHITECTURE.md`)** for full identity, MFA, and session security controls.

---

## 10. College and Educational Information Administration

This domain manages **canonical structured educational data** in MySQL via Django Admin (`colleges/admin.py` + `pathup_backend/admin_site.py`), which is distinct from editorial article authoring.

### Verified Django Admin Sections (`PathUpAdminSite`)
`admin_site.py` reorganizes `colleges` models into 5 Jazzmin sidebar groups:
1. **College Core Data**: `College`, `University`, `Accreditation`
2. **Academic Structure**: `Course`, `Degree`, `Stream`, `Specialization`, `CollegeCourse`
3. **Admissions & Career**: `EntranceExam`, `ExamCutoff`, `Career`, `Job`, `Placement`
4. **Campus & Facilities**: `Facility`, `Skill`
5. **Media & Reviews**: `CollegeImage`, `StudentReview`, `CollegeCorrectionReport`
*(Note: `CollegeVideo` is managed only as an inline on `CollegeAdmin`, not as a top-level registered model.)*

### 10.1 College Administration
`CollegeAdmin` (`colleges/admin.py:44-156`) provides:
- List display with inline `list_editable = ('city', 'status')`, filters (`status`, `state`, `ownership_type`), search (`name`, `city`, `state`), colored `status_badge`, and one-click `toggle_button` (`toggle_status_view`).
- Bulk actions: `bulk_publish` and `bulk_unpublish` (iterate and call `college.save(update_fields=['status'])`, triggering `post_save` signals per row).
- Horizontal tabs (`changeform_format = "horizontal_tabs"`): `General Information`, `Campus & Facilities`, plus inlines for `CollegeCourse`, `CollegeImage`, `CollegeVideo`, and `StudentReview`.

### 10.2 Academic Information Administration
Courses (`Degree` + `Specialization` under `Stream`) and college offerings (`CollegeCourse`) are managed via `CourseAdmin`, `CollegeCourseAdmin`, and `CollegeCourseInline` (using Select2 `autocomplete_fields` for `course` and `entrance_exam`). `ExamCutoffAdmin` manages structured year/round/category/gender/quota cutoff ranks.

### 10.3 Media Administration
Logos (`College.logo`) and gallery photos (`CollegeImageInline`) are uploaded through Django Admin and auto-processed by Pillow (`image_utils.py`). YouTube URLs are managed via `CollegeVideoInline`.

### 10.4 Data Completeness & 10.5 Publication/Visibility
- **Current**: Completeness is manual—there are no automated completeness checks or required-field gates before setting `status='completed'`. Only `College.published` (`status='completed'`) filters public APIs (`CollegeListAPIView`, `CollegeDetailAPIView`, `CollegeComparisonAPIView`, `TrendingCollegesAPIView`).
- **Gap**: `sync_meilisearch.py` queries `College.objects.all()`, inadvertently indexing `draft` colleges into Meilisearch.

### 10.6 Data Ownership Boundaries
- **Core Catalogue Team / Admins** own `College`, `Course`, `CollegeCourse`, `ExamCutoff`, and `Accreditation`.
- **PathUp Intelligence (`PROPOSED`)** proposes candidate updates with source evidence into a staging/review queue—never writing directly to `completed` Core records unreviewed.
- **PathUp CMS (`PROPOSED`)** owns editorial narratives/guides and references Core entities read-only by stable ID.

---

## 11. Media and Asset Management

### Current Implementation (`colleges/image_utils.py`, `colleges/models.py`, `settings.py`)
- **Storage**: Local filesystem (`MEDIA_ROOT = BASE_DIR / 'media'`, `MEDIA_URL = '/media/'`). No cloud object storage (S3, Cloudflare R2, Cloudinary) is implemented.
- **Processing (`optimize_image`)**:
  - `College.logo`: Converted to `RGBA`, thumbnailed to `(200, 200)`, centered on a transparent square canvas, encoded as `WEBP` (quality `85`), saved as `colleges/logos/{slug}-logo.webp`.
  - `CollegeImage.image`: Converted to `RGB`, thumbnailed to `(1200, 800)` (`Image.LANCZOS`), encoded as `WEBP` (quality `80`), saved as `colleges/images/{slug}-{existing_count + 1}.webp`.
- **Static Assets**: `WhiteNoiseMiddleware` serves `staticfiles/` (admin CSS/JS); `next_frontend/public/` serves frontend static assets; `guides.js` uses external Unsplash and `i.pravatar.cc` URLs.

### Verified Limitations & Gaps
1. **Production Media Serving Gap**: `urls.py:29-30` serves `MEDIA_URL` only when `settings.DEBUG` is `True`, yet `settings.py` sets `DEBUG = False`. Unless an external Nginx rule serves `MEDIA_ROOT`, uploaded logos/galleries return `404` in production.
2. **Filename Collision**: `CollegeImage.save()` computes `existing_count + 1`, which collides if an earlier image was deleted.
3. **Unnecessary Re-encoding**: `College.save()` runs `optimize_image` whenever `self.logo` is truthy, even if only `status` changed.
4. **Missing Editorial Asset Governance**: No alt-text enforcement, rights/licensing expiry, original-vs-derivative retention, or file-size/MIME validation exists.

```mermaid
flowchart LR
    Admin["Staff Upload (Admin)"] --> Pillow["optimize_image() (Pillow)"]
    Pillow -->|"Logo: 200x200 RGBA WebP"| LocalDisk["MEDIA_ROOT (Local Disk)"]
    Pillow -->|"Gallery: 1200x800 RGB WebP"| LocalDisk
    LocalDisk -->|"DEBUG=True: Django /media/"| NextImg["Next.js / Browser"]
    LocalDisk -. "DEBUG=False: Requires Nginx / CDN (Unverified)" .-> NextImg
```

---

## 12. SEO Management Architecture

### Current Implementation
- **Slugs**: Auto-generated via `slugify` with `-1`, `-2` collision suffixes on `College`, `Course`, `Degree`, `Specialization`, `Stream`, `EntranceExam`, `Career`, and `Institution`.
- **Backend SEO Layer (`colleges/seo_views.py`, `colleges/seo_schema.py`, `colleges/tasks.py`)**:
  - `precompute_seo_aggregates` (Celery Beat, every 6h) caches `seo:state:*` and `seo:city:*` JSON with auto-generated `meta_title`, `meta_description`, and `canonical_url` in Redis.
  - `SEOCitySummary*`, `SEOStateSummary*`, `TopCollegesAPIView`, `SitemapIndexAPIView`, `SitemapAPIView`, and `RobotsAPIView` expose precomputed stats and Schema.org `EducationalOrganization` / `ItemList` JSON-LD.
  - `SEOCourseSummary*` endpoints exist as placeholders (`seo:course:*` is never populated).
- **Frontend SEO (`next_frontend/src/app/`)**:
  - `layout.js`, `colleges/[slug]/page.jsx`, `courses/[slug]/page.jsx`, `exams/[slug]/page.jsx`, `careers/[slug]/page.jsx`, and `guides/[slug]/page.jsx` use Next.js `generateMetadata` + inline `<script type="application/ld+json">` (`CollegeOrUniversity`, `Course`, `Event`, `Article`, `FAQPage`).
  - `sitemap.js` and `robots.js` generate `/sitemap.xml` and `/robots.txt`.

### Verified Gaps & Required Rules (`PROPOSED` Governance)
- **Known Bugs**: `sitemap.js` calls `getColleges()` without pagination, capping dynamic college URLs at `30`; `guides/page.jsx:13` hardcodes `https://pathup.com/guides` instead of `pathup.in`; `seo_schema.py:5` hardcodes `MAIN_WEBSITE_URL = "https://pathup.in"`.
- **Proposed CMS SEO Rules**: Enforce unique slugs per content type, automatic `301` redirect records on slug rename, explicit `noindex` toggle for thin/draft/preview pages, and approval-time validation of meta title/description/canonical URL.

---

## 13. Content Publishing and Delivery Architecture

### Current Delivery Mechanisms
- **Catalogue**: Saved in MySQL → `post_save` signal attempts `invalidate_cache()` and Meilisearch sync → Next.js SSR (`force-dynamic` on `/colleges` and `/colleges/[slug]`) fetches `GET /api/colleges/` and `GET /api/colleges/<slug>/` with `cache: 'no-store'`.
- **Editorial Guides**: Edited in `guides.js` → compiled at `next build` (`generateStaticParams`) → served as static Next.js pages.
- **Critical Cache Bug**: `colleges/signals.py` calls `cache.delete_pattern("*colleges*")`, which **fails to invalidate** Django's `@cache_page` MD5-hashed keys (1h on list/search/trending, 24h on detail/SEO).

### 13.1 Content Publishing Sequence (`CURRENT` Catalogue vs. `PROPOSED` Editorial)

```mermaid
sequenceDiagram
    participant Staff as Staff / Publisher
    participant Admin as Django Admin / PROPOSED CMS
    participant DB as MySQL
    participant Queue as Celery / Signals
    participant Cache as Redis + Meilisearch

    Note over Staff,Cache: CURRENT: Catalogue Status Toggle
    Staff->>Admin: Save College (status='completed')
    Admin->>DB: UPDATE colleges_college
    Admin->>Queue: post_save signal
    Queue->>Cache: delete_pattern (misses @cache_page) + Meili upsert

    Note over Staff,Cache: PROPOSED: Editorial Revision Publish
    Staff->>Admin: Publish Approved Revision v2
    Admin->>DB: Atomic txn: set published_revision=v2 + AuditLog
    Admin-->>Queue: on_commit() dispatch invalidation
    Queue->>Cache: Purge exact URL/tag keys + update search index
```

### 13.2 Published Content Retrieval (`CURRENT` & `PROPOSED`)

```mermaid
flowchart LR
    Reader["Student Browser"] --> Next["Next.js App Router"]
    Next -->|"CURRENT Guides: Local Bundle"| GuidesJS["guides.js"]
    Next -->|"CURRENT Catalogue: REST GET"| DRF["Django REST API"]
    DRF --> Redis["Redis (@cache_page / ZSET / SEO)"]
    DRF --> MySQL[("MySQL (College.published)")]
    Next -. "PROPOSED Guides: REST / On-Demand ISR" .-> CMSAPI["CMS Published Content API"]
```

### 13.3 Content Update and Cache Invalidation (`PROPOSED` Target)

```mermaid
flowchart LR
    Commit["DB Transaction Commit"] --> Outbox["on_commit() / Outbox Task"]
    Outbox --> RedisPurge["Targeted Redis Key/Prefix Purge"]
    Outbox --> MeiliUpdate["Meilisearch Index Update"]
    Outbox --> NextReval["Next.js On-Demand Revalidation Webhook"]
    NextReval --> Verify["Render & Status Verification"]
```

---

## 14. AI-Assisted Content Operations

- **Current Status**: **`NOT IMPLEMENTED` / `PROPOSED`**. No LLM SDKs, prompt pipelines, or AI endpoints exist in either repository.
- **Proposed Capabilities**: Draft outlining, summarization, grammar/readability polish, SEO title/meta suggestions, taxonomy tagging, and duplicate-content detection.
- **Mandatory Architectural Guardrails**:
  1. **Diff-Only Output**: AI assistants generate candidate suggestions or working-draft diffs—never direct writes to `PUBLISHED` revisions.
  2. **Zero Publish Authority**: The AI service identity has no `approve` or `publish` permissions.
  3. **Human Source Verification**: Every factual claim (fees, dates, cutoffs, eligibility) generated or extracted with AI assistance must be linked to primary evidence and verified by a human Fact Reviewer.
  4. **Graceful Degradation & Privacy**: CMS authoring and publishing must function normally if the AI provider is unavailable; no student PII or restricted `campus` data may be sent to external AI APIs.

---

## 15. Content Quality and Governance

- **Implemented Mechanisms**:
  - `College.status` (`draft`/`completed`) gates public visibility via `College.published`.
  - `CollegeCorrectionReport` (`POST /api/colleges/<slug>/report-correction/`) lets users flag outdated fees/details into a `pending` → `reviewed` → `resolved` admin queue.
- **Proposed Governance Standards** (`01_PRODUCT_OVERVIEW.md` & `06_PATHUP_INSIGHTS.md`):
  - **Source & Freshness Metadata**: Every consequential claim carries `applicable_year`, `scope` (e.g., annual vs. total tuition, hostel included/excluded), `source_url`, and `last_verified_at`.
  - **Scheduled Freshness Reviews**: Time-sensitive guides (admissions deadlines, cutoffs) reviewed on announcement changes; evergreen guides reviewed on a periodic cycle.
  - **Editorial Independence**: Sponsored placements (if introduced) must be explicitly labelled and separated from merit/evidence-based shortlists.

---

## 16. Content Analytics and Performance

- **Current Implementation**:
  - **College Profile View Tracking (`IMPLEMENTED` in Core)**: `CollegeDetailAPIView.retrieve()` increments a daily Redis hash (`college:views:daily:{YYYY-MM-DD}`) using a 5-minute IP guard (`view_guard:{college_id}:{ip}`). However, `@cache_page(24h)` bypasses `retrieve()` on cache hits, undercounting views.
  - **Editorial / Guide Analytics (`NOT IMPLEMENTED`)**: No page-view, engagement, search impression, CTR, or conversion tracking exists for `/guides/*` or `/courses/*`.
- **Relationship with PathUp Insights**: In the target architecture, **PathUp Insights** defines and aggregates discovery metrics (organic entrances, eligible article sessions, onward profile clicks, correction turnaround), while **PathUp CMS** surfaces aggregated article performance and staleness/correction alerts to editors without collecting sensitive student search text or PII.

---

## 17. Frontend and Administrative Interface Architecture

- **Current Administrative UI (`IMPLEMENTED`)**:
  - **Django Admin + `django-jazzmin` (`3.0.4`)** themed with `darkly` and customized via `Path_Up/pathup_backend/static/css/admin_custom.css` (583 lines enforcing a `#1a1d23` / `#212529` / `#3b82f6` dark SaaS palette and Select2 inline width fixes).
  - `PathUpAdminSite` (`admin_site.py`) groups `colleges` models into 5 sidebar sections and adds top-bar links to `/api/health/` and `http://localhost:3000`.
  - **Limitation**: `admin_custom.css` targets Django Admin templates only; there is no custom React/Next.js editorial workspace, rich-text/block editor, or review queue UI.
- **Current Public Content Rendering (`next_frontend/src/app/guides/`)**:
  - `guides/page.jsx`: Renders `FeaturedGuides`, category pills (currently non-interactive placeholders), search input (non-interactive placeholder), and article grid.
  - `guides/[slug]/page.jsx`: Renders `ReadingProgress`, `TableOfContents`, `AuthorProfile`, `FAQSection`, and HTML sections via `dangerouslySetInnerHTML`.
- **Proposed Editorial Interface**: Either Wagtail's admin UI or a dedicated Next.js/Django editorial studio supporting block editing, side-by-side source evidence, diff review, and preview links.

---

## 18. Backend and Application Architecture

CMS-related responsibilities are currently distributed across `pathup_backend` and `colleges` (no separate `cms` Django app exists yet):

```mermaid
flowchart TB
    subgraph DjangoProject ["Django Project (Path_Up/pathup_backend/)"]
        CoreCfg["pathup_backend/ (settings.py, admin_site.py, celery.py, urls.py)"]
        CollegesApp["colleges/ (models, admin, views, seo_views, seo_schema, search_service, signals, tasks, image_utils)"]
        CampusApp["campus/ (Institutional ERP — Independent of CMS)"]
        ProposedCMSApp["PROPOSED: cms/ (EditorialArticle, ArticleRevision, ClaimEvidence, EditorialAsset, PublishService)"]
    end

    CoreCfg --> CollegesApp
    CoreCfg --> CampusApp
    CoreCfg -.-> ProposedCMSApp
    ProposedCMSApp -. "Read-Only Core Ref" .-> CollegesApp
```

- **Current Module Responsibilities**:
  - `colleges/admin.py`: Catalogue CRUD, bulk publish/unpublish, `toggle_status_view`.
  - `colleges/signals.py`: `post_save`/`post_delete` cache invalidation and Meilisearch sync triggers.
  - `colleges/tasks.py`: Celery tasks for Meilisearch bulk updates, trending scores, and SEO precompute.
  - `colleges/image_utils.py`: Pillow WebP resizing/compression.
- **Evolution Guidance**: Introduce a modular `cms` Django app inside the existing Django deployment (avoiding premature microservice overhead while keeping clean ORM/service boundaries with `colleges` and `campus`).

---

## 19. Database and Content Storage Architecture

- **Current Storage**:
  - Structured educational entities (`College`, `Course`, `CollegeCourse`, `ExamCutoff`, `CollegeImage`, `CollegeVideo`, `CollegeCorrectionReport`, `StudentReview`) live in **MySQL (`pathup_db`)**.
  - Precomputed SEO summaries (`seo:city:*`, `seo:state:*`) and trending leaderboards live in **Redis**.
  - Editorial guides live in **Git-tracked JS files** (`guides.js`), not in MySQL.
- **Proposed CMS Storage (`PROPOSED`)**:
  - Store `EditorialArticle`, `ArticleRevision`, `Category`, `Tag`, `ClaimEvidence`, `EditorialAsset`, and `EditorialAuditLog` in **MySQL** alongside Core tables, linked to `College.id` / `Course.id` via stable identifiers.
  - *(See Document 08 `08_DATABASE_DESIGN.md` for complete column-level schema design.)*

```mermaid
flowchart LR
    Article["EditorialArticle (slug, status, published_rev_id)"] -->|"1..N"| Revision["ArticleRevision (immutable blocks, seo, author)"]
    Revision -->|"1..N"| Evidence["ClaimEvidence (source_url, year, verifier)"]
    Revision -->|"M2M"| Asset["EditorialAsset (file, alt_text, rights)"]
    Article -->|"M2M"| Tax["Category / Tag"]
    Revision -. "Stable ID Ref" .-> CoreCollege["Core: College / Course"]
```

---

## 20. Background Processing and Automation

**Verified Celery Configuration (`pathup_backend/settings.py`, `celery.py`, `colleges/tasks.py`)**:
- **Broker**: Redis DB `0` (`CELERY_BROKER_URL`); **Result Backend**: Redis DB `2` (`CELERY_RESULT_BACKEND`).
- **Queue**: `colleges.tasks.*` routed to `search_indexing`.
- **Implemented Tasks**:
  1. `bulk_update_colleges_in_meilisearch` (`autoretry_for=(Exception,)`, `max_retries=5`, exponential backoff `2 ** retries`).
  2. `remove_college_from_meilisearch` (best-effort delete).
  3. `calculate_trending_scores` (Celery Beat: `minute=0, hour='*/6'`).
  4. `precompute_seo_aggregates` (Celery Beat: `minute=30, hour='*/6'`).
- **Proposed CMS Background Tasks**: Scheduled article publication/unpublication (`publish_scheduled_articles`), broken-link & source-staleness checks, editorial sitemap regeneration, and async AI draft-suggestion jobs.

```mermaid
flowchart LR
    Signals["Django Signals (post_save/delete)"] -->|"Delay"| Broker["Redis DB 0 (Broker)"]
    Beat["Celery Beat (6h Cron)"] -->|"Trigger"| Broker
    ProposedBeat["PROPOSED: Scheduled Publish / Freshness Cron"] -.-> Broker
    Broker --> Worker["Celery Worker (search_indexing)"]
    Worker --> Meili["Meilisearch Index"]
    Worker --> RedisOut["Redis DB 1 (SEO & Trending)"]
```

---

## 21. Security and Audit Logging

- **Current Controls & Gaps**:
  - Django Admin requires authenticated `is_staff` users; CSRF, `X_FRAME_OPTIONS = 'DENY'`, `SECURE_CONTENT_TYPE_NOSNIFF = True`, and `SECURE_REFERRER_POLICY` are enabled.
  - **Gaps**: Hardcoded `SECRET_KEY` and MySQL credentials in `settings.py`; `toggle_status_view` lacks granular publish permission; no immutable editorial audit log exists; `guides/[slug]/page.jsx` renders HTML from `guides.js` via `dangerouslySetInnerHTML` (safe only while static/trusted—must be sanitized or block-rendered once user-editable).
- **Target Requirements (`PROPOSED`)**:
  - Granular RBAC (`Author`, `Reviewer`, `Publisher`, `Admin`) enforced on every API/view write endpoint.
  - Immutable `EditorialAuditLog` recording actor, timestamp, action (`create`, `submit`, `approve`, `publish`, `rollback`, `archive`), and revision ID.
  - Upload validation (MIME sniffing, file size caps, SVG sanitization/blocking) and restricted storage for unpublished assets.
  - *(See Document 09 `09_SECURITY_ARCHITECTURE.md` for full security architecture.)*

---

## 22. Reliability and Error Handling

| Failure Scenario | Current Behaviour | Recommended Recovery (`PROPOSED`) |
|---|---|---|
| **Failed Content Save / Validation** | Django Admin shows form errors; `CollegeSidebar` correction & `SolutionsPage` lead forms swallow API errors in `catch` | Surface explicit validation/network errors to users; never fake success states |
| **Duplicate Slug** | Model `save()` appends `-1`, `-2` sequentially | Enforce unique slug validation + explicit 301 redirect map on publication of an approved rename |
| **Failed Media Upload / Invalid Image** | `optimize_image()` catches exceptions and returns `None`, saving the unoptimized/corrupt file | Reject invalid/oversized files at form/serializer validation before persistence |
| **Search Sync Failure** | `signals.py` falls back to synchronous Meilisearch HTTP call; `bulk_update` retries 5x | Dispatch tasks via `transaction.on_commit()` + periodic reconciliation of `College.published` IDs |
| **Cache Invalidation Failure** | `cache.delete_pattern("*colleges*")` misses `@cache_page` MD5 keys (silent stale cache up to 24h) | Use explicit versioned cache keys or targeted key invalidation post-commit |
| **Partial Bulk Publish** | `CollegeAdmin.bulk_publish` loops `college.save()`, leaving partial updates on error | Wrap bulk status transitions in `transaction.atomic()` with `on_commit()` task dispatch |
| **Scheduled Task / Beat Down** | No dead-letter alert; Beat health is not checked by `/api/health/` | Monitor Beat heartbeat and oldest pending `SCHEDULED` item |

---

## 23. Integration with Other PathUp Products

```mermaid
flowchart LR
    Intel["PathUp Intelligence (Research)"] -. "PROPOSED: Candidate Facts + Evidence" .-> CMS["PathUp CMS (Editorial & Governance)"]
    Intel -. "PROPOSED: Candidate Catalogue Updates" .-> Core["PathUp Core (Catalogue & Public Web)"]
    CMS -->|"CURRENT: CollegeAdmin -> MySQL / PROPOSED: Published Revisions"| Core
    Core -->|"CURRENT: Redis View Counts / PROPOSED: Editorial Telemetry"| Insights["PathUp Insights (Public Guides & Analytics)"]
    CMS -->|"PROPOSED: Published Articles & Metadata"| Insights
    Campus["PathUp Institutional (campus app)"] -. "Isolated Boundary (No CMS Dependency)" .-> Core
```

| Integration | Purpose | Data Exchanged | Source of Truth | Communication Method | Status |
|---|---|---|---|---|---|
| **CMS ↔ PathUp Core** | Publish catalogue & editorial content; resolve college/course references | `College`, `CollegeCourse`, `ExamCutoff`, published articles, SEO metadata | Core owns canonical `College`/`Course`; CMS owns editorial revisions | Shared MySQL + DRF REST API (`CURRENT`); Reference Adapter (`PROPOSED`) | `PARTIALLY IMPLEMENTED` |
| **CMS ↔ PathUp Intelligence** | Feed verified research observations into article drafts & catalogue updates | Candidate facts, `source_url`, `applicable_year`, capture timestamps | Intelligence owns raw evidence; CMS/Core own approved public state | Staged handoff queue / internal API (`PROPOSED`) | `NOT IMPLEMENTED` |
| **CMS ↔ PathUp Insights** | Deliver structured guides to public readers & surface performance/freshness | Published article blocks, FAQs, traffic/CTR/correction metrics | CMS owns editorial revisions; Insights owns analytics aggregates | Static JS (`CURRENT`); Published API + analytics feed (`PROPOSED`) | `PARTIALLY IMPLEMENTED` |
| **CMS ↔ PathUp Institutional** | Keep institutional ERP (`campus`) decoupled from editorial workflows | None (no shared workflow dependency) | `campus` owns `Institution`, `AcademicBatch`, `AttendanceRecord` | Isolated Django app (`campus`) | `IMPLEMENTED` (isolated) |

---

## 24. Implementation Status Matrix

| CMS Module | Capability | Status | Evidence | Notes |
|---|---|---|---|---|
| **Catalogue Admin** | College/Course/Media CRUD & Jazzmin UI | `IMPLEMENTED` | `colleges/admin.py`, `pathup_backend/admin_site.py`, `studio/colleges/*` | Canonical Core data managed via Django Admin and Studio Core pages |
| **Editorial Content** | Public Guides SSR listing & detail rendering | `IMPLEMENTED` | `next_frontend/src/app/guides/**`, `GuideBlockRenderer.jsx`, `RichTextRenderer.jsx` | Supports Schema v1, v2, and v3 blocks with typed React XSS-safe rendering |
| **Editorial Content** | Database-backed Articles & Article Editor V2 (`P0`) | `IMPLEMENTED` | `Path_Up/pathup_backend/cms/blocks.py`, `next_frontend/src/app/studio/components/editor/*` | Tiptap MIT editor, 22 formalized blocks, Schema v3 runs, deferred creation, feature-flagged |
| **Workflow & Versioning** | Multi-stage review, approval, rollback, scheduling, 409 lock | `IMPLEMENTED` | `cms/services.py`, `StickyEditorialHeader.jsx`, `ConflictResolutionModal.jsx` | Separation of duties + TOTP MFA + flush barrier + server `expected_draft_version` check |
| **Media Management** | Editorial Asset Library (`EditorialAsset`) + Image Upload/Picker | `IMPLEMENTED` | `cms/models.py`, `MediaPickerModal.jsx`, `ArticleCanvas.jsx` | Drag/drop & paste upload, cleared rights + alt-text checks before submission/publish |
| **SEO Management** | Canonical paths, JSON-LD, SERP live preview, readability & density | `IMPLEMENTED` | `SeoTab.jsx`, `serializers.py`, `guides/[slug]/page.jsx`, `cms/views_phase3.py` | 301 `SlugRedirect`, `link_suggestions`, `scan_article_links` |
| **Citations & Verification** | `ClaimEvidence` attachment, inline `cite` markers, reviewer verify | `IMPLEMENTED` | `SourcesTab.jsx`, `FloatingFormatToolbar.jsx`, `cms/blocks.py` | Claim ID remapping on revision clone; public Verified Ledger rendering |
| **Editorial V2 Extensions (`P1`)** | Comparison tables/fees/cutoffs/timelines/scholarships/snapshots/comments | `PLANNED (P1)` | [13_ARTICLE_EDITOR_V2_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md) | Explicitly scoped out of P0; planned cleanly for P1 phase |
| **Analytics & AI Operations** | Funnel telemetry & AI drafting/intelligence (`P2`) | `PROPOSED (P2)` | `06_PATHUP_INSIGHTS_ARCHITECTURE.md`, `07_PATHUP_INTELLIGENCE_ARCHITECTURE.md` | Non-functional AI placeholder removed cleanly in P0 |

---

## 25. Technical Debt and Limitations

| Area | Description | Status / Mitigation | Recommendation |
|---|---|---|---|
| **Inline Link & Citation Search Scale** | `MediaPickerModal` & taxonomy catalogs load initial lists per mount | Adequate for current Studio catalog sizes (`limit` bounded) | Add cursor pagination / infinite scroll once asset catalog exceeds 1,000 items (`P1`) |
| **Public Cache Revalidation Timing** | `/guides/[slug]` uses `revalidate = 60` (`next_frontend/src/lib/cmsApi.js`) alongside `/api/cms/revalidate` | On-demand revalidation hooks exist | Verify production webhook secret & CDN purge on publish in VPS deployment (`P1`) |
| **Rich P1 Educational Blocks & Comments** | Inline editorial comment threads, OG overrides, and domain comparison/cutoff widgets (`college_comparison`, `fee_structure`, etc.) | Deliberately deferred to `P1` to keep P0 zero-migration and battle-tested | Deliver via Additive Migration `0005` cleanly after P0 production burn-in |
| **Legacy Fallback Data (`guides.js`)** | Static fallback dataset remains as read-only backup when backend API is unreachable | Never overrides live CMS DB records when backend responds `200` | Deprecate once DB article seed covers all historical slugs |

---

## 26. Future Evolution Roadmap

- **Delivered (`P0` Article Editor V2)**:
  - Document-first workspace, MIT Tiptap rich formatting, slash commands, block gutter drag/keyboard manipulation, Schema v3 formal validation, serialized autosave queue, `409 Conflict` resolution, scoped offline recovery, responsive preview, Legacy read-only rollback guard, and automated Django + Vitest + Playwright verification.
- **Next Phase (`P1` Education Data & Collaboration)**:
  - Domain education blocks (`college_comparison`, `fee_structure`, `placement_stats`, `cutoff_table`, `admission_timeline`, `eligibility_criteria`, `entrance_exam`, `scholarship_info`, `source_reference`), live Core snapshot refresh & staleness notices, editorial inline `ArticleComment` threads, and OG social overrides (`og_title`, `og_description`, `og_image_asset`).
- **Future Phase (`P2` Intelligence & Insights)**:
  - PathUp Intelligence evidence-to-draft handoff, human-reviewed AI drafting assistance, optional CRDT multiplayer editing, and PathUp Insights funnel analytics surfaced inside Inspector tabs.

---

## 27. Open Questions and Dependencies

Decisions requiring **Founder / Product Owner Approval**:
1. **`CMS-01` Platform Selection**: Should PathUp CMS be built on **Wagtail** or as a **custom Django app + React/Tiptap editor**?
2. **`PD-03` Public Route Strategy**: Should existing `/guides/*` routes remain at `/guides/*`, redirect to `/insights/*`, or coexist?
3. **`PD-01` Deployment Topology**: Should CMS share the existing Django deployment with PathUp Core (recommended near-term) or deploy as a separate editorial service?
4. **Media Storage**: Will production migrate uploaded media (`College.logo`, `CollegeImage`, future editorial assets) to Cloudflare R2 / S3, or remain on Ubuntu VPS local disk behind Nginx?
5. **College Reference Policy**: When a college referenced by a published guide is updated or withdrawn (`draft`), should the article render live Core values or freeze the snapshot from publication time?
6. **AI Provider Policy**: Which LLM provider, budget, and data-handling policy is approved for future `PROPOSED` drafting assistance?

---

## 28. Glossary

- **Canonical Educational Data**: Authoritative structured records (`College`, `Course`, `CollegeCourse`, `ExamCutoff`) owned by PathUp Core.
- **Editorial Content**: Narratives, guides, comparisons, and explainers authored and governed by PathUp CMS.
- **ArticleRevision**: An immutable snapshot of an article's content and metadata at a point in time (`PROPOSED`).
- **Consequential Claim**: Any statement regarding tuition fees, eligibility, admissions deadlines, or accreditation requiring primary source evidence.
- **Published Pointer**: The reference on an editorial entity pointing to the single currently live `ArticleRevision` (`PROPOSED`).
- **Django Jazzmin**: The third-party Bootstrap admin theme customizing PathUp's `/admin/` interface.

---

## 29. References

- **Product & Architecture Baseline**:
  - [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/01_PRODUCT_OVERVIEW.md)
  - [02_EXISTING_SYSTEM_AUDIT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/02_EXISTING_SYSTEM_AUDIT.md)
  - [03_SYSTEM_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/03_SYSTEM_ARCHITECTURE.md)
  - [04_PATHUP_CORE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/04_PATHUP_CORE.md)
  - [05_PATHUP_CMS.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/05_PATHUP_CMS.md)
  - [06_PATHUP_INSIGHTS.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/06_PATHUP_INSIGHTS.md)
  - [07_PATHUP_INTELLIGENCE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/07_PATHUP_INTELLIGENCE.md)
- **Editorial CMS & Article Editor V2**:
  - [13_ARTICLE_EDITOR_V2_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md)
  - [cms/blocks.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/blocks.py), [cms/services.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/services.py), [cms/core_adapter.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/core_adapter.py), [cms/serializers.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/serializers.py)
  - [ArticleEditorV2.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/ArticleEditorV2.jsx), [pathupBlockAdapter.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/pathupBlockAdapter.js), [GuideBlockRenderer.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/components/guides/GuideBlockRenderer.jsx), [RichTextRenderer.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/components/guides/RichTextRenderer.jsx)
- **Backend Source Files**:
  - [settings.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/settings.py), [admin_site.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/admin_site.py), [urls.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/urls.py), [admin_custom.css](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/static/css/admin_custom.css)
  - [colleges/models.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/models.py), [colleges/admin.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/admin.py), [colleges/views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/views.py), [colleges/seo_views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/seo_views.py), [colleges/seo_schema.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/seo_schema.py), [colleges/signals.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/signals.py), [colleges/tasks.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/tasks.py), [colleges/image_utils.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/image_utils.py)
- **Frontend Source Files**:
  - [guides.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/data/guides.js), [guides/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/guides/page.jsx), [guides/[slug]/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/guides/%5Bslug%5D/page.jsx), [sitemap.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/sitemap.js), [CollegeSidebar.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/components/college/CollegeSidebar.jsx)
