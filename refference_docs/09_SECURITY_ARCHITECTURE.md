# Cybersecurity and Access Control

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Security owner

**Purpose and scope** · Define defensive controls, privacy boundaries and review evidence for a release.

**Current implementation status** · PARTIALLY IMPLEMENTED. Django admin authentication, middleware and throttles exist in source. Tenant membership enforcement and runtime exposure need verification.

## Contents

- [Defensive controls and release priorities](#defensive-controls-and-release-priorities)
- [Institutional access and accountability](#institutional-access-and-accountability)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Defensive controls and release priorities

| Priority | Boundary | Control and evidence to retain |
|---|---|---|
| Critical | Campus roster, attendance and CSV export | Derive tenant and assignment from authenticated membership. Use scoped ORM lookups and verify isolation with two synthetic institutions. |
| High | Secrets and session settings | Inventory settings and deployment-provided secrets privately. Rotate exposed material, configure secure session cookies and verify staff sign-out and revocation. |
| High | Forms and rich text | Enforce serializer validation and allowlisted rich text. Use parameterized ORM queries and context-aware escaping. Verify CSRF on session-authenticated writes and narrow CORS to required origins. |
| High | Imports, remote media and uploads | Validate type, size and image decoding. Restrict server-side remote fetch destinations and redirects. Keep source files in restricted storage. |
| Medium | API errors, requests and telemetry | Return stable client errors, log correlation IDs, redact request bodies and establish retention. Throttles control volume and still require object authorization. |

For an incident involving student records, contain the affected access path, preserve restricted audit evidence, identify tenants and records in scope, and engage the accountable privacy owner. Reinstate service after access checks and recovery verification.

## Institutional access and accountability

CampusOverviewAPIView enumerates institutions and resolves an optional batch independently of the selected institution. MarkAttendanceAPIView checks students against the chosen batch and uses transactional upserts. AttendanceExportCSVAPIView retrieves a batch directly. These views declare throttles. The inspected DRF configuration provides no membership-based default permission. Gateway controls and public exposure are NOT VERIFIED. Treat membership enforcement as a prerequisite for real student data.

| Proposed role | Allowed scope | Required constraint |
|---|---|---|
| Platform administrator | Infrastructure and access recovery | Time-limited, audited access to tenant records |
| Content administrator or publisher | Editorial assignment and publication | Approved revision and recorded publisher |
| Editor or reviewer | Assigned drafts or factual review | Separate approval permission |
| Institution owner or administrator | Institution settings and membership | Explicit active membership |
| Teacher | Assigned classes and attendance | Server-side batch assignment |
| Staff | Assigned roster operations | Least-privilege field access |
| Finance | Tenant fees, payments and receipts | Idempotency, reconciliation and audit trail |
| Student | Own permitted records | Authenticated identity and record ownership |

PROPOSED audit events carry actor, tenant, action, record, time and reason for attendance corrections, fee adjustments, imports, role changes and publication. Restrict export logs and exclude raw student records from telemetry. Sentry configuration enables default PII when active. Verify redaction and retention using synthetic events.

### PROPOSED ARCHITECTURE · Authentication and authorization

~~~mermaid
flowchart LR
    n0["User session"] --> n1["Membership check"] --> n2["Role check"] --> n3["Scoped object"] --> n4["Audit event"]
~~~

Resolve tenant scope before reading or mutating institutional records.

### PROPOSED ARCHITECTURE · Audit storage

~~~mermaid
flowchart LR
    n0["Sensitive action"] --> n1["Redacted event"] --> n2["Restricted log"] --> n3["Incident review"]
~~~

Record exports, permissions and financial changes with an accountable actor.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Security scope

Cover public discovery, staff editorial and research systems, Campus and operational environments. Track proposed controls separately from audit observations. Identify owners for public web, CMS, research, Campus, and operational identities. Record assets, likely adverse outcomes and control evidence.

**Acceptance criterion** · Agree asset owner, critical data and primary trust boundaries.

### Data classification

Classify public catalog and published content separately from staff drafts, research evidence and Campus records. Classify article drafts, reviewer notes, student attendance, leads, credentials and system metadata separately. Assign approved reader and retention rules.

**Acceptance criterion** · Review representative examples and map storage and deletion rules.

### Threat review

Model consequences of lost identity, inadvertent publication, cross-institution access and corrupt updates. Assign control owners. Use plausible consequences such as release of an inaccurate deadline or visibility outside an institution. Convert each concern into a reviewable control requirement.

**Acceptance criterion** · Review design assumptions and prioritize scenarios by exposure and impact.

### Role design

Separate staff author, reviewer, publisher and administrator, plus restricted service roles. Review all role intersections, including publisher versus approver and operations versus editorial administrator. Specify who grants time-limited exceptions.

**Acceptance criterion** · Approve a least-privilege role matrix with review cadence.

### Identity governance

Provision individual accounts with approved recovery and periodic access recertification. Access requests should capture purpose, institution scope, approval and expiry. Review which sessions must be revoked after role change.

**Acceptance criterion** · Exercise onboarding, role change and offboarding with a synthetic account.

### Staff authentication

Require a centrally approved sign-in and second-factor policy for privileged workflows. Assess identity provider options and recovery controls. Specify how administrators restore access without collapsing separation of duties.

**Acceptance criterion** · Verify privilege changes revoke obsolete access through approved checks.

### Service identity

Assign distinct non-human identities with scoped access, expiry and rotation ownership. Track identity owner and grant purpose by environment. Exercise rotation while dependent queues and jobs are running in staging.

**Acceptance criterion** · Exercise rotation in staging and confirm old credentials are retired on schedule.

### Tenant isolation

Apply institution scope to reads, writes and exports for Campus where enabled. Check permissions against authenticated role and target institution. Review edge configuration and application enforcement together.

**Acceptance criterion** · Use distinct synthetic institutions to verify effective authorization.

### Preview isolation

Use revision-linked scoped grants and private cache control. Keep previews out of public indexing. Preview claims bind audience, draft revision and expiry. Confirm public links, cache keys and sitemap generation cannot reveal draft material.

**Acceptance criterion** · Check permission denial, expiry and grant revocation through authorized tests.

### Publishing safeguards

Bind approval to a specific revision and require a recorded reason for emergency actions. Prevent approval of a different body after a review decision. Verify routing, audit trail and public state after urgent withdrawal.

**Acceptance criterion** · Inspect activity logs after a synthetic emergency rollback.

### PROPOSED ARCHITECTURE · Publishing safeguards

~~~mermaid
flowchart LR
    n0["Author"] --> n1["Independent review"] --> n2["Publisher"] --> n3["Audit trail"]
~~~

Bind approval to a specific revision and require a recorded reason for emergency actions.

### Input safety

Validate sizes and allowed shapes at application boundaries. Sanitize editable rich text consistently before public rendering. Use validation at upload, authoring and public delivery boundaries. Reject unsafe content without leaking diagnostics into rendered pages.

**Acceptance criterion** · Use benign invalid fixture blocks to verify validation and accessible errors.

### Media safeguards

Restrict accepted formats, verify ownership and access, and process private assets separately from public derivatives. Keep processing outputs private until clearance. Record provenance and access for original and derivative assets separately.

**Acceptance criterion** · Review upload state, visibility change and removal with synthetic media.

### Secret management

Keep secret values in approved stores. Scope environment access and rotate exposed materials through owner procedures. Set secret expiry, privileged access review and rotation ownership. Use synthetic credentials in test artifacts.

**Acceptance criterion** · Review deployment inventory and rotation record without copying credentials.

### Transport and session controls

Require protected connections and clear session expiry, cookie and origin policy for staff surfaces. Review HTTPS, allowed origins, session duration and cookie attributes per surface. Verify production-like settings with accountable deployment access.

**Acceptance criterion** · Verify stated controls from approved staging configuration and response evidence.

### Audit logging

Log sensitive actions with record ID, role and outcome. Restrict log access and protect sensitive values from capture. Log approved event metadata and reason for privileged actions. Record how review access, integrity and retention are controlled.

**Acceptance criterion** · Trace approvals, exports, withdrawals and role changes.

### Monitoring privacy

Review captured telemetry fields, sampling rules, access and retention. Confirm intended production configuration. Do not assume monitoring settings match development source. Review redacted production-like examples with the settings owner.

**Acceptance criterion** · Inspect redacted test events for unnecessary personal data.

### Dependency assurance

Inventory declared and deployed dependency versions and define owner and response process for advisories. Record dependency name, locked version, build revision and review status. Track remediation priorities by exposure and upgrade compatibility.

**Acceptance criterion** · Produce a sanctioned inventory and track remediation or dated acceptance.

### Access review cadence

Review high-risk roles and service accounts before release and at a defined interval. A role attestation should name tenant or project scope, explicit expiry if temporary and approving owner. Revoke accounts that lack justified access.

**Acceptance criterion** · Verify reviewer, evidence date and documented outcomes.

### Backup access

Protect stored backups and restrict restore authorization. Apply the same sensitivity boundary to copies. Apply recovery environment isolation and least privilege. Document who may approve restore of sensitive datasets.

**Acceptance criterion** · Check access and integrity on an isolated restore exercise.

### Privacy rights and retention

Define deletion and retention by dataset, subject to accountable policy and applicable review. Use an approved data retention chart with dataset owner and deletion evidence. Route policy and jurisdiction questions to the accountable reviewer.

**Acceptance criterion** · Exercise request handling on synthetic subjects and record exceptions.

### Incident workflow

Assign response owner, evidence handling, response thresholds and communication roles. Document who can pause deployments, revoke access and disable scheduled publishing after a confirmed event. Record how to re-enable safely.

**Acceptance criterion** · Run an access or unwanted publication tabletop drill.

### PROPOSED ARCHITECTURE · Incident workflow

~~~mermaid
flowchart LR
    n0["Detect"] --> n1["Triage"] --> n2["Contain"] --> n3["Recover"] --> n4["Review"]
~~~

Assign response owner, evidence handling, response thresholds and communication roles.

### Content correction incident

Identify affected public pages, withdraw or correct material and verify cross-cache restoration. Capture impact by route and revision, verify retirement from cached copies and document correction outcome with editorial owner.

**Acceptance criterion** · Demonstrate coordinated editorial and platform recovery.

### Security release gate

Require scope review, permission evidence, sensitive data review and approval of residual risk. Review prioritized evidence by environment, source revision and date. Record unresolved issues with affected release scope.

**Acceptance criterion** · Link release signoff to an immutable revision and dated artifacts.

### Exception handling

Record rationale, compensating control, expiry and authorized owner for each deferral. An exception should specify remaining exposure, accountable decision maker, scope and expiry. Check compensating controls at each release.

**Acceptance criterion** · Reassess an expired synthetic exception and document disposition.

### Evidence gaps

Campus edge and role policy, production telemetry and deployment secret handling require authorization and evidence. Resolve Campus production exposure and effective permissions using deployment approval and scoped synthetic checks. Verify telemetry fields separately.

**Acceptance criterion** · Assign action owners and deadlines and review status at release gate.

### Decision log

SEC-01 identity, SEC-02 role matrix, SEC-03 telemetry, SEC-04 retention and SEC-05 incident authority remain open. Record decision alternatives for identity, monitoring fields and retention. Set a date to confirm operation after initial rollout.

**Acceptance criterion** · Close with accountable security and product approvals.

### Security acceptance

Require tested scope boundaries, data classification, recovery drills and accepted risk record. Signoff requires reviewed authorized permissions, scoped audit evidence, release owner and disposition of open high-impact gaps.

**Acceptance criterion** · Complete before exposing staff or Campus workflows.

## Worked example

**Authorization evidence example** · Synthetic institution scope

Create synthetic institution A and institution B. Use roles approved for the staging run. A scoped A staff actor can read permitted records for A and receives denial for B. An export role is evaluated independently from list access. An ordinary article author cannot read restricted attendance or export records.

Capture environment and role mapping, expected and observed decisions, and redacted audit events. Escalate discrepancies to the security owner and hold the affected release surface until disposition.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. Django admin authentication, middleware and throttles exist in source. Tenant membership enforcement and runtime exposure need verification. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Agree asset owner, critical data and primary trust boundaries.

## Sources and related documentation

- [Path_Up/pathup_backend/campus/views.py](../Path_Up/pathup_backend/campus/views.py)
- [Path_Up/pathup_backend/campus/serializers.py](../Path_Up/pathup_backend/campus/serializers.py)
- [Path_Up/pathup_backend/pathup_backend/settings.py](../Path_Up/pathup_backend/pathup_backend/settings.py)
- [Path_Up/pathup_backend/pathup_backend/urls.py](../Path_Up/pathup_backend/pathup_backend/urls.py)

Prior planning reference: [PathUp Master Documentation v1.0/build-10.json](../PathUp%20Master%20Documentation%20v1.0/build-10.json).

[Master System Architecture](03_SYSTEM_ARCHITECTURE.md) · [Database Architecture and Data Management](08_DATABASE_DESIGN.md) · [Infrastructure Deployment and Scalability](10_INFRASTRUCTURE_DEPLOYMENT.md) · [Completion checklist](README.md)
