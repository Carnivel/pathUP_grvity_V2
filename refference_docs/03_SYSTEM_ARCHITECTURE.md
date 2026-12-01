# Master System Architecture

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Architecture owner

**Purpose and scope** · Define deployment options, trust boundaries and ownership for Core, CMS, Insights and Intelligence.

**Current implementation status** · PARTIALLY IMPLEMENTED. One Next.js frontend and one Django project host multiple product responsibilities. Dedicated editorial and research deployments are PROPOSED.

## Contents

- [Architecture at a glance](#architecture-at-a-glance)
- [Current service boundaries](#current-service-boundaries)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Architecture at a glance

~~~mermaid
flowchart TD
    Reader --> Web["Next.js App Router"]
    Web --> Guides["Local guide and course data"]
    Web --> API["Django REST Framework"]
    Staff --> Admin["Django admin"]
    Admin --> SQL["MySQL catalogue and Campus tables"]
    API --> SQL
    API --> Cache["Redis cache and ranking data"]
    API --> Search["Meilisearch"]
    Signals["Catalogue signals"] --> Queue["Celery broker"]
    Beat["Celery Beat"] --> Queue
    Queue --> Worker["search_indexing worker"]
    Worker --> Search
    Worker --> Cache
    API -. conditional telemetry .-> Sentry
~~~

This diagram maps source dependencies. Deployment count, machine placement and external telemetry activation require operator evidence. SQL holds canonical records. Search and ranking data can be regenerated. A web release also carries local educational content.

## Current service boundaries

Next.js renders discovery, guides and institutional screens. AppProviders switches layout by pathname. Server-rendered pages and interactive clients share fetch adapters. Django mounts colleges and campus in one project. ORM models own canonical records in MySQL. Redis stores cache entries and ranking data. Meilisearch stores a rebuildable projection. Celery and Beat handle search updates and periodic aggregates. Public Guides read local records, so editing a guide currently crosses a frontend release boundary.

College save signals invalidate cache keys and enqueue index maintenance. If broker submission raises an exception, the signal attempts a synchronous index write. That fallback increases request latency and can still fail. Signal dispatch before database commit creates a consistency window. RECOMMENDATION dispatch after commit, reconcile the published ID set periodically, and record the age of the oldest pending update.

PROPOSED tenant identity binds an authenticated user to an active institution membership. Scope every batch, student, attendance export and future receipt query through that membership. A shared catalogue may expose public college IDs across institutions. Keep teaching records and billing records institution-owned. Background jobs must carry and validate the same scope.

### Source · Configured indexing path

~~~mermaid
flowchart LR
    n0["College save"] --> n1["Django signal"] --> n2["Celery broker"] --> n3["Indexing worker"] --> n4["Meilisearch"]
~~~

Broker submission failure also triggers a direct index attempt.

### PROPOSED ARCHITECTURE · Membership lookup

~~~mermaid
flowchart LR
    n0["Signed-in user"] --> n1["Active membership"] --> n2["Institution-scoped query"] --> n3["Authorized batch"]
~~~

Apply the same scope to reads, writes and exports.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Architecture decision frame

Compare one shared deployment, shared Core and CMS with isolated Intelligence, and separately deployed services. Rank each option against current team capacity and required isolation. An option with lower operating effort can still fail a mandatory access requirement.

**Acceptance criterion** · Score operating burden, data isolation, release coupling, failure radius and ability to restore independently.

### Current context

Use Volume 02 as the baseline. Pair parent frontend and nested Django revisions with the intended production configuration. Capture repo origin, SHA, artifact ID and settings profile for both deployables. Treat an unmatched pair as an unresolved compatibility question.

**Acceptance criterion** · Reconcile source components and live deployments before estimating migration effort.

### Product context

Route public discovery and article reading through the public presentation layer. Restrict editorial and research interfaces to staff boundaries. Show public data flowing to the browser and staff edits crossing a separately authorized boundary. Mark the search index and cache as rebuildable derivatives.

**Acceptance criterion** · Show actors, protocols, data classes and accountable owners on the approved diagram.

### PROPOSED ARCHITECTURE · Product context

~~~mermaid
flowchart LR
    n0["Student"] --> n1["Next.js public web"] --> n2["Core and published content"] --> n3["Owned data"]
~~~

Route public discovery and article reading through the public presentation layer.

### Logical modules

Separate college catalog, editorial authoring, public rendering, research and ops by ownership. Contract changes cross product boundaries through review. Define narrow module entry points for catalog edits, article publication and research handoff. Record cross-module SQL access as an explicit decision.

**Acceptance criterion** · Review dependency graph for reverse writes and dependencies on unpublished content.

### Single deployment option

One Django release can coordinate migrations and reduce operations. Use visible module interfaces, scoped data access and separate work queues. Shared releases need a coordinated rollback if schema changes affect both catalog and editorial writers. Track separate queue age and visibility even within one process.

**Acceptance criterion** · Compare the rollback impact of an editorial schema change and the risk of coupling research workload to public traffic.

### Two backend option

Deploy Core and CMS together and host research independently. Accept only reviewed, versioned messages from Intelligence through a narrow write boundary. Loss of the research connector leaves proposals pending and visible to operators. Published pages continue to rely on previously accepted catalog revisions.

**Acceptance criterion** · Rehearse loss of the research service and confirm public browsing and article publishing still work.

### PROPOSED ARCHITECTURE · Two backend option

~~~mermaid
flowchart LR
    n0["CMS and Core"] --> n1["Published facts and articles"] --> n2["Public web"]
~~~

Deploy Core and CMS together and host research independently.

### Separate editorial service option

A standalone editorial service can isolate releases and storage. It adds service authentication, schema compatibility and delivery dependencies. If editorial delivery fails, identify which last approved pages can be served safely and the time limit for doing so. Withdrawal requirements can override stale delivery.

**Acceptance criterion** · Model failure of editorial delivery and compare recovery and team ownership with the shared approach.

### Architecture decision ADR-01

Keep the earlier two-backend discussion as a candidate. Record measured workload, access constraints, cost and on-call staffing before deciding. Reopen when measured job load harms public targets, data isolation becomes mandatory, release contention persists or an independently staffed service becomes feasible.

**Acceptance criterion** · Approve with product, architecture and operations owners. Record trigger thresholds for reconsideration.

### Identity boundary

Use individual staff accounts and scoped service identities. Map editorial and research functions to separate roles even if authentication is shared. Represent an editorial publisher as a human role and an invalidation worker as a service role. Neither role inherits the other by sharing an identity provider.

**Acceptance criterion** · Verify one service credential can do only its intended call and is absent from client bundles.

### Public request lifecycle

Serve stable URLs with explicit behaviour for missing, stale or temporarily unavailable data. Keep published visibility consistent across caches. Return distinct outcomes for missing, explicitly withdrawn and temporarily unavailable content. Do not cache data beyond the agreed safety window for that state.

**Acceptance criterion** · Exercise article and college requests from fresh cache through backend degradation.

### PROPOSED ARCHITECTURE · Public request lifecycle

~~~mermaid
flowchart LR
    n0["Browser"] --> n1["CDN or edge"] --> n2["Next.js render"] --> n3["Read service"]
~~~

Serve stable URLs with explicit behaviour for missing, stale or temporarily unavailable data.

### Editorial write lifecycle

Persist revision and publication intent together. Dispatch invalidation after commit, with retries and visible delayed propagation. Keep publication state and delivery state separate. A committed change may be visible as propagation pending while retries continue.

**Acceptance criterion** · Test lost delivery after database commit and confirm scheduled reconciliation applies the published state.

### PROPOSED ARCHITECTURE · Editorial write lifecycle

~~~mermaid
flowchart LR
    n0["Author"] --> n1["Revision"] --> n2["Approver"] --> n3["Published snapshot"] --> n4["Invalidation"]
~~~

Persist revision and publication intent together.

### Research handoff

Carry source evidence identifier and base record version. Core owns the final write and resolves concurrent edits through a reviewable conflict. Use an approved whitelist and immutable evidence reference. A conflict returns current version information through the restricted interface and requires a reviewed retry.

**Acceptance criterion** · Exercise duplicate delivery, invalid field and intervening catalog revision.

### PROPOSED ARCHITECTURE · Research handoff

~~~mermaid
flowchart LR
    n0["Research workspace"] --> n1["Approved change"] --> n2["Core validation"] --> n3["Apply or conflict"]
~~~

Carry source evidence identifier and base record version.

### State ownership

Core owns colleges and searchable catalog facts. CMS owns article revisions and publication activities. Research owns candidate evidence and review records. Search and caches are derivative. Model lifecycle owner, storage, intended consumers and recovery source for each object. Articles reference stable Core identity without becoming its write path.

**Acceptance criterion** · Assign one authoritative writer per record type and document how derivatives can be rebuilt.

### Public data projection

Return an approved view with listing-safe metadata and explicit visibility. Use stable identity for references and slugs for display URLs. Sample a complete and sparse article response, and one where a referenced college was withdrawn after publication. Resolve the state in the renderer and related lists.

**Acceptance criterion** · Review sample payloads for restricted fields and validate handling of hidden referenced colleges.

### Cache architecture

Separate browser, edge, rendering, application and query caches. Define freshness, tags and invalidation for articles and approved facts. Use revision-scoped cache keys for previews and article IDs for invalidation. Define cache behaviour for listing, detail, sitemap and related content separately.

**Acceptance criterion** · Rehearse unpublish and invalidation failure. Measure maximum public exposure after withdrawal.

### Search architecture

Treat search indexing as asynchronous. Carry record visibility and version. Provide rebuild and reconciliation for missing or stale entries. Track expected catalog revision per index record. An index rebuild should compare published counts and sample records before redirecting reads.

**Acceptance criterion** · Verify published SQL and index parity and rehearse switching to a rebuilt index.

### Background work

Use independent scheduling and execution responsibilities. Separate indexing, editorial and research workloads when they compete for resources. Distinguish scheduled firing from task execution. Backlog is measured from eligible time until processing starts, including delayed publish jobs.

**Acceptance criterion** · Show queue isolation, retry limits and degraded state on a delayed publication drill.

### Media boundary

Manage originals separately from public derivatives. Publish only cleared assets with ownership, alt text and revocation linkage. Create a dependency list for each asset. Revocation should identify published articles and clear public derivatives or substitute an approved replacement.

**Acceptance criterion** · Verify withdrawal removes affected derivatives and preview grants cannot serve private originals publicly.

### Integration reliability

Define timeouts, retry eligibility, deduplication, dead-letter handling and replay ownership for each asynchronous connection. Record which sender owns retries, when a request can safely be repeated and where a human sees final failure. A replay needs an original event ID.

**Acceptance criterion** · Demonstrate safe replay using an expired message and an already applied update.

### Environment topology

Use distinct local, staging and production credentials and data. Assign trust rules for CI, worker and operator access. Map trust by actor and environment. Local fixtures and test credentials should exercise boundaries without requiring a production data copy.

**Acceptance criterion** · Review a staging environment inventory and confirm production connections are explicitly authorized.

### Site and host strategy

Confirm the authoritative public host. Decide how Guides transition and where dashboards live after reviewing URL history and DNS owner evidence. Decide how the approved host is supplied to renderers and crawler routes. Store one inventory for retained and moved paths with the owner of each redirect.

**Acceptance criterion** · Record redirect rules, origin ownership and certificate renewal ownership before changing public URLs.

### Performance envelope

Measure representative page latency and worker backlog against expected workload. Budget time across edge, rendering, DB and search. Measure median and tail latency by route class and cache state. Separate accepted production targets from staging values used to compare options.

**Acceptance criterion** · Sign off service targets with a measurement window, data source and degradation plan.

### Failure domains

Document dependency effects on read, publish, search, research and admin actions. Keep user-facing error and recovery paths explicit. Tabletop case: search is offline but MySQL is healthy. Decide which query path remains available, how the user sees degradation and when operators intervene.

**Acceptance criterion** · Run tabletop drills for cache, search, DB, queue and research dependencies separately.

### Migration strategy

Pair rollout of compatible code with schema expansion. Backfill and compare before routing traffic to new reads. Retain rollback evidence. Use expand and contract phases plus a dry-run comparison report. Require evidence that the rollback version can still read the expanded schema.

**Acceptance criterion** · Verify old and new builds can function during rollout and record the rollback boundary.

### Observability contracts

Correlate public requests, staff writes and async jobs without logging sensitive payloads. Distinguish symptoms from underlying dependencies. Record event type, environment, correlation ID, revision and duration. Keep private payloads and personal information out of routine traces.

**Acceptance criterion** · Trace one publication and one Core change using IDs across app, queue and projection.

### Assumptions and decisions

ADR-02 tracks data stores. ADR-03 tracks domains. ADR-04 tracks queues and invalidation. ADR-05 tracks publication consistency. Use a common decision record with problem, options, criteria, evidence, chosen option, consequences, owner and reconsideration triggers.

**Acceptance criterion** · Resolve through evidence reviews. Attach options, owners, date and conditions for reopening.

### Architecture approval

Require agreed context, access model, data ownership, deployment option, recovery targets and compatibility rules before implementation. A signoff package contains the component diagram, option assessment, data ownership matrix and staged failure evidence. Unresolved mandatory controls hold affected scope.

**Acceptance criterion** · Document residual risks and approvers. Link the approved decision to Volumes 04 through 11.

## Worked example

**Decision record worked example** · ADR 01 deployment layout

Option A shares one deployment, reducing release coordination. Option B shares Core and CMS and separates research, reducing exposure of collected material and independent workload contention. Option C also separates editorial infrastructure, improving release isolation at the cost of more network dependencies. Evaluate each against required access boundaries, minimum team capacity and approved recovery expectations.

Decision remains open. A useful comparison records one simulated publish disruption and one research interruption, the affected actors, current recovery path and operational resources each option requires.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. One Next.js frontend and one Django project host multiple product responsibilities. Dedicated editorial and research deployments are PROPOSED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Score operating burden, data isolation, release coupling, failure radius and ability to restore independently.

## Sources and related documentation

- [next_frontend/src/components/AppProviders.jsx](../next_frontend/src/components/AppProviders.jsx)
- [Path_Up/pathup_backend/pathup_backend/settings.py](../Path_Up/pathup_backend/pathup_backend/settings.py)
- [Path_Up/pathup_backend/colleges/signals.py](../Path_Up/pathup_backend/colleges/signals.py)
- [Path_Up/pathup_backend/colleges/tasks.py](../Path_Up/pathup_backend/colleges/tasks.py)

Prior planning reference: [PathUp Master Documentation v1.0/build-03.json](../PathUp%20Master%20Documentation%20v1.0/build-03.json).

[PathUp Core Technical Specification](04_PATHUP_CORE.md) · [PathUp CMS Specification](05_PATHUP_CMS.md) · [PathUp Intelligence Technical Specification](07_PATHUP_INTELLIGENCE.md) · [Database Architecture and Data Management](08_DATABASE_DESIGN.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Completion checklist](README.md)
