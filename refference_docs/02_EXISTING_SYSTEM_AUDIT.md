# Existing System Technical Audit

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Engineering lead

**Purpose and scope** · Establish a source-level baseline for the accessible PathUp checkouts and identify the checks still required.

**Current implementation status** · PARTIALLY IMPLEMENTED. The source combines a parent frontend working tree and nested Django checkout. Production parity and availability are NOT VERIFIED.

## Contents

- [Repository and routing inventory](#repository-and-routing-inventory)
- [Audit summary](#audit-summary)
- [Audit observations](#audit-observations)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Repository and routing inventory

~~~text
next_frontend/
  src/app/           App Router pages, SEO routes and layouts
  src/components/    Shared interface and providers
  src/lib/           Fetch adapters and local content
  public/            Frontend static assets
Path_Up/             Nested Git checkout
  pathup_backend/
    campus/          Institutions, attendance and leads
    colleges/        Catalogue, search, SEO, admin and imports
    pathup_backend/  Settings, root routes, Celery, WSGI and ASGI
PathUp Master Documentation v1.0/   Earlier specifications
~~~

Working-tree routes with page.jsx entries include /about, /admissions, /ambassador, /campus, /careers/[slug], /careers, /colleges/[slug], /colleges, /compare, /courses/[slug]/[state], /courses/[slug], /courses, /exams/[slug], /exams, /fee-atlas, /guides/[slug], /guides, /, /predictor, /scholarships, /solutions, /tools/attendance-percentage-calculator, /tools/cgpa-to-percentage-calculator, /tools/education-loan-emi-calculator, /tools, /tools/percentile-rank-calculator, /tools/study-timetable-generator. AppProviders selects the institutional shell for /campus and /solutions. CompareProvider and SearchProvider wrap both shells.

## Audit summary

| Area | Current state | Status | Evidence | Issue |
| --- | --- | --- | --- | --- |
| Discovery | List, detail, compare and fees | IMPLEMENTED | colleges/views.py | Deployed revision unknown |
| Institutions | Mark, summarize and export attendance | PARTIALLY IMPLEMENTED | campus/views.py | Missing membership boundary |
| Editorial | Source-controlled guides | PARTIALLY IMPLEMENTED | src/lib/data/guides.js | No verified approval workflow |
| Search | Index ranking and SQL hydration | IMPLEMENTED | colleges/search_service.py | Outage resembles zero matches |
| Operations | Worker and Beat configured | NOT VERIFIED | pathup_backend/settings.py | No live process or restore evidence |
| Tests | Django assertions with mocks | PARTIALLY IMPLEMENTED | colleges/tests.py | Current execution unknown |

### Source · Declared runtime dependencies

~~~mermaid
flowchart LR
    n0["Next.js"] --> n1["Django REST"] --> n2["MySQL"]
~~~

These source components describe a deployment dependency. Current hosts and their health remain unverified.

## Audit observations

The following observations describe the inspected working trees. Verification steps identify evidence still needed.

### Audit conclusion

The workspace contains a Next.js frontend and a separate nested Django checkout. College and campus URLs are mounted in the Django URL configuration. Guides are file-backed. Treat this as a useful baseline for architecture and content discovery.

**Verification** · Approve the inventory as a source baseline. Collect a deployment manifest, selected revision, database migration status and authorized staging evidence before signing off the runtime baseline.

### Repository provenance

Parent HEAD is 3ed1869 and nested Path_Up HEAD is 10d09e7 in the observed working copies. The parent reports modified frontend files, deletions in its historical root backend and an untracked Path_Up directory. The nested checkout has tracked modifications and deletions. These IDs identify committed baselines only.

**Verification** · Ask the engineering owner for the intended frontend and backend origin, branch, deployment revisions and a reviewed change inventory. Preserve the working trees during reconciliation.

### Evidence method

Inspection used source reads, route inventories and Git metadata on 30 November 2026. Source inspection establishes declared behaviour. Staging and production availability, permissions at the edge, dataset coverage and service health require independent evidence.

**Verification** · For each later runtime check record environment, revision, date, expected outcome, observed outcome, owner and a redacted artifact ID.

### Context and component map

The root README describes a Next.js, Django, MySQL, Redis, Celery and Meilisearch stack. The nested settings and inspected modules corroborate those component roles at source level. Each process can have its own deployment and operational status.

**Verification** · Reconcile the drawn component path against real hosts and credentials ownership using read-only deployment records.

### Source · Context and component map

~~~mermaid
flowchart LR
    n0["Student browser"] --> n1["Next.js frontend"] --> n2["Django REST"] --> n3["MySQL"]
~~~

The root README describes a Next.js, Django, MySQL, Redis, Celery and Meilisearch stack.

### Frontend baseline

The package manifest pins Next.js 16.1.6 and React 19.2.3. The App Router tree contains list and slug detail pages for colleges, courses, exams, careers and guides. Worktree directories also include compare, campus, tools, fee-atlas and predictor.

**Verification** · Produce a route inventory tied to a production build revision. Distinguish reachable pages, internal tools, redirects and unshipped worktree routes.

### Backend baseline

The nested Django URL configuration includes colleges and campus at the root, Django admin and DRF browser auth. This confirms a shared Django codebase in the inspected checkout. It provides no evidence for the proposed separate research backend.

**Verification** · Capture the deployed WSGI or ASGI command, settings module and route mounts from the release manifest.

### Public college data

College has draft and completed values. PublishedCollegeManager filters by completed. College list, detail and comparison code references this manager. Search results also depend on a derivative index and its synchronization behaviour.

**Verification** · In staging create synthetic draft and completed fixtures. Check list, detail, compare, search, SEO summaries and sitemaps for consistent visibility.

### College discovery API

The college URL file declares list, search, compare, trending, slug detail and correction submission. Preserve static route precedence when designing future slug and article routes. Browser behaviour depends on the client mapping in api.js.

**Verification** · Record representative success, empty, invalid input and missing slug outcomes. Capture response shapes and pagination using fixture data.

### Course discovery ownership

The repo has local coursesData.js, Course and CollegeCourse models and frontend helpers for course API requests. The inspected root Django URL includes and nested URL lists do not establish matching course list or detail routes. This leaves authoritative ownership and route compatibility open.

**Verification** · Trace course pages to their actual sources and check representative slugs on a clean staging build. Decide which dataset supplies published college offerings versus editorial course descriptions.

### Search indexing

CollegeSearchAPIView returns empty results and count zero on an index exception. On success it hydrates ranked IDs against College.published. SQL filters out unpublished hits and preserves index order through a Python lookup.

**Verification** · Measure indexing lag after publication and unpublication, distinguish service failure from zero matches, and compare estimated hit counts with visible rows.

### Redis and caching

Django settings declare django_redis as cache backend. The college views use cache in selected workflows. The frontend fetch wrapper also defaults to a one-hour revalidation setting. Each cache layer affects what users see after a change.

**Verification** · Collect a cache inventory with owner, key scope, TTL, invalidation trigger and expected behaviour when Redis is unavailable.

### Worker and scheduler

Celery task routing and Beat schedule settings are present. The college tasks include SEO aggregate computation and trending scoring alongside search maintenance. Checked-in schedules establish intended operation only.

**Verification** · Obtain evidence of a recent successful run per scheduled job, queue subscriptions, bounded retries and alert ownership.

### Guide inventory

The Guide listing and slug detail read from next_frontend/src/lib/data/guides.js. The detail route includes static params and metadata generation, with reading progress, contents, author and FAQ components in the source. This is the starting inventory for Insights.

**Verification** · Record each existing guide slug and its proposed destination. Compare titles, text, assets, timestamps and author attribution before choosing the migration method.

### Source · Guide inventory

~~~mermaid
flowchart LR
    n0["Local guide records"] --> n1["Guide list and detail"] --> n2["Student reads guide"]
~~~

The Guide listing and slug detail read from next_frontend/src/lib/data/guides.js.

### SEO metadata

The Guides landing source includes an absolute Open Graph URL on pathup.com and a relative canonical. The root README identifies pathup.in. Actual canonical and social tags depend on the deployed configuration and rendering path.

**Verification** · Confirm the approved host. In staging inspect rendered HTTP responses, redirects and canonical, Open Graph and sitemap agreement across representative pages.

### Sitemap and crawler controls

The Next.js sitemap source enumerates college results, local course, career and exam data, and a static route list. That list does not include guides and the implementation reads college results through one helper invocation. Django declares separate sitemap and robots endpoints.

**Verification** · Verify which site serves the crawler-facing sitemap, compare a complete eligible URL inventory to emitted entries and confirm pagination coverage.

### Frontend API failure behaviour

The API helper maps 404 to null, other non-success HTTP responses to an error-shaped object, and handles certain network failures with fallback records. Some local content can appear even when the backend is unavailable.

**Verification** · Create a failure matrix for missing, offline, empty and malformed responses. Confirm detail routes never represent a different entity as the requested record.

### Fee Atlas and predictor

Django registers Fee Atlas under /api/insights/fee-atlas/ and the predictor under /api/predictor/. Frontend routes with fee-atlas and predictor names are visible. The existing API path and the proposed public article brand share the Insights term.

**Verification** · Agree on separate namespaces for editorial and data tools. Review fee units, observation years and predictor limits with real owner-approved evidence.

### Campus source scope

Campus models and URLs include institutions, academic batches, students, attendance sessions, records and demo leads. Attendance export is a distinct route. Campus broadens PathUp's data and access boundaries beyond public discovery.

**Verification** · Assign a Campus owner. Review staging routes, staff permissions, institution scoping, export logging and retention using synthetic data.

### Access control evidence

The inspected DRF settings declare throttles. The inspected Campus view class scan did not show explicit per-view authentication or permission overrides. Source-only evidence cannot establish edge policy or the effective access boundary.

**Verification** · Have the security owner review effective defaults and gateway controls. Record authorized, unauthenticated and wrong-institution outcomes using synthetic staging accounts.

### Database schema and migrations

Django declares a MySQL engine. College, course, review, cutoff and campus entities have visible Django model definitions. The deployed schema, applied migrations, constraints and contents require redacted database evidence.

**Verification** · Capture environment-specific migration status and schema metadata. Compare declared relationships, uniqueness and nullability with the selected deployed revision.

### Imports and data quality

The college management command directory includes college and Excel import commands and two search synchronization commands. Import provenance, idempotency, operator access and last successful run remain open.

**Verification** · Review a dry-run against synthetic rows, compare duplicate handling on a second run and obtain a redacted import report for the intended deployment.

### Admin and publishing capability

Django registers an admin route. The college model has visibility status and the guide pages read static data. The inspected app mounts provide no evidence of an editorial CMS with multi-role revision, approval and scheduled publishing workflows.

**Verification** · Ask the editorial owner to demonstrate any external editorial tool in use. Include any verified workflows in the CMS option assessment.

### Local startup documentation

The root run website batch file changes into pathup_backend, which was absent at the parent root during inspection. The nested README also gives startup steps. Starting from either readme without agreeing on the checkout layout risks mixing revisions.

**Verification** · Approve a clean-checkout runbook with explicit roots. Verify only after environment owners provide a disposable setup and safe credentials.

### Observability and privacy

A health route is declared. Settings configure conditional Sentry initialization, with default PII enabled in that block. Telemetry activation and actual event contents require a separate authorized review.

**Verification** · Confirm settings used per environment. Review a sanitized event export for redaction, sampling and retention with the monitoring owner.

### Deployment and recovery

The root README mentions an Ubuntu VPS. Local scripts and settings do not validate live hosting, process health, backups, DNS, TLS, uptime, traffic or recovery performance.

**Verification** · Obtain a redacted architecture snapshot, release manifest, health history, last backup proof and a restore drill result before rating production readiness.

### Risk and evidence register

Prioritize Campus access verification, secret-handling review, paired revision reconciliation and Guides canonical ownership. Next validate sitemap completeness, fallback semantics, index parity and deploy recovery. Priority reflects potential impact and uncertainty.

**Verification** · Assign owners and dates. Close each item by attachment to a verified artifact or record an explicit risk acceptance with expiry.

### Decision log and signoff

AUD-01 asks which revisions define the baseline. AUD-02 asks whether Campus is present at the public edge. AUD-03 asks which crawler URLs are canonical. AUD-04 asks whether a CMS or Intelligence exists outside the inspected checkouts.

**Verification** · Engineering signs the source inventory. Security and platform owners sign their runtime artifacts. Product owner links open decisions to the corresponding design volumes.

### Source · College publication and retrieval

~~~mermaid
flowchart LR
    Admin --> Model["College save"] --> Signal
    Signal --> Cache["Invalidate cached responses"]
    Signal --> Queue["Queue index maintenance"]
    Queue --> Index["Meilisearch index"]
    Index --> IDs["Ordered hit IDs"] --> Published["Published ORM queryset"] --> Response
~~~

SQL supplies current visible records even when the search index contains a stale ID. Cache entries can introduce a separate freshness window.

## Worked example

**Evidence collection work order** · Staging verification awaiting authorization

Pair the release manifest with the original source references. For one synthetic completed college and one draft, collect redacted results from list, detail, compare, search and sitemap. Record version, timezone, expected visibility, observed visibility and responsible owner. Use the same fixture identity in each surface so results can be reconciled.

Open a separate Campus access work order using two synthetic institutions. Keep production access, real student data, credential values and any backup contents outside the evidence packet.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. The source combines a parent frontend working tree and nested Django checkout. Production parity and availability are NOT VERIFIED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Approve the inventory as a source baseline. Collect a deployment manifest, selected revision, database migration status and authorized staging evidence before signing off the runtime baseline.

## Sources and related documentation

- [README.md](../README.md)
- [next_frontend/package.json](../next_frontend/package.json)
- [Path_Up/pathup_backend/pathup_backend/urls.py](../Path_Up/pathup_backend/pathup_backend/urls.py)
- [Path_Up/pathup_backend/colleges/views.py](../Path_Up/pathup_backend/colleges/views.py)
- [Path_Up/pathup_backend/campus/views.py](../Path_Up/pathup_backend/campus/views.py)
- [next_frontend/src/lib/api.js](../next_frontend/src/lib/api.js)
- [run website.bat](../run%20website.bat)

Prior planning reference: [PathUp Master Documentation v1.0/build-02.json](../PathUp%20Master%20Documentation%20v1.0/build-02.json).

[Master System Architecture](03_SYSTEM_ARCHITECTURE.md) · [PathUp Core Technical Specification](04_PATHUP_CORE.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Infrastructure Deployment and Scalability](10_INFRASTRUCTURE_DEPLOYMENT.md) · [API Architecture and System Integration](13_API_ARCHITECTURE.md) · [Testing and Quality Assurance](14_QA_TESTING.md) · [Completion checklist](README.md)
