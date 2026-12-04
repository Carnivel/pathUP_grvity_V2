# PathUp database and backend audit

**Snapshot** 2 December 2026, Asia/Kolkata · **Database** local `pathup_db`, MySQL 9.6.0 · **Backend** `Path_Up` at `d7ea6e4` · **Parent workspace** `2059217`

## Decision for review

Retain MySQL as the canonical catalog and continue using CMS as the approval boundary. **Use this snapshot for a read-only Intelligence pilot. Hold automated publication, fee comparisons presented as current, and use of local data as a national baseline.** The database has a usable relational foundation, but current data lacks verified coverage, public course identities are disconnected, and live schema history diverges from source.

| Severity | Finding | Verified evidence |
| --- | --- | --- |
| High | Live Core schema and repository migrations have diverged | Two recorded `colleges` migrations have no corresponding files in the checkout. Three Core tables have 39 additional columns. `colleges_course.trending` is `NOT NULL` with no server default and has no current ORM field. |
| High | Fees lack actionable year and provenance | 411 of 411 schedules have the label `legacy-unverifie`. All lack a source and verification time. Three are marked known at ₹80,000 per year, all associated with published colleges. |
| High | Public course IDs do not join to the Core catalog | 78 distinct IDs in the frontend, zero Core public mappings, zero aliases, and slug fallbacks that the repository’s numeric-only course route cannot render. |
| High | Published ratings exceed the display scale | 544 of 838 college ratings exceed five, including all four published colleges. The frontend displays the field on a five-point scale. |
| High | Published catalog and admissions coverage are very limited | Only 4 of 838 colleges are published. There are 16 offerings at three published colleges, all 838 colleges are recorded as Karnataka Private, and both entrance exams and cutoff tables are empty. |
| High | Institutional data requires an access boundary before rollout | Campus attendance views have anonymous throttling and lack explicit permission enforcement in the audited code. Overview, export and marking paths do not establish tenant membership. The six local campus tables are empty. |
| High | Database credentials are embedded in tracked source | Active settings and a tracked settings backup contain credential literals. No secret values are included here. Scope and production exposure were unverified. |
| Medium | Entity identity and taxonomy require steward review | Two same-location college candidate groups contain five records, one university candidate pair serves nine colleges, and four normalized course duplicate groups cover 32 offerings. |
| Medium | Live search parity is unverified | The configured Meilisearch service refused the GET connection. The MySQL source expects four documents. Both local reindex-job and changelog tables contain zero rows. |

**Severity meanings** High indicates a rollout blocker for the affected capability or a material integrity, privacy, or public-data risk. Medium indicates a correction or control gap that needs planned review. Low indicates a maintenance or coverage improvement with limited immediate impact. Priority and impact refer to this local snapshot and the checked-out code.

## Scope, access and method

The audit read the backend models, migration files, import paths, CMS adapters, frontend course routes, and local architecture documents. The database pass used the existing backend configuration, read as source data without importing Django settings or starting the app. Local authentication material stayed in process memory. An initial client attempt failed with MySQL error 2002 through its default localhost transport. The sandboxed TCP retry failed with error 2003 and Windows socket error 10013. An approved loopback connection then succeeded with the same configured database credentials. The first successful schema and count snapshot was captured at approximately **19:28 IST**. Subsequent checks used separate short read-only snapshots in the same audit run. Meilisearch was checked by local HTTP GET and returned connection refused (Windows socket error 10061). Its indexed IDs, document fields, settings and freshness could not be verified.

The SQL consisted of `SELECT` queries inside `START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY` followed by rollback. Exact `COUNT(*)` was used for each table. The audit profiled SQL NULLs and trimmed empty text for every column and checked all declared foreign keys using anti-joins. Domain checks covered choices, numeric ranges, years, JSON shapes, fee projections, model drift and identity candidates. Private domains were examined with aggregate queries and schema metadata. The CMS block scan emitted only types and reference counts. Syntax heuristics and normalized matches flag review candidates. External source authenticity, affiliation, regulation, deployed API behavior, media binaries, Redis contents and production state remain unverified.

## 1. Live schema and relational integrity

| Domain | Tables | Exact rows | Empty tables |
| --- | ---: | ---: | ---: |
| Core (`colleges`) | 27 | 2,145 | 13 |
| CMS (`cms`) | 43 | 82 | 31 |
| Institutional (`campus`) | 6 | 0 | 6 |
| Django auth | 6 | 308 | 3 |
| Other Django tables | 4 | 1,114 | 0 |
| **Total** | **86** | **3,649** | **53** |

- All 86 are InnoDB base tables with `utf8mb4_0900_ai_ci` table collation and 847 columns total. The schema exposes 412 indexes, including 152 primary or unique indexes, and 52 check constraints. The connection reported `REPEATABLE-READ`, `foreign_key_checks=1`, and strict SQL mode. No views, triggers, routines or scheduled events were visible to the account in schema metadata.
- All 138 declared foreign keys were checked. **Zero dangling populated references across 4,985 populated FK instances.** SQL reports `NO ACTION` for update and delete across all 138. Django’s `CASCADE`, `SET_NULL` and `PROTECT` behavior is defined separately in application code. All 411 offerings have both parents, and all 85 courses have a degree, a specialisation and a stream through their specialisation.
- Nullable parents still weaken future enforcement. MySQL’s unique pairs on `Course(degree,specialization)` and `CollegeCourse(college,course)` can admit repeat combinations with NULL. All currently populated pairs are unique. The single student review has a college and no optional course link. All campus relations are empty, so same-batch integrity had zero exercised rows.
- The relational design separates degrees, streams, specialisations, offerings, universities, careers, skills and CMS revisions. Intentional denormalization includes cached offering fee fields, shared taxonomy duration and offering overrides, placement fields at multiple levels, and search/cache projections. Text fields for location, recruiters and cutoff summaries and JSON for display content require explicit ownership and validation when reused in Intelligence. `CollegeCourse.aicte_id` repeats the parent’s identifier for 395 rows. The remaining 16 are blank and the populated pairs agree.
- Database checks mainly enforce nonnegative integer fields and simple constraints. They do not enforce rating bounds, a positive course duration, controlled academic years, valid fee status and amount combinations, one current fee schedule per offering, or a complete cutoff fact key. `source_proposal_id` is an indexed integer without an FK. CMS also uses typed and numeric references in snapshots and JSON, which require application-level verification. Audit logs and immutable revisions need historical-reference semantics.

### Live schema drift

Table inventories match the 6 campus, 39 CMS and 23 Core models plus their generated join tables. The source and database list agree for all campus migrations (1/1) and CMS migrations (8/8). All 11 current Core migration files appear in live history, with these two additional applied names:

- `0009_career_category_id_career_education_requirements_and_more`
- `0010_career_career_growth_career_certifications_and_more`

The live-only columns are 9 on `colleges_course`, 19 on `colleges_career` and 11 on `colleges_entranceexam`. All 85 course rows have `trending=0` and `top_colleges_count=0`. Their other seven live-only course columns are NULL. Sixteen of the 19 live-only career columns are non-NULL on all 15 rows, including `category_id`, `education_requirements` and `day_in_life`. Some of the non-NULL columns are JSON and can still contain empty containers. Entrance exams have zero rows. Because strict mode is enabled and the current ORM omits `trending`, ordinary course inserts may fail in this schema. This follows from metadata and code comparison. No insert was attempted. Keep career data in the preservation scope and reconcile the two migration histories before any schema or import work. [Core model definitions](../Path_Up/pathup_backend/colleges/models.py) · [Core migration files](../Path_Up/pathup_backend/colleges/migrations)

## 2. Catalog quality and duplicate review

### Colleges and universities

- **Coverage.** There are 834 drafts, four completed colleges, and no archived colleges. 167 colleges have offerings, leaving 671 without any. The 411 offerings are all flagged offered, but 395 belong to draft colleges. The 16 attached to published colleges cover 13 distinct courses.
- **Identity and geography.** All 838 colleges have an AICTE-style identifier, a unique slug, a university FK, and a state. Format and uniqueness alone establish neither current accreditation nor identity. The city field contains 828 distinct values across 838 rows. 580 contain commas, 177 contain a five- or six-digit run, 565 exceed 40 characters, and 744 match at least one address-like token check (comma, 5–6 digit run, road, post, stage, cross or layout). One city is blank. All 838 address lines are blank. Districts have 41 distinct nonblank stored values. Route and filter design should treat addresses, locality, city and district as separate inputs.
- **Completeness and rating.** All 838 are missing coordinates, establishment years, verification and next-review dates, websites, emails, phones, descriptions, NIRF ranks and placement rates. All have empty admissions, scholarship and FAQ containers. Only two colleges have a logo path. The four published records all lack a website and description and match the address-like city heuristic. The rating distribution is 294 at 5.0, 243 at 6.0, 243 at 7.0, 57 at 9.0 and one at 9.5. The source scale is unknown. Re-verify the scale and preserve the raw observations before re-expressing any value. The search formatter derives ranking scores from this field. [Core models](../Path_Up/pathup_backend/colleges/models.py) · [Public rating display](../next_frontend/src/components/college/ReviewsTab.jsx) · [Index formatter](../Path_Up/pathup_backend/colleges/search_service.py)
- **Duplicate review.** Byte-exact college names repeat in 13 groups (28 rows, 15 beyond one per group). Name-only case/punctuation/spacing normalization gives 17 groups (37 rows, 20 excess). Name plus normalized city and state gives two groups (five rows, three excess), all draft and without offerings. Three Acharya Institute of Management and Sciences records have distinct AICTE IDs and share one affiliation. Two SJES College of Management Studies records have distinct AICTE IDs and distinct affiliations. Put both groups in an evidence-based identity review. The inconsistent city field can hide further cross-address matches. No normalized name/city/state duplicates were found among the four published colleges.
- **Universities.** Of 62 rows, all lack an established year, one has no location, and one has no college reference. No byte-exact names repeat. Normalization finds one candidate pair with the same normalized location, `Bidar University, Bidar` and `BIDAR UNIVERSITY BIDAR`, referenced by four and five colleges respectively. Verify the identity, then preserve both source variants and reassign references to a single approved university if confirmed.

### Course taxonomy

Core contains 85 courses, 10 degrees, 71 specialisations and four streams. The stream breakdown is 57 Engineering and Technology courses over 45 specialisations, 16 Management over 16, 10 Design over nine, and two Computer Applications over one. B.A and B.Sc degree rows have no Core course. All courses have at least one offering, but 72 have no current offering at a published college. All 85 course templates have a duration of 4.0 years, blank overview and eligibility summaries, and an empty career-outcomes array. The only two populated offering duration overrides that differ are MCA at 2.0 and BCA at 3.0 years. Another 68 offering durations are absent. Preserve real program-level differences and verify duration before applying annualization.

Four groups (eight courses, four beyond one per group) match when the degree and specialisation labels are lowercased and punctuation and spacing removed. No college currently has offerings against both members of any of these four pairs. There are also three normalized specialisation duplicate groups within the same stream. Exact degree and specialisation FK pairs do not repeat.

| Degree and specialisation variants | Offerings across pair | Recommendation |
| --- | ---: | --- |
| B.Tech, Artificial Intelligence (AI) and Data Science, with single vs double spacing | 21 | Choose a canonical label, preserve the slug aliases, and verify the related no-parenthetical variant separately. |
| B.Tech, Aerospace Engineering and Aero Space Engineering | 7 | Confirm equivalence within the degree and preserve its alias. |
| B.Tech, Artificial Intelligence in upper and title case | 2 | Treat case as an alias after source review. |
| M.tech, Aerospace Engineering and Aero Space Engineering | 2 | Preserve M.Tech as a separate degree level when resolving the specialisation. |

`CIVIL ENGINEERING ()` is stored as a degree with one course and one offering. `Augumented Reality/Virtural Reality` is a misspelt specialisation. Agricultural/Agriculture Engineering and Automobile/Automotive Engineering are proposed synonym reviews. Aeronautical and Aerospace remain distinct until a steward confirms equivalence at the relevant institution. The application has an alias merge path that moves noncolliding offerings and archives the duplicate template. For a future collision it leaves the duplicate offering linked to the archived course, so a merge specification needs explicit handling for fees, cutoffs, history and visibility. All 15 careers have skill links (127 links to 105 skills). None has a Core course link. Retain the career and skill data and rebuild verified links when taxonomy is stable. [Catalog apply and alias handling](../Path_Up/pathup_backend/colleges/catalog_apply.py)


## 3. Fees, academic years and admissions

| Live fact | Count and interpretation |
| --- | --- |
| Offerings and current fee schedules | 411 offerings, 411 schedules, exactly one current schedule per offering and zero historical schedules. |
| Academic year | All 411 offerings and schedules store `legacy-unverifie`. Zero schedules have a consecutive `YYYY-YY` or `YYYY-YYYY` value. The backfill command defaults to `legacy-unverified` and slices it to 16 characters, consistent with the stored value. |
| Tuition | 408 unknown. Three are marked known at ₹80,000 with period `per_year`. They represent three of the 16 public offerings. The other 13 have unknown tuition. No negative, confirmed-zero or on-enquiry amounts occur. |
| Hostel and components | All 411 hostel statuses are unknown and amounts are NULL. Development, exam and other fee amounts are NULL in all 411 schedules. |
| Provenance | All 411 schedules lack a source URL, source proposal and verification timestamp. None of the three positive prices has dated primary evidence in MySQL. |
| Schedule/cache alignment | Zero differences for year, billing period, tuition status/amount, hostel status/amount and normalized annual tuition across the 411 current schedule and offering pairs. Independent recalculation also found zero differences. |
| Admission intake | 411 of 411 offerings have positive seat intake. Values range from 6 to 1,000 with a raw sum of 29,683 and three rows above 500. Every offering has `Full-Time` mode. The data has no dated intake snapshot, so the sum is not a verified seat total for any year or quota. |
| Admissions evidence | Zero rows in `EntranceExam` and `ExamCutoff`. All 411 offerings lack an exam FK, exam requirements and legacy cutoff rank text. There are zero observed exam years, rounds, categories, gender pools or quotas. |

The fee table has a unique constraint on offering and academic year. This supports one schedule per year but cannot represent multiple cohorts or quota-specific fees for the same offering/year. Current-flag uniqueness is maintained by application logic. The amount fields have no explicit currency or period provenance. The computation treats semesters as two per year and annualizes both full-program and one-time amounts by duration, defaulting to one when duration is unavailable. Preserve raw units and separate recurring tuition from one-time charges before claiming comparability. The legacy backfill classifies positive amounts as known, while CMS and import code can default missing years to `2026-27`. For Intelligence, retain an explicit missing year, guard against presenting undated amounts as current, and record verified, effective academic years separately from record timestamps. [Fee backfill](../Path_Up/pathup_backend/colleges/management/commands/backfill_offering_fee_schedules.py) · [Core publish and fee projection](../Path_Up/pathup_backend/colleges/catalog_apply.py) · [Bulk importers](../Path_Up/pathup_backend/colleges/importers.py) · [Public fee serializers](../Path_Up/pathup_backend/colleges/serializers.py)

The cutoff model currently defines exam, offering, year, round, category, gender, quota and opening/closing ranks. Quota choices cover All India, Home State and Other State. There is no unique fact key across those dimensions and no database check for valid rank ordering. Establish counselling authority, exam cycle, programme/campus identity, round, seat pool, quota and category dictionaries with their definitions before loading any ranks. Treat labelled, dated, sourced intake and ranks as distinct observations. Current coverage cannot support quota or cutoff recommendations.

## 4. CMS, public IDs, search and privacy

### CMS and public catalog identities

- The live CMS contains eight articles (four published and four draft), nine revisions (five approved/frozen and four draft), four assets and four categories. Each published article has a frozen approved revision, each working pointer belongs to its article, and there are zero cross-article or out-of-order base revisions. One approved/frozen revision is outside current published pointers. This can represent retained history. The three CMS revision join tables, claim evidence, educational data snapshots and Core proposal/snapshot/outbox tables all contain zero rows.
- An aggregate scan of nine revision bodies found 47 top-level blocks, all stored in arrays, and zero integer Core references in the inspected college, course and offering ID keys. No saved link-scan results are populated. This check covers structured references, with live internal hyperlinks and deployed frontends outside scope. Future dependency checks must also include inline links, cached routes, archived revisions, redirects, assets and historical snapshots. Both CMS redirect tables are empty.
- All 78 static frontend course IDs are distinct. Using the repository’s course-name normalizer directly against the 85 Core labels yielded eight frontend label matches (three ambiguous) and 70 unmatched. These are name matches only. The six frontend streams and four Core streams are different classifications. There are zero persisted active public mappings, and all 85 Core courses therefore lack one. The Core filter and SEO endpoint depend on those mappings for numeric public IDs. The CMS adapter falls back to `/courses/{core-slug}` whereas the frontend detail route looks up only static numeric IDs. A published CMS course-card link using that fallback would fail the checked-in route lookup.
- Preserve the frontend numeric ID contract, the CMS article public ID/slug contract, and stable internal entity IDs. Introduce reviewed crosswalks that record aliases, canonical IDs, effective redirects, and deliberate exclusions. Preserve all public URL evidence before merging. Avoid assuming a match solely because a normalizer returns one candidate. [Public mapping and resolver](../Path_Up/pathup_backend/colleges/views.py) · [Course SEO fallbacks](../Path_Up/pathup_backend/colleges/seo_views.py) · [CMS Core adapter](../Path_Up/pathup_backend/cms/core_adapter.py) · [Frontend catalog](../next_frontend/src/data/coursesData.js) · [Frontend detail route](../next_frontend/src/app/courses/%5Bslug%5D/page.jsx)

