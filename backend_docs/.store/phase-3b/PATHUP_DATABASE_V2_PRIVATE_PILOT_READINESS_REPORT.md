# PathUp Core Database V2 — Phase 3B.0 Private Pilot Readiness

**4 December 2026 IST · Private serving gateway accepted**

**Decision: Go for private infrastructure. Real educational data collection and canonical publication remain on hold.** Serving `pathup_db_v2` is on `0007` with the eight approved pilot principals and guard objects. The authenticated, loopback-only gateway passed acceptance on port 3100 after the startup race was corrected. The six superseded Phase 2C accounts are locked and their grants are retained for recovery. The empty position-zero release remains active with SQL, Redis and Meilisearch parity. Public production remains closed, and the production p95 objectives still apply.

## Verified preflight

| Check | Observed on 4 December 2026 |
| --- | --- |
| Application and frontend Git | Branch `feature/pathup-database-v2`, HEAD `205921703342a3fee7dc0b8a11a8a4f9e890be89`. The frontend resolves to this repository. Existing changes captured before this report. |
| Backend Git | Branch `feature/pathup-database-v2`, HEAD `d7ea6e435efce0ae7107bd84da0e24a30734eddd`. Existing changes captured before this report. |
| MySQL identity | `127.0.0.1:13306`, database `pathup_db_v2`, MySQL `9.6.0`, bind address `127.0.0.1`. Data directory `C:\Users\anandhu\pathupu_test_antigravity\.pathup-v2-local\mysql\data\`. InnoDB, `utf8mb4`, database collation `utf8mb4_0900_ai_ci`, strict SQL mode. |
| Physical schema | 171 base tables and one checked view, `v2_research_cms_draft`. Core subset has 85 tables, 309 distinct indexes, 145 enforced checks and 240 foreign keys. No triggers, routines or events. |
| Migration state | 44 applied migrations overall. Core history is `0001_identity`, `0002_academic`, `0003_outcomes`, `0004_governance`, `0005_release_manifest`, `0006_budget_covering_indexes`. Django lists only `core_v2.0007_application_compatibility` as pending. `makemigrations --check --dry-run` found no model drift. |
| Existing rows | Inventory found only 636 `auth_permission`, 159 `django_content_type` and 44 `django_migrations` rows. The catalog, users, editorial content, Campus and all other base tables were empty. |
| Runtime egress and routing | Django health returned 200 and the catalog endpoint 404 on the current profile. Redis cache write/read passed on `127.0.0.1:16379/8` under the `pathup_v2` namespace. Redis broker `/9` and result `/10` authenticated and returned `PING`. Celery routing resolves to `pathup_v2_default` and `pathup_v2_search_indexing` with an empty Beat schedule. Meilisearch `http://127.0.0.1:17700` authenticated to the empty `pathup_v2_colleges` index. The same index returned 401 without credentials. Pilot worker consumption and per-release search/cache parity remain unverified on serving. |
| Legacy | The live local `pathup_db` on port `3306` matched the accepted `20261202145009` backup at schema, per-table row fingerprint and migration-history levels in a read-only comparison. On port `13306`, every checked V2 account was denied selection of the legacy schema name. |

### Current privileges and recovered checkpoint

Live `CURRENT_USER()` returned the principals below at `localhost`. `CURRENT_ROLE()` returned `NONE`. No application grant was grantable. The application accounts were denied access to the Phase 3A application schema. The test principal was allowed into that disposable schema and denied access to `pathup_db_v2`.

| Phase 2C serving principal | Effective privilege summary |
| --- | --- |
| `pathup_v2_runtime` | SELECT on 85 objects, INSERT/UPDATE/DELETE on 79 each. |
| `pathup_v2_public` | SELECT on five objects. |
| `pathup_v2_editor` | SELECT on 23 objects, INSERT on four, DELETE on two and UPDATE on one. |
| `pathup_v2_publisher` | SELECT on 96 objects, INSERT on 88, UPDATE on 77 and DELETE on two. |
| `pathup_v2_projector` | SELECT on 17 objects, INSERT and UPDATE on three each. |
| `pathup_v2_research` | SELECT on 13 objects and INSERT on three, including the checked draft view. The live handoff stays disabled. |
| `pathup_v2_migrate` | SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, REFERENCES, INDEX and ALTER on the exact escaped `pathup_db_v2` schema. Use only for the approved migration. |

There are no column-level grants on serving today. The V2 instance's `root@localhost` is the deployment administrator. Its credentials belong outside application processes.

All checkpoint files are in the workspace's restricted `.pathup-v2-local` directory. Times in filenames are UTC. SHA-256 values identify the encrypted artifacts.

| Artifact | SHA-256 |
| --- | --- |
| `phase-3b0-workspace-before-20261204071048.zip.dpapi` | `f0402dd15a8d9bc60a72dbc6aaf3fd3db7e9851031209d33cff0705ae8e8091f` |
| `phase-3b0-serving-before-20261204071236.sql.dpapi` | `e8ca04f277d4bf1efee49883422d3476c2ff3536d04c42aeeecdcbb0edc113b9` |
| `phase-3b0-serving-before-20261204071236.json.dpapi` | `9672d93edd48b7a6199dbb33b84172037d852320c0e28999d8051e3de2f63f93` |
| `phase-3b0-serving-grants-before-20261204071317.json.dpapi` | `bb080cc4641e99f93080d7e0c6b5e30f04decce355ad40cfb53c5774d42087c9` |

The workspace archive contains both HEAD trees, staged and unstaged binary patches, status manifests, working files and phase documentation. DPAPI decrypt and ZIP validation passed for 260 entries. Recover working files and patches into separate local checkouts and compare Git status before replacing any application deployment. Keep the existing encrypted credentials and service configuration available to the authorized Windows user. The workspace archive excludes ignored environment files and dependency caches.

