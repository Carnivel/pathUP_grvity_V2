# Development Roadmap and Implementation

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Delivery owner

**Purpose and scope** · Sequence requirements approval, delivery phases, evidence gates and ownership.

**Current implementation status** · PROPOSED. The phases sequence delivery against current gaps. Owners, capacity, budgets and dates require founder input.

## Contents

- [Technical debt register](#technical-debt-register)
- [Programme milestones and acceptance gates](#programme-milestones-and-acceptance-gates)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Technical debt register

| Priority | Defect or uncertainty | Responsible discipline | Closure evidence |
|---|---|---|---|
| Critical | Campus queries lack a demonstrated tenant membership boundary | Backend and security | Authenticated, anonymous and wrong-tenant synthetic checks pass for overview, mutation and export |
| High | Source roots and launch scripts disagree | Platform | A clean environment starts the agreed frontend/backend pair |
| High | An index error resembles a valid empty search | Backend and web | An outage produces distinguishable, observable behavior |
| High | Network failure may render sample college records | Frontend | An unavailable backend cannot be mistaken for a verified profile |
| Medium | Guide metadata names competing hosts and sitemap coverage is unclear | Editorial and frontend | Rendered canonical, Open Graph URL and sitemap agree for every eligible guide |
| Medium | Attendance CSV shortage text can disagree with a custom threshold | Campus | Export text and calculated eligibility agree for two different thresholds |

Priorities reflect impact and dependencies. The founder still needs to choose the first institutional pilot and editorial launch scope.

## Programme milestones and acceptance gates

| Phase | Priority and dependencies | Deliverable and measurable exit |
|---|---|---|
| Core stabilization | Critical. Pair the two checkout revisions and establish database fixtures. | Published fixtures resolve by slug, draft fixtures disappear from all public surfaces, empty and unavailable states are distinguishable. |
| CMS | High. Requires stable public identifiers and owner-approved editorial roles. | Author, reviewer and publisher complete one revision, rejection, publication and rollback with traceable events. |
| Insights | High. Requires a public revision contract and canonical URL decision. | A guide has dated sources, working profile links, consistent canonical metadata and a sitemap entry. |
| Intelligence | Medium. Requires source permissions and catalogue matching rules. | Resubmitting an approved import creates no duplicate offering. Conflicts remain pending review. |
| Institutional MVP | Critical access work before pilot. Depends on tenant membership and isolated fixtures. | Onboard two synthetic institutions. Verify roster, attendance history, scoped reports and corrected totals. One approved payment yields one receipt even after retry. |
| Integration | Medium. Requires stable public contracts. | Approved data reaches Core and linked articles within an agreed freshness budget. Restricted Campus data stays private. |
| Expansion | Low until partner and capacity evidence exists. | Validate one geography or partner pilot against disclosed selection and referral criteria. |

Campus attendance and demo leads already have source implementations. Budget for isolation and reliability before adding fee structures, staff permissions and receipts. No delivery dates or committed capacity have been established.

### PROPOSED ARCHITECTURE · Dependency graph

~~~mermaid
flowchart LR
    n0["Stable catalogue"] --> n1["Editorial workflow"] --> n2["Published guides"] --> n3["Reviewed enrichment"]
~~~

Institution membership and recovery testing are additional pilot gates.

### PROPOSED ARCHITECTURE · Release and testing

~~~mermaid
flowchart LR
    n0["Change review"] --> n1["Unit and API tests"] --> n2["Staging journey"] --> n3["Release"] --> n4["Smoke and rollback check"]
~~~

Attach observed evidence to a paired revision before promoting it.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Roadmap mandate

Move from evidence and approval to small releases with observable outcomes. Treat the 14 volumes as a review baseline. Estimate from approved requirements, dependencies and team capacity. Keep each deliverable small enough for reliable review and rollback.

**Acceptance criterion** · Approve release sequencing and accountability before engineering starts.

### Current baseline

Volume 02 records a source baseline with paired revision and runtime gaps. Treat those gaps as roadmap dependencies. Record the intended build pair and production confidence separately. Prioritize evidence needed for release scope and design decisions.

**Acceptance criterion** · Assign each gap an evidence owner and deadline.

### Approval map

Product approves requirements, engineering approves interfaces, security approves exposure and operations approves recovery. Use a scope-specific approval register. Proposed or deferred items remain outside implementation until explicitly approved.

**Acceptance criterion** · Capture decision dates, versions and scoped exceptions.

### PROPOSED ARCHITECTURE · Approval map

~~~mermaid
flowchart LR
    n0["Audit and product"] --> n1["Detailed specifications"] --> n2["Review and approval"] --> n3["Implementation"]
~~~

Product approves requirements, engineering approves interfaces, security approves exposure and operations approves recovery.

### Dependency map

Core references, editorial review and URL decisions must be ready for public Insights. Intelligence may land later through a versioned interface. Work on Core read contracts and editorial foundations in dependency order. Keep Intelligence an independent later integration where feasible.

**Acceptance criterion** · Check dependencies and define independent workstreams after approval.

### Phase zero evidence

Reconcile checkouts, capture route and deployment evidence and verify Campus access controls. Require data ownership and source evidence for any dependent product decision. Allow approved design work to proceed where an evidence gap has no impact.

**Acceptance criterion** · Exit with deployment baseline and explicit unresolved risk owners.

### Product scope freeze

Approve launch cohort, regions, staffing and success measures. Maintain a change log for product decisions. Approve measurable launch intent and a limited content cohort. Keep proposed domains, staffing, provider choices and region expansion in the decision log.

**Acceptance criterion** · Exit with approved scope, deferred items and evidence review date.

### Architecture selection

Compare deployment options and decide product boundaries, ownership and rollback risks. Compare one and two backend models with team capacity. Approve recovery boundary, operator ownership and data writes before integration work.

**Acceptance criterion** · Exit with accepted ADRs and accountable service owners.

### Core readiness

Stabilize stable IDs, public visibility, search parity and correction workflow for editorial reuse. Produce stable catalog identity and scoped facts. Verify visibility and include downstream article references in change impact.

**Acceptance criterion** · Exit with passing fixtures and versioned interface evidence.

### CMS platform proof

Compare Wagtail and custom implementation after approval using the same editorial review and preview scenario. Evaluate workflow, preview, revision, security, migration and maintainability. Ask the same staff roles to complete both options once authorized.

**Acceptance criterion** · Exit with option decision and maintenance plan.

### Editorial MVP

Build the approved editor, evidence capture, permissions, preview, publication and rollback workflow. Focus on sourced manual editorial work. Preserve proof that approvals bind revisions and publishing can be withdrawn.

**Acceptance criterion** · Exit with an executed publish and correction rehearsal.

### Insights public MVP

Deliver the approved hub and article pages with useful onward actions and source context. Use a public reader pilot with a limited number of approved guides. Compare reading and onward discovery journeys on representative phones.

**Acceptance criterion** · Exit with approved public journeys and article cohort.

### Guide migration release

Approve retain, redirect and retirement per old slug and rehearse compatibility. Map every slug to retention, redirect or retirement. Review traffic and links before routing decisions, then record staging outcomes.

**Acceptance criterion** · Exit with validated mapping and public rendering evidence.

### SEO and measurement rollout

Verify indexing eligibility, metadata, crawler inventory and approved event reporting. Instrument approved events, check canonical outputs and compare sitemap entries. Freeze metric definitions before assessing results.

**Acceptance criterion** · Exit with baseline dashboard and named weekly reviewer.

### Content operations

Assign authors, reviewers and correction ownership. Prepare a small staged cohort of sourced articles. Give each article an owner, sources, verification date, correction channel and future review date. Size cohort to available reviewers.

**Acceptance criterion** · Exit with signed readiness and defined update cadence.

### Intelligence prototype

Validate sources, evidence model and review workflow with synthetic examples before any real collection. Start with synthetic sources and identified data fields. Require ethical and approval review before enabling real work.

**Acceptance criterion** · Exit with source approval procedure and review capacity evidence.

### Controlled Core integration

Release handoff limited to approved fields and reviewed batches, with reconciliation and pause controls. Validate apply, duplicate, reject and conflict behaviours inside a limited field scope. Confirm operators can pause handoff.

**Acceptance criterion** · Exit with duplicate and conflict tests plus rollback drill.

### Campus workstream

Scope attendance and lead handling independently, based on verified data boundary and access policies. Track Campus as a separate milestone with a boundary owner. Avoid making editorial launch dependent on institution operations.

**Acceptance criterion** · Exit only after privacy and institution-scoping approval.

### Security and privacy gates

Schedule access, telemetry, source and retention reviews before exposure decisions. Use the security volume to identify access and review prerequisites. Record which routes are held when evidence is pending.

**Acceptance criterion** · Require documented signoff or defer affected feature scope.

### Infrastructure readiness

Pair deployable artifacts, test migration, rehearse rollback and record recovery objectives. Run clean build pairing and staging promotion. Verify backups, restoration, rollback and readiness checkpoints.

**Acceptance criterion** · Require dated owner signoff and operational coverage.

### Quality gate

Tie acceptance criteria to release evidence for public, editorial and integration flows. Require public browse and article scenarios, staff preview and publication scenarios, and approved security outcomes for each launch.

**Acceptance criterion** · Review critical defects, accepted exceptions and recovery record.

### Rollout sequencing

Prefer a small approved cohort first and expand after stability evidence. Define freeze and stop criteria. Set observation date and criteria for expanding, holding or stopping. Compare expected and observed user and system effects.

**Acceptance criterion** · Exercise the stop decision using synthetic incident evidence.

### Release day responsibilities

Assign release commander, editorial verification owner and communication authority. Document handoffs. Name the person authorized to stop or roll back the release. Assign independent editorial reviewer after promotion.

**Acceptance criterion** · Use a single decision record for progress, stop or rollback.

### Post release review

Review measured usage, editorial throughput, corrections and performance after a pre-agreed observation period. Record correction volume, discovery action measures and operations symptoms with baseline and cohort context.

**Acceptance criterion** · Record actions with owner, follow-up date and requirement link.

### Estimation approach

Estimate after evidence and staffing are known. Use task ranges with assumptions, dependency and uncertainty. Estimate work in ranges and document which unknown changes the range most. Review capacity and dates after decisions.

**Acceptance criterion** · Summarize critical path and available capacity before committing dates.

### Risk and assumption register

Track pairing evidence, staffing, URL migration, Campus scoping, source rights and recovery gaps. Put high-impact unresolved issues in the release register. Record the next step, accountable role and evidence due date.

**Acceptance criterion** · Give each item owner, impact, evidence due date and fallback.

### Decision log

RM-01 launch cohort, RM-02 release order, RM-03 staffing and RM-04 expansion criteria await approval. Each new decision should identify affected volumes and milestones. Reopen decisions when an assumption or approved scope changes.

**Acceptance criterion** · Record signed scope and how future changes are reviewed.

### Implementation authorization

Use the approved suite, decision log, baseline and readiness evidence to authorize scoped delivery. A completed gate links approved specifications, owner signatures, open risk dispositions and the precise release or workstream authorized.

**Acceptance criterion** · Record approval with a specific version, accountable owner and release boundary.

### PROPOSED ARCHITECTURE · Product roadmap

~~~mermaid
flowchart TD
    Core["Stabilize Core"] --> CMS --> Insights --> Intelligence
    Access["Institution membership and isolation"] --> MVP["Institutional MVP"]
    Intelligence --> Integration
    MVP --> Integration --> Expansion
~~~

Editorial development depends on stable public references. The institutional pilot has an independent privacy and authorization prerequisite.

## Worked example

**Release decision worked example** · Illustrative editorial pilot

The product owner approves a small cohort and editorial lead assigns each guide an author and reviewer. Architecture and security owners approve Core reference and preview scopes. QA verifies one full publish and correction, and platform verifies rollback and cache propagation. Unknown production evidence stays assigned and can hold the affected surface.

At a scheduled review, assess results against the approved criteria and record expand, hold or rollback. Any expansion gets a named owner, evidence basis and future review date.

## Known limitations and recommendations

PROPOSED. The phases sequence delivery against current gaps. Owners, capacity, budgets and dates require founder input. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Approve release sequencing and accountability before engineering starts.

## Sources and related documentation

- [Path_Up/pathup_backend/colleges/tests.py](../Path_Up/pathup_backend/colleges/tests.py)
- [Path_Up/pathup_backend/campus/views.py](../Path_Up/pathup_backend/campus/views.py)
- [next_frontend/src/lib/data/guides.js](../next_frontend/src/lib/data/guides.js)

Prior planning reference: [PathUp Master Documentation v1.0/build-14.json](../PathUp%20Master%20Documentation%20v1.0/build-14.json).

[Product Overview and Business Requirements](01_PRODUCT_OVERVIEW.md) · [Existing System Technical Audit](02_EXISTING_SYSTEM_AUDIT.md) · [Master System Architecture](03_SYSTEM_ARCHITECTURE.md) · [PathUp Core Technical Specification](04_PATHUP_CORE.md) · [PathUp CMS Specification](05_PATHUP_CMS.md) · [PathUp Insights and SEO Strategy](06_PATHUP_INSIGHTS.md) · [PathUp Intelligence Technical Specification](07_PATHUP_INTELLIGENCE.md) · [Database Architecture and Data Management](08_DATABASE_DESIGN.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Infrastructure Deployment and Scalability](10_INFRASTRUCTURE_DEPLOYMENT.md) · [User Experience and Design System](11_UI_UX_DESIGN_SYSTEM.md) · [API Architecture and System Integration](13_API_ARCHITECTURE.md) · [Testing and Quality Assurance](14_QA_TESTING.md) · [Completion checklist](README.md)