### Search and derivative data

The canonical index population is `College.published` (completed and unarchived), yielding four expected integer-ID documents. The projection flattens college, university, course labels and ranking. Its formatter loops through all related offerings without directly filtering withdrawn offerings or archived courses. The snapshot has neither withdrawn offerings nor archived courses, so the source risk is prospective. Signal/Celery paths handle selected changes, and the CMS outbox and reindex service provide retry, catch-up and index swap mechanisms. Zero local outbox events or attempts, reindex jobs or changelog rows provide no runtime proof of convergence. Meilisearch and the Redis-derived SEO/cache view are unverified. A future approved validation should compare exact ID sets, published status, expected terms and ranking fields, and verify successful propagation after a publish, withdrawal and taxonomy change. [Search formatter and rebuild](../Path_Up/pathup_backend/colleges/search_service.py) · [Django signals](../Path_Up/pathup_backend/colleges/signals.py) · [CMS outbox](../Path_Up/pathup_backend/cms/outbox.py)

### Security and data separation

- The repository includes tracked runtime settings and a tracked backup with hardcoded local credential configuration. Treat them as exposure candidates. Confirm credential scope, rotate if applicable, and put credentials behind a restricted read-only audit identity and runtime secret configuration as separate approved operational work. No grants or credential values are reproduced in this report. [Tracked application settings](../Path_Up/pathup_backend/pathup_backend/settings.py)
- Campus attendance views rely on throttling without explicit authentication or tenant-membership checks in the checked-in views or global REST permission settings. The overview, export and attendance mutation paths accept batch selection by ID. The marking view validates that submitted students belong to the batch, while the database’s separate session and student FKs cannot guarantee the same batch on every write path. The local attendance and lead tables have zero records. Treat tenant authorization as a deployment gate and keep all campus, auth and CMS security data outside Intelligence ingestion. This is a source finding. No live route was exercised. [Campus views](../Path_Up/pathup_backend/campus/views.py) · [Campus models](../Path_Up/pathup_backend/campus/models.py)

## 5. PathUp Intelligence readiness

| Proposed capability | Readiness from this audit | Decision |
| --- | --- | --- |
| Canonical identity and discovery | Partial. Slugs, AICTE-style identifiers, FK hierarchy and stable numeric database IDs exist. University identity, city typing, course identity and frontend crosswalks need work. | Pilot with a vetted cohort and mandatory human resolution for ambiguous matches. |
| Verified source registry and repeatable acquisition | Gap. CMS proposal evidence exists in the schema, but is empty here. No dedicated Intelligence source registry, raw observation store or research job schema was found. | Build private staging for sources, rights, dated artifacts, parsing versions, raw observations and field-level evidence. |
| Validation and taxonomy | Partial. Existing importers and CMS apply logic normalize several forms. The live catalog still has duplicate label groups, unverified duration and geographic fields, and missing coverage. | Version dictionaries and normalization rules. Preserve raw observations, field conflict reasons and steward decisions. |
| Historical fees and admissions | Blocked for verified public outputs. No verified year/currency evidence or admissions facts. | Store effective cycles and cohort dimensions with source provenance. Require verified samples before fee or cutoff recommendations. |
| Controlled handoff and publication | Partial. CMS has proposal/evidence, optimistic version and transactional apply patterns, version snapshots and an outbox. Local tables are empty. | Reuse the reviewed handoff. Require idempotency, conflict handling, actor attribution and publication checks in staging. |
| Search, SEO and analytics | Partial. Search is disposable derived state, and the local runtime could not be inspected. Public ID mismatch and thin coverage limit Insights. | Release derived data after exact parity, crosswalk and live route checks. |
| Public research and tenant privacy | Guard required. Shared MySQL holds CMS security and Campus domains. | Keep research credentials and data access scoped to approved Core and staging surfaces. Keep student, attendance, login, reset and session data segregated. |

The local findings supersede older documentation that describes CMS and fee scheduling as absent. They remain consistent with the target separation of Intelligence research, Core ownership and CMS approval. [Intelligence architecture](07_PATHUP_INTELLIGENCE_ARCHITECTURE.md) · [Database design baseline](08_DATABASE_DESIGN.md) · [CMS proposal workflow](../Path_Up/pathup_backend/cms/proposal_services.py)

## 6. Recommended disposition and remediation roadmap

| Disposition | Proposal for review |
| --- | --- |
| **Retain** | Keep identity records for 838 colleges and 62 universities, the 85 course and 411 offering relations, career/skill data and CMS content/history. Keep raw legacy fee observations and both public ID namespaces. Preserve all live-only career data and assess populated legacy fields as part of reconciliation. |
| **Correct** | Prioritize the four published colleges for verified rating scale, contact/website, city/address, ownership and affiliation checks. Correct taxonomy spelling, degree type, durations and field provenance. Replace the legacy-year marker in public views with explicit unverified status under an approved policy. |
| **Merge** | Verify the Bidar University candidates and four course groups before selecting canonical IDs. Resolve college clusters from source evidence, including distinct AICTE identifiers, campus scope and competing affiliation claims. Merge only after reference, alias and historical data impact review. |
| **Archive** | Preserve superseded tiers, legacy fee snapshots and duplicate templates with lineage and effective dates after review. The unreferenced university is an archive candidate only after confirming its identity and retention requirements. Apply separate retention to audit, session and security records. |
| **Rebuild** | Build the public course crosswalk, verified fee and admission facts, course/career links and Intelligence research provenance. Rebuild the disposable Meilisearch and Redis SEO projections when canonical corrections and route changes are approved and validated. |

| Sequence | Suggested owner | Acceptance evidence |
| --- | --- | --- |
| **P0 · Protect canonical data** | Backend and operations | Recover the origins of the two extra migrations, reconcile all 39 extra columns, and test a clean build and an upgrade on an isolated copy. Preserve the 15 career rows and confirm the legacy course insert hazard is resolved there. Review secret scope and enforce the campus access boundary before storing tenant data. |
| **P0 · Review public facts** | Catalog stewards | Verify or remove from display the four ratings and three undated positive tuition amounts. Record source, scale, unit, effective year and review decision. Resolve address-like city fields before relying on local search facets. |
| **P1 · Resolve catalog identities** | Catalog and CMS | Approve or reject candidate groups, retain previous IDs and URLs, classify all 78 public IDs, and validate all retained public routes and CMS references across draft and published states. |
| **P1 · Establish domain constraints** | Database and Core | Introduce authoritative facility/placement/fee provenance rules, valid dates and statuses, one selected current price for the chosen cohort grain, and a unique cutoff fact grain. Acceptance includes zero FK orphans, no active required NULLs, no ambiguous uncontrolled IDs, and exact fee projection reconciliation. |
| **P2 · Pilot Intelligence** | Research and editorial | Register sources, stage a small sourced college/programme cohort, record raw and normalized observations, and exercise human review, rejection, idempotent handoff, conflict and rollback in a segregated environment. Confirm that staging and publishing permissions are distinct. |
| **P2 · Verify derivatives and expand** | Search and Insights | Confirm expected published-ID parity and field parity, redirects, empty-state behavior, and index/cache convergence. Expand geographic or admissions coverage only with explicit scope and dated evidence. |

All dispositions and roadmap items are recommendations for review. This audit created only this Markdown report. No data or schema changes, migrations, imports, index rebuilds, backend edits or cleanup were performed.


## Appendix A. Table-wise exact record counts

Counts are from the initial consistent snapshot. Django admin, authentication, session and campus rows are represented only by counts. FK counts in the index below are outbound constraints.

| Domain | Table | Rows | Columns | Indexes | Outbound FKs |
| --- | --- | ---: | ---: | ---: | ---: |
| Auth | `auth_group` | 11 | 2 | 2 | 0 |
| Auth | `auth_group_permissions` | 0 | 3 | 3 | 2 |
| Auth | `auth_permission` | 296 | 4 | 2 | 1 |
| Auth | `auth_user` | 1 | 11 | 2 | 0 |
| Auth | `auth_user_groups` | 0 | 3 | 3 | 2 |
| Auth | `auth_user_user_permissions` | 0 | 3 | 3 | 2 |
| Campus | `campus_academicbatch` | 0 | 5 | 2 | 1 |
| Campus | `campus_attendancerecord` | 0 | 5 | 4 | 2 |
| Campus | `campus_attendancesession` | 0 | 7 | 3 | 1 |
| Campus | `campus_campusstudent` | 0 | 7 | 2 | 1 |
| Campus | `campus_institution` | 0 | 9 | 3 | 0 |
| Campus | `campus_institutiondemolead` | 0 | 9 | 1 | 0 |
| CMS | `cms_articlecomment` | 0 | 12 | 9 | 5 |
| CMS | `cms_articlerevision` | 9 | 44 | 15 | 10 |
| CMS | `cms_articlerevision_related_colleges` | 0 | 3 | 3 | 2 |
| CMS | `cms_articlerevision_related_courses` | 0 | 3 | 3 | 2 |
| CMS | `cms_articlerevision_tags` | 0 | 3 | 3 | 2 |
| CMS | `cms_assetfileversion` | 0 | 14 | 6 | 2 |
| CMS | `cms_claimevidence` | 0 | 18 | 6 | 3 |
| CMS | `cms_cmsnotification` | 0 | 11 | 5 | 1 |
| CMS | `cms_cmssetting` | 3 | 5 | 3 | 1 |
| CMS | `cms_contentcategory` | 4 | 9 | 5 | 1 |
| CMS | `cms_contenttag` | 0 | 5 | 4 | 1 |
| CMS | `cms_coreversionsnapshot` | 0 | 10 | 7 | 2 |
| CMS | `cms_dataproposal` | 0 | 34 | 20 | 10 |
| CMS | `cms_deliveryoutboxattempt` | 0 | 10 | 3 | 2 |
| CMS | `cms_deliveryoutboxevent` | 0 | 15 | 9 | 1 |
| CMS | `cms_editorialarticle` | 8 | 24 | 19 | 5 |
| CMS | `cms_editorialarticle_tags` | 0 | 3 | 3 | 2 |
| CMS | `cms_editorialasset` | 4 | 21 | 8 | 2 |
| CMS | `cms_editorialauditlog` | 13 | 13 | 9 | 3 |
| CMS | `cms_editorialauthorprofile` | 3 | 9 | 3 | 2 |
| CMS | `cms_editorialtask` | 0 | 14 | 9 | 4 |
| CMS | `cms_educationaldatasnapshot` | 0 | 13 | 9 | 3 |
| CMS | `cms_importbatchrecord` | 0 | 12 | 4 | 1 |
| CMS | `cms_loginauditevent` | 15 | 8 | 5 | 1 |
| CMS | `cms_notfoundevent` | 0 | 7 | 5 | 1 |
| CMS | `cms_passwordresetrequest` | 0 | 6 | 4 | 1 |
| CMS | `cms_previewgrant` | 0 | 8 | 6 | 3 |
| CMS | `cms_proposalevidence` | 0 | 15 | 7 | 4 |
| CMS | `cms_redirectrule` | 0 | 10 | 4 | 1 |
| CMS | `cms_rolepermissionmatrix` | 8 | 5 | 3 | 1 |
| CMS | `cms_searchindexchangelog` | 0 | 4 | 3 | 0 |
| CMS | `cms_searchreindexjob` | 0 | 14 | 5 | 1 |
| CMS | `cms_seolandingpage` | 0 | 16 | 4 | 1 |
| CMS | `cms_slugredirect` | 0 | 4 | 3 | 1 |
| CMS | `cms_staticpage` | 0 | 13 | 4 | 1 |
| CMS | `cms_usereditorialscope` | 1 | 6 | 4 | 2 |
| CMS | `cms_userinvitation` | 0 | 14 | 6 | 2 |
| CMS | `cms_usersecurityprofile` | 1 | 14 | 4 | 1 |
| CMS | `cms_usersessionrecord` | 13 | 15 | 8 | 2 |
| CMS | `cms_verificationcomment` | 0 | 6 | 4 | 2 |
| CMS | `cms_webhookdelivery` | 0 | 13 | 7 | 2 |
| CMS | `cms_webhookdeliveryattempt` | 0 | 10 | 2 | 1 |
| CMS | `cms_webhookendpoint` | 0 | 10 | 3 | 1 |
| Core | `colleges_accreditation` | 0 | 3 | 1 | 0 |
| Core | `colleges_career` | 15 | 29 | 3 | 0 |
| Core | `colleges_career_courses` | 0 | 3 | 3 | 2 |
| Core | `colleges_career_skills` | 127 | 3 | 3 | 2 |
| Core | `colleges_college` | 838 | 42 | 23 | 1 |
| Core | `colleges_college_accreditations` | 0 | 3 | 3 | 2 |
| Core | `colleges_college_facilities` | 0 | 3 | 3 | 2 |
| Core | `colleges_collegecorrectionreport` | 0 | 10 | 3 | 1 |
| Core | `colleges_collegecourse` | 411 | 23 | 12 | 3 |
| Core | `colleges_collegeimage` | 3 | 6 | 2 | 1 |
| Core | `colleges_collegevideo` | 2 | 4 | 2 | 1 |
| Core | `colleges_course` | 85 | 21 | 5 | 2 |
| Core | `colleges_coursealias` | 0 | 5 | 4 | 2 |
| Core | `colleges_coursepublicmapping` | 0 | 8 | 6 | 1 |
| Core | `colleges_degree` | 10 | 3 | 3 | 0 |
| Core | `colleges_entranceexam` | 0 | 15 | 3 | 0 |
| Core | `colleges_examcutoff` | 0 | 10 | 8 | 2 |
| Core | `colleges_facility` | 0 | 2 | 2 | 0 |
| Core | `colleges_job` | 0 | 7 | 3 | 1 |
| Core | `colleges_offeringfeeschedule` | 411 | 18 | 8 | 1 |
| Core | `colleges_placement` | 0 | 8 | 2 | 1 |
| Core | `colleges_skill` | 105 | 5 | 2 | 0 |
| Core | `colleges_specialization` | 71 | 4 | 4 | 1 |
| Core | `colleges_stream` | 4 | 3 | 3 | 0 |
| Core | `colleges_studentreview` | 1 | 13 | 4 | 2 |
| Core | `colleges_systemversioncounter` | 0 | 3 | 1 | 0 |
| Core | `colleges_university` | 62 | 4 | 2 | 0 |
| Django | `django_admin_log` | 998 | 8 | 3 | 2 |
| Django | `django_content_type` | 74 | 3 | 2 | 0 |
| Django | `django_migrations` | 40 | 4 | 1 | 0 |
| Django | `django_session` | 2 | 3 | 2 | 0 |

## Appendix B. Physical schema, field profiles and relationships

Each table lists all columns, including live-only legacy columns, and all outbound relationships. “Default” records whether MySQL exposes a non-NULL server default. These flags exclude Django application defaults. “Blank” is a trimmed empty SQL string for text/character fields and a dash for other types. Empty JSON arrays and objects are covered by domain checks above. Counts on empty tables are zero by definition. Every FK lists the total populated child references checked and the dangling count. All targets are within `pathup_db` and all rules are `NO ACTION` on update and delete. All indexes were visible BTREE indexes. Columns with text collation use the table default unless listed otherwise. None of this inventory contains row values.

The aggregate model-choice check compared 40 resolvable choices to the literal Django definitions with zero off-list values. The webhook delivery status uses a referenced choice definition and its empty table supplies zero possible violations. Empty-table validations give no assurance about future loads.