The original checkpoint helper rejected the installed view before writing a dump. The recovery rehearsal captured base tables and the checked view definition separately, verified both encrypted artifacts by decryption, and restored only into `test_pathup_db_v2_phase3b0_restore_20261204071236`. It matched all 171 table definitions, row counts/fingerprints, all 44 migration rows, and the view definition, definer, and character settings. The serving inventory still matched after restoration. The canonical inventory SHA-256 was `78827dce7d299a4b57ff7eb05fbb3d7a37b2a4448ff4638020df03575aeb3819`. The grants are separate from the SQL dump. Their encrypted capture was checked against the original bytes. Restoring those grants to the real serving schema is a rollback operation that remains subject to approval. The disposable recovery schema was retained. DPAPI recovery was verified under the current authorized local Windows identity.

## Operator-approved plan

### 1. Prepare and validate the pilot profile

Introduce a separate, explicit private profile pinned to `127.0.0.1:13306/pathup_db_v2`, with its own fixed process-to-principal mapping. Keep the disposable profile checks and the ordinary V2 health-only profile intact. The Phase 3A launcher, the compatibility and shadow flags, and generation effects currently enforce disposable database/service guards. Generation effects also hard-code the test search namespace and revalidation endpoint. Parameterize only the approved private namespace and fixed revalidation endpoint, and keep a hard failure on any mismatched tuple. Test the new profile on disposable databases and services before serving installation. No Phase 3A SQL installer runs directly on serving.

Use the following exact sources for the migration and the deterministic phase-tested privilege rules. Any content change needs review before using these pins for installation. The pilot installer must preview the sorted expanded object/column grants and definitions from the live inventory plus the two approved new tables and compare them with the installation result.

| Reference | SHA-256 |
| --- | --- |
| `core_v2/migrations/0007_application_compatibility.py` | `5254784b1f9cde8d002da52ff506c9c8dfd8878caf4fc12b944e6a5541446b37` |
| `v2_phase3a_guards.py` | `98d1bb9602dea69c2e248662bfd49e39915146b889c7ca5527f17f6efc50375f` |
| `v2_governance_grants.py` | `a5f7b94b3484a01d8e75157708325097951f44fd88857fd01d44718d8d8caa4b` |

### 2. Apply the one approved migration

Quiesce the V2 processes and keep the pilot gateway closed. Refresh the backup and grants capture if anything changed. Re-run the legacy fingerprint and assert MySQL port, data directory, `DATABASE()`, `CURRENT_USER()`, serving emptiness and the approved pre-migration counts. Abort if the full graph or command plan contains any other migration. From `Path_Up/pathup_backend`, use the existing scoped launcher and DPAPI migration credential.

```powershell
python -B v2_local.py django migration migrate --plan
python -B v2_local.py django migration migrate core_v2 0007_application_compatibility --plan
# Run the following only after explicit operator approval and matching preflight.
python -B v2_local.py django migration migrate core_v2 0007_application_compatibility
python -B v2_local.py django migration showmigrations core_v2
python -B v2_local.py django migration migrate --plan
python -B v2_local.py django migration makemigrations --check --dry-run
python -B v2_local.py django migration shell -c 'from core_v2.schema import verify_schema; verify_schema()'
```

Expect 45 applied migrations, 87 Core V2 tables, 317 indexes, 146 enforced checks and 246 foreign keys. Confirm the two new tables are empty. `cv2_campus_membership` has protected user and institution relationships, unique `(user_id, institution_id)` and a role check for viewer, faculty or manager. `cv2_public_reference` has unique `(release_id, object_id)` and `(release_id, kind, public_key)`, protected release/object/version relationships and `cv2_pub_ref_version_fk` from `(version_id, object_id)` to `cv2_record_version(id, object_id)`. Check that all foreign keys stay in the same schema. Recheck the legacy fingerprint. If the DDL fails partway, capture the actual migration record and `SHOW CREATE TABLE` state before any retry. MySQL DDL can leave a partial migration.

### 3. Install the following object grants and guard definitions

All proposed principals below are `@localhost`. Reuse the migration principal. Install with the local deployment administrator, using the same local definer identity as the disposable rehearsal and matching the tested DDL predicate for each view and trigger. The only intended trigger-body substitution is the private runtime's exact username. App accounts receive object/column grants on this schema only. Do not grant global privileges, grant options, application DDL, direct canonical fact writes to non-publishers, or base `cms_dataproposal` writes to editor/reviewer. The installer must stop on unexpected accounts, grant changes, object definitions or a nonempty target. Verify each exact account via its own process and a fixed server-side route map.

