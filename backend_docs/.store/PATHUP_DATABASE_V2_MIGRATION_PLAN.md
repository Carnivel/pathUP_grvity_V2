# PathUp Core Database V2 Migration Plan

## Source boundary and dependencies

`pathup_db` on loopback `3306` is the legacy source. Phase 1 holds that connection read-only for capture and audit. A separate MySQL data directory and loopback port `13306` host `pathup_db_v2`, the empty-baseline and regression databases, and the restore rehearsal. The V2 runtime and migration principals have separate credentials and exact schema grants. No backfill, direct import, migration repair or application switch uses the legacy connection. [Database audit](../../docs/PATHUP_DATABASE_AUDIT.md) · [Approved architecture](../../docs/PATHUP_CORE_DATABASE_V2_DESIGN.md)

| Dependency | Migration impact |
| --- | --- |
| Django `contenttypes`, auth, admin and sessions | Generate schema, content types and permissions through checked-in migrations. Later map approved users, groups and grants via stable IDs and natural keys. Reissue sessions and grants. |
| `colleges` APIs, seed/import commands, admin and correction reporting | Retain existing empty schema for migration-state compatibility. Future Core V2 models and adapters replace finder, compare, course, price, cutoff, placement, and SEO reads only after cohort and route approval. Keep direct seed away from the V2 serving catalog. |
| `colleges` career/skill/jobs plus Next.js static guidance | Preserve 15 careers, 105 skills and 127 links under separate authorized transfer, their slugs and editorial links. Frontend careers largely read `careersData.js`; do not confuse bundled data with SQL columns. |
| CMS auth, articles, assets, revisions, notices, proposal/evidence and integrations | CMS `0001` depends on `colleges.0009` and several workflows have direct relations to catalog tables. Later additive bridges map approved refs. Retain published/draft pointers, article IDs/slugs, frozen revision and block schemas, asset checksums and rights. Preserve historical references. |
| Campus attendance, export and leads | Schema baseline only. Tenant/private record transfer requires separate approval, scoped access, and same-batch constraints. |
| Celery/Beat, Redis, Meilisearch, media, Next.js ISR | Use V2-only namespace and endpoints. Rebuild disposable indexes and caches from approved publications. Generate fresh signing keys. Validate worker routing, index scope, revalidation and media manifests independently. |

## Missing migration history

The encrypted restore preserves the actual legacy migration table. It reports the checked-in 11 `colleges` entries and two extra names: `0009_career_category_id_career_education_requirements_and_more` and `0010_career_career_growth_career_certifications_and_more`. Both share a numeric prefix with a checked-in migration but are distinct recorded identities. The checked-in graph contains `0009_collegecorrectionreport_examcutoff` → `0010_coursealias_coursepublicmapping_offeringfeeschedule_and_more` → `0011_college_placement_fields`. The two drift migration filenames were absent from checked-in paths, reachable Git history/reflog path inventory and the inspected candidate workspace copies. No original migration body or author record was recovered. The first names `category_id` and `education_requirements` and the second names `career_growth` and `career_certifications`; assignment of all remaining fields to a specific migration still requires recovery or deployment records. The field purpose below is inferred from schema names, adjacent fields and present consumers. [Current Core migration directory](../../Path_Up/pathup_backend/colleges/migrations) · [Audit schema and live history](../../docs/PATHUP_DATABASE_AUDIT.md)

The clean V2 baseline replays only the tracked Django graph on a fresh database. The isolated backup restore retains actual history for forensic comparison. Never combine the restored schema with the clean V2 ledger, or create fake migration entries to hide the difference. The audit's strict-mode `trending` insertion hazard is explained by the DB-only required column. The clean baseline excludes this drift field and the new spec projects trending if needed. Phase 2 uses a forward V2 app graph and reviewed explicit career data migrations. No new ORM models assume the live-only columns exist. [Physical schema](PATHUP_DATABASE_V2_PHYSICAL_SCHEMA.md)

## Legacy-column disposition

Phase 1 compared the verified restore to the clean MySQL baseline. Population is **non-NULL / nonempty** with empty trimmed text and empty JSON containers excluded from the second count. Numeric zeros appear in both counts and are called out explicitly. Preserve all raw bytes in the access-controlled archive with version/row attribution. Transform only reviewed values into typed/editorial destination fields. Present dependencies are source observations. The installed legacy SQL columns have no current Django field or ORM read dependency. Static UI and DTO analogues require editorial and shape comparison during transfer.

