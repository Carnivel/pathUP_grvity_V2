# PathUp Core Database V2 Test Plan

## Test boundaries

Use only the dedicated MySQL service on `127.0.0.1:13306`. `test_pathup_db_v2_baseline` is the clean migration reference. `test_pathup_db_v2_regression` uses Django fixtures and `--keepdb`. The encrypted backup restores to a separately named `pathup_db_v2_restore_<UTC timestamp>` schema accessible only to the local instance administrator. Treat that restore as private production-like data and use it solely for read-only parity and drift checks. The legacy source on port `3306` receives capture and comparison reads only.

Test credentials have grants on the two disposable schemas. Each regression invocation creates a fresh authenticated Memurai process on loopback port `16380`. Test cache, broker and results use Redis DBs `11/12/13` and the test prefix. Regression runs use synthetic Django CMS/auth and Campus fixtures. The test Meilisearch endpoint is distinct and search reindex behavior uses mocks. Use authentic separate V2 services for the runtime smoke check. Do not point Playwright or other write traffic at the legacy app.

## Phase 1 execution plan

| Check | How to verify | Pass condition |
| --- | --- | --- |
| Branch isolation | Inspect both branches and status before and after preparation. | Both repositories use `feature/pathup-database-v2`. Existing uncommitted changes remain. |
| Backup and restore | Run `backup-restore`. Review safe manifest, restricted inventory and disposable restore address. | SHA-256 matches before restore. Source before/after and restore agree on tables, schema, per-table row fingerprints and migration entries. |
| Legacy-write evidence | Run `verify-source <backup UTC timestamp>` after V2 work. Review source commands and role grants. | Current exact row, migration and schema fingerprints match the backup. No V2 connection or command can reach a writable legacy schema. |
| Fresh migrations | Run `django test migrate --noinput`, `django test makemigrations --check --dry-run`, and `django test migrate --check` before any fixture-based writes on the baseline schema. | All checked-in migrations apply from empty. No pending migrations or model changes detected. Captured historical metadata remains segregated. |
| V2 runtime and roles | Run `isolation`, `django runtime check`, `django migration migrate --check` and `smoke`. | Exact grants and collation/engine/strict-mode settings; 38 baseline migration entries; health returns 200; legacy catalog routes are unavailable in the foundation runtime and target data tables are empty. |
| Fail-closed configuration | Try importing V2 settings with `PATHUP_V2_DB_NAME=pathup_db`, the wrong port, mismatched role or a legacy service URL. | Configuration rejects the target before logging in. Privilege checks use grant introspection on the isolated service. |
| Redis, queues and search | Authenticated Redis PING plus anonymous denial, cache key round trip, correct Celery route resolution, V2 search index initialization and empty stats. | Confirm actual V2 service endpoints, separate DBs and prefixes, separate default/search queues and isolated authenticated index. Workers and schedules stay disabled for the foundation profile. |
| Backend regression | Set `PATHUP_V2_TEST_DATABASE=test_pathup_db_v2_regression` and run `django test test colleges cms campus --keepdb --noinput`. | Tests exercise current Core, CMS auth/content/outbox/search and synthetic Campus handlers through their existing routes. Record failed cases explicitly, including fixture and local service defects. |
| Frontend regression | Run `npm.cmd run test` in `next_frontend`. | Vitest suites pass. Browser and deployed integration testing requires a staging release and appropriate endpoints. |
| Source hygiene | Verify ignore rules, inspect status and diffs, and compare dependent edge contracts. | Secret-bearing runtime files, backup data, binary installers and logs are outside Git. Patches expose no credential values and preserve legacy defaults. |

## Phase 2 and release acceptance

Add MySQL tests for unique active identifier assignments, composite scope FKs, fee status/amount checks, scope isolation and overlapping effective intervals. Exercise official source locator rights, exact-version pinning, concurrency, idempotency, conflict, archive and compensating publish in CMS. Add route fixtures for all existing college routes and the 78 public course IDs. Verify API schema, nullable pricing, exact versus related course offerings, compatible cutoff cycles, application submissions, historical snapshots and externally deployed integrations. Test data should include multiple academic years, cohorts and modes, authority-specific quotas, partial/no-seat ranks and unknown facts.

Run real search convergence, shadow swaps, redis/ISR invalidation and outbox crash recovery with synthetic V2 publications. Demonstrate campus tenant isolation and a same-batch constraint before transferring private data. Rehearse V2 backup/restore, compare releases and retain accepted operational writes during rollback. Approve latency, propagation, coverage and recovery thresholds based on measurements. [Approved test strategy](../../docs/PATHUP_CORE_DATABASE_V2_DESIGN.md#8-verification-and-acceptance) · [Phase 1 execution evidence](PATHUP_DATABASE_V2_FOUNDATION_REPORT.md)