| Process and proposed principal | Exact grant rule |
| --- | --- |
| Ordinary runtime `pathup_pilot_runtime` | The `runtime` map in pinned `_grant_web` built from `_matrix` against real base tables, excluding the `cv2_` and `campus_` runtime entries. `colleges_` tables are SELECT, then add `cv2_correction_report` INSERT, `cms_deliveryoutboxevent` INSERT, `cms_editorialauditlog` SELECT/INSERT, `campus_institutiondemolead` INSERT. Catalog reads use the separate public alias. The outbox trigger limits this runtime to `next_revalidate` and `webhook_dispatch`. |
| Public read `pathup_pilot_public` | SELECT on `v3a_active_release`, `v3a_public_college`, `v3a_public_offering`, `v3a_public_fee` and `v3a_public_reference` only. Views join through the current eligible activated release and block access to base projections. |
| CMS editor `pathup_pilot_editor` | Pinned `_grant_studio` editor map and `_grant_web` auth reads plus SELECT on `cv2_published_release`. Checked studio draft view SELECT/INSERT; editor transition view SELECT and UPDATE only `title`, `summary_note`, `base_snapshot`, `proposed_payload`, `payload_hash`, `edited_by_user_ids`, `is_frozen`, `status`, `submitted_at`, `submitted_by_id`, `updated_at`. SELECT/INSERT/DELETE on `cms_v2_proposal_target` and `cms_v2_proposal_correction`, with application ownership checks. |
| Reviewer `pathup_pilot_reviewer` | Pinned `_grant_studio` reviewer map and `_grant_web` auth reads. Reviewer decision view SELECT and UPDATE only `status`, `reviewed_by_id`, `reviewed_at`, `review_note`, `updated_at`. Both Studio roles have SELECT on the pinned common reads and INSERT on `cms_editorialauditlog`. |
| Publisher `pathup_pilot_publisher` | Pinned `_matrix` publisher map and `_grant_web` auth reads, excluding all access to `cv2_campus_membership` and `cv2_proposal_receipt`. Immutable table UPDATE remains excluded. DELETE is limited to `cv2_effective_selection` and `cv2_public_route_canonical`. Canonical commit and outbox insertion run atomically. Cursor activation requires matching published release and projection watermarks. |
| Projection preparation `pathup_pilot_prepare` | Pinned `_grant_web` prepare map and auth reads. Core read except membership and research receipts, plus outbox and career reads. INSERT only on release, college/offering/fee/reference projections and watermark. UPDATE only `cms_v2_publication_outbox.release_id`, `cms_deliveryoutboxevent.payload`, and release `valid_until`, `policy_versions`, `selection_manifest`, `selection_manifest_hash`. |
| Outbox delivery `pathup_pilot_projector` | Pinned `_matrix` projector map and `_grant_web` auth reads. Read public/release, ordered events and publication changes. Write delivery attempts, notifications, watermark and authorized event-state updates. Cursor activation and version-ledger reads are denied. |
| Campus `pathup_pilot_campus` | SELECT on `auth_user`, `auth_user_groups`, `auth_group`, `django_session`, `cms_usersecurityprofile`, `cms_usereditorialscope`, `cms_usersessionrecord`, `cv2_campus_membership`, `campus_institution`, `campus_academicbatch`, `campus_campusstudent`. SELECT/INSERT/UPDATE on `campus_attendancerecord` and `campus_attendancesession` only. Django continues to enforce tenant and role scope because the SQL account can read across institutions. |
| Migration `pathup_v2_migrate` | Preserve the verified exact-schema grant. Offline CLI only. |

Install all eight `VIEWS` definitions from the pinned guard module, including the three checked Studio views `v3a_editor_new_proposal`, `v3a_editor_proposal` and `v3a_reviewer_proposal`. Install `v3a_check_attendance_insert`, `v3a_check_attendance_update`, `v3a_prevent_campusstudent_move`, `v3a_prevent_attendancesession_move` and `v3a_runtime_outbox`. Preserve the existing `v2_research_cms_draft` definition for recovery. Once the new accounts and paths verify, lock the six superseded `pathup_v2_{runtime,public,editor,publisher,projector,research}` accounts without deleting them, and keep their captured grants for reversal. Do not start a research consumer or expose its route or credential.

### 4. Verify private access, secrets and operating roles

Reserve an authenticated, loopback-only Next.js endpoint at `http://127.0.0.1:3100`, with fixed local backend listeners on `18100` (runtime and its public SELECT alias), `18101` (Campus), `18102` (editor), `18103` (reviewer), `18104` (publisher), `18105` (prepare) and `18106` (delivery). These are proposed access instructions for after promotion. Confirm ports are free or use an operator-approved replacement plan before installation. Use `X-Robots-Tag: noindex, nofollow, noarchive` and disallow crawling on every pilot route, including errors and redirects. Keep the gateway closed until anonymous and direct backend access probes, authenticated role probes, loopback binding and header checks pass. Remote access, if proposed later, requires separate approval. Use fixed revalidation `http://127.0.0.1:3100/api/cms/revalidate/` with its own secret. Keep periodic publishing, outbound webhooks, notifications to real users and live research disabled. Use only the pilot DB, Redis and search namespaces verified above. Require new named pilot accounts with MFA and explicit role assignments. No existing user, CMS, Campus or application transfer is in this promotion.

Keep DB credentials and signing keys in the restricted local vault, inject per process, and redact from diagnostics. Article references in `core_v2/article_references.py` use Django signing and bind to object, version and release. Inventory all retained guide authoring and delivery handlers and prove their existing ownership, scope and state decisions still hold. A stale or invalidated reference must fail closed. Before rotating the signing key, rehearse verification of persisted article references with the prior pilot key in a deliberately bounded `SECRET_KEY_FALLBACKS` configuration. Inventory shared uses before setting a fallback. Source approval tokens are separately salted and expire after 900 seconds. Keep fallback access limited to the necessary migration window, and audit the planned removal once references are re-signed or consciously retired. Legacy numeric course links remain editorial until exact reviewed mapping.

| Human ownership required | Assignment and responsibility |
| --- | --- |
| Curator | Founder, `pathup_curator`, pending actual provisioning. Registers provenance and evidence through authorized staging, drafts proposals and resolves reviewer requests. |
| Independent reviewer | Unassigned. Reviews source authority, claim scope and exact evidence, and records decisions against the frozen revision. |
| Publisher | Unassigned. Publishes approved revisions, checks the generation and activates eligible releases. |
| Operations | Founder, `pathup_operations`, pending actual provisioning. Owns access review, secrets, checkpoints, monitoring and incident recovery. |

The founder's two accounts represent the same human. Neither account acts as an independent reviewer or publisher. Infrastructure verification can continue with synthetic identities in disposable environments. Real canonical publication remains gated until independent humans are appointed and authorized. The initial publication policy below is operator-approved.

## Workflow and acceptance tests

The Phase 3A evidence covers the split browser profile, checked source registration, independent review, restricted publication and article flow, MySQL deny checks, and disposable regression tests for retry, expired/invalidated releases and rollback. The full backend suite passed 112 tests, the final focused backend suite 11, frontend unit suite 28 and split browser suite seven, followed by the focused article publish/render check. In five finite writer bursts, 40 durable ordered publications and 120 immutable versions were retained, five stale preparations were rejected, and oldest covered commit through activation p95 was 59.22 seconds across five observations. Finder, fee scopes and search had p95 of 639, 238 and 170 ms respectively across 54 observations each. Indefinite writer load and the private serving configuration remain unqualified. [Phase 3A blocker-resolution report](../phase-3a/PATHUP_DATABASE_V2_PHASE_3A_BLOCKER_RESOLUTION_REPORT.md)

