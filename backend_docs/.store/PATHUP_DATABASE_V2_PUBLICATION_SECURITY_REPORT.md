# PathUp Core Database V2 Publication Security

**3 December 2026 IST · Isolated MySQL acceptance and serving credentials**

The Phase 2C privilege script provisioned and tested six MySQL principals on `test_pathup_db_v2_phase2c_security`. It read and compared every table grant, exercised real SQL and Django ORM probes, and completed a synthetic workflow across the scoped accounts. After migration acceptance, the same table-scoped matrix replaced the serving runtime's historical schema-wide DML permissions on `pathup_db_v2`. The migration identity remains separate.

| Identity | Database rights or boundary |
| --- | --- |
| Migrations | Existing isolated DDL role, scoped to the serving V2 database. The separate test migration credential is confined to disposable schemas. |
| Ordinary runtime | CRUD over allowed non-governed tables, plus SELECT over SQL public projections, releases and the cursor. Governed mixed CMS and bridge tables are excluded from ordinary writes. |
| Public | SELECT on five public read and release tables only. |
| CMS proposal editing | Reads proposal, actor and evidence context, stages targets and updates CMS drafts and review status via the explicitly scoped application service. |
| Publication | Application check for a designated globally scoped CMS publisher, separate from the reviewer. One connection has typed writes, timeline updates, immutable inserts, CMS proposal state, audit, SQL generation and outbox writes. |
| Projection and outbox | Reads existing generations and events and writes consumer lease outcomes, attempt history and watermarks. |
| Research | Inserts proposals through a MySQL draft-only view and writes draft targets and receipts. The underlying CMS proposal table has no research INSERT or UPDATE grant. Canonical and selection writes fail at the physical privilege boundary. |

MySQL denied direct protected SQL and Django ORM writes for all six roles on disposable V2, and denied protected SQL writes under the serving identities. Runtime, public, editor, projector and research cannot change typed canonical facts, effective selections or record versions. The publisher can update typed facts and insert history but cannot update or delete established versions or field assertions. The MySQL checked view rejected a research insert carrying a forged approval. Database administrators, the migration identity, the trusted CMS review process and the credentialed publication process remain trusted. Direct SQL with the trusted CMS editor credential can bypass application review transitions because that credential can update the shared proposal table. Public SQL credentials can query generation storage directly, so public exposure uses the application release checks.

Authentication, explicit role and region scope, digest checks, separate human review and publication and evidence rechecks are independent application controls. No V2 publisher Admin registration, public write endpoint, import command, live handoff URL, or active processing schedule is configured.

The serving Django profile still accepts only the ordinary runtime and migration login. The publication, projector and research service entry points admit only disposable profiles. Serving role credentials remain in local Windows DPAPI storage and have no active application route or worker. The legacy schema, migration history and row fingerprints matched the accepted backup before and after the change.

[Grant verifier](../../Path_Up/pathup_backend/v2_governance_grants.py) · [Tests and serving status](PATHUP_DATABASE_V2_PHASE_2C_TEST_RESULTS.md)