### Course · 9 fields · 85 rows

| Legacy column | MySQL type | Population | Purpose and present dependency | Disposition |
| --- | --- | --- | --- | --- |
| `about` | `longtext` | 0 / 0 | Course narrative; frontend reads bundled `about` on course detail. | Retire the empty DB field. Place independently approved copy in `Course.overview`. |
| `avg_fees_range` | `varchar(150)` | 0 / 0 | Preformatted price band; Fee Atlas and Finder use offering-level fee projections. | Retire. Derive comparable values from verified schedules. |
| `careers_data` | `json` | 0 / 0 | Embedded career cards/outcomes; frontend displays bundled course career content. | Retire empty field. Rebuild approved typed career links. |
| `eligibility_criteria` | `json` | 0 / 0 | Eligibility rules in a template payload; admissions guidance and offerings carry separate current content. | Retire empty field. Use authority/time-scoped admission requirements. |
| `highlights` | `json` | 0 / 0 | Course page highlight bullets; static catalog equivalent. | Retire empty field. Keep owned descriptions in editorial content. |
| `roadmap` | `json` | 0 / 0 | Course/learning roadmap; static course detail consumes roadmap content. | Retire empty field. Preserve existing static editorial route. |
| `theme_color` | `varchar(20)` | 0 / 0 | Course badge/theme styling; stream styling lives in frontend. | Retire. Presentation ownership stays in UI. |
| `top_colleges_count` | `int` | 85 / 85, all zero | Cached number of leading colleges; course-state facets derive counts from published listings. | Retire counter. Recompute from the approved release. |
| `trending` | `tinyint(1)` | 85 / 85, all false | Featured/trending flag; static frontend course catalog has its own flag. No server default on legacy. | Retire this schema column. Any new ranking/feature flag uses an approved projection or editorial rule. |

### Career · 19 fields · 15 rows

| Legacy column | MySQL type | Population | Purpose and present dependency | Disposition |
| --- | --- | --- | --- | --- |
| `category_id` | `varchar(50)` | 15 / 15 | Editorial career grouping; frontend uses bundled category choices. No declared FK. | Transform to a reviewed category code, retaining raw key. |
| `education_requirements` | `varchar(200)` | 15 / 15 | Career education narrative, distinct from a specific admission rule. | Preserve reviewed editorial text; link verified taxonomy separately. |
| `future_roles` | `json` | 15 / 0 | Successor career titles; static `futureRoles`. | Archive empty shape; retain existing frontend content. |
| `icon` | `varchar(50)` | 0 / 0 | UI icon token; static career UI sets icons. | Retire column. |
| `important_note` | `longtext` | 0 / 0 | Career advisory copy; bundled `importantNote` analogue. | Retire empty field. Preserve owned editorial copy independently. |
| `industries_hiring` | `json` | 15 / 0 | Sector list; static `industriesHiring`. | Archive empty shape. Future import needs defined sector codes or approved editorial labels. |
| `is_right_for_you` | `json` | 15 / 0 | Career-fit guidance, static `isRightForYou`. | Archive empty shape. Retain current frontend content. |
| `theme_color` | `varchar(20)` | 0 / 0 | UI palette token. | Retire column; UI owns styling. |
| `top_roles` | `json` | 15 / 0 | Listed role titles, static `topRoles`. | Archive empty shape. Review substantive `job_roles` separately. |
| `career_growth` | `json` | 15 / 15 | Progression or growth narrative; concept appears in guidance independently. | Preserve private originals and transform verified milestone records with stable ordering. |
| `certifications` | `json` | 15 / 15 | Certification list; static `certifications`. | Preserve and transform reviewed labels/issuers. No mandatory claim without evidence. |
| `cons` | `json` | 15 / 15 | Editorial trade-offs; compare to current detail fit copy. | Preserve order and provenance in guidance. |
| `day_in_life` | `longtext` | 15 / 15 | Typical work narrative. Bundled career detail is separate. | Preserve and transform as attributed editorial text. |
| `job_market` | `json` | 15 / 15 | Demand/outlook content. Existing career fields contain generic demand/salary. | Archive originals and transform sourced, dated metrics or attributed narrative according to shape. |
| `job_roles` | `json` | 15 / 15 | Practice role and title list; `Job` remains a separate current model. | Preserve and map approved roles, revisiting duplicates and identifiers. |
| `pros` | `json` | 15 / 15 | Editorial benefits; compare to the current fit narrative. | Preserve order and provenance in guidance. |
| `roadmap` | `json` | 15 / 15 | Progression or education milestones; compare to current career paths. | Preserve and normalize approved milestones and ordering. |
| `simulation_ideas` | `json` | 15 / 15 | Suggested practice activities; no direct SQL-backed runtime consumer found. | Preserve private originals and import approved editorial exercises later. |
| `tools_and_technologies` | `json` | 15 / 15 | Tools/technology inventory; existing `Skill` links are a separate data set. | Preserve and map approved labels and links with skill taxonomy review. |