Repeat the end-to-end checks against the proposed process configuration on disposable V2 schemas with synthetic fixtures only. Require real authenticated MySQL identities for each process and cross-role deny tests for ordinary runtime, editor, reviewer, publisher, preparation, delivery, Campus, public read and the disabled research channel. Test the first-source charter/issuer flow and the independent signed source review, then use a documented restricted operator entry point for immutable document SHA-256 validation and precise locator creation. The digest and locator services exist and were exercised in disposable tests. The operator document/locator entry point must still be accepted with the exact process credentials. Test institutional and course/offering proposals with field-level fee data, reviewer separation, stale and modified approvals, atomic publication, historical inspection and compensating correction. Interrupt preparation and delivery, then verify retries preserve order, reject stale generations, and agree with SQL, Meilisearch and the Redis release marker before activation. Repeat cross-tenant and cross-batch Campus denial. On serving, verify configuration, identities, deny paths, empty parity, and rollback without synthetic facts.

**Rollback release initialization requires approval.** The current serving catalog has no eligible release, and the normal Studio delivery endpoint requires commit position ≥1. Before any real fact is collected or persisted, rehearse an explicit empty position-zero initialization through an operator-only path. The approved publisher initializes the catalog cursor at zero, preparation seals an empty release and SQL watermark, and the restricted delivery role creates empty search indexes with confirmed zero counts and writes the matching Redis marker and delivery watermark through validated code. Prove the normal publisher eligibility checks admit that release, activate it with an audit record, and retain its key, manifest digest, service parity and activation time. Exercise recovery to it from a superseding release in the disposable rehearsal. Gate serving on the accepted initializer and verified empty release. Do not mint a fact, fake an outbox delivery, manually forge a watermark or seed a synthetic CMS approval to make the gate pass.

**Release rollback.** Pause new canonical commits and private reads when integrity is uncertain. Record the incident and current cursor/watermark. Through the publisher, select a previously activated release that is still eligible and record the recovery reason. Recheck SQL versions, Redis marker, Meilisearch counts and private reader visibility before reopening. If the previous release is expired, invalidated, or otherwise unavailable, keep reads closed and build a corrective release. Preserve governed history through compensating proposals.

**Deployment rollback.** Stop the gateway and all V2 processes, snapshot the failed state and lock new principals. Keep the instance and schema identity guard in force. If removing `0007` is safe because the two added tables are empty and their dependent objects have been removed, review a reverse plan to `core_v2 0006_budget_covering_indexes` and execute only with rollback authorization. For partial DDL, structural drift or data that must be preserved, use an approved recovery operation and the rehearsed checkpoint. Restore the old application and health-only routes, checked view and old grants/account state from the captures. Confirm schema, all row fingerprints and migration history, verify legacy again, and invalidate only affected pilot cache/index resources. After real writes begin, use a new checkpoint and require a separately reviewed reconciliation plan before any database restore that could discard committed data.

### Proposed pilot publication policy

Use scheduled, staffed windows and at most one canonical publication batch in flight. Start with up to five targets in one approved proposal batch and at most one canonical commit per generation. Review drafts can queue. Allow the next canonical commit only after SQL, Redis and search parity and the prior activation are verified. Target activation within five minutes of commit during the window. If the limit is missed, or there is a stalled/reordered event, watermark or manifest mismatch, or expired/invalidated generation, stop new publications and investigate. Keep the last eligible, verified release available only while parity holds. Log stage timings, release ID, position, counts, evidence coverage, holds and recovery actions. The five-minute target and batch cap are proposed operating limits for this pilot.

## Research workload ready for intake after acceptance

| Slot | Existing legacy ID/route | Identity verification task |
| --- | --- | --- |
| 1 | `945` · `/colleges/bahubali-college-of-engineering` | Establish exact campus identity and verified offering scope. |
| 2 | `1026` · `/colleges/a-p-s-college-of-engineering` | Resolve exact legal and awarding identities and scope. |
| 3 | `1659` · `/colleges/alliance-university` | Separate legal university, campus, awarding and operating roles. |
| 4 | `1667` · `/colleges/yenepoya-deemed-to-be-university` | Identify the applicable campus and confirm Karnataka scope before associating any facts. |
| 5–10 | Unselected | Require an exact Karnataka campus, official institutional and campus evidence, route or alias disposition, and authoritative year-specific offering, admission and fee sources. Favor a mix of institution/affiliation types, regions and admission pathways that can be reviewed within pilot capacity. Record accepted and excluded candidates with reasons. |

Retain all **78** numeric public course routes as editorial links. Automated resolution of ambiguity or creation of canonical aliases remains disabled. Record each approved alias with source, exact scope, review decision and release. [Course ID crosswalk](../phase-3a/PATHUP_DATABASE_V2_COURSE_ID_CROSSWALK.md) · [Phase 3B pilot plan](PATHUP_DATABASE_V2_PHASE_3B_PILOT_PLAN.md)

Copy the following intake template per campus. Add one row per independent scope and evidence assertion. Record missing, unknown, conflicting, withheld and confirmed-zero values distinctly.

| Area | Fields to complete |
| --- | --- |
| Intake and disposition | Pilot slot, curator, record type, legacy references, proposed canonical key, route disposition, status, last reviewed date. |
| Institution and campus | Legal and display names, aliases, legal type, campus name and role, operating and awarding institution, institution/campus IDs with issuer, identifier scheme, jurisdiction and validity. |
| Affiliation, geography and ownership | Awarding/affiliating bodies and effective periods, campus address, district, state, postal code, geographic source, ownership and management category. |
| Degree taxonomy and offerings | Award level, degree, discipline, approved title and taxonomy/code authority. For each offering capture exact campus, delivery mode, duration, intake, period, approval scope and awarding entity. |
| Academic year, admissions and cutoffs | Academic year/cohort, authority and cycle, exam/pathway, quota/seat scheme, category, seat pool, round, metric (rank or score), direction, value, dates and source. |
| Fee schedule and components | Campus/offering, year/cohort, pathway/quota/audience, eligibility, dates, study year, currency, basis and schedule source. One line per tuition, mandatory, optional, one-time or refundable component with amount/status, due interval and comparability notes. |
| Accreditation and placements | Accreditor, scope, grade/status and validity. For outcomes capture reporting year and cohort, campus/program scope, denominator and population, measurement and definitions, currency and statistic. |
| Scholarships and facilities | Sponsor, award type, eligibility, amount/basis and deadlines. Record facility type, exact campus, applicability, availability period and source. |
| Sources and document custody | Issuer and authority for the particular field, approval status, document title, URL, version/date, retrieval date, language, MIME type, SHA-256, access class, retention and permitted reuse. |
| Field-level evidence | Entity and field path, proposed typed value and scope, source/document ID, page/table/row/section or stable selector, quote or permitted summary, excerpt digest where required, date and support/conflict classification. |
| Conflicts and verification | Competing claims and source IDs, ambiguity or scope gap, holdback, resolution reason, curator and independent reviewer, frozen revision and decision, publisher, version, release and date. |

