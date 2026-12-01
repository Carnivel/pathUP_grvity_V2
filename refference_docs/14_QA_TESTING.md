# Testing and Quality Assurance

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Quality owner

**Purpose and scope** · Specify test coverage, fixtures, release gates and defect management.

**Current implementation status** · PARTIALLY IMPLEMENTED. Backend test classes and scripts exist. Current pass rates, CI coverage and release approval evidence are NOT VERIFIED.

## Contents

- [Source test inventory](#source-test-inventory)
- [Regression cases derived from source](#regression-cases-derived-from-source)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Source test inventory

| Django test class | Declared tests |
| --- | --- |
| SmartRankingLogicTests | test_api_view_increments_redis, test_calculate_trending_scores, test_trending_api_endpoint |
| Phase2PlatformAPITests | test_compare_api_returns_matrix, test_fee_atlas_filtering_and_state_stats, test_cutoff_predictor_bands_and_quota, test_report_correction_creates_record |
| CampusAttendanceAPITests | test_mark_attendance_and_shortage_calculation, test_rejects_foreign_student_in_batch, test_csv_export_and_demo_lead |

The frontend manifest offers lint and build scripts. No frontend test script is declared there. This inventory records assertions present in source. A dated CI run with the frontend and backend revisions is needed to establish a passing baseline.

## Regression cases derived from source

Use an isolated test database, cache, index and broker. College defaults to draft, while an early ranking fixture creates colleges without setting completed and expects public detail success. Verify fixture visibility before interpreting ranking assertions. Separate mocked Redis command tests from an integration check that observes a committed write and a consumed indexing task.

Campus summary counts Late as attended. The denominator is recorded Present, Late and Absent rows for the student. Zero recorded sessions yields 100 percent and no shortage flag. Create one pupil in each state, one with no marks and two institutions with different thresholds. The export uses a fixed shortage label mentioning 75 percent while eligibility uses the institution threshold. Test label and computed result together.

Recommended evidence includes fixture IDs, paired revisions, settings profile, expected and observed outcome and a redacted artifact. Run unit, API, end-to-end, authorization, performance and restore checks independently. A successful frontend build can still render fallback college data when the API is unavailable.

### PROPOSED ARCHITECTURE · Quality evidence

~~~mermaid
flowchart LR
    n0["Synthetic fixture"] --> n1["Isolated test run"] --> n2["Expected and observed result"] --> n3["Release decision"]
~~~

Give failing checks an owner and retain a redacted artifact.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Quality strategy

Validate product behaviour, data visibility and operational recovery across public, editorial and research flows. Trace each high-risk behaviour to an owner and a repeatable scenario. Define a release gate for unresolved failures.

**Acceptance criterion** · Tie each critical scenario to a requirement and accountable reviewer.

### Test tiers

Use unit tests for state rules, contract tests for interfaces and staging journeys for integrated workflows. Keep tests near stable contracts and reserve integrated tests for cross-process behaviour. Document selection criteria for each tier.

**Acceptance criterion** · Review tier coverage and identify behaviours requiring real service dependencies.

### Fixture policy

Use synthetic institution, student, article and source records. Label datasets with scenario IDs. Include article, approved and draft colleges, sparse fees, stale source and restricted campus fixtures. Link verification to the fixture version.

**Acceptance criterion** · Verify fixtures cannot leak into public content or production accounts.

### Environment matrix

Record tested revisions, environment, feature states and service configuration. Capture frontend and backend revision, resource identity, data fixture version, configuration date and relevant feature dependencies.

**Acceptance criterion** · Reproduce evidence using a documented release pair.

### College discovery

Cover listing, filters, pagination, search fallback, draft hiding and detail slug resolution. Case: an approved college becomes withdrawn while indexed. Check SQL, indexed search, profile, compare and sitemap outcomes.

**Acceptance criterion** · Reference approved behaviours and compare browse and indexed results.

### Comparison

Check ordering, incompatible fee cases, missing records and withdrawn colleges. Use three records with complete, missing and incompatible fees. Check visible labels and avoid suggesting incompatible amounts are equal.

**Acceptance criterion** · Confirm all missing states are understandable and preserve accessible labels.

### Course and admissions

Cover local and API ownership where applicable. Verify dated admissions facts and deep links. Compare valid and absent course details across local data and intended API ownership. Trace last checked date for time-sensitive facts.

**Acceptance criterion** · Test a legacy slug, valid programme and absent fee year.

### Fee Atlas and predictor

Cover units, programme context, observation years and limited datasets. Check numeric outputs as well as presentation and declared limitations. Use a known synthetic cohort with established expected counts.

**Acceptance criterion** · Evaluate sample outcomes with a domain reviewer.

### Campus controls

Test staff access and institution scope with benign synthetic data. Verify export review and audit trace. Review each role and institution fixture through existing permissions. Record redacted approval, denial and export behaviour evidence.

**Acceptance criterion** · Collect consented staging evidence for authorized access scenarios.

### Guide migration

Test retained, moved and retired URLs against an approved mapping. Compare article assets and internal links. Check meaningful paragraph structure, source link, image rights and HTTP transition. Review internal links as well as incoming redirects.

**Acceptance criterion** · Record redirects, final URL, canonical and visible copy for legacy fixtures.

### Editorial workflow

Exercise role transitions, revisions, schedule, rollback and propagation. Start from article brief and save a draft. Confirm reviewer authorization, publish exact revision, verify public and rehearse a correction.

**Acceptance criterion** · Trace approved text from CMS to public detail and listing.

### PROPOSED ARCHITECTURE · Editorial workflow

~~~mermaid
flowchart LR
    n0["Brief"] --> n1["Draft"] --> n2["Review"] --> n3["Publish"] --> n4["Verify"] --> n5["Correct"]
~~~

Exercise role transitions, revisions, schedule, rollback and propagation.

### Editorial concurrency

Exercise two draft writes and simultaneous scheduling jobs. Confirm a deterministic result and useful conflicts. Use an expected version for normal writes and an action identifier for repeated scheduled work. Record exact final revisions.

**Acceptance criterion** · Verify no duplicate publication or lost revision.

### Preview access

Cover approval scope, expiration, revision binding and absence from public delivery surfaces. Check a valid scoped preview, expired grant and wrong actor on each intended surface. Confirm staging access ownership.

**Acceptance criterion** · Check authorized and unauthorized staging sessions.

### SEO checks

Inspect rendered status, canonical URLs, sitemap, robots, social metadata and page headings. Compare approved inventory to rendered route status and metadata, including indexability after withdrawal and guide redirection.

**Acceptance criterion** · Check one draft, one published article and one migrated guide.

### Analytics validation

Verify event eligibility, consent, session counting and preview exclusions with test data. Document the event, intended eligibility and expected reporting total. Verify preview traffic and duplicate actions do not inflate results.

**Acceptance criterion** · Reconcile fixture events with expected metrics.

### Research review

Test source approval, normalization, conflicts, review and handoff traceability. Show rejected evidence stays internal, then re-review amended evidence and trace an approved handoff.

**Acceptance criterion** · Exercise rejection, resubmission and validation against an explicit base revision.

### Handoff retries

Test duplicate, delayed and stale submissions and subsequent reconciliation. Simulate a delayed response after successful commit with synthetic data. Replay and compare revision and audit history.

**Acceptance criterion** · Assert persisted final outcomes and no duplicate public changes.

### Data migration

Rehearse expansion, backfill, concurrent reads and rollback across release versions. Seed old schemas and run both application versions during migration. Verify rollback availability before destructive contract cleanup.

**Acceptance criterion** · Compare record counts, representative fields and orphan checks.

### Operational failure scenarios

Simulate bounded staging dependency failure and delayed jobs. Check user messaging and recovery. Use operational fixtures for search loss and worker delay. Ensure students see clearly defined outcomes and owners can recover.

**Acceptance criterion** · Walk cache, search, worker and database recovery with owners.

### Accessibility

Use automated checks plus manual keyboard, zoom and assistive reading paths. Include keyboard focus, zoom, screen reader labels and meaningful table navigation. Record browser and assistive tool versions.

**Acceptance criterion** · Record blocks by severity, route and interaction state.

### Performance

Use representative workload and synthetic fixture distributions. Measure stable percentiles and queue lag. Record p50 and p95 by route and cache condition, plus throughput and queue lag. Keep method and workload available for reruns.

**Acceptance criterion** · Compare current and target evidence under equivalent workload.

### Security acceptance verification

Check authorized role boundaries, restricted metadata, redacted logs and session expiry using fixtures. Use authorized synthetic identities. Review logs, data redaction and roles across public, staff and service surfaces.

**Acceptance criterion** · Record effective controls and approval owner.

### Defect triage

Classify harm, reproducibility, scope and fix owner. Assign release severity consistently. Record title, impact, reproducible conditions, environment and observed result. Require a closure test or accepted exception.

**Acceptance criterion** · Review sample issues and attach evidence to closure.

### Regression suite

Prioritize previously observed issues, product-critical journeys and incident triggers. Prioritize regressions capable of changing public facts, losing user work or exposing restricted information. Track flaky runs to an owner.

**Acceptance criterion** · Run selected checks per change and full gates before promotion.

### Evidence retention

Record requirement, scenario, expected result, observation, revision, date and owner. Store redacted artifacts for releases and authorizations. Link each to the exact candidate release and intended retention.

**Acceptance criterion** · Sample a release record and reproduce one decision.

### Decision log

QA-01 fixtures, QA-02 environments, QA-03 release severity and QA-04 performance targets await approval. Document scope and reopening conditions for performance, severity and environment assumptions. Obtain Product and Engineering agreement.

**Acceptance criterion** · Review tradeoffs and decisions with Product and Engineering.

### Release quality gate

Require priority journey passes, known risk disposition, staging recovery and evidence signoff. Discuss blocking failures, accepted limitations and rollout stop conditions. Record named approvals and result links.

**Acceptance criterion** · Publish a decision with named approvers and unresolved follow-up.

## Worked example

**Traceability worked example** · Editorial withdrawal verification

Requirement PR-11 calls for a correction path. Case QA-ED-08 publishes synthetic revision R-05, confirms its public listing, then withdraws it via an eligible staff actor. Record expected detail status, exclusion from sitemap and related listings, and a propagation limit approved by operations.

Attach the action ID, checked URLs, times, tested release pair and observations. File a release defect if one public surface still shows withdrawn content after the limit.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. Backend test classes and scripts exist. Current pass rates, CI coverage and release approval evidence are NOT VERIFIED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Tie each critical scenario to a requirement and accountable reviewer.

## Sources and related documentation

- [Path_Up/pathup_backend/colleges/tests.py](../Path_Up/pathup_backend/colleges/tests.py)
- [Path_Up/pathup_backend/test_health.py](../Path_Up/pathup_backend/test_health.py)
- [Path_Up/pathup_backend/test_phase4.py](../Path_Up/pathup_backend/test_phase4.py)
- [next_frontend/package.json](../next_frontend/package.json)

Prior planning reference: [PathUp Master Documentation v1.0/build-13.json](../PathUp%20Master%20Documentation%20v1.0/build-13.json).

[Existing System Technical Audit](02_EXISTING_SYSTEM_AUDIT.md) · [PathUp Core Technical Specification](04_PATHUP_CORE.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Infrastructure Deployment and Scalability](10_INFRASTRUCTURE_DEPLOYMENT.md) · [Development Roadmap and Implementation](12_DEVELOPMENT_ROADMAP.md) · [Completion checklist](README.md)