### Entrance exam · 11 fields · 0 rows

| Legacy column | MySQL type | Population | Purpose and present dependency | Disposition |
| --- | --- | --- | --- | --- |
| `application_fees` | `varchar(100)` | 0 / 0 | Free-text registration charges; exam guidance uses bundled data. | Retire empty field. Any future amount requires an official cycle source and currency. |
| `category` | `varchar(50)` | 0 / 0 | Exam list grouping; bundled exam catalog categories. | Retire empty field; preserve editorial categorization until a reviewed dictionary. |
| `conducted_by` | `varchar(200)` | 0 / 0 | Exam authority label; static `conductedBy`. | Replace with `Exam.authority` from verified identity. |
| `eligibility` | `longtext` | 0 / 0 | Applicant eligibility narrative; static exam details. | Retire empty field. Version authoritative eligibility by scope. |
| `exam_date_info` | `varchar(200)` | 0 / 0 | Free-text test schedule, static exam date analogue. | Replace with approved `ExamCycle` dates. |
| `exam_level` | `varchar(100)` | 0 / 0 | National/state/institution scope label; guidance lists similar groupings. | Archive empty shape. Use an approved scope/authority relationship if needed. |
| `exam_mode` | `varchar(100)` | 0 / 0 | Delivery mode for an exam occurrence. | Retire empty text field. Introduce controlled cycle metadata when sourced. |
| `expected_registrations` | `varchar(100)` | 0 / 0 | Forecast or count of registrations; no current SQL consumer. | Retire. Future insights require dated methodology and distinct actual/forecast measures. |
| `important_dates` | `json` | 0 / 0 | Structured milestone list; static `importantDates`. | Use verified cycle/window dates when present. |
| `syllabus_details` | `json` | 0 / 0 | Subject or syllabus detail; exam editorial surfaces. | Archive empty shape. Add sourced cycle content through editorial workflow when needed. |
| `theme_color` | `varchar(20)` | 0 / 0 | Exam theme styling. | Retire column. |

## Future transfer and rollback gates

1. Approve an allowlist with exact source and destination columns, key mappings, backup retention and owner for each data family. Generate clean roles, permission natural keys and fresh credentials. Keep session, reset and webhook secrets outside transfer.
2. Export a consistent read-only snapshot plus a source fingerprint, private media manifest and non-sensitive public route inventory. Current Phase 1 backup is database-only. During actual cutover, capture assets and queue/schedule state separately. Use sanitized testing fixtures, never the private restore schema, for regression tests.
3. Reconcile every accepted/rejected batch and mapping. Replay safely through stable import keys with no disabled FK checks. Perform owner acceptance for career text and all live editorial and application integrations. Verify existing references and historical snapshots before moving reads.
4. Load approved catalog records through CMS publication after field-level validation. Wholesale legacy fees, ratings, offerings and exam values stay in quarantine or capture. Gate comparisons and predictions on verified matching scopes. No migration seeds these values into canonical tables.
5. Rehearse reverting to the previous V2-compatible app/release and restoring V2 to a fresh isolated target. Keep V2 as the sole owner of accepted writes after future cutover. Retain the legacy source read-only from this initiative. [Implementation and rollback design](../../docs/PATHUP_CORE_DATABASE_V2_DESIGN.md#9-rollback-procedures)
