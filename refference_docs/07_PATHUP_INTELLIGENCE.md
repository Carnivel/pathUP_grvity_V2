# PathUp Intelligence Technical Specification

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Research owner

**Purpose and scope** · Define the restricted research workflow from evidence capture to a reviewed Core handoff.

**Current implementation status** · PARTIALLY IMPLEMENTED. CSV and workbook intake plus index maintenance exist. An evidence store, extraction workers and reviewer application are PROPOSED.

## Contents

- [Data intake, normalization and verification](#data-intake-normalization-and-verification)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Data intake, normalization and verification

import_colleges reads CSV through DictReader in an atomic transaction. It looks up or creates college, stream, specialization, degree, course and offering records. Unknown labels can become persistent catalogue values. Existing rows found via get_or_create retain their prior defaults. Re-importing corrected text requires reconciliation.

import_excel_data loads a workbook through pandas.ExcelFile and dispatches colleges and courses sheets separately. Each processing function is atomic. Missing sheets produce diagnostic output. A final success message alone cannot establish that both sheets were applied. Reconcile accepted, skipped and changed keys per sheet.

PROPOSED source precedence depends on the claim. Use a dated official prospectus for fees and intake, the issuing regulator for recognition and the affiliating university for affiliation. Preserve the raw label, unit, applicable year, capture date, page or cell reference and normalized value. Defer publication when authoritative sources disagree on the same scope. Match institutions by durable identifier before name or location. Track aliases separately.

Measure completeness as required fields supplied over fields expected, traceability as approved claims with retrievable evidence over reviewed claims, and staleness as overdue active claims over active claims. Segment by intake and source. Independent research storage, scheduled web crawling and automated PDF extraction are NOT VERIFIED.

### PROPOSED ARCHITECTURE · Synchronization

~~~mermaid
flowchart LR
    n0["Approved field change"] --> n1["Catalogue transaction"] --> n2["Index update"] --> n3["Public verification"]
~~~

Compare the published value and its derivative after completion.

### PROPOSED ARCHITECTURE · Quality measurement

~~~mermaid
flowchart LR
    n0["Active claims"] --> n1["Freshness and completeness checks"] --> n2["Exceptions"] --> n3["Assigned reviewer"]
~~~

Measure the denominator as well as the number of failed checks.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Research charter

Collect educational evidence and propose reviewed changes to Core. Retain candidate data in a restricted workspace. Define accepted source types and fields before operating any collector. Attach evidence rights and access controls to the scope.

**Acceptance criterion** · Approve scope before granting data access or scheduling collection.

### Isolation decision

Compare independent deployment and a restricted module. Evaluate access blast radius, queue pressure, restore and staffing. Measure impact of collection jobs and compare isolation options. Revisit when source volume, compute pressure or data sensitivity changes.

**Acceptance criterion** · Record INT-01 in Volume 03 with practical staging evidence.

### Source registration

Store owner, URL, permitted collection method, coverage, freshness and review date. Store approved contact, scope, expected update frequency and handling policy. Separate approval from discovery.

**Acceptance criterion** · Block collection until the source is approved and scope is known.

### Collection policy

Use approved limits, legal and ownership review, and auditable collection schedules. Record failures and pause reasons. Log timestamp, method and authorized source ID for each collection event. Pause on revoked permission or repeated collection failure.

**Acceptance criterion** · Verify a disabled source triggers no new work.

### Observation record

Capture source ID, collection time, observed text or permitted reference and collection method version. Keep accidental personal material outside normalized output. Capture an approved reference when retaining a full excerpt is unnecessary.

**Acceptance criterion** · Trace normalized candidate facts to retained observation metadata.

### Extraction pipeline

Normalize into typed values with per-field provenance and confidence. Keep observed and inferred fields distinct. Record extractor version, normalization result, uncertainty, missing values and evidence links. Review changes under the new extractor before handoff.

**Acceptance criterion** · Reprocess a fixture under two extractor versions and compare changes.

### PROPOSED ARCHITECTURE · Extraction pipeline

~~~mermaid
flowchart LR
    n0["Approved source"] --> n1["Observation"] --> n2["Candidate facts"] --> n3["Review"]
~~~

Normalize into typed values with per-field provenance and confidence.

### Educational identity matching

Resolve institution matches by stable identifiers and explained candidate evidence. Route ambiguous matches to human review. Use multiple corroborating identifiers where available. A plausible name match alone remains a candidate with reviewer-owned resolution.

**Acceptance criterion** · Check same-name institutions and renamed campuses against synthetic evidence.

### Field normalization

Normalize currency, fee period, degree identifiers, geography and academic year. Preserve original observed units. Keep input amount and output unit. Contradictory year or unit values block automatic normalization of the affected field.

**Acceptance criterion** · Exercise conflicting periods and missing training categories without guessing values.

### Change detection

Compare against an explicit Core base version. Group related changes and distinguish updates, missing evidence and removals. Treat missing evidence as unknown until a reviewer verifies the meaning. Never infer closure or withdrawal from one missing listing.

**Acceptance criterion** · Generate a diff for one fee update and an unconfirmed disappearance.

### Source conflicts

Present contradictory claims with applicability dates and references. Record why the reviewer selected or rejected each value. Evidence records should show source precedence, applicable date and conflict reason. Retain access to older observations under the approved policy.

**Acceptance criterion** · Review two incompatible claims and trace the choice to dated evidence.

### Review workflow

Require reviewer accountability and record decision reasons. Reopen approved items when material evidence changes. Separate reason for reject, evidence request and positive approval. Changed evidence reopens authority for the affected fields.

**Acceptance criterion** · Check reviewer ownership and edited candidate invalidation.

### PROPOSED ARCHITECTURE · Review workflow

~~~mermaid
flowchart LR
    n0["Queued change"] --> n1["Assign reviewer"] --> n2["Approve or reject"] --> n3["Propose handoff"]
~~~

Require reviewer accountability and record decision reasons.

### Evidence retention

Retain sufficient corroboration under source and privacy rules. Support redaction and retention holds by approved roles. Evaluate retention separately for raw captures, parsed values, review history and public citation metadata.

**Acceptance criterion** · Validate expired source handling without overwriting historic decisions.

### AI extraction option

Treat model output as candidate material. Version prompt and provider settings and prohibit automated Core updates. Keep provider request data within approved scope. Make uncertain evidence references explicit so a reviewer can check them independently.

**Acceptance criterion** · Verify fabricated-looking citations stay pending and no write role is granted.

### Core mediation

Submit reviewed field changes through an approved contract. Core revalidates allowed fields, identity and record version. Define the service scope and field whitelist. Require acknowledgments that associate results with the original candidate and review.

**Acceptance criterion** · Attempt duplicate and stale submissions with synthetic changes.

### Handoff audit

Record candidate, approved review, base version, idempotency key and Core acknowledgment. A trace record includes candidate and review IDs, target Core ID, original base version and new version when applied.

**Acceptance criterion** · Trace one applied and one rejected change through both ledgers.

### Conflict recovery

When Core has a newer revision, surface the new facts and require fresh review on a rebased change. Show old observation, previous public value, current public value and proposed replacement in the conflict view.

**Acceptance criterion** · Confirm no automated overwrite and preserve both review histories.

### Batch versioning

Define batch owner, target records and status summary. Rows progress independently within approved failure policy. Partial success should never change outcomes for previously acknowledged rows. Preserve batch progress and failed row actions.

**Acceptance criterion** · Replay a partially applied synthetic batch and reconcile outcomes.

### Queue limits

Use bounded worker concurrency, retries and prioritization by source freshness or risk. Review queue age by source and job class. Document who can pause and resume feeds and what happens to queued work.

**Acceptance criterion** · Measure lag and confirm collection stays within approved source bounds.

### Access control

Separate collector, reviewer, supervisor and connector identities. Restrict approval and handoff scopes. Allow collectors to submit for review and reviewers to resolve within scope. Handoff uses a restricted service identity with explicit approval evidence.

**Acceptance criterion** · Exercise role and mis-scoped record cases with authorized staging identities.

### Research UI

Show evidence panel, current fact, proposed change, difference reason and review history. Provide structured fields and a chronological timeline. Use visible states for waiting, conflicting, rejected and applied.

**Acceptance criterion** · Verify keyboard-only review and require a reason for rejection.

### Data quality measures

Track approved, rejected, conflict, duplicate and stale rates with stable denominators. Examine coverage by source. Track counts alongside rates to avoid overstating improvements in small cohorts. Record data coverage by place and source.

**Acceptance criterion** · Reconstruct metrics from a weekly fixture log and compare trends.

### Incident handling

Pause affected sources and outbound queue, identify impact and reconcile with Core before resuming. A rollback may require compensating Core changes, not only disabling an extractor. Escalate affected public claims to the catalog owner.

**Acceptance criterion** · Rehearse a faulty extractor release and correct only affected changes.

### Deployment and recovery

Restore candidate and review history and resynchronize outstanding handoffs against Core acknowledgments. Rebuild derivative views from evidence and review logs. Reconcile outbound pending actions against Core's recorded acknowledgment list.

**Acceptance criterion** · Drill restore with already-applied and pending messages.

### Rollout phases

Start with manual review of a small source set, then controlled handoff and bounded collection automation. Set an exit gate per phase using approved source types, reviewer availability, conflict handling and measured backlog.

**Acceptance criterion** · Approve the source cohort, field whitelist and reviewer capacity separately.

### Assumptions

Assume approved source rights, staffed review and stable Core identity until verified. Conflicts defer automatic promotion. Record alternatives if collection is barred, reviewers are unavailable or Core identity is unstable. Start with manually sourced examples where approved.

**Acceptance criterion** · Record evidence owner and deadlines for each dependency.

### Decision log

INT-01 topology, INT-02 evidence retention, INT-03 matcher rules and INT-04 AI provider policy need owners and approval. Confirm selected source policy, allowed handoff types and review role separation before expanding.

**Acceptance criterion** · Tie each decision to data and security requirements.

### Intelligence acceptance

Require traceable evidence, reviewer controls, reliable replay, conflict safety and a tested pause mechanism. Final review includes an incident stop, evidence chain demonstration and synthetic conflict passed through both systems.

**Acceptance criterion** · Sign off before authorizing real source collection or Core writes.

### PROPOSED ARCHITECTURE · Research data lifecycle

~~~mermaid
flowchart TD
    Register["Register source and rights"] --> Capture --> Raw["Retained source evidence"]
    Raw --> Extract --> Normalize --> Validate
    Validate --> Conflicts["Conflicting values"] --> Reviewer
    Validate --> Reviewer --> Approved --> Handoff["Versioned Core update"]
    Handoff --> Recheck["Expiry and re-verification"]
~~~

Record a rejection or a reason for superseding a claim. Keep the previous evidence within the agreed retention period.

## Worked example

**Research handoff rehearsal** · Synthetic fee correction

Observation OBS-012 records a dated approved employer-free public education source for the tuition of fictitious offering PRG-001. Candidate C-018 proposes a new tuition amount and annual period against Core revision 12. A reviewer checks applicability and signs decision RV-019. A connector submits the approved candidate with a stable action key.

If Core is already at revision 13, the result is conflict with enough scoped detail for reassessment. A new reviewed action against the updated baseline can proceed. Retrying the original action must recover its recorded outcome.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. CSV and workbook intake plus index maintenance exist. An evidence store, extraction workers and reviewer application are PROPOSED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Approve scope before granting data access or scheduling collection.

## Sources and related documentation

- [Path_Up/pathup_backend/colleges/management/commands/import_colleges.py](../Path_Up/pathup_backend/colleges/management/commands/import_colleges.py)
- [Path_Up/pathup_backend/colleges/management/commands/import_excel_data.py](../Path_Up/pathup_backend/colleges/management/commands/import_excel_data.py)
- [Path_Up/pathup_backend/colleges/signals.py](../Path_Up/pathup_backend/colleges/signals.py)
- [Path_Up/pathup_backend/colleges/tasks.py](../Path_Up/pathup_backend/colleges/tasks.py)

Prior planning reference: [PathUp Master Documentation v1.0/build-07.json](../PathUp%20Master%20Documentation%20v1.0/build-07.json).

[Master System Architecture](03_SYSTEM_ARCHITECTURE.md) · [PathUp CMS Specification](05_PATHUP_CMS.md) · [Database Architecture and Data Management](08_DATABASE_DESIGN.md) · [Completion checklist](README.md)
