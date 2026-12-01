# Infrastructure Deployment and Scalability

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Platform owner

**Purpose and scope** · Define environment topology, release operations, observability and recovery.

**Current implementation status** · PARTIALLY IMPLEMENTED. Service configuration, local launch scripts and a health endpoint are present. Production placement, costs and successful restore are NOT VERIFIED.

## Contents

- [Local development and release handoff](#local-development-and-release-handoff)
- [Configured services and recovery boundary](#configured-services-and-recovery-boundary)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Local development and release handoff

The frontend manifest declares dev, lint, build and start. In a configured development environment use the following package scripts inside next_frontend.

~~~sh
npm run lint
npm run build
~~~

The present backend entry point is Path_Up/pathup_backend/manage.py. The root Windows launcher references a different layout. Verify the nested checkout revision and disposable service configuration before startup. A release record should identify both Git revisions, migration plan, artifact IDs, media location and rollback target. Apply compatible schema changes before depending on new fields. Restore data separately if a release reversal cannot safely undo writes.

~~~mermaid
flowchart LR
    Web["Frontend process"] --> API["Django process"]
    API --> SQL["MySQL"]
    API --> Redis
    API --> Meili["Meilisearch"]
    Scheduler["Beat"] --> Broker --> Worker
    Worker --> Redis
    Worker --> Meili
~~~

Configured process relationships do not establish production server placement. DNS, certificate renewal, ingress, monitoring access and backup custody remain operator evidence requests.

## Configured services and recovery boundary

The repository describes an Ubuntu VPS. Actual CPU, RAM, disk, public DNS records, TLS termination, tunnel, CDN, database placement, media durability, billing and backup schedule are NOT VERIFIED. No production release or recovery was exercised. WhiteNoise middleware appears in Django settings. DEBUG URL routing serves MEDIA_URL from MEDIA_ROOT. Establish the production media serving path separately.

| Configuration name | Purpose |
|---|---|
| NEXT_PUBLIC_API_URL | API base consumed by the web adapter. Client-visible. |
| NEXT_PUBLIC_SITE_URL | Preferred metadata base for absolute URLs. |
| VERCEL_PROJECT_PRODUCTION_URL / VERCEL_URL | Alternate metadata host when the explicit site URL is absent. |
| MEILISEARCH_URL / MEILISEARCH_MASTER_KEY | Backend index endpoint and private credential. |
| CELERY_BROKER_URL / CELERY_RESULT_BACKEND | Worker transport and result storage. |
| SENTRY_DSN | Enables conditional Django and Celery telemetry. |

Beat schedules trending at minute zero every sixth hour and SEO aggregation at minute thirty every sixth hour on search_indexing. A healthy HTTP process cannot establish that Beat is running or a worker consumes that queue. Monitor age of successful jobs, oldest queued item, public search hit parity, cache errors and disk usage.

PROPOSED recovery order is to select a paired release, restore SQL and uploaded media to an isolated target, apply compatible migrations, rebuild search from published rows, regenerate aggregates and verify representative profile, image and search results. Restore-test evidence should record timestamps, missing objects and the actual recovery point. Calculate future cost from measured compute hours, storage volume, bandwidth and retention. Supplier invoices and usage baselines are NOT VERIFIED.

### PROPOSED ARCHITECTURE · Backup and restore

~~~mermaid
flowchart LR
    n0["Database and media snapshot"] --> n1["Isolated restore"] --> n2["Index rebuild"] --> n3["Recovery evidence"]
~~~

Verify uploaded media and published catalogue records together.

### PROPOSED ARCHITECTURE · Scaling

~~~mermaid
flowchart LR
    n0["Measured bottleneck"] --> n1["Profile slow query or job"] --> n2["Tune or add capacity"] --> n3["Repeat load test"]
~~~

Scale web, queue workers, database and storage according to independent measurements.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Platform scope

Operate public web, API, workers, scheduler, search, cache and databases in identified environments. Separate service ownership from hosting providers. Include maintenance and on-call coverage for critical supporting services and data.

**Acceptance criterion** · Reconcile the source baseline with the approved deployment inventory.

### Current environment evidence

Root README mentions VPS and scripts describe local services. Production topology requires owner evidence. Track deployed image or artifact hash, service region, process owner and configuration identity. Confirm audited settings against the selected baseline.

**Acceptance criterion** · Attach host roles, origin, runtime settings module and release revisions.

### Local environment

Define clean checkout roots, supported runtime versions and fixture loading. Keep development services isolated. Use pinned dependencies and named local settings. Include starting, loading fixtures, smoke checking and stopping components safely.

**Acceptance criterion** · Verify one developer can assemble a disposable environment from the runbook.

### Staging environment

Mirror key routing, permissions and asynchronous boundaries using synthetic or approved sanitized data. Record any staging differences that matter, including hostnames, worker counts and unavailable integrations. Avoid drawing production throughput conclusions.

**Acceptance criterion** · Check separation of credentials, data, domains and queues.

### Production topology

Document origin locations, service dependencies, routing and availability plan with named owners. Include public origin, staff route scope, dependency addresses and approved network access summaries. Keep secret values out of the diagram.

**Acceptance criterion** · Walk failure paths through the actual release inventory.

### PROPOSED ARCHITECTURE · Production topology

~~~mermaid
flowchart LR
    n0["Edge"] --> n1["Public web"] --> n2["API"] --> n3["MySQL"]
~~~

Document origin locations, service dependencies, routing and availability plan with named owners.

### Build and artifact custody

Build a revision-linked frontend and backend artifact and archive dependency manifests. Use immutable identifiers with build time, runtime versions and dependency lockfiles. Associate both deployables with a release ID.

**Acceptance criterion** · Verify deployment can be traced to source and reproducible inputs.

### Configuration policy

Define per-environment settings and secret injection. Use explicit defaults for local-only behavior. Publish the contract for required environment keys and safe local examples. Review fail-closed behaviour when a required value is absent.

**Acceptance criterion** · Review configuration keys and redacted values policy before rollout.

### Domains and TLS

Establish approved public and private hostnames, redirect/canonical rules and certificate ownership. Keep host and canonical configuration review in the release checklist. Use an approved inventory of protected staff addresses.

**Acceptance criterion** · Confirm staging route, certificate renewal drills and prod promotion steps.

### Database operations

Own backups, migrations, capacity and replication decisions. Base sizing on measured usage. Capture capacity, backups and who may change schema. Prefer compatible migration rollout with active service monitoring.

**Acceptance criterion** · Run compatible upgrade and scoped restore drills.

### Redis operations

Document cache versus broker responsibilities and acceptable failure behavior. Separate Redis loss effects for caches and scheduled jobs. Verify database records remain authoritative after cache reconstruction.

**Acceptance criterion** · Rehearse empty cache, unavailable broker and reconnection.

### Search operations

Own index rebuild, alias cutover and visibility reconciliation. Rebuild and compare visibility and record revision before traffic switches. Capture the rollback method for a bad index release.

**Acceptance criterion** · Run a non-production rebuild and compare expected records.

### Queue and scheduler operations

Specify one scheduling authority per scope, queue ownership and durable failure handling. Compare queue subscriptions and schedule registration against expected jobs. Monitor backlog age and final failures separately.

**Acceptance criterion** · Rehearse delayed delivery and duplicate suppression.

### Media operations

Define durable original and public derivative storage, access, expiry and cleanup. List protected originals and published derivatives, rights revocation and recovery rules. Confirm all asset URLs still resolve after restore.

**Acceptance criterion** · Recover one approved asset set and verify withdrawal propagation.

### Deployment checklist

Separate preflight, schema compatibility, rollout and post-deploy checks. Preflight should confirm revision pair, approved config, backup health, migration compatibility and named rollback owner.

**Acceptance criterion** · Rehearse a failed rollout and record actual rollback boundary.

### PROPOSED ARCHITECTURE · Deployment checklist

~~~mermaid
flowchart LR
    n0["Build"] --> n1["Verify staging"] --> n2["Migrate safely"] --> n3["Roll out"] --> n4["Verify"] --> n5["Roll back if needed"]
~~~

Separate preflight, schema compatibility, rollout and post-deploy checks.

### Release strategies

Choose reproducible staged promotion, with gradual rollout if observable and safe. Document rollback conditions. Define a release observation window with error and latency halt criteria. Pair public and staff verification outcomes.

**Acceptance criterion** · Compare old and new release behavior during a shared schema period.

### Capacity model

Budget public requests, renders, cache misses, DB calls and worker throughput with known workload assumptions. Estimate peak arrival rate, cache hit rate, worker service rate and DB load with the same units and time window.

**Acceptance criterion** · Capture representative baseline and planned headroom.

### Performance monitoring

Track latency, error rates, queue age and search freshness by user-visible symptom and component. Set an action per alert and document where to find relevant traces. Test alert routing when a dependency is degraded.

**Acceptance criterion** · Confirm actionable alert thresholds against staging signals.

### Availability objectives

Define measured availability, response latency and propagation targets with business owners. Set service objectives separately for public browse, article propagation and research lag. Define exclusion policy and source metrics.

**Acceptance criterion** · Record measurement windows and escalation when budget is exceeded.

### Incident routing

Name first responders, escalation contacts and ownership for dependency failures. Use a clear severity rubric with owner, communication path and user impact. Document staff-side contingency during public incidents.

**Acceptance criterion** · Run a scenario where public and editorial operations degrade differently.

### Recovery objectives

Agree recovery point and recovery time by dataset and workload. Document restore order. Choose separate recovery targets where systems have different data importance. Confirm measurements using restoration evidence.

**Acceptance criterion** · Compare the measured drill with agreed objectives.

### Restore execution

Restore secrets through approved procedures, database and media in isolation, then rebuild derivatives. Record which derivatives are rebuilt and where outstanding publish or research events are reconciled after primary store recovery.

**Acceptance criterion** · Verify public and staff actions after recovery.

### Cost and scaling

Track cost by workload and set review thresholds. Scale the constrained component based on evidence. Compare scaling measures such as caching, query optimization, worker concurrency and resource changes against observed constraints.

**Acceptance criterion** · Use baseline traffic, worker variance and storage growth to assess options.

### Observability correlation

Connect trace IDs from public requests and staff actions to application and worker outcomes. Trace from request or action ID to gateway, process, database-facing operation and worker outcome without sensitive payloads.

**Acceptance criterion** · Trace one synthetic scheduled publish and one degraded public read.

### On-call handover

Document ownership, dashboards, escalation, known issues and access expiry. Provide operational access, key dashboards, route owners and first escalation contacts through approved handoff channels.

**Acceptance criterion** · Complete a handover using a simulated release incident.

### Environment assumptions

Hosting and DNS ownership, worker capacity and production database controls remain to be confirmed. Log unresolved OS, DNS, storage and scheduler assumptions with impact. Avoid committing provider sizing before evidence.

**Acceptance criterion** · Assign evidence owner and deadline for each infrastructure dependency.

### Decision log

OPS-01 hosting, OPS-02 domains, OPS-03 recovery objectives and OPS-04 alert ownership require approval. Use decision records with alternatives, impact, recovery implications and trigger for review. Include accountable approver.

**Acceptance criterion** · Log options, chosen controls and review trigger.

### Operational acceptance

Require reproducible release, synthetic smoke tests, recovery drill and signed operating responsibility. Record clean release, staged failure response, public verification and an isolated recovery rehearsal before promoting scope.

**Acceptance criterion** · Complete operational signoff for the public and editorial cohort.

## Worked example

**Publish incident tabletop** · Delayed propagation after commit

A publisher receives a committed publication action ID, but the web cache still shows the prior revision after the agreed delay. The incident owner checks intended versus rendered revision, queue age, attempts and cache refresh outcome. Keep the publisher informed through the delivery status view.

Recover through the documented replay path, verify the public page and related indexes, and record elapsed time. If the old revision contains a material error, apply the agreed withdrawal or bypass action with the editorial owner.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. Service configuration, local launch scripts and a health endpoint are present. Production placement, costs and successful restore are NOT VERIFIED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Reconcile the source baseline with the approved deployment inventory.

## Sources and related documentation

- [README.md](../README.md)
- [Path_Up/pathup_backend/pathup_backend/settings.py](../Path_Up/pathup_backend/pathup_backend/settings.py)
- [Path_Up/pathup_backend/pathup_backend/celery.py](../Path_Up/pathup_backend/pathup_backend/celery.py)
- [Path_Up/pathup_backend/pathup_backend/wsgi.py](../Path_Up/pathup_backend/pathup_backend/wsgi.py)
- [next_frontend/src/app/layout.js](../next_frontend/src/app/layout.js)
- [run website.bat](../run%20website.bat)

Prior planning reference: [PathUp Master Documentation v1.0/build-11.json](../PathUp%20Master%20Documentation%20v1.0/build-11.json).

[Existing System Technical Audit](02_EXISTING_SYSTEM_AUDIT.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Testing and Quality Assurance](14_QA_TESTING.md) · [Completion checklist](README.md)
