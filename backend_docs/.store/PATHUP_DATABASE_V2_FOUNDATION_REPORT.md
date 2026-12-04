# PathUp Core Database V2 Foundation Report

**Phase 1 review checkpoint · 2 December 2026 IST · Local environment**

## Execution summary

| Work | Evidence |
| --- | --- |
| Repository preparation | Parent `2059217` and nested backend `d7ea6e4` both moved to `feature/pathup-database-v2`. Pre-existing untracked design/audit files and the tracked backend bytecode modification were preserved. No commits or remote pushes were made. |
| Source preservation | Read-only snapshot and dump of `pathup_db`, MySQL `9.6.0`, at 20:20:09 IST. The dump and schema/row inventory are encrypted with user-scoped Windows DPAPI outside Git tracking. |
| Restore rehearsal | `pathup_db_v2_restore_20261202145009` on the separate V2 MySQL instance reproduced 86 tables, 3,649 rows and all 40 migration records. `SHOW CREATE TABLE` output and order-independent per-table row fingerprints matched source before/after capture and after restore. The runtime and migration accounts have no restore grants. |
| Migration reconciliation | All 39 legacy-only columns were re-profiled from the verified restore and classified. Both historical migration names were confirmed on the restore. The file bodies are still missing from reviewed local history. Twelve career fields have substantive values and four contain only empty JSON. All raw rows are preserved in the backup and there is a field-by-field conversion plan. |
| Reproducible baseline | Applied all 38 migrations in the checked-in Django graph to the empty disposable baseline and then to `pathup_db_v2`. Django detected zero model drift or unapplied migrations in the disposable baseline. The database-backed smoke check returned HTTP 200 and found zero colleges, courses, careers, CMS articles or auth users in V2. Django generated its normal baseline metadata. |
| Local MySQL | `pathup_db_v2` is on a separate instance and data directory at `127.0.0.1:13306`. Verified InnoDB, `utf8mb4` and `STRICT_ALL_TABLES`. Migration and runtime credentials have exact schema-scoped and distinct privileges. A separate test principal has only the two test schemas. An attempted legacy profile selection was rejected before connection. |
| Local service isolation | Authenticated Memurai on `127.0.0.1:16379`, cache DB 8, broker DB 9, result DB 10, and `pathup_v2` key prefix. Verified a cache read/write round trip and Celery routes for `pathup_v2_default` and `pathup_v2_search_indexing`. Dedicated authenticated Meilisearch v1.58.0 on `127.0.0.1:17700` has an empty `pathup_v2_colleges` index. Media is in the Git-ignored V2 root and test media is separate. |
| Backend regression | All 42 Django tests passed in 60.449 seconds on the isolated MySQL regression schema and a fresh authenticated Memurai process. Corrected the ranking fixtures to use published colleges and patch the Redis call exercised by the endpoint. The search reindex test now uses the configured index namespace and checks that unrelated indexes survive cleanup. |
| Frontend regression | `npm.cmd run test` passed 27 tests in seven Vitest files. |
| Final legacy comparison | `verify-source` found exact parity with the backup for schema, row fingerprints and migration history. The legacy Django `DATABASES` assignment also matches its original Git version. No application cutover occurred. |

### Backup evidence

| Item | Value |
| --- | --- |
| Backup directory | `.pathup-v2-local/backup-20261202145009/` |
| SQL size | 865,089 bytes before encryption |
| SHA-256 of captured SQL | `ebec400d9fd07fe4fd0219191902a47e784c66603264b9cd2af486412486a09e` |
| SHA-256 of encrypted SQL | `4220773b109ecfd7ede020b110ef1d1e359f213f2080e2618679c534c1f8cb7d` |
| Captured objects | `legacy.sql.dpapi`, `legacy-inventory.json.dpapi`, `manifest.json` |

The first restore attempt encountered MySQL `1044` when the source account tried to create a rehearsal schema. The exercised restore used the independent instance instead. The earlier encrypted capture is also retained with its protected inventory. The verified backup is database-only. A future operational cutover also needs the media, endpoint and scheduled-job manifests. DPAPI recovery uses the original Windows user context. The restore contains private records on the ACL-restricted local instance and remains reserved for verification. Retention or deletion of these copies is a separate operator decision.

## Local reproduction

The backend uses the audited Windows Python 3.13, Django 6.0.2 and MySQL 9.6.0 toolchain. The pinned Python package list records the tested environment. Activate the V2 profile through the helper or use the environment template with a trusted provider. The helper defaults to a fixed local address and keeps passwords in a DPAPI vault and child process environments. The legacy settings module remains the default for the existing application. [Local helper](../../Path_Up/pathup_backend/v2_local.py) · [V2 settings](../../Path_Up/pathup_backend/pathup_backend/settings_v2.py) · [Python package pins](../../Path_Up/pathup_backend/requirements-v2-win-py313.txt) · [Environment template](../../Path_Up/pathup_backend/.env.v2.example)

