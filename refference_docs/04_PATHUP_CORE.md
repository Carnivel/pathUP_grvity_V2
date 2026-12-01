# PathUp Core Technical Specification

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Core owner

**Purpose and scope** · Specify the public college discovery domain and the contracts other products depend on.

**Current implementation status** · IMPLEMENTED in source for public college discovery, details and comparison. Course data ownership spans frontend records and Django offerings. Persistent student accounts are NOT VERIFIED.

## Contents

- [Finder, ranking and data ownership](#finder-ranking-and-data-ownership)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Finder, ranking and data ownership

CollegeListAPIView starts at College.published, selects the university and annotates distinct offering count and minimum tuition. Name, city, district, state, degree, specialization and stream support partial matches. Ownership matches without case sensitivity. Fee and rating filters accept numeric bounds. The default order is descending rating. Limit-offset pagination defaults to 30 and caps at 100.

Search accepts q, limit, offset, city, state and course. Course maps to course_names. Index creation configures name, university, city, state and course text with ranking rules words → typo → proximity → attribute → sort → exactness. The view hydrates IDs through College.published and restores index order. A stale hit can contribute to estimatedTotalHits and disappear during hydration. An index exception returns zero matches. Existing indexes require separate settings verification.

University affiliation is optional. CollegeCourse represents an institution-specific offering. Facilities and accreditations are shared many-to-many records. Placements, reviews, images and videos have separate models. The web also carries course editorial data. An independently mounted public university profile API is NOT VERIFIED.

Compare has a provider, basket and page. Account-backed saved lists, student dashboards, personalized career matching, routed admission enquiries and AI guidance are PROPOSED. A school can submit a demo lead through the Campus API. Public catalogue corrections have a separate submission route.

### Source · Student discovery

~~~mermaid
flowchart LR
    n0["Filter catalogue"] --> n1["Open college slug"] --> n2["Review offerings"] --> n3["Compare colleges"]
~~~

The list and detail queries both use the published manager.

### Source · Course to college

~~~mermaid
flowchart LR
    n0["Degree and specialization"] --> n1["Course"] --> n2["CollegeCourse"] --> n3["College"]
~~~

The offering carries institution-specific information.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Core purpose

Own student-facing college discovery and public catalog identity. Preserve an approved snapshot independent of editorial drafts and research candidates. A student profile should expose college identity, location, programme relationships and date-sensitive fields suitable for public use. Track sensitive campus data independently.

**Acceptance criterion** · Trace a college fact from Core record to list, detail and comparison.

### Current route contract

Baseline the audited list, detail, compare, search, trending and correction routes before changes. Record method, expected statuses, response example and caller for each audited route. Distinguish source registration from staging availability.

**Acceptance criterion** · Capture sample response envelopes and consumers on the approved revision.

### College identity

Use a stable internal identifier and separately managed public slug. Preserve slug history when the name changes. Persist historic slug mapping to stable identity. Review whether a merged entity should redirect, archive or surface a distinct replacement.

**Acceptance criterion** · Verify rename keeps article references and directs prior URLs to the intended entity.

### Visibility lifecycle

The current model has draft and completed values. Define richer states only after mapping existing records and publishing queries. Export visibility counts before state mapping. Give direct URLs, search, lists, aggregate tools and article references explicit responses after withdrawal.

**Acceptance criterion** · Check every public projection across visibility change and restoration.

### PROPOSED ARCHITECTURE · Visibility lifecycle

~~~mermaid
flowchart LR
    n0["Draft"] --> n1["Review"] --> n2["Approved"] --> n3["Published"] --> n4["Withdrawn"]
~~~

The current model has draft and completed values.

### University relationships

Represent affiliation explicitly with a verifiable source and effective period where needed. Where affiliation is unknown, display an approved unavailable treatment. Where it changes over time, preserve the relevant academic year.

**Acceptance criterion** · Review unresolved affiliations and ensure missing relationship does not hide a valid college.

### Course taxonomy

Define reusable programme identity and classify institution-specific offerings separately from generic degree guidance. Use programme taxonomy for filtering and offering rows for duration, campus, intake, fee and eligibility details.

**Acceptance criterion** · Check two colleges offering the same degree with distinct durations and fee schedules.

### Catalog read model

Expose public fields with explicit units and last verified dates. Omit unapproved evidence and restricted internal annotations. Include a meaningful missing reason where appropriate. Keep internal notes and source documents restricted while showing citation metadata approved for public use.

**Acceptance criterion** · Contract-test one complete and one sparse profile.

### College filters

Specify geography, programme, institution type and pagination. Specify multi-value semantics and deterministic order. A city and state combination has an explicit intersection policy. Document ordering ties and whether later pages can shift when catalog data changes.

**Acceptance criterion** · Check combined filters, empty results, repeated values and page continuity.

### Search behaviour

Normalize term input and support scoped fallback. Establish ranking factors and distinguish search order from published editorial rankings. Measure text, geography and programme filters on the same fixture data in SQL and the index, including records whose status just changed.

**Acceptance criterion** · Verify equivalent visibility for index and fallback with representative queries.

### PROPOSED ARCHITECTURE · Search behaviour

~~~mermaid
flowchart LR
    n0["Query"] --> n1["Indexed results"] --> n2["Authorized visibility"] --> n3["Results"]
~~~

Normalize term input and support scoped fallback.

### Compare

Accept bounded references and preserve stable user order. Label incompatible fee periods and unavailable values. Keep columns anchored to requested colleges and use consistent academic-year and fee-period labels across rows. Do not silently fill missing fees.

**Acceptance criterion** · Verify duplicate, withdrawn and unknown entries produce clear outcomes.

### Fee atlas

Use amount, currency, fee component, period, programme and observation year. Present distribution with coverage and exclusions. Define whether statistics include hostel and scholarships, and report missing data separately from ineligible data. Treat each comparable observation as a dated record.

**Acceptance criterion** · Reconcile eligible sample counts and unit conversions against source records.

### Cutoff exploration

Use exam, round, year, quota and programme coverage where available. Present historical context and limit interpretation. Define minimum observable sample criteria with the domain owner. With insufficient coverage, show the available history and limits instead of a confident prediction.

**Acceptance criterion** · Check sparse cohorts, withdrawn records and labels with a domain reviewer.

### Trending

Define events, time horizon and parameters with a privacy owner. Rebuild the calculated ranking from eligible inputs. Quantify ranking freshness from source event to public output. Preserve deterministic ties and handle insufficient history without showing unsupported popularity.

**Acceptance criterion** · Compare stale, empty and refreshed signals while preserving visibility.

### Correction intake

Accept a narrow report with rate controls and minimum contact fields. Route changes into manual review. Record status stages for received, under review, resolved and declined. Show safe submission feedback and keep student contact details out of public data.

**Acceptance criterion** · Rehearse duplicate report, review outcome and measured time to correction.

### Catalog publication

Require allowed actor, reviewed revision and a recorded reason for publication or withdrawal. Tie cache and indexing messages to the exact version committed. A failed dispatch should be visible without requiring a second approval.

**Acceptance criterion** · Verify successful commit emits search and cache work once per revision.

### Import and reconciliation

Stage import records with provenance, conflict report and repeatable identifiers. Promote approved changes in batches. Validate and stage first. Record original source row IDs, duplicate reasons and fields requiring manual review before promotion.

**Acceptance criterion** · Run the same batch twice and compare changes and audit entries.

### Core change acceptance

Validate research handoff against expected record version and accepted fields. Keep explicit reject and conflict outcomes. Return enough restricted conflict context for a reviewer to resolve the change. Freeze the accepted field list before any real connector is enabled.

**Acceptance criterion** · Send synthetic stale and current changes and trace acknowledgments.

### Editorial reference adapter

Expose reference-safe college facts with freshness metadata. Keep CMS from editing catalog ownership through articles. Reference contracts should specify stable ID, display title, slug, visibility, scope, year and last verified date as applicable.

**Acceptance criterion** · Verify editorial callers can resolve only permissible fields.

### Campus boundary

Treat Campus data as restricted and separately scoped. Resolve the module owner and any approved catalog links independently. Inventory shared institution identifiers and prohibit implied permission transfer between the public catalog and Campus scope.

**Acceptance criterion** · Verify a Campus record cannot appear in public catalog, search or telemetry.

### Media and attribution

Associate college images with ownership, permitted usage and descriptive metadata. Allow removal without deleting the college. Record derivative asset links and retained historic attribution. Use a named default when the profile has no cleared images.

**Acceptance criterion** · Publish a profile without imagery and verify a revoked asset disappears.

### Caching and freshness

Document TTL, cache key and record-linked invalidation by view. Use bounded reconcilers to detect stale entries. Separate refresh after ordinary edits from urgent withdrawal. Measure lag until all affected public surfaces reflect the approved state.

**Acceptance criterion** · Verify detail, comparison and list visibility converge after approval or withdrawal.

### Service degradation

Return useful failure states for temporarily unavailable dependencies. Distinguish offline and not-found outcomes. Check whether network errors trigger fallback data and validate that detail pages never change identity. Capture rate-limit and timeout behaviour.

**Acceptance criterion** · Inject staging dependency errors with fixtures and confirm status and rendering.

### Observability

Measure response latency, missing records, search divergence and failed catalog jobs by route and revision. Useful measures include missing detail rate, search data lag, issue correction turnaround and proportion of records with stale verification dates.

**Acceptance criterion** · Trace a catalog change through index, cache and rendered response without sensitive logs.

### Migration compatibility

Map existing completed rows to approved public visibility. Preserve known slugs and backfill references before contract tightening. Compare old and new response examples with known clients before switching. Preserve old URL outcomes during migration.

**Acceptance criterion** · Compare counts and inspect an approved diff before switching readers.

### Service limits

Set query input, pagination, comparison size and rate limits from representative workloads. Document client retry guidance. Obtain bounds from measured payload size, filter cost and service capacity, then record actual configuration and user-facing messages.

**Acceptance criterion** · Test configured limits with synthetic inputs and inspect graceful error states.

### Decision log

CORE-01 owns public record shape. CORE-02 owns course authority. CORE-03 owns publication state. CORE-04 owns Campus coupling. Each decision should link a source or observed example plus one alternative. Reopen if a new source of authoritative offering data is introduced.

**Acceptance criterion** · Approve decisions with Product and Data before freezing interfaces.

### Core acceptance

Require route compatibility, consistent visibility, indexed search parity, stable references and operational ownership for the release. Require a rollback package, verified course ownership and meaningful empty states in addition to contract test results.

**Acceptance criterion** · Attach contract and staging results to the roadmap gate.

### Source · Search request sequence

~~~mermaid
sequenceDiagram
    participant U as Finder
    participant A as Django API
    participant M as Meilisearch
    participant D as MySQL
    U->>A: Search with query and filters
    A->>M: Ranked ID lookup
    alt Index available
        M-->>A: Hits and estimated count
        A->>D: Fetch published colleges by ID
        D-->>A: Visible colleges
        A-->>U: Reordered rows and estimated count
    else Index request fails
        A-->>U: Empty results and zero count
    end
~~~

The two branches explain why a zero count alone cannot establish catalogue coverage.

## Worked example

**Core record contract worked example** · Synthetic college offering

A fictional college has stable reference COL-001, public slug sample-engineering-college, visibility published and one offering in 2027. The offering carries course reference PRG-001 and a tuition observation denominated in INR per academic year. Total cost is unavailable because verified hostel and one-time expenses are absent.

If COL-001 changes its public slug, existing CMS relations resolve by stable reference. If it is withdrawn, the public detail follows the approved route policy, search and list exclude it, and CMS receives an unavailable reference state.

## Known limitations and recommendations

IMPLEMENTED in source for public college discovery, details and comparison. Course data ownership spans frontend records and Django offerings. Persistent student accounts are NOT VERIFIED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Trace a college fact from Core record to list, detail and comparison.

## Sources and related documentation

- [Path_Up/pathup_backend/colleges/models.py](../Path_Up/pathup_backend/colleges/models.py)
- [Path_Up/pathup_backend/colleges/views.py](../Path_Up/pathup_backend/colleges/views.py)
- [Path_Up/pathup_backend/colleges/search_service.py](../Path_Up/pathup_backend/colleges/search_service.py)
- [Path_Up/pathup_backend/colleges/serializers.py](../Path_Up/pathup_backend/colleges/serializers.py)
- [next_frontend/src/app/courses/[slug]/page.jsx](../next_frontend/src/app/courses/%5Bslug%5D/page.jsx)
- [next_frontend/src/data/coursesData.js](../next_frontend/src/data/coursesData.js)
- [next_frontend/src/lib/courseApi.js](../next_frontend/src/lib/courseApi.js)

Prior planning reference: [PathUp Master Documentation v1.0/build-04.json](../PathUp%20Master%20Documentation%20v1.0/build-04.json).

[PathUp Insights and SEO Strategy](06_PATHUP_INSIGHTS.md) · [Database Architecture and Data Management](08_DATABASE_DESIGN.md) · [API Architecture and System Integration](13_API_ARCHITECTURE.md) · [Completion checklist](README.md)