## Acceptance checkpoint

Preflight, recovery, the disposable gateway and empty-release rollback rehearsal passed. Serving migration, exact role installation, the empty rollback release, serving gateway acceptance and superseded-account retirement passed. Real data collection stays on hold. The Phase 3A latency waiver remains confined to the ten-campus private pilot. [Phase 3A serving role configuration](../phase-3a/PATHUP_DATABASE_V2_SERVING_ROLE_CONFIGURATION.md)

## Operator execution and expanded grant preview

**4 December 2026 IST.** The operator approved the migration and the exact privilege scope above. All proposed table and column entries below matched the installed disposable Phase 3A grants, with principal names changed as approved. Migration access remains the exact existing schema-level grant. No privilege expansion was found.

The expanded preview contains 8 application principals and has SHA-256 `f46923272a4d3fc8712440d86e76773301eceb345473db9c34a0ef91cd9787f7` over its canonical JSON. The rows below include all proposed object and column grants. All accounts are local to `@localhost`.

### `pathup_pilot_campus`

| Grant | Objects |
| --- | --- |
| INSERT, SELECT, UPDATE | `campus_attendancerecord`, `campus_attendancesession` |
| SELECT | `auth_group`, `auth_user`, `auth_user_groups`, `campus_academicbatch`, `campus_campusstudent`, `campus_institution`, `cms_usereditorialscope`, `cms_usersecurityprofile`, `cms_usersessionrecord`, `cv2_campus_membership`, `django_session` |

### `pathup_pilot_editor`

| Grant | Objects |
| --- | --- |
| DELETE, INSERT, SELECT | `cms_v2_proposal_correction`, `cms_v2_proposal_target` |
| INSERT | `cms_editorialauditlog` |
| INSERT, SELECT | `v3a_editor_new_proposal` |
| SELECT | `auth_group`, `auth_user`, `auth_user_groups`, `cms_dataproposal`, `cms_usereditorialscope`, `cms_usersecurityprofile`, `cms_usersessionrecord`, `colleges_career`, `cv2_assertion_evidence`, `cv2_catalog_object`, `cv2_catalog_publication`, `cv2_correction_report`, `cv2_effective_selection`, `cv2_field_assertion`, `cv2_identity_binding`, `cv2_merge_decision`, `cv2_organization`, `cv2_published_release`, `cv2_record_version`, `cv2_source_document`, `cv2_source_locator`, `cv2_source_registry`, `cv2_version_dependency`, `django_session`, `v3a_editor_proposal` |
| UPDATE columns | `v3a_editor_proposal` on `base_snapshot`, `edited_by_user_ids`, `is_frozen`, `payload_hash`, `proposed_payload`, `status`, `submitted_at`, `submitted_by_id`, `summary_note`, `title`, `updated_at` |

### `pathup_pilot_prepare`

| Grant | Objects |
| --- | --- |
| INSERT, SELECT | `cv2_projection_watermark`, `cv2_public_college`, `cv2_public_fee`, `cv2_public_offering`, `cv2_public_reference`, `cv2_published_release` |
| SELECT | `auth_group`, `auth_user`, `auth_user_groups`, `cms_deliveryoutboxevent`, `cms_usereditorialscope`, `cms_usersecurityprofile`, `cms_usersessionrecord`, `cms_v2_article_campus`, `cms_v2_article_course`, `cms_v2_proposal_correction`, `cms_v2_proposal_target`, `cms_v2_publication_outbox`, `cms_v2_snapshot_version`, `cms_v2_task_campus`, `colleges_career`, `colleges_v2_career_course`, `cv2_academic_year`, `cv2_accreditation_award`, `cv2_accreditation_scheme`, `cv2_admission_requirement`, `cv2_admission_scope`, `cv2_admission_window`, `cv2_affiliation`, `cv2_assertion_evidence`, `cv2_campus`, `cv2_campus_content`, `cv2_campus_facility`, `cv2_campus_identifier`, `cv2_campus_media`, `cv2_catalog_object`, `cv2_catalog_publication`, `cv2_category`, `cv2_correction_report`, `cv2_counselling_cycle`, `cv2_counselling_round`, `cv2_course`, `cv2_cutoff`, `cv2_degree`, `cv2_discipline`, `cv2_effective_selection`, `cv2_entity_alias`, `cv2_exam`, `cv2_exam_cycle`, `cv2_facility`, `cv2_fee_audience`, `cv2_fee_component`, `cv2_fee_display_policy`, `cv2_fee_schedule`, `cv2_field_assertion`, `cv2_geography`, `cv2_identifier_scheme`, `cv2_identifier_slot`, `cv2_identity_binding`, `cv2_intake`, `cv2_legacy_reference`, `cv2_merge_decision`, `cv2_offering`, `cv2_offering_identifier`, `cv2_organization`, `cv2_organization_identifier`, `cv2_organization_role`, `cv2_placement_cohort`, `cv2_placement_employer`, `cv2_placement_metric`, `cv2_public_change`, `cv2_public_route`, `cv2_public_route_canonical`, `cv2_publication_cursor`, `cv2_quota`, `cv2_rank_list`, `cv2_ranking_edition`, `cv2_ranking_result`, `cv2_rating_observation`, `cv2_record_version`, `cv2_scholarship`, `cv2_scholarship_rule`, `cv2_scholarship_scope`, `cv2_scholarship_window`, `cv2_seat_class`, `cv2_seat_pool`, `cv2_seat_scheme`, `cv2_source_document`, `cv2_source_locator`, `cv2_source_registry`, `cv2_stream`, `cv2_student_review`, `cv2_version_dependency`, `django_session` |
| UPDATE columns | `cms_deliveryoutboxevent` on `payload` |
| UPDATE columns | `cms_v2_publication_outbox` on `release_id` |
| UPDATE columns | `cv2_published_release` on `policy_versions`, `selection_manifest`, `selection_manifest_hash`, `valid_until` |

