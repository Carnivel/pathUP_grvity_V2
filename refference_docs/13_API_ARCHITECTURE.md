# API Architecture and System Integration

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Integration owner

**Purpose and scope** · Specify boundary contracts, compatibility and durable cross-system handoffs.

**Current implementation status** · IMPLEMENTED in source for routed catalogue and Campus handlers. Editorial and research interfaces are PROPOSED. Effective deployed contracts are NOT VERIFIED.

## Contents

- [Colleges HTTP operations](#colleges-http-operations)
- [Campus HTTP operations](#campus-http-operations)
- [Consumer contracts and failure semantics](#consumer-contracts-and-failure-semantics)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Colleges HTTP operations

| Method | Path from site root | DRF handler |
| --- | --- | --- |
| GET |  /api/colleges/ | CollegeListAPIView |
| GET |  /api/health/ | SystemHealthAPIView |
| GET |  /api/colleges/search/ | CollegeSearchAPIView |
| GET |  /api/seo/cities/ | SEOCitySummaryListAPIView |
| GET |  /api/seo/cities/&lt;str:city&gt;/ | SEOCitySummaryDetailAPIView |
| GET |  /api/seo/states/ | SEOStateSummaryListAPIView |
| GET |  /api/seo/states/&lt;str:state&gt;/ | SEOStateSummaryDetailAPIView |
| GET |  /api/seo/courses/ | SEOCourseSummaryListAPIView |
| GET |  /api/seo/courses/&lt;slug:slug&gt;/ | SEOCourseSummaryDetailAPIView |
| GET |  /api/seo/top-colleges/ | TopCollegesAPIView |
| GET |  /api/seo/top-colleges/&lt;str:location&gt;/ | TopCollegesAPIView |
| GET |  /api/sitemap/index/ | SitemapIndexAPIView |
| GET |  /api/sitemap/ | SitemapAPIView |
| GET |  /api/robots/ | RobotsAPIView |
| GET |  /api/insights/fee-atlas/ | FeeAtlasAPIView |
| GET/POST |  /api/predictor/ | CutoffPredictorAPIView |
| GET |  /api/colleges/trending/ | TrendingCollegesAPIView |
| GET |  /api/colleges/compare/ | CollegeComparisonAPIView |
| POST |  /api/colleges/&lt;slug:slug&gt;/report-correction/ | CollegeCorrectionReportAPIView |
| GET |  /api/colleges/&lt;slug:slug&gt;/ | CollegeDetailAPIView |

## Campus HTTP operations

| Method | Path from site root | DRF handler |
| --- | --- | --- |
| GET |  /api/campus/overview/ | CampusOverviewAPIView |
| POST |  /api/campus/attendance/mark/ | MarkAttendanceAPIView |
| GET |  /api/campus/attendance/export/ | AttendanceExportCSVAPIView |
| POST |  /api/campus/leads/ | InstitutionDemoLeadAPIView |

## Consumer contracts and failure semantics

| Consumer | Request or outcome | Response meaning |
|---|---|---|
| Finder | GET /api/colleges/ with limit and offset | DRF count, next, previous and results. Default 30 and cap 100. |
| Search | GET /api/colleges/search/ with q | Ranked records and estimated count. Index failure returns zero results. |
| Profile | Unknown slug | HTTP 404 becomes null in the web adapter. |
| SEO summary | Missing cached materialization | Lists return empty results. Detail returns 404. |
| Attendance | Valid session submission | 201 with session and roster summary after upsert. Omitted students retain prior marks. |
| Export | Valid batch | CSV contains roll numbers, names, counts, percentages and eligibility. Treat as restricted student data. |

~~~http
GET /api/colleges/?state=Kerala&ordering=-rating&limit=10&offset=0 HTTP/1.1
~~~

Filtering uses case-insensitive containment on state. Pagination follows filtering and ordering. Tied ratings need a stable secondary key for repeatable pages.

### Source · Public search contract

~~~mermaid
flowchart LR
    n0["Query parameters"] --> n1["Meilisearch IDs"] --> n2["Published ORM hydration"] --> n3["Ranked JSON"]
~~~

The hydration query preserves visibility. The index supplies the estimated count.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Boundary inventory

Inventory public, staff, service and operational callers. Distinguish current audit paths from proposed APIs. Create a boundary matrix with actor, credential type, resource owner, operations and data classification. Record effective controls with each route owner.

**Acceptance criterion** · Freeze caller ownership and approved contract versions.

### Base URL conventions

Define environment-specific hosts and route namespaces. Keep public and internal surfaces discoverable to their intended audiences. Record the public host, staff origin and service host per environment. Distinguish a route namespace from a requirement for a separate deployment.

**Acceptance criterion** · Verify staged configuration contains the intended base URLs and no private credentials in clients.

### Public catalog read

Return stable reference, slug, label, visibility and declared fields through a versioned schema. Document whether slugs can change, how clients interpret visibility and what values are nullable. Publish illustrative success and missing responses.

**Acceptance criterion** · Contract-test full, sparse and withdrawn records.

### Catalog search

Document supported query fields, filter combination, page size, total semantics and stable sort. Specify Unicode, empty query, multiple filters and stale search projections. Define which conditions receive validation rather than empty results.

**Acceptance criterion** · Exercise filters on matching SQL and index fixtures.

### Comparison request

Bound array size and normalize duplicate identifiers with explicit semantics. Maintain intended display order. Record the output order contract and whether the response includes an unavailable item marker or an explicit rejected reference set.

**Acceptance criterion** · Check potentially mismatched IDs and unknown references.

### Public article listing

Return eligible summaries, category and sanitized references. Define paging and stable ordering. Include canonical links and update timestamps only where allowed. Ensure pagination is deterministic for simultaneous publications with equal dates.

**Acceptance criterion** · Compare returned membership to the publication state in fixtures.

### Public article detail

Expose the published revision with display metadata and validated body blocks. Deliver one sealed revision with display-safe fields. Distinguish between nonexistent, deliberately withdrawn and unavailable states according to public policy.

**Acceptance criterion** · Assert draft fields are absent and missing content has the intended status.

### Editorial draft API

Authorize assignment and return version markers for conditional writes. Validate first and preserve user input on conflict. Require an expected version or equivalent conditional write mechanism. The client presents latest saved metadata and retains unsaved work after conflict.

**Acceptance criterion** · Exercise stale edit and staff-role differences.

### Editorial approval API

Require eligible revision and allowlisted transition. Return recorded decision and actor-facing status. Record approver, revision, transition and reason. An outdated approval request should expose a meaningful conflict without altering state.

**Acceptance criterion** · Exercise a revision edited after previous review.

### Publication API

Record action ID and publish intent. Expose delivery state independently of successful approval. Return action and correlation IDs for status. Separate accepted publish intent from edge propagation confirmation.

**Acceptance criterion** · Verify retry returns the original outcome for identical payload.

### PROPOSED ARCHITECTURE · Publication API

~~~mermaid
flowchart LR
    n0["Authorized actor"] --> n1["Commit intent"] --> n2["Durable event"] --> n3["Public verification"]
~~~

Record action ID and publish intent.

### Scheduling API

Represent absolute publication instant and timezone context. Support safe cancellation and editable schedule state. Establish semantics for a job already claimed during cancellation. Store intended revision, scheduled instant and current delivery state.

**Acceptance criterion** · Test two scheduled workers claiming one synthetic publication.

### Preview integration

Issue scoped, short-lived access for the revision and actor authorized to preview. Apply private cache controls. Specify what happens after staff authorization is removed. Do not reuse a preview cache entry for the public article.

**Acceptance criterion** · Verify grant cannot serve another revision or unapproved user.

### Core reference lookup

Return a limited stable-ID mapping with approved public metadata and state. Limit response by scope and return enough freshness detail for staff to detect outdated fee periods or unverifiable records.

**Acceptance criterion** · Verify unknown, withdrawn and stale reference handling.

### Research submission API

Require evidence ID, current base version, field patch and decision provenance. Return applied, rejected, duplicate or conflict. Include validation of source decision and allowed field patch as separate checks. Keep private evidence outside public acknowledgment details.

**Acceptance criterion** · Use synthetic stale, invalid and successful payloads and capture acknowledgments.

### Idempotency contract

Choose key scope, payload hash equality and retention. Reject changed payload under an already used key. An identical repeat recovers the result after a transport loss. The same key with different content should produce a conflict.

**Acceptance criterion** · Reproduce repeated delivery using synthetic system messages.

### Error shape

Provide stable machine code, human message, field details and correlation ID. Keep internal traces outside client responses. Document retryability and log correlation for each error type. Keep field errors useful without disclosing authorization details.

**Acceptance criterion** · Exercise malformed, denied, missing, throttled, conflict and unavailable states.

### Pagination contract

Select offset or cursor based on mutation rate. Define stable tie-breakers, response limits and continuation. Define maximum sizes and opaque cursors where applicable. Verify tie-break and stable handling if an item loses eligibility between pages.

**Acceptance criterion** · Walk through a changing synthetic collection and inspect duplicates or skips.

### API compatibility

Add compatible fields gradually and publish breaking-change migration dates. Maintain versioned examples. Inventory direct consumers, cached projections and downstream event subscribers. Treat changed field semantics as a compatibility issue.

**Acceptance criterion** · Test old client decoding after a safe additive change.

### Identity and scopes

Use individual staff identities and service credentials with explicit lifetimes and operation scopes. Record audience, expiry, role scope and revocation owner. Keep service tokens out of browser responses and frontend builds.

**Acceptance criterion** · Verify each credential can call only approved resources.

### Campus controls

Record institution scoping and export roles before integrating Campus. Treat routing and tenant boundaries independently. Apply institution scope to identifiers at the resource boundary. Review export separately from ordinary reading.

**Acceptance criterion** · Contract-test authorized institutional data access using synthetic tenants.

### Webhook and events

Version events, authenticate delivery and link action and record versions. Provide retry and reconciliation rules. Use event ID, type, version, occurred-at and correlation ID. Define how receivers recover missed work without relying on delivery order.

**Acceptance criterion** · Test delayed, duplicate and out-of-order events.

### Timeouts and retry

Set bounded timeouts and retry only safe operations. Use backoff and explicit retry-after when suitable. Retry transport interruptions and selected transient classes for safe calls. Reject retry of invalid requests until the caller corrects inputs.

**Acceptance criterion** · Measure a degraded dependency scenario and confirm no queue escalation.

### Observability

Correlate gateway, handler and worker activities with trace IDs and redacted metadata. Capture elapsed time, response class, route and component while omitting private tokens and personal fields.

**Acceptance criterion** · Trace one complete publication and one Core handoff.

### Contract ownership

Store schemas, example fixtures and approval policy with accountable owners. Publish a deprecation register. Contract governance includes a change log, examples and version owner for each response and event definition.

**Acceptance criterion** · Audit which consumers depend on changed fields before release.

### API test strategy

Combine provider and consumer tests against fixtures with staging integration tests. Run representative providers with pinned fixture data. Qualify results by environment and exact source pair.

**Acceptance criterion** · Run compatibility checks across the release pair.

### Decision log

API-01 version style, API-02 write concurrency, API-03 events and API-04 identity remain open. Approve status mapping, compatibility window and idempotency retention with all active consumers before changing the interface.

**Acceptance criterion** · Approve with architecture and consumers before contract freeze.

### Integration acceptance

Require proven compatibility, access control, reliable retries, reconciliation and durable operating ownership. A release record should include contract artifacts, authorization outcomes, sample retries and a clear escalation owner.

**Acceptance criterion** · Attach verification evidence for each cross-product contract.

## Worked example

**Proposed handoff contract** · Illustrative internal write request

A request carries action ID, Core reference, expected revision, candidate ID, reviewer decision ID and allowed field changes. Reject unknown fields and unapproved sources before write. On apply, respond with action ID, applied status and new revision. On stale version, return a documented conflict status and sufficient scoped metadata for reassessment.

Identical replay with the same authorized action ID retrieves the original result. A changed payload under the same identifier returns a conflict. Internal evidence references and permission context remain outside public outputs.

## Known limitations and recommendations

IMPLEMENTED in source for routed catalogue and Campus handlers. Editorial and research interfaces are PROPOSED. Effective deployed contracts are NOT VERIFIED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Freeze caller ownership and approved contract versions.

## Sources and related documentation

- [Path_Up/pathup_backend/colleges/urls.py](../Path_Up/pathup_backend/colleges/urls.py)
- [Path_Up/pathup_backend/colleges/views.py](../Path_Up/pathup_backend/colleges/views.py)
- [Path_Up/pathup_backend/colleges/seo_views.py](../Path_Up/pathup_backend/colleges/seo_views.py)
- [Path_Up/pathup_backend/campus/urls.py](../Path_Up/pathup_backend/campus/urls.py)
- [Path_Up/pathup_backend/campus/views.py](../Path_Up/pathup_backend/campus/views.py)
- [next_frontend/src/lib/api.js](../next_frontend/src/lib/api.js)

Prior planning reference: [PathUp Master Documentation v1.0/build-09.json](../PathUp%20Master%20Documentation%20v1.0/build-09.json).

[Master System Architecture](03_SYSTEM_ARCHITECTURE.md) · [PathUp Core Technical Specification](04_PATHUP_CORE.md) · [Database Architecture and Data Management](08_DATABASE_DESIGN.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Completion checklist](README.md)
