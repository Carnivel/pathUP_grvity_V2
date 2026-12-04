# PathUp Core Database V2 Phase 2C Test Results

**3 December 2026 IST · Local MySQL 9.6.0**

| Gate | Evidence |
| --- | --- |
| Fresh install | All 44 Django migrations applied on a fresh disposable schema. Its verified table and constraint metadata matched the upgraded disposable schema after normalizing the schema name. |
| Upgrade from Phase 2B | The designated upgrade schema started with `0001`–`0003` applied. Phase 2C migrations `0004`, `0005` and `0006` applied successfully. An immediate repeat had no changes and Django detected no drift. |
| Full Django regression | **91 passed**, including 15 Phase 2C tests and the 76 existing tests. The final run exercised real isolated Redis and Meilisearch in the fee publication scenario. |
| Frontend Vitest | **27 passed** across seven files. |
| Playwright | **3 passed**, preserving the existing article-authoring, offline-recovery and publication assertions. |
| Governance and concurrency | Independent review, stale bases, one winner on concurrent publication, ledger rollback when delivery staging fails, exact historical dependencies, future-effective release activation, backdated intervals, canonical digest checks, source expiry or suspension, receipt replay and compensation passed. |
| CMS and read models | Correction reconciliation, career-course publication, frozen snapshot compatibility, quota and cohort isolation, keyset budget pagination and independent aggregate parity passed. |
| MySQL privileges | Six restricted role matrices matched `SHOW GRANTS`. Direct SQL and Django ORM attempts against protected fields were denied, and the separate research, editor, publisher, public reader, and projector completed a staged workflow. The research credential's draft view rejected a forged approved-row INSERT. |
| Outbox and external services | An out-of-order event waited for its preceding position. A simulated crash after dispatch retried one generation without a duplicate effect. An operator replayed a dead-letter event. Real synthetic Meilisearch indexed the approved offerings and Redis received the corresponding generation marker. The isolated Next.js revalidation route accepted the authenticated synthetic path. The ordinary CMS sweeper remained gated. |
| Physical schema | MySQL verified **85 tables, 145 checks, 240 protected foreign keys, and 309 indexes**. The verification includes 19 composite foreign keys across Phases 2B and 2C and a direct mismatched-version constraint failure. |

## Execution notes

The first Playwright wrapper run reused the same Windows log handle as the browser runner. Redirecting the wrapper into its own log fixed the launch. The separate Next.js probe initially received HTTP 308 and passed when pointed at the configured trailing-slash URL. Browser assertions did not change. The first fee integration run reached a fixture helper parameter collision and passed after the fixture label was renamed.

The first projected budget benchmark returned equivalent rows but MySQL merged three indexes and sorted the candidate set. The final covering migration includes the schedule ID as the last sort key. During the index replay, the first cohort's normalized query initially read rows that belonged to the later stress cohort. The final replay pins the same fixture population and verifies all returned rows in both cohorts. [Performance results](PATHUP_DATABASE_V2_PHASE_2C_PERFORMANCE_REPORT.md)

Execution evidence lives under `.pathup-v2-local/` in `phase-2c-backend-final.log`, `phase-2c-playwright.log`, `phase-2c-playwright-launch.log`, `phase-2c-security.log`, `phase-2c-fresh.log`, `phase-2c-schema-disposable.log` and `phase-2c-schema-fresh.log`.

## Serving database and legacy fingerprints

The initial `pathup_db_v2` state was 41 applied migrations and 58 empty Core V2 tables. After disposable acceptance, all three Phase 2C migrations applied to `pathup_db_v2`. A post-apply migration check found no pending work. The serving database had 44 migrations, zero rows in its 85 Core V2 tables and zero Campus business rows. The serving, fresh and upgrade MySQL metadata matched exactly after schema-name normalization. [Physical schema](PATHUP_DATABASE_V2_PHYSICAL_SCHEMA.md)

The revised serving grants matched the expected table scopes for all six identities. Runtime health returned HTTP 200, the isolated Redis cache round-trip passed, Celery pointed to its V2 queues and the serving Meilisearch index was reachable and empty. Public activation and scheduled V2 tasks stayed disabled. Read-only checks before and after apply confirmed that the legacy schema, row fingerprints and migration history still matched backup `20261202145009`.

The local evidence directory also contains `phase-2c-apply-v2.log`, `phase-2c-serving-grants.log`, `phase-2c-schema-v2.log` and `phase-2c-v2-checkpoint.log`.