### `pathup_pilot_projector`

| Grant | Objects |
| --- | --- |
| INSERT | `cms_cmsnotification` |
| INSERT, SELECT, UPDATE | `cms_deliveryoutboxattempt`, `cv2_projection_watermark` |
| SELECT | `auth_group`, `auth_group_permissions`, `auth_permission`, `auth_user`, `auth_user_groups`, `cms_usereditorialscope`, `cms_usersecurityprofile`, `cms_usersessionrecord`, `cms_v2_publication_outbox`, `cv2_catalog_publication`, `cv2_public_change`, `cv2_public_college`, `cv2_public_fee`, `cv2_public_offering`, `cv2_publication_cursor`, `cv2_published_release`, `django_session` |
| SELECT, UPDATE | `cms_deliveryoutboxevent` |

### `pathup_pilot_public`

| Grant | Objects |
| --- | --- |
| SELECT | `v3a_active_release`, `v3a_public_college`, `v3a_public_fee`, `v3a_public_offering`, `v3a_public_reference` |

### `pathup_pilot_publisher`

| Grant | Objects |
| --- | --- |
| DELETE, INSERT, SELECT, UPDATE | `cv2_effective_selection`, `cv2_public_route_canonical` |
| INSERT, SELECT | `cms_coreversionsnapshot`, `cms_editorialauditlog`, `cv2_assertion_evidence`, `cv2_catalog_publication`, `cv2_field_assertion`, `cv2_merge_decision`, `cv2_public_change`, `cv2_record_version`, `cv2_source_document`, `cv2_source_locator`, `cv2_version_dependency` |
| INSERT, SELECT, UPDATE | `cms_dataproposal`, `cms_deliveryoutboxevent`, `cms_v2_article_campus`, `cms_v2_article_course`, `cms_v2_proposal_correction`, `cms_v2_proposal_target`, `cms_v2_publication_outbox`, `cms_v2_snapshot_version`, `cms_v2_task_campus`, `colleges_v2_career_course`, `cv2_academic_year`, `cv2_accreditation_award`, `cv2_accreditation_scheme`, `cv2_admission_requirement`, `cv2_admission_scope`, `cv2_admission_window`, `cv2_affiliation`, `cv2_campus`, `cv2_campus_content`, `cv2_campus_facility`, `cv2_campus_identifier`, `cv2_campus_media`, `cv2_catalog_object`, `cv2_category`, `cv2_correction_report`, `cv2_counselling_cycle`, `cv2_counselling_round`, `cv2_course`, `cv2_cutoff`, `cv2_degree`, `cv2_discipline`, `cv2_entity_alias`, `cv2_exam`, `cv2_exam_cycle`, `cv2_facility`, `cv2_fee_audience`, `cv2_fee_component`, `cv2_fee_display_policy`, `cv2_fee_schedule`, `cv2_geography`, `cv2_identifier_scheme`, `cv2_identifier_slot`, `cv2_identity_binding`, `cv2_intake`, `cv2_legacy_reference`, `cv2_offering`, `cv2_offering_identifier`, `cv2_organization`, `cv2_organization_identifier`, `cv2_organization_role`, `cv2_placement_cohort`, `cv2_placement_employer`, `cv2_placement_metric`, `cv2_projection_watermark`, `cv2_public_college`, `cv2_public_fee`, `cv2_public_offering`, `cv2_public_reference`, `cv2_public_route`, `cv2_publication_cursor`, `cv2_published_release`, `cv2_quota`, `cv2_rank_list`, `cv2_ranking_edition`, `cv2_ranking_result`, `cv2_rating_observation`, `cv2_scholarship`, `cv2_scholarship_rule`, `cv2_scholarship_scope`, `cv2_scholarship_window`, `cv2_seat_class`, `cv2_seat_pool`, `cv2_seat_scheme`, `cv2_source_registry`, `cv2_stream`, `cv2_student_review` |
| SELECT | `auth_group`, `auth_group_permissions`, `auth_permission`, `auth_user`, `auth_user_groups`, `cms_usereditorialscope`, `cms_usersecurityprofile`, `cms_usersessionrecord`, `colleges_career`, `django_session` |

### `pathup_pilot_reviewer`

| Grant | Objects |
| --- | --- |
| INSERT | `cms_editorialauditlog` |
| SELECT | `auth_group`, `auth_user`, `auth_user_groups`, `cms_dataproposal`, `cms_usereditorialscope`, `cms_usersecurityprofile`, `cms_usersessionrecord`, `colleges_career`, `cv2_assertion_evidence`, `cv2_catalog_object`, `cv2_catalog_publication`, `cv2_correction_report`, `cv2_effective_selection`, `cv2_field_assertion`, `cv2_identity_binding`, `cv2_merge_decision`, `cv2_organization`, `cv2_record_version`, `cv2_source_document`, `cv2_source_locator`, `cv2_source_registry`, `cv2_version_dependency`, `django_session`, `v3a_reviewer_proposal` |
| UPDATE columns | `v3a_reviewer_proposal` on `review_note`, `reviewed_at`, `reviewed_by_id`, `status`, `updated_at` |

### `pathup_pilot_runtime`