From the workspace root, `init` provisions a new isolated MySQL instance and `start` restarts that instance after it has stopped. Run `start-redis` for the standalone Memurai service. For Meilisearch, place the verified Windows release at `.pathup-v2-local/meilisearch-verified-v1.58.0.exe` and run `start-meili`. The helper checks the official SHA-256 before running the executable. Test services run on separate namespaces. Production credentials, shared caches and shared index storage are outside these commands. [Official Windows release and checksum](https://github.com/meilisearch/meilisearch/releases/expanded_assets/v1.58.0)

```powershell
python -B Path_Up/pathup_backend/v2_local.py isolation
python -B Path_Up/pathup_backend/v2_local.py django test migrate --noinput
python -B Path_Up/pathup_backend/v2_local.py django test makemigrations --check --dry-run
python -B Path_Up/pathup_backend/v2_local.py django test migrate --check
python -B Path_Up/pathup_backend/v2_local.py django migration migrate --check
python -B Path_Up/pathup_backend/v2_local.py django runtime check
python -B Path_Up/pathup_backend/v2_local.py smoke
python -B Path_Up/pathup_backend/v2_local.py verify-source 20261202145009
```

Run these regression commands using the dedicated test environment. `--keepdb` preserves the approved disposable schema. Each run starts and stops its own authenticated Redis process on port `16380`. This avoids stale view caches and throttle state across repeated test runs. Django's low-cost test password hasher is enabled only for these schemas. Existing application routes are loaded only there. The Phase 1 runtime exposes a local health endpoint and keeps publication, background schedules and catalog serving gated.

```powershell
$env:PATHUP_V2_TEST_DATABASE = 'test_pathup_db_v2_regression'
python -B Path_Up/pathup_backend/v2_local.py django test test colleges cms campus --keepdb --noinput
```

Selected execution output follows. The detailed backend regression output is in `.pathup-v2-local/django-regression-isolated.log`.

```text
Django runtime: pathup_db_v2, InnoDB, utf8mb4, strict mode, 38 migrations, HTTP health 200.
Redis cache round trip succeeded. Celery publisher and search routes use their V2 queues.
Dedicated Meilisearch runtime index is reachable and empty.
Legacy schema, row fingerprints and migration history still match the verified backup.
Found 42 test(s).
Ran 42 tests in 60.449s
OK
Vitest: 7 test files passed, 27 tests passed.
```

## Security treatment and follow-up

| Finding | Treatment |
| --- | --- |
| Legacy credentials in `Path_Up/pathup_backend/pathup_backend/settings.py` and `settings.py.save` | Both files are tracked, and tracked compiled `settings` bytecode may also embed constants. Treat contents and Git history as potentially exposed. V2 uses a separate environment, vault, credentials, signing keys, and connection guards. Legacy runtime credentials and connection are preserved. |
| Rotation plan | Have the system owner identify credential scope and locations, deployed dependents, and history/artifacts to protect. Issue a replacement credential with minimal privilege, move the legacy runtime to an approved secret provider with rollback, validate dependents, revoke the old credential and review access. Remove tracked legacy backups/bytecode and literal values via an approved Git hygiene change. Coordinate signing, session and webhook rotation with owners. This requires separately approved legacy and production work. |
| Private backup and restore | Backup data, service files and the DPAPI secrets are Git-ignored. V2 MySQL and service data directories use restricted Windows ACLs. Backup contents and secret values were excluded from execution output. Schema grants exclude the restore from the V2 application principals. |
| Campus authorization | Source attendance overview, mark and export resolve batch identifiers without an explicit authorized tenant membership. The mark path checks submitted students belong to the batch, and schema FKs do not enforce a same-batch relation. Before real tenant use, require authenticated membership and explicit role permissions, tenant-first queryset filters, a same-batch database constraint, and negative cross-tenant tests for both endpoints and exports. Synthetic regression success is separate from the authorization gate. |

## Phase 2 checkpoint

Review the complete physical schema and the missing-migration disposition. Then approve the forward Core V2 identity and taxonomy package, with synthetic fixtures and no source data transfer. Preserve the comprehensive academic, outcomes and governance packages in their approved dependency order. Production secret remediation, private Campus transfer, traffic cutover, browser E2E against a staging release, and Intelligence activation remain separately gated. [Physical schema](PATHUP_DATABASE_V2_PHYSICAL_SCHEMA.md) · [Migration plan](PATHUP_DATABASE_V2_MIGRATION_PLAN.md) · [Test plan](PATHUP_DATABASE_V2_TEST_PLAN.md) · [Implementation roadmap](PATHUP_DATABASE_V2_IMPLEMENTATION_ROADMAP.md)
