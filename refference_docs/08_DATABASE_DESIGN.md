# Database Architecture and Data Management

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Data owner

**Purpose and scope** · Define data ownership, identity, lineage, migrations and recovery.

**Current implementation status** · IMPLEMENTED in source for catalogue and Campus model declarations. Applied production schema is NOT VERIFIED. Editorial, research and finance extensions are PROPOSED.

## Contents

- [Colleges model dictionary](#colleges-model-dictionary)
- [Campus model dictionary](#campus-model-dictionary)
- [Proposed institutional extensions](#proposed-institutional-extensions)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Colleges model dictionary

Explicit fields and model constraints come from Django declarations. Django may also create implicit primary keys, junction tables and supporting indexes. Verify applied migrations before using this as a physical schema.

| Model | Declared scalar fields | Relations and deletion behavior | Composite constraints and explicit indexes |
| --- | --- | --- | --- |
| University | name (Char), location (Char), established_year (Integer) | — | — |
| Facility | name (Char, unique) | — | — |
| Accreditation | body_name (Char), grade (Char) | — | — |
| EntranceExam | name (Char, unique), description (Text), slug (Slug, unique) | — | — |
| Stream | name (Char, unique), slug (Slug, unique) | — | — |
| Specialization | name (Char), slug (Slug, unique) | stream → Stream (ForeignKey, CASCADE) | — |
| Degree | name (Char, unique), slug (Slug, unique) | — | — |
| Course | duration_years (Decimal), slug (Slug, unique) | degree → Degree (ForeignKey, CASCADE); specialization → Specialization (ForeignKey, CASCADE) | unique_together = ('degree', 'specialization') |
| College | name (Char), aicte_id (Char, unique), city (Char), district (Char), state (Char), country (Char), established_year (Integer), ownership_type (Char), website_url (URL), email (Email), phone_number (Char), rating (Decimal), slug (Slug, unique), logo (Image), status (Char) | university → University (ForeignKey, SET_NULL); accreditations → Accreditation (ManyToManyField); facilities → Facility (ManyToManyField) | indexes = [models.Index(fields=['name']), models.Index(fields=['state']), models.Index(fields=['status'])] |
| CollegeImage | image (Image), caption (Char), is_primary (Boolean) | college → College (ForeignKey, CASCADE) | — |
| CollegeVideo | video_url (URL), title (Char) | college → College (ForeignKey, CASCADE) | — |
| CollegeCourse | aicte_id (Char), seat_intake (Integer), entrance_exam_requirements (Text), cutoff_rank (Char), course_duration (Decimal), tuition_fee (Decimal), hostel_fee (Decimal), placement_rate (Decimal), average_salary (Decimal), highest_salary (Decimal) | college → College (ForeignKey, CASCADE); course → Course (ForeignKey, CASCADE); entrance_exam → EntranceExam (ForeignKey, SET_NULL) | unique_together = ('college', 'course'); indexes = [models.Index(fields=['tuition_fee'])] |
| Skill | skill_name (Char), description (Text), created_at (DateTime), updated_at (DateTime) | — | — |
| Career | career_name (Char), slug (Slug, unique), description (Text), industry_sector (Char), average_salary_range (Char), demand_growth_rate (Char), future_outlook (Text), created_at (DateTime), updated_at (DateTime) | courses → 'Course' (ManyToManyField); skills → 'Skill' (ManyToManyField) | — |
| Job | job_title (Char), average_salary_range (Char), industry_demand_level (Char), created_at (DateTime), updated_at (DateTime) | associated_career → Career (ForeignKey, CASCADE) | — |
| Placement | average_salary (Decimal), highest_salary (Decimal), placement_percentage (Decimal), major_recruiters (Text), created_at (DateTime), updated_at (DateTime) | college_course → CollegeCourse (ForeignKey, CASCADE) | — |
| StudentReview | rating_score (Decimal), rating_faculty (Decimal), rating_placement (Decimal), rating_infrastructure (Decimal), rating_campus_life (Decimal), review_text (Text), reviewer_role (Char), year_of_study_or_graduation (Integer), created_at (DateTime), updated_at (DateTime) | college_reference → College (ForeignKey, CASCADE); course_reference → Course (ForeignKey, SET_NULL) | — |
| ExamCutoff | year (PositiveInteger), round_name (Char), category (Char), gender (Char), quota (Char), opening_rank (PositiveInteger), closing_rank (PositiveInteger) | college_course → CollegeCourse (ForeignKey, CASCADE); entrance_exam → EntranceExam (ForeignKey, CASCADE) | indexes = [models.Index(fields=['entrance_exam', 'category', 'gender', 'closing_rank']), models.Index(fields=['college_course', 'year'])] |
| CollegeCorrectionReport | field_name (Char), current_value (Char), suggested_value (Char), source_url (URL), notes (Text), reporter_email (Email), status (Char), created_at (DateTime) | college → College (ForeignKey, CASCADE) | — |

## Campus model dictionary

Explicit fields and model constraints come from Django declarations. Django may also create implicit primary keys, junction tables and supporting indexes. Verify applied migrations before using this as a physical schema.

| Model | Declared scalar fields | Relations and deletion behavior | Composite constraints and explicit indexes |
| --- | --- | --- | --- |
| Institution | name (Char), slug (Slug, unique), code (Char, unique), city (Char), state (Char), institution_type (Char), min_attendance_pct (Decimal), created_at (DateTime) | — | — |
| AcademicBatch | name (Char), department (Char), academic_year (Char) | institution → Institution (ForeignKey, CASCADE) | unique_together = ('institution', 'name', 'academic_year') |
| CampusStudent | roll_number (Char), full_name (Char), email (Email), phone (Char), is_active (Boolean) | batch → AcademicBatch (ForeignKey, CASCADE) | unique_together = ('batch', 'roll_number') |
| AttendanceSession | date (Date), subject_name (Char), period_label (Char), marked_by (Char), created_at (DateTime) | batch → AcademicBatch (ForeignKey, CASCADE) | unique_together = ('batch', 'date', 'subject_name', 'period_label') |
| AttendanceRecord | status (Char), remarks (Char) | session → AttendanceSession (ForeignKey, CASCADE); student → CampusStudent (ForeignKey, CASCADE) | unique_together = ('session', 'student') |
| InstitutionDemoLead | institution_name (Char), contact_name (Char), email (Email), phone (Char), institution_type (Char), student_count (Char), notes (Text), created_at (DateTime) | — | — |

### Educational catalogue

~~~mermaid
erDiagram
    UNIVERSITY |o--o{ COLLEGE : affiliates
    COLLEGE ||--o{ COLLEGECOURSE : offers
    COURSE ||--o{ COLLEGECOURSE : defines
    COLLEGECOURSE ||--o{ EXAMCUTOFF : records
~~~

CollegeCourse holds the institution-specific offering. University affiliation is optional.

### Campus attendance

~~~mermaid
erDiagram
    INSTITUTION ||--o{ ACADEMICBATCH : owns
    ACADEMICBATCH ||--o{ CAMPUSSTUDENT : enrolls
    ACADEMICBATCH ||--o{ ATTENDANCESESSION : schedules
    CAMPUSSTUDENT ||--o{ ATTENDANCERECORD : receives
    ATTENDANCESESSION ||--o{ ATTENDANCERECORD : contains
~~~

A session is unique by batch, date, subject and period. A mark is unique by student and session.

### PROPOSED ARCHITECTURE · user membership

~~~mermaid
erDiagram
    USER ||--o{ MEMBERSHIP : holds
    INSTITUTION ||--o{ MEMBERSHIP : scopes
    ROLE ||--o{ MEMBERSHIP : grants
~~~

Membership would authorize institution-scoped access to Campus. A CampusStudent record alone establishes no login identity.

### PROPOSED ARCHITECTURE · CMS and Insights

~~~mermaid
erDiagram
    ARTICLE ||--|{ REVISION : retains
    AUTHOR ||--o{ REVISION : creates
    REVISION ||--o{ CITATION : supports
~~~

An editor changes a draft revision. A public page resolves only the approved published revision.

### PROPOSED ARCHITECTURE · Intelligence

~~~mermaid
erDiagram
    SOURCE ||--o{ CAPTURE : provides
    CAPTURE ||--o{ CANDIDATE : yields
    CANDIDATE ||--o{ REVIEW : receives
~~~

Keep provenance with the candidate, preserve conflicting values and update the catalogue only after approval.

## Proposed institutional extensions

Institution, AcademicBatch, CampusStudent, AttendanceSession and AttendanceRecord already exist. PROPOSED Staff and Teacher memberships would scope class assignments. FeeStructure would define charges per institution and intake. Payment would reference a student and charge with a tenant-scoped external transaction key. Receipt would reference an accepted payment and preserve the issued amount and number. AcademicRecord would reference enrolment and term. These are logical proposals pending schema and retention review.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Ownership model

Assign authoritative writers and approved readers for catalog, articles, research and Campus records. The ownership matrix should name system, dataset, writer, approved readers, classification and recovery mechanism. Cross-system fields require an owner.

**Acceptance criterion** · Sign off a data ownership matrix with Volume 03.

### Existing storage

The audit observed Django MySQL configuration and Redis, search and static guide sources. Obtain deployed schema evidence. Record MySQL engine and settings source as verified under Volume 02. Treat table counts, indexes and production migration state as separate evidence.

**Acceptance criterion** · Capture applied migrations and object inventories for the paired revision.

### Core entity model

Use stable identities for colleges, programmes and offerings. Represent optional affiliation explicitly. Use a college-to-offering relationship so fee and intake details stay scoped. Keep taxonomy and historical affiliation available for meaningful filtering.

**Acceptance criterion** · Check duplicate names, Null affiliations and identity merges.

### PROPOSED ARCHITECTURE · Core entity model

~~~mermaid
flowchart LR
    n0["University"] --> n1["College"] --> n2["College offering"] --> n3["Course taxonomy"]
~~~

Use stable identities for colleges, programmes and offerings.

### Editorial entity model

Keep revision payloads immutable and publication actions auditable. Define reference resolution and slug history. Specify revision, publication event, schedule and slug history relationships. Attach editorial evidence and asset references at the approved level.

**Acceptance criterion** · Model draft edits after approval and restore a prior public revision.

### PROPOSED ARCHITECTURE · Editorial entity model

~~~mermaid
flowchart LR
    n0["Article"] --> n1["Revision"] --> n2["Publication"] --> n3["Public projection"]
~~~

Keep revision payloads immutable and publication actions auditable.

### Research entity model

Preserve provenance and review state across rejected and reapplied candidates. Store observations and decision versions separately. Handoff attempts retain outcome and link to the candidate even after rejection.

**Acceptance criterion** · Trace one accepted field update from observation to catalog version.

### PROPOSED ARCHITECTURE · Research entity model

~~~mermaid
flowchart LR
    n0["Source"] --> n1["Observation"] --> n2["Candidate"] --> n3["Review"] --> n4["Handoff"]
~~~

Preserve provenance and review state across rejected and reapplied candidates.

### Campus data classification

Treat attendance and student records as restricted. Define institution scoping and minimum approved joins. Define institution scope on each restricted record and export permission in the read path. Avoid public joins based on similar names.

**Acceptance criterion** · Review export, retention and restricted data paths with an owner.

### Keys and identity

Separate external IDs from internal IDs. Define uniqueness and lifecycle for public slugs and external references. Decide which key can change, which is reusable and how old identities resolve. Preserve published URLs through checked redirect mappings.

**Acceptance criterion** · Exercise duplicate keys, merges and reused external names.

### Field conventions

Use typed currency, period and date columns where semantics require it. Document nullable versus not collected. Use separate fields for tuition, hostel, fees total and fee period where approved. Null indicates a declared missing condition instead of zero.

**Acceptance criterion** · Validate incompatible fees and missing fields through ingestion and API read.

### Temporal data

Store observation, applicability, verification and effective timestamps as distinct concepts. Use a canonical time format. Use effective year for academic facts, observed and verified times for evidence, and scheduled instant for publishing.

**Acceptance criterion** · Round-trip admissions period and scheduling timestamps across time zones.

### Provenance

Capture approved reference, ownership and version for consequential facts. Preserve history for review and correction. Store public citation metadata separately where source content is restricted. Link facts to the exact review and source version.

**Acceptance criterion** · Review profile and article evidence trails from storage to publication.

### Revision integrity

Enforce expected base version and immutable approved snapshots. Capture actor and reason on change. Use version-aware writes and an immutable approval association. Establish a handling path for outdated bulk changes.

**Acceptance criterion** · Exercise concurrent edits and avoid lost updates.

### Database deployment alternatives

Compare shared schemas with isolated access and separate operational databases. Use access and restore requirements as decision inputs. Record who can read, write and restore each store. A shared instance still needs scope review for schema permissions and backups.

**Acceptance criterion** · Approve DATA-01 and specify grants and backup boundaries.

### Derived search data

Maintain visibility and source version on index records. Document rebuild, cutover and reconciliation. Store index source revision and remove withdrawn rows promptly. Reconciliation compares eligible identity and version rather than total count alone.

**Acceptance criterion** · Compare source count and representative record versions after index rebuild.

### Cache storage

Treat Redis cached views and coordination keys as derivative. Identify which keys affect availability or asynchronous processing. Record cache TTL and rebuild strategy. Preserve durable authoritative scheduling state separately from transient cache state.

**Acceptance criterion** · Restore with empty cache and reconcile pending scheduling state separately.

### Import staging

Stage source rows with batch ID, validation status and conflict reason. Separate reject reporting from public writes. Include source row key, import version, validation report and reviewed exceptions. Verify dry-run produces enough information before promotion.

**Acceptance criterion** · Repeat a batch with mixed duplicates and validate deterministic output.

### Migration workflow

Use compatible changes across the deployment window. Establish rollback and destructive step signoff. Define which deployments are compatible at each phase and the last safe rollback point. Require backup and recovery evidence before contract cleanup.

**Acceptance criterion** · Run paired release versions against staging schema before cutting over.

### PROPOSED ARCHITECTURE · Migration workflow

~~~mermaid
flowchart LR
    n0["Expand"] --> n1["Backfill"] --> n2["Compare"] --> n3["Switch reads"] --> n4["Contract"]
~~~

Use compatible changes across the deployment window.

### Backfill operations

Checkpoint batches, define idempotency and compare affected record counts. Monitor lock contention and remaining gaps. Track source and target counts and reject reasons in each checkpoint. Safe resume should revisit incomplete batches without double writes.

**Acceptance criterion** · Interrupt a fixture backfill and resume without duplicate effects.

### Foreign keys and deletion

Define cascade, detach, block or archive per relationship. Preserve records needed for authorized audit. Decide what must be retained for legal or operational review. Ensure restricted records follow approved data retention policy.

**Acceptance criterion** · Review a college retirement with articles, history and media links.

### Index and query strategy

Design indexes around verified filters, sorting and joins. Inspect query plans for representative fixture distributions. Measure both read and write impact on representative data. Avoid relying on local fixture timings to size production.

**Acceptance criterion** · Compare latency and write cost before accepting an index.

### Consistency checks

Check completeness, duplicate identities, stale public projections and orphan references. Assign remediation ownership. Metrics should include orphaned references, unverified dates, stale index versions and invalid field combinations with an owner and priority.

**Acceptance criterion** · Run a reconciler with known fixture anomalies and review report output.

### Backup inventory

Cover MySQL, media, required research evidence and configuration recovery material. Document derivative rebuild procedures. Record frequency, validation, retention, encryption and restore ownership for backups and distinguish local snapshots from approved copies.

**Acceptance criterion** · Verify dated backup artifacts and permissions with a platform owner.

### Restore drill

Restore in an isolated environment with approved data controls. Validate relationships, public rendering and pending actions. Verify restore includes an approved current revision, required source evidence and media. Measure from initiation to accepted service readiness.

**Acceptance criterion** · Record elapsed time, last available commit and remaining gaps.

### Retention schedule

Set record classes, retention rationale, deletion mechanism and legal hold handling with accountable owners. Define deletion workflow across operational store, analytics, derivative views and retained backups. Document hold decision authority.

**Acceptance criterion** · Rehearse a synthetic deletion through active stores and backups policy.

### Analytics minimization

Separate approved aggregate event data from restricted operational records. Document stable joining keys and expiry. Store stable content identity for approved reports while excluding unnecessary user, student and contact attributes.

**Acceptance criterion** · Inspect representative datasets for accidental sensitive fields.

### Data incidents

Freeze affected writers, preserve history and reconcile from reviewed evidence. Restore only scoped data when appropriate. Use a scoped correction batch for catalog data. Record affected IDs, previous versions, audit preserving changes and derivative reprocessing.

**Acceptance criterion** · Rehearse correction of a bad import and record impacted public values.

### Decision log and assumptions

DATA-01 physical topology, DATA-02 identity, DATA-03 retention and DATA-04 consistency targets are pending. Use explicit evidence status for proposed engines and unresolved retention periods. Date architecture decisions independently.

**Acceptance criterion** · Approve with architecture, product and security after deployment evidence.

### Data acceptance

Require schema baseline, migrations, access rules, retention, reconciliation and completed restore exercise. Require owner signoff and an actionable list of unresolved schema, provider and retention decisions before milestone release.

**Acceptance criterion** · Attach traceable data owner approval to the implementation gate.

## Worked example

**Migration work order** · Illustrative course identity expansion

Add an optional offering-level stable reference while existing clients continue using the previous key. Dry-run a backfill and classify rows with ambiguous identity. Write only reviewed mappings in bounded batches. Compare stable reference coverage, uniqueness and relationship integrity before switching readers.

Stop if eligible counts diverge or a representative article resolves the wrong college. Keep old readers compatible until approval to contract the schema, with explicit recovery boundary and a record of reversible steps.

## Known limitations and recommendations

IMPLEMENTED in source for catalogue and Campus model declarations. Applied production schema is NOT VERIFIED. Editorial, research and finance extensions are PROPOSED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Sign off a data ownership matrix with Volume 03.

## Sources and related documentation

- [Path_Up/pathup_backend/colleges/models.py](../Path_Up/pathup_backend/colleges/models.py)
- [Path_Up/pathup_backend/campus/models.py](../Path_Up/pathup_backend/campus/models.py)
- [Path_Up/pathup_backend/colleges/migrations](../Path_Up/pathup_backend/colleges/migrations)
- [Path_Up/pathup_backend/campus/migrations](../Path_Up/pathup_backend/campus/migrations)

Prior planning reference: [PathUp Master Documentation v1.0/build-08.json](../PathUp%20Master%20Documentation%20v1.0/build-08.json).

[Master System Architecture](03_SYSTEM_ARCHITECTURE.md) · [PathUp Intelligence Technical Specification](07_PATHUP_INTELLIGENCE.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Completion checklist](README.md)