| Grant | Objects |
| --- | --- |
| DELETE, INSERT, SELECT, UPDATE | `auth_group`, `auth_group_permissions`, `auth_permission`, `auth_user`, `auth_user_groups`, `auth_user_user_permissions`, `cms_articlecomment`, `cms_articlerevision`, `cms_articlerevision_related_colleges`, `cms_articlerevision_related_courses`, `cms_articlerevision_tags`, `cms_assetfileversion`, `cms_claimevidence`, `cms_cmsnotification`, `cms_cmssetting`, `cms_contentcategory`, `cms_contenttag`, `cms_editorialarticle`, `cms_editorialarticle_tags`, `cms_editorialasset`, `cms_editorialauthorprofile`, `cms_editorialtask`, `cms_educationaldatasnapshot`, `cms_importbatchrecord`, `cms_loginauditevent`, `cms_notfoundevent`, `cms_passwordresetrequest`, `cms_previewgrant`, `cms_redirectrule`, `cms_rolepermissionmatrix`, `cms_searchindexchangelog`, `cms_searchreindexjob`, `cms_seolandingpage`, `cms_slugredirect`, `cms_staticpage`, `cms_usereditorialscope`, `cms_userinvitation`, `cms_usersecurityprofile`, `cms_usersessionrecord`, `cms_verificationcomment`, `cms_webhookdelivery`, `cms_webhookdeliveryattempt`, `cms_webhookendpoint`, `django_admin_log`, `django_content_type`, `django_session` |
| INSERT | `campus_institutiondemolead`, `cms_deliveryoutboxevent`, `cv2_correction_report` |
| INSERT, SELECT | `cms_editorialauditlog` |
| SELECT | `colleges_accreditation`, `colleges_career`, `colleges_career_courses`, `colleges_career_skills`, `colleges_college`, `colleges_college_accreditations`, `colleges_college_facilities`, `colleges_collegecorrectionreport`, `colleges_collegecourse`, `colleges_collegeimage`, `colleges_collegevideo`, `colleges_course`, `colleges_coursealias`, `colleges_coursepublicmapping`, `colleges_degree`, `colleges_entranceexam`, `colleges_examcutoff`, `colleges_facility`, `colleges_job`, `colleges_offeringfeeschedule`, `colleges_placement`, `colleges_skill`, `colleges_specialization`, `colleges_stream`, `colleges_studentreview`, `colleges_systemversioncounter`, `colleges_university`, `colleges_v2_career_course`, `django_migrations` |

## Execution evidence and stop condition

| Check | Verified result |
| --- | --- |
| Serving preflight | Exact local V2 database and loopback bind verified. The three approved source hashes match. The legacy fingerprint still matches backup `20261202145009`, and serving still lists only `core_v2.0007_application_compatibility` as pending in the read-only plan. The four encrypted artifacts were decrypted in memory and checked against their documented SHA-256 values. The 260-entry workspace ZIP passed validation again. |
| Schema reference | The existing Phase 3A disposable application reports 87 Core V2 tables, 317 indexes, 146 enforced checks, 246 foreign keys, and 45 applied migrations. |
| New disposable installer | Provisioned only `test_pathup_db_v2_phase3b0`, applied its migrations through `0007`, and installed the eight reviewed role scopes, eight views and five triggers. The installer verified the exact installed table and column grants without grant options or global application access. |
| Actual identities | Each Django role connected to the exact rehearsal schema under its own authenticated MySQL identity. Runtime also authenticated its separate public-reader alias. Roles verified were runtime, public, Campus, editor, reviewer, publisher, preparation and projector. |
| SQL denials | All cross-role probes passed. Every rehearsal account was denied both protected schema names on port 13306. The ordinary runtime's attempted governed outbox insert was denied by the trigger. |
| Frontend regression | Node syntax check passed and Vitest passed 28 tests across seven files. These tests establish frontend regression coverage, independent of the private gateway acceptance. |
| Mandatory gateway gate | **Failed.** The gateway harness reached its initial anonymous `/robots.txt` check and reported that a disposable listener exited before any gateway HTTP expectation could be evaluated. The harness suppressed child process output, so the failed listener and its exit cause are unverified. No noindex, direct HTTP backend, or gateway-authentication pass is claimed. The harness shut down the subprocesses it launched. |
| Stop boundary | Serving migration, roles, privileges and processes were left alone. The position-zero delivery and rollback rehearsal was not executed. The pilot database has no new baseline release, role assignments or synthetic fact rows. The profile, gateway, installer and baseline rehearsal changes remain in the working trees at this checkpoint. |

The gateway gate requires identifying the failed listener from restricted startup diagnostics, repeating all HTTP access and header checks in the disposable environment, and then running the empty baseline and governed workflow rehearsals. The serving installer and position-zero operating path still require full validation. The automated rehearsal uses synthetic actors only in disposable environments. Any actual position-zero initialization must use an audited operations path that cannot approve or publish canonical facts. An arbitrary synthetic publisher on serving is outside the approved scope.

## Resumed promotion after the gateway retry

The failed listener was the Next.js gateway on `127.0.0.1:3100`. Its child process exited with status 1 while acquiring `next_frontend/.next/dev/lock`. The operator stopped the existing frontend. The disposable retry then passed without manual lock removal. The checks covered gateway authentication, crawler exclusion, noindex headers, direct backend denial and bridged backend health.

The release rehearsal sealed and activated the disposable empty release `82460ffc-6ac7-4bdb-a3a6-1725d80ba743` at position zero, submitted and independently reviewed a synthetic proposal, then committed and delivered position one through the distinct publisher, preparation and delivery processes. SQL, Redis and Meilisearch parity passed. The publisher then used the audited recovery flow to activate the eligible position-zero release again.

The serving recovery manifest matched every base table definition and row fingerprint, and the existing checked research view before migration. The approved grant preview and migration/source pins matched. Legacy schema, row and migration fingerprints matched the accepted backup. The migration plan contained only `core_v2.0007_application_compatibility`. The scoped migration identity applied it at `127.0.0.1:13306/pathup_db_v2`. Post-migration verification found 87 Core V2 tables, 317 indexes, 146 enforced checks, 246 foreign keys and 45 applied migrations. The two new tables were empty and their protected relationships passed the model and composite-constraint checks.