<details>
<summary><code>auth_group</code> · 11 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `int` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(150)` | No | — | — | 0 | 0 |

**Indexes**

- `name` (unique) on `name`
- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>auth_group_permissions</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `group_id` | `int` | No | — | — | 0 | — |
| `permission_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` (non-unique) on `permission_id`
- `auth_group_permissions_group_id_permission_id_0cd325b0_uniq` (unique) on `group_id, permission_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` joins `permission_id` to `auth_permission(id)` · 0 populated, 0 dangling.
- `auth_group_permissions_group_id_b120cbf9_fk_auth_group_id` joins `group_id` to `auth_group(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>auth_permission</code> · 296 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `int` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(255)` | No | — | — | 0 | 0 |
| `content_type_id` | `int` | No | — | — | 0 | — |
| `codename` | `varchar(100)` | No | — | — | 0 | 0 |

**Indexes**

- `auth_permission_content_type_id_codename_01ab375a_uniq` (unique) on `content_type_id, codename`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `auth_permission_content_type_id_2f476e4b_fk_django_co` joins `content_type_id` to `django_content_type(id)` · 296 populated, 0 dangling.

</details>


<details>
<summary><code>auth_user</code> · 1 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `int` | No | — | `auto_increment` | 0 | — |
| `password` | `varchar(128)` | No | — | — | 0 | 0 |
| `last_login` | `datetime(6)` | Yes | — | — | 0 | — |
| `is_superuser` | `tinyint(1)` | No | — | — | 0 | — |
| `username` | `varchar(150)` | No | — | — | 0 | 0 |
| `first_name` | `varchar(150)` | No | — | — | 0 | 0 |
| `last_name` | `varchar(150)` | No | — | — | 0 | 0 |
| `email` | `varchar(254)` | No | — | — | 0 | 0 |
| `is_staff` | `tinyint(1)` | No | — | — | 0 | — |
| `is_active` | `tinyint(1)` | No | — | — | 0 | — |
| `date_joined` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `PRIMARY` (primary) on `id`
- `username` (unique) on `username`

</details>


<details>
<summary><code>auth_user_groups</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `user_id` | `int` | No | — | — | 0 | — |
| `group_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `auth_user_groups_group_id_97559544_fk_auth_group_id` (non-unique) on `group_id`
- `auth_user_groups_user_id_group_id_94350c0c_uniq` (unique) on `user_id, group_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `auth_user_groups_group_id_97559544_fk_auth_group_id` joins `group_id` to `auth_group(id)` · 0 populated, 0 dangling.
- `auth_user_groups_user_id_6a12ed8b_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>auth_user_user_permissions</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `user_id` | `int` | No | — | — | 0 | — |
| `permission_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `auth_user_user_permi_permission_id_1fbb5f2c_fk_auth_perm` (non-unique) on `permission_id`
- `auth_user_user_permissions_user_id_permission_id_14a6b632_uniq` (unique) on `user_id, permission_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `auth_user_user_permi_permission_id_1fbb5f2c_fk_auth_perm` joins `permission_id` to `auth_permission(id)` · 0 populated, 0 dangling.
- `auth_user_user_permissions_user_id_a95ead1b_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>campus_academicbatch</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(150)` | No | — | — | 0 | 0 |
| `department` | `varchar(150)` | No | — | — | 0 | 0 |
| `academic_year` | `varchar(20)` | No | — | — | 0 | 0 |
| `institution_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `campus_academicbatch_institution_id_name_acad_48e0afc3_uniq` (unique) on `institution_id, name, academic_year`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `campus_academicbatch_institution_id_1bf1b140_fk_campus_in` joins `institution_id` to `campus_institution(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>campus_attendancerecord</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `status` | `varchar(15)` | No | — | — | 0 | 0 |
| `remarks` | `varchar(255)` | No | — | — | 0 | 0 |
| `session_id` | `bigint` | No | — | — | 0 | — |
| `student_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `campus_attendancerec_student_id_8da62bf4_fk_campus_ca` (non-unique) on `student_id`
- `campus_attendancerecord_session_id_student_id_d0755cb0_uniq` (unique) on `session_id, student_id`
- `campus_attendancerecord_status_9b6cfff4` (non-unique) on `status`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `campus_attendancerec_session_id_d50d5365_fk_campus_at` joins `session_id` to `campus_attendancesession(id)` · 0 populated, 0 dangling.
- `campus_attendancerec_student_id_8da62bf4_fk_campus_ca` joins `student_id` to `campus_campusstudent(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>campus_attendancesession</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `date` | `date` | No | — | — | 0 | — |
| `subject_name` | `varchar(150)` | No | — | — | 0 | 0 |
| `period_label` | `varchar(50)` | No | — | — | 0 | 0 |
| `marked_by` | `varchar(150)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `batch_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `campus_attendancesession_batch_id_date_subject_na_d79e5111_uniq` (unique) on `batch_id, date, subject_name, period_label`
- `campus_attendancesession_date_0398fa1b` (non-unique) on `date`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `campus_attendanceses_batch_id_36bde109_fk_campus_ac` joins `batch_id` to `campus_academicbatch(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>campus_campusstudent</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `roll_number` | `varchar(40)` | No | — | — | 0 | 0 |
| `full_name` | `varchar(200)` | No | — | — | 0 | 0 |
| `email` | `varchar(254)` | No | — | — | 0 | 0 |
| `phone` | `varchar(30)` | No | — | — | 0 | 0 |
| `is_active` | `tinyint(1)` | No | — | — | 0 | — |
| `batch_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `campus_campusstudent_batch_id_roll_number_b4344e30_uniq` (unique) on `batch_id, roll_number`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `campus_campusstudent_batch_id_170f46ff_fk_campus_ac` joins `batch_id` to `campus_academicbatch(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>campus_institution</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(255)` | No | — | — | 0 | 0 |
| `slug` | `varchar(255)` | No | — | — | 0 | 0 |
| `code` | `varchar(40)` | No | — | — | 0 | 0 |
| `city` | `varchar(100)` | No | — | — | 0 | 0 |
| `state` | `varchar(100)` | No | — | — | 0 | 0 |
| `institution_type` | `varchar(20)` | No | — | — | 0 | 0 |
| `min_attendance_pct` | `decimal(5,2)` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `code` (unique) on `code`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

</details>


<details>
<summary><code>campus_institutiondemolead</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `institution_name` | `varchar(255)` | No | — | — | 0 | 0 |
| `contact_name` | `varchar(150)` | No | — | — | 0 | 0 |
| `email` | `varchar(254)` | No | — | — | 0 | 0 |
| `phone` | `varchar(30)` | No | — | — | 0 | 0 |
| `institution_type` | `varchar(40)` | No | — | — | 0 | 0 |
| `student_count` | `varchar(50)` | No | — | — | 0 | 0 |
| `notes` | `longtext` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>cms_articlecomment</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `block_id` | `varchar(80)` | No | — | — | 0 | 0 |
| `body` | `longtext` | No | — | — | 0 | 0 |
| `is_resolved` | `tinyint(1)` | No | — | — | 0 | — |
| `resolved_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `article_id` | `bigint` | No | — | — | 0 | — |
| `author_id` | `int` | Yes | — | — | 0 | — |
| `parent_id` | `bigint` | Yes | — | — | 0 | — |
| `resolved_by_id` | `int` | Yes | — | — | 0 | — |
| `revision_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_art_comment_rev_blk_idx` (non-unique) on `revision_id, block_id, is_resolved`
- `cms_articlecomment_article_id_d001c890_fk_cms_edito` (non-unique) on `article_id`
- `cms_articlecomment_author_id_75dd8188_fk_auth_user_id` (non-unique) on `author_id`
- `cms_articlecomment_block_id_555f6cd3` (non-unique) on `block_id`
- `cms_articlecomment_created_at_ba2100e9` (non-unique) on `created_at`
- `cms_articlecomment_is_resolved_4da1cdd6` (non-unique) on `is_resolved`
- `cms_articlecomment_parent_id_26cab58f_fk_cms_articlecomment_id` (non-unique) on `parent_id`
- `cms_articlecomment_resolved_by_id_38228fb9_fk_auth_user_id` (non-unique) on `resolved_by_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_articlecomment_article_id_d001c890_fk_cms_edito` joins `article_id` to `cms_editorialarticle(id)` · 0 populated, 0 dangling.
- `cms_articlecomment_author_id_75dd8188_fk_auth_user_id` joins `author_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_articlecomment_parent_id_26cab58f_fk_cms_articlecomment_id` joins `parent_id` to `cms_articlecomment(id)` · 0 populated, 0 dangling.
- `cms_articlecomment_resolved_by_id_38228fb9_fk_auth_user_id` joins `resolved_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_articlecomment_revision_id_64b9d2b5_fk_cms_artic` joins `revision_id` to `cms_articlerevision(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_articlerevision</code> · 9 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `revision_number` | `int unsigned` | No | — | — | 0 | — |
| `draft_version` | `int unsigned` | No | — | — | 0 | — |
| `is_frozen` | `tinyint(1)` | No | — | — | 0 | — |
| `workflow_status` | `varchar(30)` | No | — | — | 0 | 0 |
| `proposed_slug` | `varchar(220)` | No | — | — | 0 | 0 |
| `title` | `varchar(260)` | No | — | — | 0 | 0 |
| `description` | `longtext` | No | — | — | 0 | 3 |
| `reading_time` | `varchar(40)` | No | — | — | 0 | 0 |
| `featured_image_url` | `varchar(500)` | No | — | — | 0 | 4 |
| `body_blocks` | `json` | No | — | — | 0 | — |
| `faqs` | `json` | No | — | — | 0 | — |
| `related_guide_slugs` | `json` | No | — | — | 0 | — |
| `seo_title` | `varchar(160)` | No | — | — | 0 | 4 |
| `seo_description` | `varchar(320)` | No | — | — | 0 | 4 |
| `canonical_path` | `varchar(255)` | No | — | — | 0 | 4 |
| `noindex` | `tinyint(1)` | No | — | — | 0 | — |
| `ai_provenance` | `json` | No | — | — | 0 | — |
| `submitted_at` | `datetime(6)` | Yes | — | — | 4 | — |
| `reviewed_at` | `datetime(6)` | Yes | — | — | 4 | — |
| `review_decision_note` | `longtext` | No | — | — | 0 | 4 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `base_revision_id` | `bigint` | Yes | — | — | 8 | — |
| `created_by_id` | `int` | Yes | — | — | 5 | — |
| `reviewed_by_id` | `int` | Yes | — | — | 8 | — |
| `submitted_by_id` | `int` | Yes | — | — | 8 | — |
| `category_id` | `bigint` | Yes | — | — | 3 | — |
| `article_id` | `bigint` | No | — | — | 0 | — |
| `featured_asset_id` | `bigint` | Yes | — | — | 4 | — |
| `author_profile_id` | `bigint` | Yes | — | — | 5 | — |
| `edited_by_user_ids` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `block_schema_version` | `smallint unsigned` | No | — | — | 0 | — |
| `focus_keyword` | `varchar(160)` | No | — | — | 0 | 9 |
| `language` | `varchar(16)` | No | — | — | 0 | 0 |
| `link_scan_results` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `related_keywords` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `schema_types` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `target_cities` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `target_states` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `featured_asset_version_id` | `bigint` | Yes | — | — | 9 | — |
| `og_description` | `varchar(320)` | No | — | — | 0 | 9 |
| `og_image_asset_id` | `bigint` | Yes | — | — | 9 | — |
| `og_title` | `varchar(160)` | No | — | — | 0 | 9 |

**Indexes**

- `cms_articlerevision_author_profile_id_3b2063fe_fk_cms_edito` (non-unique) on `author_profile_id`
- `cms_articlerevision_base_revision_id_d4f53eeb_fk_cms_artic` (non-unique) on `base_revision_id`
- `cms_articlerevision_category_id_6f824c1f_fk_cms_conte` (non-unique) on `category_id`
- `cms_articlerevision_created_by_id_5bb4caa8_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_articlerevision_featured_asset_id_1b72dcf2_fk_cms_edito` (non-unique) on `featured_asset_id`
- `cms_articlerevision_featured_asset_versi_b2e3af70_fk_cms_asset` (non-unique) on `featured_asset_version_id`
- `cms_articlerevision_is_frozen_01995f80` (non-unique) on `is_frozen`
- `cms_articlerevision_og_image_asset_id_866cd9e1_fk_cms_edito` (non-unique) on `og_image_asset_id`
- `cms_articlerevision_proposed_slug_2fad513b` (non-unique) on `proposed_slug`
- `cms_articlerevision_reviewed_by_id_0f6eb2ec_fk_auth_user_id` (non-unique) on `reviewed_by_id`
- `cms_articlerevision_submitted_by_id_aac098cb_fk_auth_user_id` (non-unique) on `submitted_by_id`
- `cms_articlerevision_workflow_status_91470d8b` (non-unique) on `workflow_status`
- `cms_rev_art_status_idx` (non-unique) on `article_id, workflow_status`
- `PRIMARY` (primary) on `id`
- `uniq_cms_article_revision_number` (unique) on `article_id, revision_number`

**Outbound foreign keys**

- `cms_articlerevision_article_id_3aa06fc2_fk_cms_edito` joins `article_id` to `cms_editorialarticle(id)` · 9 populated, 0 dangling.
- `cms_articlerevision_author_profile_id_3b2063fe_fk_cms_edito` joins `author_profile_id` to `cms_editorialauthorprofile(id)` · 4 populated, 0 dangling.
- `cms_articlerevision_base_revision_id_d4f53eeb_fk_cms_artic` joins `base_revision_id` to `cms_articlerevision(id)` · 1 populated, 0 dangling.
- `cms_articlerevision_category_id_6f824c1f_fk_cms_conte` joins `category_id` to `cms_contentcategory(id)` · 6 populated, 0 dangling.
- `cms_articlerevision_created_by_id_5bb4caa8_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 4 populated, 0 dangling.
- `cms_articlerevision_featured_asset_id_1b72dcf2_fk_cms_edito` joins `featured_asset_id` to `cms_editorialasset(id)` · 5 populated, 0 dangling.
- `cms_articlerevision_featured_asset_versi_b2e3af70_fk_cms_asset` joins `featured_asset_version_id` to `cms_assetfileversion(id)` · 0 populated, 0 dangling.
- `cms_articlerevision_og_image_asset_id_866cd9e1_fk_cms_edito` joins `og_image_asset_id` to `cms_editorialasset(id)` · 0 populated, 0 dangling.
- `cms_articlerevision_reviewed_by_id_0f6eb2ec_fk_auth_user_id` joins `reviewed_by_id` to `auth_user(id)` · 1 populated, 0 dangling.
- `cms_articlerevision_submitted_by_id_aac098cb_fk_auth_user_id` joins `submitted_by_id` to `auth_user(id)` · 1 populated, 0 dangling.

**Checks**

- `cms_articlerevision_chk_1` enforces `(revision_number >= 0)`.
- `cms_articlerevision_chk_2` enforces `(draft_version >= 0)`.
- `cms_articlerevision_chk_3` enforces `(block_schema_version >= 0)`.

</details>


<details>
<summary><code>cms_articlerevision_related_colleges</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `articlerevision_id` | `bigint` | No | — | — | 0 | — |
| `college_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_articlerevision__college_id_849f0e78_fk_colleges_` (non-unique) on `college_id`
- `cms_articlerevision_rela_articlerevision_id_colle_e5eabc81_uniq` (unique) on `articlerevision_id, college_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_articlerevision__articlerevision_id_cfc21172_fk_cms_artic` joins `articlerevision_id` to `cms_articlerevision(id)` · 0 populated, 0 dangling.
- `cms_articlerevision__college_id_849f0e78_fk_colleges_` joins `college_id` to `colleges_college(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_articlerevision_related_courses</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `articlerevision_id` | `bigint` | No | — | — | 0 | — |
| `course_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_articlerevision__course_id_de486568_fk_colleges_` (non-unique) on `course_id`
- `cms_articlerevision_rela_articlerevision_id_cours_fea02142_uniq` (unique) on `articlerevision_id, course_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_articlerevision__articlerevision_id_d9cf3b0f_fk_cms_artic` joins `articlerevision_id` to `cms_articlerevision(id)` · 0 populated, 0 dangling.
- `cms_articlerevision__course_id_de486568_fk_colleges_` joins `course_id` to `colleges_course(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_articlerevision_tags</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `articlerevision_id` | `bigint` | No | — | — | 0 | — |
| `contenttag_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_articlerevision__contenttag_id_de1a076e_fk_cms_conte` (non-unique) on `contenttag_id`
- `cms_articlerevision_tags_articlerevision_id_conte_395b3145_uniq` (unique) on `articlerevision_id, contenttag_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_articlerevision__articlerevision_id_4b7a77eb_fk_cms_artic` joins `articlerevision_id` to `cms_articlerevision(id)` · 0 populated, 0 dangling.
- `cms_articlerevision__contenttag_id_de1a076e_fk_cms_conte` joins `contenttag_id` to `cms_contenttag(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_assetfileversion</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `version_number` | `int unsigned` | No | — | — | 0 | — |
| `file` | `varchar(100)` | No | — | — | 0 | 0 |
| `variants_json` | `json` | No | — | — | 0 | — |
| `sha256_hash` | `varchar(64)` | No | — | — | 0 | 0 |
| `mime_type` | `varchar(80)` | No | — | — | 0 | 0 |
| `width` | `int unsigned` | Yes | — | — | 0 | — |
| `height` | `int unsigned` | Yes | — | — | 0 | — |
| `file_size_bytes` | `int unsigned` | Yes | — | — | 0 | — |
| `is_active` | `tinyint(1)` | No | — | — | 0 | — |
| `replaced_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `asset_id` | `bigint` | No | — | — | 0 | — |
| `uploaded_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_assetfileversion_is_active_2ab946d1` (non-unique) on `is_active`
- `cms_assetfileversion_replaced_at_749ab709` (non-unique) on `replaced_at`
- `cms_assetfileversion_sha256_hash_52ad5fd1` (non-unique) on `sha256_hash`
- `cms_assetfileversion_uploaded_by_id_05dbe8df_fk_auth_user_id` (non-unique) on `uploaded_by_id`
- `PRIMARY` (primary) on `id`
- `uniq_cms_asset_ver_num` (unique) on `asset_id, version_number`

**Outbound foreign keys**

- `cms_assetfileversion_asset_id_5f6c1829_fk_cms_editorialasset_id` joins `asset_id` to `cms_editorialasset(id)` · 0 populated, 0 dangling.
- `cms_assetfileversion_uploaded_by_id_05dbe8df_fk_auth_user_id` joins `uploaded_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_assetfileversion_chk_1` enforces `(version_number >= 0)`.
- `cms_assetfileversion_chk_2` enforces `(width >= 0)`.
- `cms_assetfileversion_chk_3` enforces `(height >= 0)`.
- `cms_assetfileversion_chk_4` enforces `(file_size_bytes >= 0)`.

</details>


<details>
<summary><code>cms_claimevidence</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `claim_key` | `varchar(120)` | No | — | — | 0 | 0 |
| `claim_category` | `varchar(30)` | No | — | — | 0 | 0 |
| `claim_statement` | `longtext` | No | — | — | 0 | 0 |
| `source_url` | `varchar(500)` | No | — | — | 0 | 0 |
| `source_type` | `varchar(40)` | No | — | — | 0 | 0 |
| `applicable_year` | `varchar(32)` | No | — | — | 0 | 0 |
| `scope_note` | `varchar(255)` | No | — | — | 0 | 0 |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `verified_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `verification_note` | `longtext` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `revision_id` | `bigint` | No | — | — | 0 | — |
| `verified_by_id` | `int` | Yes | — | — | 0 | — |
| `accessed_at` | `date` | Yes | — | — | 0 | — |
| `source_publisher` | `varchar(160)` | No | — | — | 0 | 0 |
| `supporting_asset_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `cms_claimevidence_claim_category_83eed57d` (non-unique) on `claim_category`
- `cms_claimevidence_revision_id_1a13b1b0_fk_cms_articlerevision_id` (non-unique) on `revision_id`
- `cms_claimevidence_status_db84a07c` (non-unique) on `status`
- `cms_claimevidence_supporting_asset_id_e9307329_fk_cms_edito` (non-unique) on `supporting_asset_id`
- `cms_claimevidence_verified_by_id_ec3c0398_fk_auth_user_id` (non-unique) on `verified_by_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_claimevidence_revision_id_1a13b1b0_fk_cms_articlerevision_id` joins `revision_id` to `cms_articlerevision(id)` · 0 populated, 0 dangling.
- `cms_claimevidence_supporting_asset_id_e9307329_fk_cms_edito` joins `supporting_asset_id` to `cms_editorialasset(id)` · 0 populated, 0 dangling.
- `cms_claimevidence_verified_by_id_ec3c0398_fk_auth_user_id` joins `verified_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_cmsnotification</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `category` | `varchar(32)` | No | — | — | 0 | 0 |
| `severity` | `varchar(16)` | No | — | — | 0 | 0 |
| `title` | `varchar(200)` | No | — | — | 0 | 0 |
| `body` | `longtext` | No | — | — | 0 | 0 |
| `link_path` | `varchar(255)` | No | — | — | 0 | 0 |
| `metadata` | `json` | No | — | — | 0 | — |
| `is_read` | `tinyint(1)` | No | — | — | 0 | — |
| `read_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `recipient_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `cms_cmsnotification_category_2adae8b4` (non-unique) on `category`
- `cms_cmsnotification_created_at_b4fd27bd` (non-unique) on `created_at`
- `cms_cmsnotification_is_read_0b96324b` (non-unique) on `is_read`
- `cms_notif_rec_unread_idx` (non-unique) on `recipient_id, is_read, created_at`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_cmsnotification_recipient_id_7e5f40c1_fk_auth_user_id` joins `recipient_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_cmssetting</code> · 3 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `key` | `varchar(80)` | No | — | — | 0 | 0 |
| `value` | `json` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_by_id` | `int` | Yes | — | — | 3 | — |

**Indexes**

- `cms_cmssetting_updated_by_id_4c454900_fk_auth_user_id` (non-unique) on `updated_by_id`
- `key` (unique) on `key`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_cmssetting_updated_by_id_4c454900_fk_auth_user_id` joins `updated_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_contentcategory</code> · 4 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(120)` | No | — | — | 0 | 0 |
| `slug` | `varchar(140)` | No | — | — | 0 | 0 |
| `description` | `longtext` | No | — | — | 0 | 4 |
| `display_order` | `int unsigned` | No | — | — | 0 | — |
| `is_active` | `tinyint(1)` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `parent_id` | `bigint` | Yes | — | — | 4 | — |

**Indexes**

- `cms_contentcategory_is_active_68b6dba3` (non-unique) on `is_active`
- `cms_contentcategory_parent_id_8043a997_fk_cms_contentcategory_id` (non-unique) on `parent_id`
- `name` (unique) on `name`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `cms_contentcategory_parent_id_8043a997_fk_cms_contentcategory_id` joins `parent_id` to `cms_contentcategory(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_contentcategory_chk_1` enforces `(display_order >= 0)`.

</details>


<details>
<summary><code>cms_contenttag</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(80)` | No | — | — | 0 | 0 |
| `slug` | `varchar(100)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `merged_into_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `cms_contenttag_merged_into_id_227ad85d_fk_cms_contenttag_id` (non-unique) on `merged_into_id`
- `name` (unique) on `name`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `cms_contenttag_merged_into_id_227ad85d_fk_cms_contenttag_id` joins `merged_into_id` to `cms_contenttag(id)` · 0 populated, 0 dangling.

</details>
<details>
<summary><code>cms_coreversionsnapshot</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `target_type` | `varchar(32)` | No | — | — | 0 | 0 |
| `target_id` | `int unsigned` | No | — | — | 0 | — |
| `version` | `int unsigned` | No | — | — | 0 | — |
| `snapshot_data` | `json` | No | — | — | 0 | — |
| `source` | `varchar(40)` | No | — | — | 0 | 0 |
| `reason` | `longtext` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `actor_id` | `int` | Yes | — | — | 0 | — |
| `proposal_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `cms_coreversionsnaps_proposal_id_df0a82e5_fk_cms_datap` (non-unique) on `proposal_id`
- `cms_coreversionsnapshot_actor_id_0522e2d6_fk_auth_user_id` (non-unique) on `actor_id`
- `cms_coreversionsnapshot_created_at_6dbe1c31` (non-unique) on `created_at`
- `cms_coreversionsnapshot_target_id_cfa515ed` (non-unique) on `target_id`
- `cms_coreversionsnapshot_target_type_d5865129` (non-unique) on `target_type`
- `cms_snap_tgt_ver_idx` (non-unique) on `target_type, target_id, version`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_coreversionsnaps_proposal_id_df0a82e5_fk_cms_datap` joins `proposal_id` to `cms_dataproposal(id)` · 0 populated, 0 dangling.
- `cms_coreversionsnapshot_actor_id_0522e2d6_fk_auth_user_id` joins `actor_id` to `auth_user(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_coreversionsnapshot_chk_1` enforces `(target_id >= 0)`.
- `cms_coreversionsnapshot_chk_2` enforces `(version >= 0)`.

</details>


<details>
<summary><code>cms_dataproposal</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `target_type` | `varchar(32)` | No | — | — | 0 | 0 |
| `action` | `varchar(32)` | No | — | — | 0 | 0 |
| `status` | `varchar(24)` | No | — | — | 0 | 0 |
| `source_type` | `varchar(32)` | No | — | — | 0 | 0 |
| `target_state` | `varchar(100)` | No | — | — | 0 | 0 |
| `title` | `varchar(255)` | No | — | — | 0 | 0 |
| `summary_note` | `longtext` | No | — | — | 0 | 0 |
| `proposal_revision` | `int unsigned` | No | — | — | 0 | — |
| `base_core_version` | `int unsigned` | Yes | — | — | 0 | — |
| `base_snapshot` | `json` | No | — | — | 0 | — |
| `proposed_payload` | `json` | No | — | — | 0 | — |
| `payload_hash` | `varchar(64)` | No | — | — | 0 | 0 |
| `is_frozen` | `tinyint(1)` | No | — | — | 0 | — |
| `conflict_context` | `json` | Yes | — | — | 0 | — |
| `batch_id` | `varchar(64)` | No | — | — | 0 | 0 |
| `edited_by_user_ids` | `json` | No | — | — | 0 | — |
| `review_note` | `longtext` | No | — | — | 0 | 0 |
| `override_reason` | `longtext` | No | — | — | 0 | 0 |
| `submitted_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `reviewed_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `published_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `assigned_reviewer_id` | `int` | Yes | — | — | 0 | — |
| `created_by_id` | `int` | Yes | — | — | 0 | — |
| `parent_proposal_id` | `bigint` | Yes | — | — | 0 | — |
| `published_by_id` | `int` | Yes | — | — | 0 | — |
| `reviewed_by_id` | `int` | Yes | — | — | 0 | — |
| `source_correction_report_id` | `bigint` | Yes | — | — | 0 | — |
| `submitted_by_id` | `int` | Yes | — | — | 0 | — |
| `target_college_id` | `bigint` | Yes | — | — | 0 | — |
| `target_college_course_id` | `bigint` | Yes | — | — | 0 | — |
| `target_course_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `cms_dataproposal_action_25ace390` (non-unique) on `action`
- `cms_dataproposal_assigned_reviewer_id_768dceae_fk_auth_user_id` (non-unique) on `assigned_reviewer_id`
- `cms_dataproposal_batch_id_75c913cc` (non-unique) on `batch_id`
- `cms_dataproposal_created_at_44017cb1` (non-unique) on `created_at`
- `cms_dataproposal_created_by_id_c8e6f219_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_dataproposal_is_frozen_a54aba4a` (non-unique) on `is_frozen`
- `cms_dataproposal_parent_proposal_id_2622f258_fk_cms_datap` (non-unique) on `parent_proposal_id`
- `cms_dataproposal_published_by_id_d95dbc02_fk_auth_user_id` (non-unique) on `published_by_id`
- `cms_dataproposal_reviewed_by_id_d38f02c3_fk_auth_user_id` (non-unique) on `reviewed_by_id`
- `cms_dataproposal_source_correction_re_c7a82e51_fk_colleges_` (non-unique) on `source_correction_report_id`
- `cms_dataproposal_status_e6977dda` (non-unique) on `status`
- `cms_dataproposal_submitted_by_id_1782b8a9_fk_auth_user_id` (non-unique) on `submitted_by_id`
- `cms_dataproposal_target_course_id_a5f54c56_fk_colleges_course_id` (non-unique) on `target_course_id`
- `cms_dataproposal_target_state_a7ef9c97` (non-unique) on `target_state`
- `cms_dataproposal_target_type_34eaf44d` (non-unique) on `target_type`
- `cms_dataproposal_updated_at_ee3caa3f` (non-unique) on `updated_at`
- `cms_prop_cc_st_idx` (non-unique) on `target_college_course_id, status`
- `cms_prop_col_st_idx` (non-unique) on `target_college_id, status`
- `cms_prop_state_upd_idx` (non-unique) on `status, target_state, updated_at`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_dataproposal_assigned_reviewer_id_768dceae_fk_auth_user_id` joins `assigned_reviewer_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_created_by_id_c8e6f219_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_parent_proposal_id_2622f258_fk_cms_datap` joins `parent_proposal_id` to `cms_dataproposal(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_published_by_id_d95dbc02_fk_auth_user_id` joins `published_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_reviewed_by_id_d38f02c3_fk_auth_user_id` joins `reviewed_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_source_correction_re_c7a82e51_fk_colleges_` joins `source_correction_report_id` to `colleges_collegecorrectionreport(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_submitted_by_id_1782b8a9_fk_auth_user_id` joins `submitted_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_target_college_cours_0a4d7fd3_fk_colleges_` joins `target_college_course_id` to `colleges_collegecourse(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_target_college_id_c6da645c_fk_colleges_` joins `target_college_id` to `colleges_college(id)` · 0 populated, 0 dangling.
- `cms_dataproposal_target_course_id_a5f54c56_fk_colleges_course_id` joins `target_course_id` to `colleges_course(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_dataproposal_chk_1` enforces `(proposal_revision >= 0)`.
- `cms_dataproposal_chk_2` enforces `(base_core_version >= 0)`.

</details>


<details>
<summary><code>cms_deliveryoutboxattempt</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `attempt_number` | `int unsigned` | No | — | — | 0 | — |
| `trigger_source` | `varchar(24)` | No | — | — | 0 | 0 |
| `worker_id` | `varchar(128)` | No | — | — | 0 | 0 |
| `started_at` | `datetime(6)` | No | — | — | 0 | — |
| `finished_at` | `datetime(6)` | No | — | — | 0 | — |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `error_message` | `longtext` | No | — | — | 0 | 0 |
| `initiated_by_id` | `int` | Yes | — | — | 0 | — |
| `outbox_event_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_deliveryoutboxat_initiated_by_id_8a2ffaaf_fk_auth_user` (non-unique) on `initiated_by_id`
- `cms_deliveryoutboxat_outbox_event_id_c2d0e91c_fk_cms_deliv` (non-unique) on `outbox_event_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_deliveryoutboxat_initiated_by_id_8a2ffaaf_fk_auth_user` joins `initiated_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_deliveryoutboxat_outbox_event_id_c2d0e91c_fk_cms_deliv` joins `outbox_event_id` to `cms_deliveryoutboxevent(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_deliveryoutboxattempt_chk_1` enforces `(attempt_number >= 0)`.

</details>


<details>
<summary><code>cms_deliveryoutboxevent</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `event_type` | `varchar(48)` | No | — | — | 0 | 0 |
| `dedupe_key` | `varchar(160)` | No | — | — | 0 | 0 |
| `payload` | `json` | No | — | — | 0 | — |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `attempts` | `int unsigned` | No | — | — | 0 | — |
| `max_attempts` | `int unsigned` | No | — | — | 0 | — |
| `next_retry_at` | `datetime(6)` | No | — | — | 0 | — |
| `last_error` | `longtext` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `processed_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `claim_token` | `varchar(64)` | No | — | — | 0 | 0 |
| `last_initiated_by_id` | `int` | Yes | — | — | 0 | — |
| `lease_expires_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `processing_started_at` | `datetime(6)` | Yes | — | — | 0 | — |

**Indexes**

- `cms_deliveryoutboxev_last_initiated_by_id_205f8f82_fk_auth_user` (non-unique) on `last_initiated_by_id`
- `cms_deliveryoutboxevent_created_at_6902b419` (non-unique) on `created_at`
- `cms_deliveryoutboxevent_dedupe_key_000a09f6` (non-unique) on `dedupe_key`
- `cms_deliveryoutboxevent_event_type_651a71c9` (non-unique) on `event_type`
- `cms_deliveryoutboxevent_lease_expires_at_c29d339e` (non-unique) on `lease_expires_at`
- `cms_deliveryoutboxevent_next_retry_at_42dab7af` (non-unique) on `next_retry_at`
- `cms_deliveryoutboxevent_status_ae13dace` (non-unique) on `status`
- `cms_outbox_due_idx` (non-unique) on `status, next_retry_at`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_deliveryoutboxev_last_initiated_by_id_205f8f82_fk_auth_user` joins `last_initiated_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_deliveryoutboxevent_chk_1` enforces `(attempts >= 0)`.
- `cms_deliveryoutboxevent_chk_2` enforces `(max_attempts >= 0)`.

</details>


<details>
<summary><code>cms_editorialarticle</code> · 8 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `public_id` | `char(32)` | No | — | — | 0 | 0 |
| `slug` | `varchar(220)` | No | — | — | 0 | 0 |
| `content_type` | `varchar(40)` | No | — | — | 0 | 0 |
| `status` | `varchar(30)` | No | — | — | 0 | 0 |
| `is_featured` | `tinyint(1)` | No | — | — | 0 | — |
| `is_popular` | `tinyint(1)` | No | — | — | 0 | — |
| `noindex` | `tinyint(1)` | No | — | — | 0 | — |
| `first_published_at` | `datetime(6)` | Yes | — | — | 4 | — |
| `published_at` | `datetime(6)` | Yes | — | — | 4 | — |
| `scheduled_publish_at` | `datetime(6)` | Yes | — | — | 8 | — |
| `scheduled_timezone` | `varchar(64)` | No | — | — | 0 | 0 |
| `unpublish_reason` | `longtext` | No | — | — | 0 | 8 |
| `brief_notes` | `longtext` | No | — | — | 0 | 8 |
| `due_date` | `date` | Yes | — | — | 7 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `category_id` | `bigint` | Yes | — | — | 3 | — |
| `owner_id` | `int` | Yes | — | — | 5 | — |
| `published_revision_id` | `bigint` | Yes | — | — | 4 | — |
| `working_revision_id` | `bigint` | Yes | — | — | 0 | — |
| `target_states` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `deleted_at` | `datetime(6)` | Yes | — | — | 8 | — |
| `deleted_by_id` | `int` | Yes | — | — | 8 | — |

**Indexes**

- `cms_art_feat_status_idx` (non-unique) on `is_featured, status`
- `cms_art_status_pub_idx` (non-unique) on `status, published_at`
- `cms_art_type_status_idx` (non-unique) on `content_type, status`
- `cms_editorialarticle_category_id_8b7bf278_fk_cms_conte` (non-unique) on `category_id`
- `cms_editorialarticle_content_type_c8304482` (non-unique) on `content_type`
- `cms_editorialarticle_deleted_at_636b94a8` (non-unique) on `deleted_at`
- `cms_editorialarticle_deleted_by_id_cc6ca685_fk_auth_user_id` (non-unique) on `deleted_by_id`
- `cms_editorialarticle_due_date_e784c779` (non-unique) on `due_date`
- `cms_editorialarticle_is_featured_30c5ac0b` (non-unique) on `is_featured`
- `cms_editorialarticle_is_popular_b686eb6a` (non-unique) on `is_popular`
- `cms_editorialarticle_owner_id_ffb53fd4_fk_auth_user_id` (non-unique) on `owner_id`
- `cms_editorialarticle_published_at_7297cd44` (non-unique) on `published_at`
- `cms_editorialarticle_published_revision_i_2a090df6_fk_cms_artic` (non-unique) on `published_revision_id`
- `cms_editorialarticle_scheduled_publish_at_d97d9a81` (non-unique) on `scheduled_publish_at`
- `cms_editorialarticle_status_384c7811` (non-unique) on `status`
- `cms_editorialarticle_working_revision_id_455e9a22_fk_cms_artic` (non-unique) on `working_revision_id`
- `PRIMARY` (primary) on `id`
- `public_id` (unique) on `public_id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `cms_editorialarticle_category_id_8b7bf278_fk_cms_conte` joins `category_id` to `cms_contentcategory(id)` · 5 populated, 0 dangling.
- `cms_editorialarticle_deleted_by_id_cc6ca685_fk_auth_user_id` joins `deleted_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_editorialarticle_owner_id_ffb53fd4_fk_auth_user_id` joins `owner_id` to `auth_user(id)` · 3 populated, 0 dangling.
- `cms_editorialarticle_published_revision_i_2a090df6_fk_cms_artic` joins `published_revision_id` to `cms_articlerevision(id)` · 4 populated, 0 dangling.
- `cms_editorialarticle_working_revision_id_455e9a22_fk_cms_artic` joins `working_revision_id` to `cms_articlerevision(id)` · 8 populated, 0 dangling.

</details>


<details>
<summary><code>cms_editorialarticle_tags</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `editorialarticle_id` | `bigint` | No | — | — | 0 | — |
| `contenttag_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_editorialarticle_contenttag_id_491cd07b_fk_cms_conte` (non-unique) on `contenttag_id`
- `cms_editorialarticle_tag_editorialarticle_id_cont_3f558d9f_uniq` (unique) on `editorialarticle_id, contenttag_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_editorialarticle_contenttag_id_491cd07b_fk_cms_conte` joins `contenttag_id` to `cms_contenttag(id)` · 0 populated, 0 dangling.
- `cms_editorialarticle_editorialarticle_id_09f9e2ac_fk_cms_edito` joins `editorialarticle_id` to `cms_editorialarticle(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_editorialasset</code> · 4 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `title` | `varchar(200)` | No | — | — | 0 | 0 |
| `file` | `varchar(100)` | Yes | — | — | 0 | 4 |
| `external_url` | `varchar(500)` | No | — | — | 0 | 0 |
| `alt_text` | `varchar(255)` | No | — | — | 0 | 0 |
| `caption` | `varchar(300)` | No | — | — | 0 | 4 |
| `attribution` | `varchar(255)` | No | — | — | 0 | 4 |
| `license_type` | `varchar(80)` | No | — | — | 0 | 0 |
| `rights_expires_at` | `datetime(6)` | Yes | — | — | 4 | — |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `width` | `int unsigned` | Yes | — | — | 4 | — |
| `height` | `int unsigned` | Yes | — | — | 4 | — |
| `file_size_bytes` | `int unsigned` | Yes | — | — | 4 | — |
| `mime_type` | `varchar(80)` | No | — | — | 0 | 4 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `uploaded_by_id` | `int` | Yes | — | — | 4 | — |
| `asset_kind` | `varchar(16)` | No | — | — | 0 | 0 |
| `folder` | `varchar(120)` | No | — | — | 0 | 0 |
| `sha256_hash` | `varchar(64)` | No | — | — | 0 | 4 |
| `current_version_id` | `bigint` | Yes | — | — | 4 | — |

**Indexes**

- `cms_editorialasset_asset_kind_8c26af53` (non-unique) on `asset_kind`
- `cms_editorialasset_current_version_id_23b658fa_fk_cms_asset` (non-unique) on `current_version_id`
- `cms_editorialasset_folder_bc2e0e42` (non-unique) on `folder`
- `cms_editorialasset_rights_expires_at_1ef7b52b` (non-unique) on `rights_expires_at`
- `cms_editorialasset_sha256_hash_a44cd7ae` (non-unique) on `sha256_hash`
- `cms_editorialasset_status_21f34462` (non-unique) on `status`
- `cms_editorialasset_uploaded_by_id_3e1e675e_fk_auth_user_id` (non-unique) on `uploaded_by_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_editorialasset_current_version_id_23b658fa_fk_cms_asset` joins `current_version_id` to `cms_assetfileversion(id)` · 0 populated, 0 dangling.
- `cms_editorialasset_uploaded_by_id_3e1e675e_fk_auth_user_id` joins `uploaded_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_editorialasset_chk_1` enforces `(width >= 0)`.
- `cms_editorialasset_chk_2` enforces `(height >= 0)`.
- `cms_editorialasset_chk_3` enforces `(file_size_bytes >= 0)`.

</details>


<details>
<summary><code>cms_editorialauditlog</code> · 13 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `actor_username` | `varchar(150)` | No | — | — | 0 | 0 |
| `actor_role` | `varchar(64)` | No | — | — | 0 | 0 |
| `action` | `varchar(64)` | No | — | — | 0 | 0 |
| `reason` | `longtext` | No | — | — | 0 | 5 |
| `metadata` | `json` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `actor_id` | `int` | Yes | — | — | 4 | — |
| `article_id` | `bigint` | Yes | — | — | 2 | — |
| `revision_id` | `bigint` | Yes | — | — | 2 | — |
| `proposal_id` | `int unsigned` | Yes | — | — | 13 | — |
| `target_id` | `int unsigned` | Yes | — | — | 13 | — |
| `target_type` | `varchar(32)` | No | — | — | 0 | 13 |

**Indexes**

- `cms_audit_art_ts_idx` (non-unique) on `article_id, created_at`
- `cms_editorialauditlo_revision_id_f9713009_fk_cms_artic` (non-unique) on `revision_id`
- `cms_editorialauditlog_action_52cbd1c4` (non-unique) on `action`
- `cms_editorialauditlog_actor_id_6a948ab1_fk_auth_user_id` (non-unique) on `actor_id`
- `cms_editorialauditlog_created_at_f81063f4` (non-unique) on `created_at`
- `cms_editorialauditlog_proposal_id_5317a59b` (non-unique) on `proposal_id`
- `cms_editorialauditlog_target_id_8bf48081` (non-unique) on `target_id`
- `cms_editorialauditlog_target_type_31af4cfd` (non-unique) on `target_type`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_editorialauditlo_article_id_15daa798_fk_cms_edito` joins `article_id` to `cms_editorialarticle(id)` · 11 populated, 0 dangling.
- `cms_editorialauditlo_revision_id_f9713009_fk_cms_artic` joins `revision_id` to `cms_articlerevision(id)` · 11 populated, 0 dangling.
- `cms_editorialauditlog_actor_id_6a948ab1_fk_auth_user_id` joins `actor_id` to `auth_user(id)` · 9 populated, 0 dangling.

**Checks**

- `cms_editorialauditlog_chk_1` enforces `(proposal_id >= 0)`.
- `cms_editorialauditlog_chk_2` enforces `(target_id >= 0)`.

</details>


<details>
<summary><code>cms_editorialauthorprofile</code> · 3 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `display_name` | `varchar(150)` | No | — | — | 0 | 0 |
| `role_title` | `varchar(120)` | No | — | — | 0 | 3 |
| `bio` | `longtext` | No | — | — | 0 | 0 |
| `avatar_url` | `varchar(500)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `avatar_asset_id` | `bigint` | Yes | — | — | 3 | — |
| `user_id` | `int` | Yes | — | — | 3 | — |

**Indexes**

- `cms_editorialauthorp_avatar_asset_id_29ba02c1_fk_cms_edito` (non-unique) on `avatar_asset_id`
- `PRIMARY` (primary) on `id`
- `user_id` (unique) on `user_id`

**Outbound foreign keys**

- `cms_editorialauthorp_avatar_asset_id_29ba02c1_fk_cms_edito` joins `avatar_asset_id` to `cms_editorialasset(id)` · 0 populated, 0 dangling.
- `cms_editorialauthorprofile_user_id_5e2df21e_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_editorialtask</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `title` | `varchar(220)` | No | — | — | 0 | 0 |
| `description` | `longtext` | No | — | — | 0 | 0 |
| `priority` | `varchar(16)` | No | — | — | 0 | 0 |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `due_date` | `date` | Yes | — | — | 0 | — |
| `target_state` | `varchar(100)` | No | — | — | 0 | 0 |
| `completed_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `assigned_to_id` | `int` | Yes | — | — | 0 | — |
| `created_by_id` | `int` | Yes | — | — | 0 | — |
| `linked_article_id` | `bigint` | Yes | — | — | 0 | — |
| `linked_college_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `cms_editorialtask_assigned_to_id_972c102a_fk_auth_user_id` (non-unique) on `assigned_to_id`
- `cms_editorialtask_created_by_id_d4a630b0_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_editorialtask_due_date_1278bde9` (non-unique) on `due_date`
- `cms_editorialtask_linked_article_id_b3b490fb_fk_cms_edito` (non-unique) on `linked_article_id`
- `cms_editorialtask_linked_college_id_68647a83_fk_colleges_` (non-unique) on `linked_college_id`
- `cms_editorialtask_priority_2327d4f8` (non-unique) on `priority`
- `cms_editorialtask_status_e9d6fd57` (non-unique) on `status`
- `cms_editorialtask_target_state_b5aeb5bb` (non-unique) on `target_state`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_editorialtask_assigned_to_id_972c102a_fk_auth_user_id` joins `assigned_to_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_editorialtask_created_by_id_d4a630b0_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_editorialtask_linked_article_id_b3b490fb_fk_cms_edito` joins `linked_article_id` to `cms_editorialarticle(id)` · 0 populated, 0 dangling.
- `cms_editorialtask_linked_college_id_68647a83_fk_colleges_` joins `linked_college_id` to `colleges_college(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_educationaldatasnapshot</code> · 0 rows</summary>
| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `block_id` | `varchar(80)` | No | — | — | 0 | 0 |
| `entity_type` | `varchar(20)` | No | — | — | 0 | 0 |
| `entity_id` | `int unsigned` | No | — | — | 0 | — |
| `snapshot_payload` | `json` | No | — | — | 0 | — |
| `source_updated_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `captured_at` | `datetime(6)` | No | — | — | 0 | — |
| `is_stale` | `tinyint(1)` | No | — | — | 0 | — |
| `stale_detected_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `stale_reason` | `varchar(255)` | No | — | — | 0 | 0 |
| `article_id` | `bigint` | No | — | — | 0 | — |
| `captured_by_id` | `int` | Yes | — | — | 0 | — |
| `revision_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_educationaldatas_article_id_7c709da0_fk_cms_edito` (non-unique) on `article_id`
- `cms_educationaldatas_captured_by_id_c63ffd07_fk_auth_user` (non-unique) on `captured_by_id`
- `cms_educationaldatasnapshot_block_id_ed9351c3` (non-unique) on `block_id`
- `cms_educationaldatasnapshot_entity_id_d2c4396e` (non-unique) on `entity_id`
- `cms_educationaldatasnapshot_entity_type_5bd1b26a` (non-unique) on `entity_type`
- `cms_educationaldatasnapshot_is_stale_51dea9b6` (non-unique) on `is_stale`
- `cms_snap_entity_stale_idx` (non-unique) on `entity_type, entity_id, is_stale`
- `PRIMARY` (primary) on `id`
- `uniq_cms_rev_blk_entity_snapshot` (unique) on `revision_id, block_id, entity_type, entity_id`

**Outbound foreign keys**

- `cms_educationaldatas_article_id_7c709da0_fk_cms_edito` joins `article_id` to `cms_editorialarticle(id)` · 0 populated, 0 dangling.
- `cms_educationaldatas_captured_by_id_c63ffd07_fk_auth_user` joins `captured_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_educationaldatas_revision_id_30287a7b_fk_cms_artic` joins `revision_id` to `cms_articlerevision(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_educationaldatasnapshot_chk_1` enforces `(entity_id >= 0)`.

</details>


<details>
<summary><code>cms_importbatchrecord</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `batch_id` | `varchar(64)` | No | — | — | 0 | 0 |
| `source_label` | `varchar(120)` | No | — | — | 0 | 0 |
| `mode` | `varchar(24)` | No | — | — | 0 | 0 |
| `filename` | `varchar(255)` | No | — | — | 0 | 0 |
| `total_rows` | `int unsigned` | No | — | — | 0 | — |
| `staged_proposals_count` | `int unsigned` | No | — | — | 0 | — |
| `warnings_count` | `int unsigned` | No | — | — | 0 | — |
| `errors_count` | `int unsigned` | No | — | — | 0 | — |
| `summary_json` | `json` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `uploaded_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `batch_id` (unique) on `batch_id`
- `cms_importbatchrecord_created_at_ba93c80f` (non-unique) on `created_at`
- `cms_importbatchrecord_uploaded_by_id_627650ba_fk_auth_user_id` (non-unique) on `uploaded_by_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_importbatchrecord_uploaded_by_id_627650ba_fk_auth_user_id` joins `uploaded_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_importbatchrecord_chk_1` enforces `(total_rows >= 0)`.
- `cms_importbatchrecord_chk_2` enforces `(staged_proposals_count >= 0)`.
- `cms_importbatchrecord_chk_3` enforces `(warnings_count >= 0)`.
- `cms_importbatchrecord_chk_4` enforces `(errors_count >= 0)`.

</details>


<details>
<summary><code>cms_loginauditevent</code> · 15 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `username_attempted` | `varchar(150)` | No | — | — | 0 | 0 |
| `event_type` | `varchar(48)` | No | — | — | 0 | 0 |
| `ip_address` | `char(39)` | Yes | — | — | 0 | 0 |
| `user_agent` | `varchar(300)` | No | — | — | 0 | 0 |
| `details` | `json` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `user_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_loginauditevent_created_at_f98bbfc2` (non-unique) on `created_at`
- `cms_loginauditevent_event_type_3c265a03` (non-unique) on `event_type`
- `cms_loginauditevent_user_id_144b274d_fk_auth_user_id` (non-unique) on `user_id`
- `cms_loginauditevent_username_attempted_6db6ee45` (non-unique) on `username_attempted`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_loginauditevent_user_id_144b274d_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 15 populated, 0 dangling.

</details>


<details>
<summary><code>cms_notfoundevent</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `path` | `varchar(255)` | No | — | — | 0 | 0 |
| `hit_count` | `int unsigned` | No | — | — | 0 | — |
| `last_referrer` | `varchar(500)` | No | — | — | 0 | 0 |
| `last_seen_at` | `datetime(6)` | No | — | — | 0 | — |
| `is_ignored` | `tinyint(1)` | No | — | — | 0 | — |
| `resolved_redirect_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `cms_notfoundevent_is_ignored_3196c2ef` (non-unique) on `is_ignored`
- `cms_notfoundevent_last_seen_at_79b945b0` (non-unique) on `last_seen_at`
- `cms_notfoundevent_resolved_redirect_id_21d7523d_fk_cms_redir` (non-unique) on `resolved_redirect_id`
- `path` (unique) on `path`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_notfoundevent_resolved_redirect_id_21d7523d_fk_cms_redir` joins `resolved_redirect_id` to `cms_redirectrule(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_notfoundevent_chk_1` enforces `(hit_count >= 0)`.

</details>


<details>
<summary><code>cms_passwordresetrequest</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `token_hash` | `varchar(64)` | No | — | — | 0 | 0 |
| `expires_at` | `datetime(6)` | No | — | — | 0 | — |
| `used_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `user_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `cms_passwordresetrequest_expires_at_31571854` (non-unique) on `expires_at`
- `cms_passwordresetrequest_user_id_19749a25_fk_auth_user_id` (non-unique) on `user_id`
- `PRIMARY` (primary) on `id`
- `token_hash` (unique) on `token_hash`

**Outbound foreign keys**

- `cms_passwordresetrequest_user_id_19749a25_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_previewgrant</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `token_hash` | `varchar(64)` | No | — | — | 0 | 0 |
| `expires_at` | `datetime(6)` | No | — | — | 0 | — |
| `revoked_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `article_id` | `bigint` | No | — | — | 0 | — |
| `created_by_id` | `int` | No | — | — | 0 | — |
| `revision_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_previewgrant_article_id_5575dfb2_fk_cms_editorialarticle_id` (non-unique) on `article_id`
- `cms_previewgrant_created_by_id_745dcf17_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_previewgrant_expires_at_0ce66df0` (non-unique) on `expires_at`
- `cms_previewgrant_revision_id_f5a5cdb2_fk_cms_articlerevision_id` (non-unique) on `revision_id`
- `PRIMARY` (primary) on `id`
- `token_hash` (unique) on `token_hash`

**Outbound foreign keys**

- `cms_previewgrant_article_id_5575dfb2_fk_cms_editorialarticle_id` joins `article_id` to `cms_editorialarticle(id)` · 0 populated, 0 dangling.
- `cms_previewgrant_created_by_id_745dcf17_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_previewgrant_revision_id_f5a5cdb2_fk_cms_articlerevision_id` joins `revision_id` to `cms_articlerevision(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_proposalevidence</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `field_path` | `varchar(120)` | No | — | — | 0 | 0 |
| `claim_statement` | `varchar(320)` | No | — | — | 0 | 0 |
| `source_url` | `varchar(500)` | No | — | — | 0 | 0 |
| `source_type` | `varchar(40)` | No | — | — | 0 | 0 |
| `applicable_year` | `varchar(16)` | No | — | — | 0 | 0 |
| `is_verified` | `tinyint(1)` | No | — | — | 0 | — |
| `verified_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `is_frozen` | `tinyint(1)` | No | — | — | 0 | — |
| `evidence_hash` | `varchar(64)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `captured_asset_id` | `bigint` | Yes | — | — | 0 | — |
| `created_by_id` | `int` | Yes | — | — | 0 | — |
| `proposal_id` | `bigint` | No | — | — | 0 | — |
| `verified_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_proposalevidence_captured_asset_id_221120fe_fk_cms_edito` (non-unique) on `captured_asset_id`
- `cms_proposalevidence_created_by_id_3a820151_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_proposalevidence_field_path_7db93f48` (non-unique) on `field_path`
- `cms_proposalevidence_is_verified_e5911aa9` (non-unique) on `is_verified`
- `cms_proposalevidence_proposal_id_2580fb8c_fk_cms_dataproposal_id` (non-unique) on `proposal_id`
- `cms_proposalevidence_verified_by_id_49de4f2f_fk_auth_user_id` (non-unique) on `verified_by_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_proposalevidence_captured_asset_id_221120fe_fk_cms_edito` joins `captured_asset_id` to `cms_editorialasset(id)` · 0 populated, 0 dangling.
- `cms_proposalevidence_created_by_id_3a820151_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_proposalevidence_proposal_id_2580fb8c_fk_cms_dataproposal_id` joins `proposal_id` to `cms_dataproposal(id)` · 0 populated, 0 dangling.
- `cms_proposalevidence_verified_by_id_49de4f2f_fk_auth_user_id` joins `verified_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_redirectrule</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `source_path` | `varchar(255)` | No | — | — | 0 | 0 |
| `target_path` | `varchar(255)` | No | — | — | 0 | 0 |
| `status_code` | `smallint unsigned` | No | — | — | 0 | — |
| `is_active` | `tinyint(1)` | No | — | — | 0 | — |
| `hit_count` | `int unsigned` | No | — | — | 0 | — |
| `note` | `varchar(255)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `created_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_redirectrule_created_by_id_12db98ab_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_redirectrule_is_active_f8e1fc73` (non-unique) on `is_active`
- `PRIMARY` (primary) on `id`
- `source_path` (unique) on `source_path`
**Outbound foreign keys**

- `cms_redirectrule_created_by_id_12db98ab_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_redirectrule_chk_1` enforces `(status_code >= 0)`.
- `cms_redirectrule_chk_2` enforces `(hit_count >= 0)`.

</details>


<details>
<summary><code>cms_rolepermissionmatrix</code> · 8 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `role_key` | `varchar(40)` | No | — | — | 0 | 0 |
| `permissions` | `json` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_rolepermissionmatrix_updated_by_id_455cd568_fk_auth_user_id` (non-unique) on `updated_by_id`
- `PRIMARY` (primary) on `id`
- `role_key` (unique) on `role_key`

**Outbound foreign keys**

- `cms_rolepermissionmatrix_updated_by_id_455cd568_fk_auth_user_id` joins `updated_by_id` to `auth_user(id)` · 8 populated, 0 dangling.

</details>


<details>
<summary><code>cms_searchindexchangelog</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `college_id` | `bigint unsigned` | No | — | — | 0 | — |
| `action` | `varchar(16)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `cms_searchindexchangelog_college_id_faa7e7d8` (non-unique) on `college_id`
- `cms_searchindexchangelog_created_at_201421fb` (non-unique) on `created_at`
- `PRIMARY` (primary) on `id`

**Checks**

- `cms_searchindexchangelog_chk_1` enforces `(college_id >= 0)`.

</details>


<details>
<summary><code>cms_searchreindexjob</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `trigger_source` | `varchar(16)` | No | — | — | 0 | 0 |
| `index_name` | `varchar(64)` | No | — | — | 0 | 0 |
| `temp_index_name` | `varchar(128)` | No | — | — | 0 | 0 |
| `swap_task_uid` | `bigint unsigned` | Yes | — | — | 0 | — |
| `total_documents` | `int unsigned` | No | — | — | 0 | — |
| `indexed_documents` | `int unsigned` | No | — | — | 0 | — |
| `error_message` | `longtext` | No | — | — | 0 | 0 |
| `heartbeat_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `started_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `finished_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `initiated_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_searchreindexjob_created_at_d9c74241` (non-unique) on `created_at`
- `cms_searchreindexjob_heartbeat_at_7484a920` (non-unique) on `heartbeat_at`
- `cms_searchreindexjob_initiated_by_id_f30faead_fk_auth_user_id` (non-unique) on `initiated_by_id`
- `cms_searchreindexjob_status_12b8189c` (non-unique) on `status`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_searchreindexjob_initiated_by_id_f30faead_fk_auth_user_id` joins `initiated_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_searchreindexjob_chk_1` enforces `(swap_task_uid >= 0)`.
- `cms_searchreindexjob_chk_2` enforces `(total_documents >= 0)`.
- `cms_searchreindexjob_chk_3` enforces `(indexed_documents >= 0)`.

</details>


<details>
<summary><code>cms_seolandingpage</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `slug` | `varchar(160)` | No | — | — | 0 | 0 |
| `title` | `varchar(200)` | No | — | — | 0 | 0 |
| `h1_title` | `varchar(220)` | No | — | — | 0 | 0 |
| `intro_copy` | `longtext` | No | — | — | 0 | 0 |
| `filter_criteria` | `json` | No | — | — | 0 | — |
| `seo_title` | `varchar(160)` | No | — | — | 0 | 0 |
| `seo_description` | `varchar(320)` | No | — | — | 0 | 0 |
| `canonical_path` | `varchar(255)` | No | — | — | 0 | 0 |
| `noindex` | `tinyint(1)` | No | — | — | 0 | — |
| `schema_types` | `json` | No | — | — | 0 | — |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `published_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `created_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_seolandingpage_created_by_id_e21bbb1c_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_seolandingpage_status_bb67d534` (non-unique) on `status`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `cms_seolandingpage_created_by_id_e21bbb1c_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_slugredirect</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `old_slug` | `varchar(220)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `article_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_slugredirect_article_id_74082d58_fk_cms_editorialarticle_id` (non-unique) on `article_id`
- `old_slug` (unique) on `old_slug`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_slugredirect_article_id_74082d58_fk_cms_editorialarticle_id` joins `article_id` to `cms_editorialarticle(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_staticpage</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `slug` | `varchar(120)` | No | — | — | 0 | 0 |
| `title` | `varchar(200)` | No | — | — | 0 | 0 |
| `subtitle` | `varchar(320)` | No | — | — | 0 | 0 |
| `body_blocks` | `json` | No | — | — | 0 | — |
| `seo_title` | `varchar(160)` | No | — | — | 0 | 0 |
| `seo_description` | `varchar(320)` | No | — | — | 0 | 0 |
| `noindex` | `tinyint(1)` | No | — | — | 0 | — |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `published_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_staticpage_status_9f47d733` (non-unique) on `status`
- `cms_staticpage_updated_by_id_f993f783_fk_auth_user_id` (non-unique) on `updated_by_id`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `cms_staticpage_updated_by_id_f993f783_fk_auth_user_id` joins `updated_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_usereditorialscope</code> · 1 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `all_states` | `tinyint(1)` | No | — | — | 0 | — |
| `allowed_states` | `json` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_by_id` | `int` | Yes | — | — | 1 | — |
| `user_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `cms_usereditorialscope_all_states_a6ff6416` (non-unique) on `all_states`
- `cms_usereditorialscope_updated_by_id_c17e0210_fk_auth_user_id` (non-unique) on `updated_by_id`
- `PRIMARY` (primary) on `id`
- `user_id` (unique) on `user_id`

**Outbound foreign keys**

- `cms_usereditorialscope_updated_by_id_c17e0210_fk_auth_user_id` joins `updated_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_usereditorialscope_user_id_6269e513_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 1 populated, 0 dangling.

</details>


<details>
<summary><code>cms_userinvitation</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `email` | `varchar(254)` | No | — | — | 0 | 0 |
| `username_suggestion` | `varchar(150)` | No | — | — | 0 | 0 |
| `full_name` | `varchar(150)` | No | — | — | 0 | 0 |
| `token_hash` | `varchar(64)` | No | — | — | 0 | 0 |
| `roles` | `json` | No | — | — | 0 | — |
| `all_states` | `tinyint(1)` | No | — | — | 0 | — |
| `allowed_states` | `json` | No | — | — | 0 | — |
| `accepted_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `revoked_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `expires_at` | `datetime(6)` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `accepted_by_id` | `int` | Yes | — | — | 0 | — |
| `invited_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_userinvitation_accepted_by_id_d1939751_fk_auth_user_id` (non-unique) on `accepted_by_id`
- `cms_userinvitation_email_64dd955d` (non-unique) on `email`
- `cms_userinvitation_expires_at_ae974232` (non-unique) on `expires_at`
- `cms_userinvitation_invited_by_id_e01e4c0a_fk_auth_user_id` (non-unique) on `invited_by_id`
- `PRIMARY` (primary) on `id`
- `token_hash` (unique) on `token_hash`

**Outbound foreign keys**

- `cms_userinvitation_accepted_by_id_d1939751_fk_auth_user_id` joins `accepted_by_id` to `auth_user(id)` · 0 populated, 0 dangling.
- `cms_userinvitation_invited_by_id_e01e4c0a_fk_auth_user_id` joins `invited_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_usersecurityprofile</code> · 1 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `token_epoch` | `int unsigned` | No | — | — | 0 | — |
| `mfa_enabled` | `tinyint(1)` | No | — | — | 0 | — |
| `totp_secret_encrypted` | `varchar(512)` | No | — | — | 0 | 1 |
| `pending_totp_secret_encrypted` | `varchar(512)` | No | — | — | 0 | 1 |
| `backup_codes_hashes` | `json` | No | — | — | 0 | — |
| `mfa_enrolled_at` | `datetime(6)` | Yes | — | — | 1 | — |
| `last_mfa_verified_at` | `datetime(6)` | Yes | — | — | 1 | — |
| `last_active_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `theme_preference` | `varchar(16)` | No | — | — | 0 | 0 |
| `dashboard_layout` | `json` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `user_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `cms_usersecurityprofile_last_active_at_243a75b8` (non-unique) on `last_active_at`
- `cms_usersecurityprofile_mfa_enabled_8a0cd7de` (non-unique) on `mfa_enabled`
- `PRIMARY` (primary) on `id`
- `user_id` (unique) on `user_id`

**Outbound foreign keys**

- `cms_usersecurityprofile_user_id_bf6d1e93_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 1 populated, 0 dangling.

**Checks**

- `cms_usersecurityprofile_chk_1` enforces `(token_epoch >= 0)`.

</details>


<details>
<summary><code>cms_usersessionrecord</code> · 13 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `session_id` | `char(32)` | No | — | — | 0 | 0 |
| `access_jti` | `varchar(64)` | No | — | — | 0 | 0 |
| `refresh_jti` | `varchar(64)` | No | — | — | 0 | 2 |
| `token_epoch` | `int unsigned` | No | — | — | 0 | — |
| `ip_address` | `char(39)` | Yes | — | — | 0 | 0 |
| `user_agent` | `varchar(300)` | No | — | — | 0 | 0 |
| `is_mfa_verified` | `tinyint(1)` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `last_seen_at` | `datetime(6)` | No | — | — | 0 | — |
| `expires_at` | `datetime(6)` | No | — | — | 0 | — |
| `revoked_at` | `datetime(6)` | Yes | — | — | 12 | — |
| `revoked_reason` | `varchar(255)` | No | — | — | 0 | 12 |
| `revoked_by_id` | `int` | Yes | — | — | 12 | — |
| `user_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `cms_sess_user_active_idx` (non-unique) on `user_id, revoked_at, expires_at`
- `cms_usersessionrecord_access_jti_f9e76426` (non-unique) on `access_jti`
- `cms_usersessionrecord_expires_at_3f4e8ee5` (non-unique) on `expires_at`
- `cms_usersessionrecord_refresh_jti_2b0f502d` (non-unique) on `refresh_jti`
- `cms_usersessionrecord_revoked_at_dbace3b0` (non-unique) on `revoked_at`
- `cms_usersessionrecord_revoked_by_id_ae542852_fk_auth_user_id` (non-unique) on `revoked_by_id`
- `PRIMARY` (primary) on `id`
- `session_id` (unique) on `session_id`

**Outbound foreign keys**

- `cms_usersessionrecord_revoked_by_id_ae542852_fk_auth_user_id` joins `revoked_by_id` to `auth_user(id)` · 1 populated, 0 dangling.
- `cms_usersessionrecord_user_id_6c3ffa9a_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 13 populated, 0 dangling.

**Checks**

- `cms_usersessionrecord_chk_1` enforces `(token_epoch >= 0)`.

</details>


<details>
<summary><code>cms_verificationcomment</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `field_path` | `varchar(120)` | No | — | — | 0 | 0 |
| `body` | `longtext` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `author_id` | `int` | Yes | — | — | 0 | — |
| `proposal_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_verificationcomm_proposal_id_e40cb973_fk_cms_datap` (non-unique) on `proposal_id`
- `cms_verificationcomment_author_id_0a6b5963_fk_auth_user_id` (non-unique) on `author_id`
- `cms_verificationcomment_created_at_1e5e9760` (non-unique) on `created_at`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_verificationcomm_proposal_id_e40cb973_fk_cms_datap` joins `proposal_id` to `cms_dataproposal(id)` · 0 populated, 0 dangling.
- `cms_verificationcomment_author_id_0a6b5963_fk_auth_user_id` joins `author_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>cms_webhookdelivery</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `delivery_id` | `char(32)` | No | — | — | 0 | 0 |
| `source_event_key` | `varchar(160)` | No | — | — | 0 | 0 |
| `event_name` | `varchar(64)` | No | — | — | 0 | 0 |
| `payload` | `json` | No | — | — | 0 | — |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `attempts` | `int unsigned` | No | — | — | 0 | — |
| `last_status_code` | `int unsigned` | Yes | — | — | 0 | — |
| `last_error` | `longtext` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `delivered_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `outbox_event_id` | `bigint` | No | — | — | 0 | — |
| `endpoint_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_webhookdelivery_created_at_6da699e8` (non-unique) on `created_at`
- `cms_webhookdelivery_event_name_e9d79926` (non-unique) on `event_name`
- `cms_webhookdelivery_status_6948768b` (non-unique) on `status`
- `delivery_id` (unique) on `delivery_id`
- `outbox_event_id` (unique) on `outbox_event_id`
- `PRIMARY` (primary) on `id`
- `uniq_webhook_endpoint_event` (unique) on `endpoint_id, source_event_key`

**Outbound foreign keys**

- `cms_webhookdelivery_endpoint_id_ceeef0ee_fk_cms_webho` joins `endpoint_id` to `cms_webhookendpoint(id)` · 0 populated, 0 dangling.
- `cms_webhookdelivery_outbox_event_id_9c6e24c2_fk_cms_deliv` joins `outbox_event_id` to `cms_deliveryoutboxevent(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_webhookdelivery_chk_1` enforces `(attempts >= 0)`.
- `cms_webhookdelivery_chk_2` enforces `(last_status_code >= 0)`.

</details>


<details>
<summary><code>cms_webhookdeliveryattempt</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `attempt_number` | `int unsigned` | No | — | — | 0 | — |
| `status_code` | `int unsigned` | Yes | — | — | 0 | — |
| `success` | `tinyint(1)` | No | — | — | 0 | — |
| `resolved_ip` | `varchar(64)` | No | — | — | 0 | 0 |
| `duration_ms` | `int unsigned` | No | — | — | 0 | — |
| `response_snippet` | `longtext` | No | — | — | 0 | 0 |
| `error_message` | `longtext` | No | — | — | 0 | 0 |
| `attempted_at` | `datetime(6)` | No | — | — | 0 | — |
| `delivery_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `cms_webhookdeliverya_delivery_id_eeee4ede_fk_cms_webho` (non-unique) on `delivery_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_webhookdeliverya_delivery_id_eeee4ede_fk_cms_webho` joins `delivery_id` to `cms_webhookdelivery(id)` · 0 populated, 0 dangling.

**Checks**

- `cms_webhookdeliveryattempt_chk_1` enforces `(attempt_number >= 0)`.
- `cms_webhookdeliveryattempt_chk_2` enforces `(status_code >= 0)`.
- `cms_webhookdeliveryattempt_chk_3` enforces `(duration_ms >= 0)`.

</details>


<details>
<summary><code>cms_webhookendpoint</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(120)` | No | — | — | 0 | 0 |
| `url` | `varchar(500)` | No | — | — | 0 | 0 |
| `events` | `json` | No | — | — | 0 | — |
| `encrypted_secret` | `longtext` | No | — | — | 0 | 0 |
| `secret_last4` | `varchar(4)` | No | — | — | 0 | 0 |
| `is_active` | `tinyint(1)` | No | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `created_by_id` | `int` | Yes | — | — | 0 | — |

**Indexes**

- `cms_webhookendpoint_created_by_id_05fe7561_fk_auth_user_id` (non-unique) on `created_by_id`
- `cms_webhookendpoint_is_active_ad79ee75` (non-unique) on `is_active`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `cms_webhookendpoint_created_by_id_05fe7561_fk_auth_user_id` joins `created_by_id` to `auth_user(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_accreditation</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `body_name` | `varchar(100)` | No | — | — | 0 | 0 |
| `grade` | `varchar(50)` | No | — | — | 0 | 0 |

**Indexes**

- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>colleges_career</code> · 15 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `career_name` | `varchar(200)` | No | — | — | 0 | 0 |
| `slug` | `varchar(255)` | Yes | — | — | 0 | 0 |
| `description` | `longtext` | Yes | — | — | 0 | 0 |
| `industry_sector` | `varchar(200)` | Yes | — | — | 0 | 0 |
| `average_salary_range` | `varchar(150)` | Yes | — | — | 0 | 0 |
| `demand_growth_rate` | `varchar(100)` | Yes | — | — | 0 | 0 |
| `future_outlook` | `longtext` | Yes | — | — | 15 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `category_id` | `varchar(50)` | Yes | — | — | 0 | 0 |
| `education_requirements` | `varchar(200)` | Yes | — | — | 0 | 0 |
| `future_roles` | `json` | Yes | — | — | 0 | — |
| `icon` | `varchar(50)` | Yes | — | — | 15 | 0 |
| `important_note` | `longtext` | Yes | — | — | 15 | 0 |
| `industries_hiring` | `json` | Yes | — | — | 0 | — |
| `is_right_for_you` | `json` | Yes | — | — | 0 | — |
| `theme_color` | `varchar(20)` | Yes | — | — | 15 | 0 |
| `top_roles` | `json` | Yes | — | — | 0 | — |
| `career_growth` | `json` | Yes | — | — | 0 | — |
| `certifications` | `json` | Yes | — | — | 0 | — |
| `cons` | `json` | Yes | — | — | 0 | — |
| `day_in_life` | `longtext` | Yes | — | — | 0 | 0 |
| `job_market` | `json` | Yes | — | — | 0 | — |
| `job_roles` | `json` | Yes | — | — | 0 | — |
| `pros` | `json` | Yes | — | — | 0 | — |
| `roadmap` | `json` | Yes | — | — | 0 | — |
| `simulation_ideas` | `json` | Yes | — | — | 0 | — |
| `tools_and_technologies` | `json` | Yes | — | — | 0 | — |

**Indexes**

- `colleges_career_career_name_c2a57f68` (non-unique) on `career_name`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

</details>


<details>
<summary><code>colleges_career_courses</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `career_id` | `bigint` | No | — | — | 0 | — |
| `course_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_career_courses_career_id_course_id_d0a22818_uniq` (unique) on `career_id, course_id`
- `colleges_career_courses_course_id_c84a7d8a_fk_colleges_course_id` (non-unique) on `course_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_career_courses_career_id_175bfc6c_fk_colleges_career_id` joins `career_id` to `colleges_career(id)` · 0 populated, 0 dangling.
- `colleges_career_courses_course_id_c84a7d8a_fk_colleges_course_id` joins `course_id` to `colleges_course(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_career_skills</code> · 127 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `career_id` | `bigint` | No | — | — | 0 | — |
| `skill_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_career_skills_career_id_skill_id_ec47bf79_uniq` (unique) on `career_id, skill_id`
- `colleges_career_skills_skill_id_1737a4ec_fk_colleges_skill_id` (non-unique) on `skill_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_career_skills_career_id_fbedc57b_fk_colleges_career_id` joins `career_id` to `colleges_career(id)` · 127 populated, 0 dangling.
- `colleges_career_skills_skill_id_1737a4ec_fk_colleges_skill_id` joins `skill_id` to `colleges_skill(id)` · 127 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_college</code> · 838 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(255)` | No | — | — | 0 | 0 |
| `established_year` | `int` | Yes | — | — | 838 | — |
| `website_url` | `varchar(500)` | Yes | — | — | 838 | 0 |
| `email` | `varchar(254)` | Yes | — | — | 838 | 0 |
| `phone_number` | `varchar(50)` | Yes | — | — | 838 | 0 |
| `rating` | `decimal(3,1)` | Yes | — | — | 0 | — |
| `slug` | `varchar(255)` | Yes | — | — | 0 | 0 |
| `city` | `varchar(100)` | No | — | — | 0 | 1 |
| `country` | `varchar(100)` | No | — | — | 0 | 0 |
| `district` | `varchar(100)` | Yes | — | — | 0 | 0 |
| `ownership_type` | `varchar(50)` | No | — | — | 0 | 0 |
| `state` | `varchar(100)` | No | — | — | 0 | 0 |
| `university_id` | `bigint` | Yes | — | — | 0 | — |
| `aicte_id` | `varchar(50)` | Yes | — | — | 0 | 0 |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `logo` | `varchar(100)` | Yes | — | — | 834 | 2 |
| `address_line` | `longtext` | No | — | — | 0 | 838 |
| `admissions_info` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `archived_at` | `datetime(6)` | Yes | — | — | 838 | — |
| `college_faqs` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `created_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `description` | `longtext` | No | — | — | 0 | 838 |
| `is_archived` | `tinyint(1)` | No | — | — | 0 | — |
| `last_verified_at` | `datetime(6)` | Yes | — | — | 838 | — |
| `latitude` | `decimal(9,6)` | Yes | — | — | 838 | — |
| `longitude` | `decimal(9,6)` | Yes | — | — | 838 | — |
| `next_review_date` | `date` | Yes | — | — | 838 | — |
| `nirf_category` | `varchar(80)` | No | — | — | 0 | 838 |
| `nirf_rank` | `int unsigned` | Yes | — | — | 838 | — |
| `nirf_year` | `smallint unsigned` | Yes | — | — | 838 | — |
| `scholarships_info` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `seo_description` | `varchar(320)` | No | — | — | 0 | 838 |
| `seo_title` | `varchar(255)` | No | — | — | 0 | 838 |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `version` | `int unsigned` | No | — | — | 0 | — |
| `average_salary` | `decimal(12,2)` | Yes | — | — | 838 | — |
| `highest_salary` | `decimal(12,2)` | Yes | — | — | 838 | — |
| `major_recruiters` | `longtext` | No | — | — | 0 | 838 |
| `placement_image_url` | `varchar(500)` | No | — | — | 0 | 838 |
| `placement_rate` | `decimal(5,2)` | Yes | — | — | 838 | — |
| `placement_year` | `varchar(16)` | No | — | — | 0 | 838 |

**Indexes**

- `aicte_id` (unique) on `aicte_id`
- `col_pub_city_idx` (non-unique) on `status, is_archived, city`
- `col_pub_owner_idx` (non-unique) on `status, is_archived, ownership_type`
- `col_pub_state_idx` (non-unique) on `status, is_archived, state`
- `col_updated_idx` (non-unique) on `updated_at`
- `colleges_co_name_4cf9c9_idx` (non-unique) on `name`
- `colleges_co_state_06f392_idx` (non-unique) on `state`
- `colleges_co_status_5fc1f9_idx` (non-unique) on `status`
- `colleges_college_city_3a2883ce` (non-unique) on `city`
- `colleges_college_district_a731bacb` (non-unique) on `district`
- `colleges_college_is_archived_8d1e5145` (non-unique) on `is_archived`
- `colleges_college_last_verified_at_5ae6e140` (non-unique) on `last_verified_at`
- `colleges_college_name_f21f3a1d` (non-unique) on `name`
- `colleges_college_next_review_date_7a765e52` (non-unique) on `next_review_date`
- `colleges_college_nirf_rank_dada5e70` (non-unique) on `nirf_rank`
- `colleges_college_ownership_type_b0d64719` (non-unique) on `ownership_type`
- `colleges_college_rating_e4e10e35` (non-unique) on `rating`
- `colleges_college_state_3b63f845` (non-unique) on `state`
- `colleges_college_status_37768ea8` (non-unique) on `status`
- `colleges_college_university_id_6d65d89c_fk_colleges_` (non-unique) on `university_id`
- `colleges_college_updated_at_58241df7` (non-unique) on `updated_at`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `colleges_college_university_id_6d65d89c_fk_colleges_` joins `university_id` to `colleges_university(id)` · 838 populated, 0 dangling.

**Checks**

- `colleges_college_chk_1` enforces `(nirf_rank >= 0)`.
- `colleges_college_chk_2` enforces `(nirf_year >= 0)`.
- `colleges_college_chk_3` enforces `(version >= 0)`.

</details>


<details>
<summary><code>colleges_college_accreditations</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `college_id` | `bigint` | No | — | — | 0 | — |
| `accreditation_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_college_acc_accreditation_id_b44224ae_fk_colleges_` (non-unique) on `accreditation_id`
- `colleges_college_accredi_college_id_accreditation_3dc54996_uniq` (unique) on `college_id, accreditation_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_college_acc_accreditation_id_b44224ae_fk_colleges_` joins `accreditation_id` to `colleges_accreditation(id)` · 0 populated, 0 dangling.
- `colleges_college_acc_college_id_05ab62dd_fk_colleges_` joins `college_id` to `colleges_college(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_college_facilities</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `college_id` | `bigint` | No | — | — | 0 | — |
| `facility_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_college_fac_facility_id_71c2ccc3_fk_colleges_` (non-unique) on `facility_id`
- `colleges_college_facilities_college_id_facility_id_dec64186_uniq` (unique) on `college_id, facility_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_college_fac_college_id_a043e49e_fk_colleges_` joins `college_id` to `colleges_college(id)` · 0 populated, 0 dangling.
- `colleges_college_fac_facility_id_71c2ccc3_fk_colleges_` joins `facility_id` to `colleges_facility(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_collegecorrectionreport</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `field_name` | `varchar(100)` | No | — | — | 0 | 0 |
| `current_value` | `varchar(255)` | No | — | — | 0 | 0 |
| `suggested_value` | `varchar(255)` | No | — | — | 0 | 0 |
| `source_url` | `varchar(500)` | No | — | — | 0 | 0 |
| `notes` | `longtext` | No | — | — | 0 | 0 |
| `reporter_email` | `varchar(254)` | No | — | — | 0 | 0 |
| `status` | `varchar(20)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `college_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_collegecorr_college_id_b16faf2a_fk_colleges_` (non-unique) on `college_id`
- `colleges_collegecorrectionreport_status_826685fe` (non-unique) on `status`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_collegecorr_college_id_b16faf2a_fk_colleges_` joins `college_id` to `colleges_college(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_collegecourse</code> · 411 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `tuition_fee` | `decimal(12,2)` | Yes | — | — | 408 | — |
| `hostel_fee` | `decimal(12,2)` | Yes | — | — | 411 | — |
| `college_id` | `bigint` | Yes | — | — | 0 | — |
| `course_id` | `bigint` | Yes | — | — | 0 | — |
| `average_salary` | `decimal(12,2)` | Yes | — | — | 411 | — |
| `course_duration` | `decimal(4,1)` | Yes | — | — | 68 | — |
| `cutoff_rank` | `varchar(100)` | Yes | — | — | 411 | 0 |
| `entrance_exam_requirements` | `longtext` | Yes | — | — | 411 | 0 |
| `highest_salary` | `decimal(12,2)` | Yes | — | — | 411 | — |
| `placement_rate` | `decimal(5,2)` | Yes | — | — | 411 | — |
| `seat_intake` | `int` | Yes | — | — | 0 | — |
| `entrance_exam_id` | `bigint` | Yes | — | — | 411 | — |
| `aicte_id` | `varchar(50)` | Yes | — | — | 0 | 0 |
| `fee_academic_year` | `varchar(16)` | No | — | — | 0 | 0 |
| `fee_billing_period` | `varchar(20)` | No | — | — | 0 | 0 |
| `hostel_status` | `varchar(20)` | No | — | — | 0 | 0 |
| `is_offered` | `tinyint(1)` | No | — | — | 0 | — |
| `normalized_annual_tuition` | `decimal(12,2)` | Yes | — | — | 408 | — |
| `study_mode` | `varchar(30)` | No | — | — | 0 | 0 |
| `tuition_status` | `varchar(20)` | No | — | — | 0 | 0 |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `version` | `int unsigned` | No | — | — | 0 | — |

**Indexes**

- `cc_col_offered_idx` (non-unique) on `college_id, is_offered`
- `cc_fee_norm_idx` (non-unique) on `tuition_status, normalized_annual_tuition`
- `colleges_co_tuition_2c45d3_idx` (non-unique) on `tuition_fee`
- `colleges_collegecour_entrance_exam_id_28215c9e_fk_colleges_` (non-unique) on `entrance_exam_id`
- `colleges_collegecourse_aicte_id_9e764d25` (non-unique) on `aicte_id`
- `colleges_collegecourse_college_id_course_id_1b82b6e2_uniq` (unique) on `college_id, course_id`
- `colleges_collegecourse_course_id_ee2cf248_fk_colleges_course_id` (non-unique) on `course_id`
- `colleges_collegecourse_is_offered_b5152161` (non-unique) on `is_offered`
- `colleges_collegecourse_normalized_annual_tuition_187930ff` (non-unique) on `normalized_annual_tuition`
- `colleges_collegecourse_tuition_fee_5990be65` (non-unique) on `tuition_fee`
- `colleges_collegecourse_tuition_status_fdb1a459` (non-unique) on `tuition_status`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_collegecour_college_id_b047290d_fk_colleges_` joins `college_id` to `colleges_college(id)` · 411 populated, 0 dangling.
- `colleges_collegecour_entrance_exam_id_28215c9e_fk_colleges_` joins `entrance_exam_id` to `colleges_entranceexam(id)` · 0 populated, 0 dangling.
- `colleges_collegecourse_course_id_ee2cf248_fk_colleges_course_id` joins `course_id` to `colleges_course(id)` · 411 populated, 0 dangling.

**Checks**

- `colleges_collegecourse_chk_1` enforces `(version >= 0)`.

</details>


<details>
<summary><code>colleges_collegeimage</code> · 3 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `image` | `varchar(100)` | No | — | — | 0 | 0 |
| `caption` | `varchar(255)` | Yes | — | — | 3 | 0 |
| `is_primary` | `tinyint(1)` | No | — | — | 0 | — |
| `college_id` | `bigint` | No | — | — | 0 | — |
| `display_order` | `int unsigned` | No | — | — | 0 | — |

**Indexes**

- `colleges_collegeimage_college_id_d2541297_fk_colleges_college_id` (non-unique) on `college_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_collegeimage_college_id_d2541297_fk_colleges_college_id` joins `college_id` to `colleges_college(id)` · 3 populated, 0 dangling.

**Checks**

- `colleges_collegeimage_chk_1` enforces `(display_order >= 0)`.

</details>


<details>
<summary><code>colleges_collegevideo</code> · 2 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `video_url` | `varchar(500)` | No | — | — | 0 | 0 |
| `title` | `varchar(255)` | Yes | — | — | 1 | 0 |
| `college_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_collegevideo_college_id_fb60430b_fk_colleges_college_id` (non-unique) on `college_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_collegevideo_college_id_fb60430b_fk_colleges_college_id` joins `college_id` to `colleges_college(id)` · 2 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_course</code> · 85 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `specialization_id` | `bigint` | Yes | — | — | 0 | — |
| `duration_years` | `decimal(4,1)` | No | — | — | 0 | — |
| `slug` | `varchar(255)` | Yes | — | — | 0 | 0 |
| `degree_id` | `bigint` | Yes | — | — | 0 | — |
| `about` | `longtext` | Yes | — | — | 85 | 0 |
| `avg_fees_range` | `varchar(150)` | Yes | — | — | 85 | 0 |
| `careers_data` | `json` | Yes | — | — | 85 | — |
| `eligibility_criteria` | `json` | Yes | — | — | 85 | — |
| `highlights` | `json` | Yes | — | — | 85 | — |
| `roadmap` | `json` | Yes | — | — | 85 | — |
| `theme_color` | `varchar(20)` | Yes | — | — | 85 | 0 |
| `top_colleges_count` | `int` | Yes | — | — | 0 | — |
| `trending` | `tinyint(1)` | No | — | — | 0 | — |
| `career_outcomes` | `json` | No | Present | `DEFAULT_GENERATED` | 0 | — |
| `created_at` | `datetime(6)` | Yes | — | — | 0 | — |
| `eligibility_summary` | `longtext` | No | — | — | 0 | 85 |
| `is_archived` | `tinyint(1)` | No | — | — | 0 | — |
| `overview_summary` | `longtext` | No | — | — | 0 | 85 |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `version` | `int unsigned` | No | — | — | 0 | — |

**Indexes**

- `colleges_course_degree_id_specialization_id_eb58c4f1_uniq` (unique) on `degree_id, specialization_id`
- `colleges_course_is_archived_2a6b93fb` (non-unique) on `is_archived`
- `colleges_course_specialization_id_75675ce0` (non-unique) on `specialization_id`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `colleges_course_degree_id_099b93cf_fk_colleges_degree_id` joins `degree_id` to `colleges_degree(id)` · 85 populated, 0 dangling.
- `colleges_course_specialization_id_75675ce0_fk_colleges_` joins `specialization_id` to `colleges_specialization(id)` · 85 populated, 0 dangling.

**Checks**

- `colleges_course_chk_1` enforces `(version >= 0)`.

</details>


<details>
<summary><code>colleges_coursealias</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `alias_slug` | `varchar(255)` | No | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `course_id` | `bigint` | No | — | — | 0 | — |
| `duplicate_of_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `alias_slug` (unique) on `alias_slug`
- `colleges_coursealias_course_id_986c4ba6_fk_colleges_course_id` (non-unique) on `course_id`
- `colleges_coursealias_duplicate_of_id_51368cb8_fk_colleges_` (non-unique) on `duplicate_of_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_coursealias_course_id_986c4ba6_fk_colleges_course_id` joins `course_id` to `colleges_course(id)` · 0 populated, 0 dangling.
- `colleges_coursealias_duplicate_of_id_51368cb8_fk_colleges_` joins `duplicate_of_id` to `colleges_course(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_coursepublicmapping</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `public_course_id` | `int unsigned` | No | — | — | 0 | — |
| `canonical_slug` | `varchar(255)` | No | — | — | 0 | 0 |
| `display_name_override` | `varchar(255)` | No | — | — | 0 | 0 |
| `stream_slug` | `varchar(80)` | No | — | — | 0 | 0 |
| `is_active` | `tinyint(1)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `primary_course_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `canonical_slug` (unique) on `canonical_slug`
- `colleges_coursepubli_primary_course_id_0aa91060_fk_colleges_` (non-unique) on `primary_course_id`
- `colleges_coursepublicmapping_is_active_9e2d3616` (non-unique) on `is_active`
- `colleges_coursepublicmapping_stream_slug_50cc1e6f` (non-unique) on `stream_slug`
- `PRIMARY` (primary) on `id`
- `public_course_id` (unique) on `public_course_id`

**Outbound foreign keys**

- `colleges_coursepubli_primary_course_id_0aa91060_fk_colleges_` joins `primary_course_id` to `colleges_course(id)` · 0 populated, 0 dangling.

**Checks**

- `colleges_coursepublicmapping_chk_1` enforces `(public_course_id >= 0)`.

</details>


<details>
<summary><code>colleges_degree</code> · 10 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(50)` | No | — | — | 0 | 0 |
| `slug` | `varchar(255)` | Yes | — | — | 0 | 0 |

**Indexes**

- `name` (unique) on `name`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

</details>


<details>
<summary><code>colleges_entranceexam</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(100)` | No | — | — | 0 | 0 |
| `description` | `longtext` | Yes | — | — | 0 | 0 |
| `slug` | `varchar(255)` | Yes | — | — | 0 | 0 |
| `application_fees` | `varchar(100)` | Yes | — | — | 0 | 0 |
| `category` | `varchar(50)` | Yes | — | — | 0 | 0 |
| `conducted_by` | `varchar(200)` | Yes | — | — | 0 | 0 |
| `eligibility` | `longtext` | Yes | — | — | 0 | 0 |
| `exam_date_info` | `varchar(200)` | Yes | — | — | 0 | 0 |
| `exam_level` | `varchar(100)` | Yes | — | — | 0 | 0 |
| `exam_mode` | `varchar(100)` | Yes | — | — | 0 | 0 |
| `expected_registrations` | `varchar(100)` | Yes | — | — | 0 | 0 |
| `important_dates` | `json` | Yes | — | — | 0 | — |
| `syllabus_details` | `json` | Yes | — | — | 0 | — |
| `theme_color` | `varchar(20)` | Yes | — | — | 0 | 0 |

**Indexes**

- `name` (unique) on `name`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

</details>


<details>
<summary><code>colleges_examcutoff</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `year` | `int unsigned` | No | — | — | 0 | — |
| `round_name` | `varchar(50)` | No | — | — | 0 | 0 |
| `category` | `varchar(30)` | No | — | — | 0 | 0 |
| `gender` | `varchar(25)` | No | — | — | 0 | 0 |
| `quota` | `varchar(10)` | No | — | — | 0 | 0 |
| `opening_rank` | `int unsigned` | Yes | — | — | 0 | — |
| `closing_rank` | `int unsigned` | No | — | — | 0 | — |
| `college_course_id` | `bigint` | No | — | — | 0 | — |
| `entrance_exam_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_ex_college_554be8_idx` (non-unique) on `college_course_id, year`
- `colleges_ex_entranc_e77490_idx` (non-unique) on `entrance_exam_id, category, gender, closing_rank`
- `colleges_examcutoff_category_670519df` (non-unique) on `category`
- `colleges_examcutoff_closing_rank_dd4439f7` (non-unique) on `closing_rank`
- `colleges_examcutoff_gender_902225cb` (non-unique) on `gender`
- `colleges_examcutoff_quota_dd86bed5` (non-unique) on `quota`
- `colleges_examcutoff_year_a533e517` (non-unique) on `year`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_examcutoff_college_course_id_2ec3a1cd_fk_colleges_` joins `college_course_id` to `colleges_collegecourse(id)` · 0 populated, 0 dangling.
- `colleges_examcutoff_entrance_exam_id_7af2df98_fk_colleges_` joins `entrance_exam_id` to `colleges_entranceexam(id)` · 0 populated, 0 dangling.

**Checks**

- `colleges_examcutoff_chk_1` enforces `(year >= 0)`.
- `colleges_examcutoff_chk_2` enforces `(opening_rank >= 0)`.
- `colleges_examcutoff_chk_3` enforces `(closing_rank >= 0)`.

</details>


<details>
<summary><code>colleges_facility</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(100)` | No | — | — | 0 | 0 |

**Indexes**

- `name` (unique) on `name`
- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>colleges_job</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `job_title` | `varchar(200)` | No | — | — | 0 | 0 |
| `average_salary_range` | `varchar(150)` | Yes | — | — | 0 | 0 |
| `industry_demand_level` | `varchar(100)` | Yes | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `associated_career_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `colleges_job_associated_career_id_7f169e5c_fk_colleges_career_id` (non-unique) on `associated_career_id`
- `colleges_job_job_title_db5558e1` (non-unique) on `job_title`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_job_associated_career_id_7f169e5c_fk_colleges_career_id` joins `associated_career_id` to `colleges_career(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_offeringfeeschedule</code> · 411 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `academic_year` | `varchar(16)` | No | — | — | 0 | 0 |
| `billing_period` | `varchar(20)` | No | — | — | 0 | 0 |
| `tuition_status` | `varchar(20)` | No | — | — | 0 | 0 |
| `tuition_amount` | `decimal(12,2)` | Yes | — | — | 408 | — |
| `hostel_status` | `varchar(20)` | No | — | — | 0 | 0 |
| `hostel_amount` | `decimal(12,2)` | Yes | — | — | 411 | — |
| `development_fee` | `decimal(12,2)` | Yes | — | — | 411 | — |
| `exam_fee` | `decimal(12,2)` | Yes | — | — | 411 | — |
| `other_fee` | `decimal(12,2)` | Yes | — | — | 411 | — |
| `normalized_annual_tuition` | `decimal(12,2)` | Yes | — | — | 408 | — |
| `is_current` | `tinyint(1)` | No | — | — | 0 | — |
| `source_url` | `varchar(500)` | No | — | — | 0 | 411 |
| `source_proposal_id` | `int unsigned` | Yes | — | — | 411 | — |
| `verified_at` | `datetime(6)` | Yes | — | — | 411 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `college_course_id` | `bigint` | No | — | — | 0 | — |

**Indexes**

- `colleges_offeringfeeschedule_academic_year_fa10eadd` (non-unique) on `academic_year`
- `colleges_offeringfeeschedule_is_current_800d51cf` (non-unique) on `is_current`
- `colleges_offeringfeeschedule_normalized_annual_tuition_80bcd541` (non-unique) on `normalized_annual_tuition`
- `colleges_offeringfeeschedule_source_proposal_id_d1bb1d96` (non-unique) on `source_proposal_id`
- `colleges_offeringfeeschedule_tuition_status_e67990a7` (non-unique) on `tuition_status`
- `fee_sched_curr_idx` (non-unique) on `college_course_id, is_current`
- `PRIMARY` (primary) on `id`
- `uniq_fee_sched_cc_year` (unique) on `college_course_id, academic_year`

**Outbound foreign keys**

- `colleges_offeringfee_college_course_id_81c69fe6_fk_colleges_` joins `college_course_id` to `colleges_collegecourse(id)` · 411 populated, 0 dangling.

**Checks**

- `colleges_offeringfeeschedule_chk_1` enforces `(source_proposal_id >= 0)`.

</details>


<details>
<summary><code>colleges_placement</code> · 0 rows</summary>
| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `average_salary` | `decimal(12,2)` | Yes | — | — | 0 | — |
| `highest_salary` | `decimal(12,2)` | Yes | — | — | 0 | — |
| `placement_percentage` | `decimal(5,2)` | Yes | — | — | 0 | — |
| `major_recruiters` | `longtext` | Yes | — | — | 0 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `college_course_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `colleges_placement_college_course_id_ddc659f2_fk_colleges_` (non-unique) on `college_course_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_placement_college_course_id_ddc659f2_fk_colleges_` joins `college_course_id` to `colleges_collegecourse(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_skill</code> · 105 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `skill_name` | `varchar(200)` | No | — | — | 0 | 0 |
| `description` | `longtext` | Yes | — | — | 105 | 0 |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `colleges_skill_skill_name_4f0f6832` (non-unique) on `skill_name`
- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>colleges_specialization</code> · 71 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(200)` | No | — | — | 0 | 0 |
| `slug` | `varchar(255)` | Yes | — | — | 0 | 0 |
| `stream_id` | `bigint` | Yes | — | — | 0 | — |

**Indexes**

- `colleges_specialization_name_f5489013` (non-unique) on `name`
- `colleges_specialization_stream_id_a618c900_fk_colleges_stream_id` (non-unique) on `stream_id`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

**Outbound foreign keys**

- `colleges_specialization_stream_id_a618c900_fk_colleges_stream_id` joins `stream_id` to `colleges_stream(id)` · 71 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_stream</code> · 4 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(100)` | No | — | — | 0 | 0 |
| `slug` | `varchar(255)` | Yes | — | — | 0 | 0 |

**Indexes**

- `name` (unique) on `name`
- `PRIMARY` (primary) on `id`
- `slug` (unique) on `slug`

</details>


<details>
<summary><code>colleges_studentreview</code> · 1 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `rating_score` | `decimal(3,1)` | No | — | — | 0 | — |
| `rating_faculty` | `decimal(3,1)` | Yes | — | — | 1 | — |
| `rating_placement` | `decimal(3,1)` | Yes | — | — | 1 | — |
| `rating_infrastructure` | `decimal(3,1)` | Yes | — | — | 1 | — |
| `rating_campus_life` | `decimal(3,1)` | Yes | — | — | 1 | — |
| `review_text` | `longtext` | No | — | — | 0 | 0 |
| `reviewer_role` | `varchar(50)` | No | — | — | 0 | 0 |
| `year_of_study_or_graduation` | `int` | Yes | — | — | 0 | — |
| `created_at` | `datetime(6)` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |
| `college_reference_id` | `bigint` | Yes | — | — | 0 | — |
| `course_reference_id` | `bigint` | Yes | — | — | 1 | — |

**Indexes**

- `colleges_studentrevi_college_reference_id_dfbb569c_fk_colleges_` (non-unique) on `college_reference_id`
- `colleges_studentrevi_course_reference_id_53cfc066_fk_colleges_` (non-unique) on `course_reference_id`
- `colleges_studentreview_rating_score_9f5fbb99` (non-unique) on `rating_score`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `colleges_studentrevi_college_reference_id_dfbb569c_fk_colleges_` joins `college_reference_id` to `colleges_college(id)` · 1 populated, 0 dangling.
- `colleges_studentrevi_course_reference_id_53cfc066_fk_colleges_` joins `course_reference_id` to `colleges_course(id)` · 0 populated, 0 dangling.

</details>


<details>
<summary><code>colleges_systemversioncounter</code> · 0 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `namespace` | `varchar(64)` | No | — | — | 0 | 0 |
| `version` | `bigint unsigned` | No | — | — | 0 | — |
| `updated_at` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `PRIMARY` (primary) on `namespace`

**Checks**

- `colleges_systemversioncounter_chk_1` enforces `(version >= 0)`.

</details>


<details>
<summary><code>colleges_university</code> · 62 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `name` | `varchar(255)` | No | — | — | 0 | 0 |
| `location` | `varchar(255)` | Yes | — | — | 1 | 0 |
| `established_year` | `int` | Yes | — | — | 62 | — |

**Indexes**

- `colleges_university_name_d62f31e9` (non-unique) on `name`
- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>django_admin_log</code> · 998 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `int` | No | — | `auto_increment` | 0 | — |
| `action_time` | `datetime(6)` | No | — | — | 0 | — |
| `object_id` | `longtext` | Yes | — | — | 0 | 0 |
| `object_repr` | `varchar(200)` | No | — | — | 0 | 0 |
| `action_flag` | `smallint unsigned` | No | — | — | 0 | — |
| `change_message` | `longtext` | No | — | — | 0 | 977 |
| `content_type_id` | `int` | Yes | — | — | 0 | — |
| `user_id` | `int` | No | — | — | 0 | — |

**Indexes**

- `django_admin_log_content_type_id_c4bce8eb_fk_django_co` (non-unique) on `content_type_id`
- `django_admin_log_user_id_c564eba6_fk_auth_user_id` (non-unique) on `user_id`
- `PRIMARY` (primary) on `id`

**Outbound foreign keys**

- `django_admin_log_content_type_id_c4bce8eb_fk_django_co` joins `content_type_id` to `django_content_type(id)` · 998 populated, 0 dangling.
- `django_admin_log_user_id_c564eba6_fk_auth_user_id` joins `user_id` to `auth_user(id)` · 998 populated, 0 dangling.

**Checks**

- `django_admin_log_chk_1` enforces `(action_flag >= 0)`.

</details>


<details>
<summary><code>django_content_type</code> · 74 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `int` | No | — | `auto_increment` | 0 | — |
| `app_label` | `varchar(100)` | No | — | — | 0 | 0 |
| `model` | `varchar(100)` | No | — | — | 0 | 0 |

**Indexes**

- `django_content_type_app_label_model_76bd3d3b_uniq` (unique) on `app_label, model`
- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>django_migrations</code> · 40 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `id` | `bigint` | No | — | `auto_increment` | 0 | — |
| `app` | `varchar(255)` | No | — | — | 0 | 0 |
| `name` | `varchar(255)` | No | — | — | 0 | 0 |
| `applied` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `PRIMARY` (primary) on `id`

</details>


<details>
<summary><code>django_session</code> · 2 rows</summary>

| Column | MySQL type | Nullable | Default | Extra | NULL | Blank |
| --- | --- | --- | --- | --- | ---: | ---: |
| `session_key` | `varchar(40)` | No | — | — | 0 | 0 |
| `session_data` | `longtext` | No | — | — | 0 | 0 |
| `expire_date` | `datetime(6)` | No | — | — | 0 | — |

**Indexes**

- `django_session_expire_date_a5c62663` (non-unique) on `expire_date`
- `PRIMARY` (primary) on `session_key`

</details>

## Appendix C. Selected SQL for independent review

The following statements reproduce the main checks in a read-only transaction. For the full FK sweep, the audit generated a presence filter plus `NOT EXISTS` join per FK using ordered columns from `information_schema.KEY_COLUMN_USAGE`. Group-level duplicate figures use each group’s row count and the number in excess of one.

```sql
START TRANSACTION WITH CONSISTENT SNAPSHOT, READ ONLY;

-- Example exact count and published baseline
SELECT COUNT(*) AS rows_total,
       SUM(status = 'completed' AND NOT is_archived) AS published,
       SUM(rating > 5) AS above_display_scale
FROM colleges_college;

-- Example declared FK check using the same pattern as the full sweep
SELECT COUNT(*) AS populated, COALESCE(SUM(NOT EXISTS (
  SELECT 1 FROM colleges_course p WHERE p.id = o.course_id
)), 0) AS dangling
FROM colleges_collegecourse o WHERE o.course_id IS NOT NULL;

-- Normalized college-entity candidates
SELECT COUNT(*) AS rows_per_candidate
FROM colleges_college
WHERE TRIM(name) <> ''
GROUP BY REGEXP_REPLACE(LOWER(TRIM(name)), '[^[:alnum:]]', ''),
         REGEXP_REPLACE(LOWER(TRIM(city)), '[^[:alnum:]]', ''),
         REGEXP_REPLACE(LOWER(TRIM(state)), '[^[:alnum:]]', '')
HAVING COUNT(*) > 1;

-- Fee valuation, dating and provenance
SELECT academic_year, billing_period, tuition_status, hostel_status,
       is_current, COUNT(*) AS schedules, MIN(tuition_amount), MAX(tuition_amount),
       SUM(TRIM(source_url) = '') AS no_source_url,
       SUM(source_proposal_id IS NULL) AS no_source_proposal,
       SUM(verified_at IS NULL) AS no_verification
FROM colleges_offeringfeeschedule
GROUP BY academic_year, billing_period, tuition_status, hostel_status, is_current;

-- Current fee projection parity with NULL-safe comparisons
SELECT COUNT(*) AS current_pairs, SUM(NOT (
  f.academic_year <=> o.fee_academic_year AND
  f.billing_period <=> o.fee_billing_period AND
  f.tuition_status <=> o.tuition_status AND
  f.hostel_status <=> o.hostel_status AND
  f.tuition_amount <=> o.tuition_fee AND
  f.hostel_amount <=> o.hostel_fee AND
  f.normalized_annual_tuition <=> o.normalized_annual_tuition
)) AS mismatched_pairs
FROM colleges_offeringfeeschedule f
JOIN colleges_collegecourse o ON o.id = f.college_course_id
WHERE f.is_current;

-- Live-only required course field
SELECT COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE, COLUMN_DEFAULT, EXTRA
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'colleges_course'
  AND COLUMN_NAME = 'trending';

-- Core migration names for comparison to the checked-in files
SELECT name FROM django_migrations WHERE app = 'colleges' ORDER BY name;

ROLLBACK;
```