The serving installer installed the eight approved views, five triggers and eight application grant sets. Its expanded table and column checks matched the approved preview. Each Django process authenticated against `pathup_db_v2` as its assigned principal, including the separate public read connection. Cross-role SQL denials and cross-schema denial probes passed. The ordinary runtime's governed outbox insertion attempt was rejected by the trigger.

### Serving release and initial serving gateway attempt

- The scoped post-migration check found no pending migration operations. The read-only legacy comparison still matched backup `20261202145009`.
- `pathup_operations` now exists as the founder's offline, non-staff operations identity with an unusable password and no discretionary roles. It cannot act as a reviewer or publisher. The curator account `pathup_curator` remains pending. No reviewer or publisher account was provisioned.
- The audited empty operations path activated `8b3b32b9-82b2-456e-94fe-9cd4bc986ebe` at position `0`. The manifest SHA-256 is `5ce782257345a41e2dec29630f9245a3d2035ca1f1be44847c76dd354e17599b`. Both SQL and projection watermarks were at zero, the Redis marker matched the manifest, and the two serving Meilisearch indexes matched the empty SQL projections. No synthetic or real educational facts were inserted to establish the baseline.
- The private Next.js build succeeded in its dedicated build directory. The browser-facing API prefix is `/pilot-backend/api`. A focused check proved that the server bridge strips the gateway prefix and rejects external destinations.
- In the actual serving gateway run, anonymous `/robots.txt` returned the expected 401 and authenticated `/robots.txt` returned the expected disallow response. Both responses passed the noindex header check. The next check, authenticated `GET /pilot-backend/api/health/`, returned **502** instead of 200. That failure prevented the Finder probe, direct-backend HTTP denials and final listener-binding verification from completing. The gateway and Django listeners were stopped by the harness. A subsequent listening-port check found none on `3100` or `18100–18106`.
- The serving gateway log contained only Next.js's nonfatal workspace-root warning. The runtime log was empty. The harness currently tests the bridged endpoint before confirming the runtime listener is ready, so startup ordering is a plausible cause. The exact cause of the 502 remains unverified.
- The six old Phase 2C principals have not been locked. That cutover remains gated on a verified serving gateway. The active empty release and the new grants are retained. Keep gateway access closed. Real data collection and canonical publication remain on hold.

### HTTP 502 diagnosis, final gateway acceptance and account retirement

| Check | Actual result |
| --- | --- |
| Confirmed cause | A diagnostic using the original concurrent launch order found port 3100 accepting TCP connections after 4.93 seconds and the Django runtime accepting connections on port 18100 after 8.04 seconds. After the runtime was ready, direct anonymous health returned 403, a direct request with the bridge header returned HTTP 200 and `{"database":"ready"}`, and the same authenticated gateway health route returned HTTP 200. This confirmed a startup race. The fixed destination, route prefix and bridge credential worked once Django was ready. |
| Startup evidence | The unbuffered runtime diagnostic log at `.pathup-v2-local/phase-3b0-serving-diagnostic-runtime.log` records Django completing its system checks, binding `127.0.0.1:18100`, and the direct 403, direct authenticated 200 and proxied 200. The final runtime log at `.pathup-v2-local/phase-3b0-serving-runtime.log` records the successful bridged health and Finder requests. |
| Readiness fix | The launcher captures unbuffered output for each Django process. It checks each process is alive, verifies authenticated health and anonymous denial on its fixed endpoint, and verifies the seven loopback bindings before starting Next.js. The gateway independently requires authenticated runtime health before binding port 3100. Polling has bounded timeouts and fails closed on unexpected HTTP or response data. Upstream connection failures log the error code without logging credentials. |
| Serving gateway | Verified authentication, crawler exclusion, exact noindex header, direct backend denial across ports 18100–18106, and loopback-only binding of all eight processes. The bridge forwarded `/pilot-backend/api/health/` to the runtime with the server-held credential. A bridge header supplied without browser authentication was rejected. The public bridge excluded the CMS and Campus paths. The Finder API returned HTTP 200 with the Core V2 catalog and the exact active empty release ID. These checks also passed in a separate process after the launcher exited. |
| Superseded accounts | Verified each account had no active sessions and its grants matched the encrypted pre-promotion manifest. Locked only `pathup_v2_runtime`, `pathup_v2_public`, `pathup_v2_editor`, `pathup_v2_publisher`, `pathup_v2_projector` and `pathup_v2_research`. After locking, each MySQL login was explicitly rejected with 3118, each account remained present, and each grant set still matched the capture. The new grants matched the approved matrix after retirement. |
| Release and role gates | The post-retirement authenticated gateway still served position-zero `8b3b32b9-82b2-456e-94fe-9cd4bc986ebe`. The release manifest, SQL and delivery watermarks, Redis marker and Meilisearch document counts still matched. The canonical publication table remained empty. Both independent-reviewer and publisher assignments remain unset. |

Open the main preview at `http://127.0.0.1:3100/` from the same machine. The homepage, other visitor pages, and catalog reads no longer ask for the `pilot-operations` gateway sign-in. Studio, unpublished guide previews and write requests retain the gateway check. Studio also retains its own account authentication and MFA. The gateway credential stays in the restricted DPAPI artifact `.pathup-v2-local/phase-3b0-serving-services.dpapi`. The checked listener inventory is in `.pathup-v2-local/phase-3b0-serving-processes.json`. The Windows launcher emitted a process-handle cleanup warning after the initial acceptance. An independent probe confirmed the eight listeners remained running and the gateway stayed healthy through and after account retirement.

The visitor access change was verified on the live loopback gateway with no browser authorization header. The homepage, course directory, Finder and fee scopes APIs, logo, and robots policy loaded. Studio without gateway authorization, Studio with gateway authorization but without a CMS session, unpublished previews, and an anonymous write were denied as applicable. All seven Django listeners retained their existing process IDs. The catalog response still identified the active empty position-zero release.
