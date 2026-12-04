# PathUp Core Database V2 Phase 2C Review

**3 December 2026 IST · Local review checkpoint**

Phase 2C adds governance to the isolated Core V2 catalog. The three migrations and scoped grants were applied only to `pathup_db_v2` after disposable acceptance. The database contains 44 migration records and 85 empty Core V2 tables. The canonical publication path uses the existing CMS proposal, reviewer, audit and delivery models. Phase 2B anchors and typed academic facts retain their primary keys. Public activation, scheduled processing and live Intelligence handoff remain disabled. [Migration and verification evidence](PATHUP_DATABASE_V2_PHASE_2C_TEST_RESULTS.md)

## Governance flow

```mermaid
erDiagram
    CV2_ORGANIZATION ||--o{ SOURCE_REGISTRY : publishes
    SOURCE_REGISTRY ||--o{ SOURCE_DOCUMENT : contains
    SOURCE_DOCUMENT ||--o{ SOURCE_LOCATOR : identifies
    CMS_DATA_PROPOSAL ||--o{ PROPOSAL_TARGET : stages
    CMS_DATA_PROPOSAL ||--o| CATALOG_PUBLICATION : authorizes
    CATALOG_PUBLICATION ||--o{ RECORD_VERSION : appends
    CATALOG_OBJECT ||--o{ RECORD_VERSION : identifies
    RECORD_VERSION ||--o{ VERSION_DEPENDENCY : pins
    RECORD_VERSION ||--o{ EFFECTIVE_SELECTION : selects
    RECORD_VERSION ||--o{ FIELD_ASSERTION : verifies
    FIELD_ASSERTION ||--o{ ASSERTION_EVIDENCE : cites
    SOURCE_LOCATOR ||--o{ ASSERTION_EVIDENCE : supports
    CATALOG_PUBLICATION ||--o{ PUBLIC_CHANGE : records
    PUBLISHED_RELEASE ||--o{ PUBLIC_COLLEGE_PROJECTION : contains
    PUBLISHED_RELEASE ||--o{ PUBLIC_OFFERING_PROJECTION : contains
    PUBLISHED_RELEASE ||--o{ PUBLIC_FEE_PROJECTION : contains
    CATALOG_PUBLICATION ||--o{ PUBLICATION_OUTBOX_LINK : queues
    CMS_DELIVERY_OUTBOX_EVENT ||--|| PUBLICATION_OUTBOX_LINK : connects
```

- `0004_governance` adds 27 tables. These cover the 21 requested entities and six V2-only CMS bridges for article campus and course links, educational snapshots, editorial tasks, corrections and outbox events. Nine composite foreign keys protect a version and its object as a pair. `0005_release_manifest` adds the resident manifest, expiry and invalidation fields. `0006_budget_covering_indexes` adds the stable tie-break to both fee amount indexes. The earlier three Core migrations are preserved. [Physical schema](PATHUP_DATABASE_V2_PHYSICAL_SCHEMA.md)
- A CMS proposal freezes UUID targets, expected version IDs, typed field changes and claims. A separate reviewer and publisher are required. A transaction locks the proposal, cursor and anchors, rechecks the approved digest and evidence, writes typed records and immutable history, prepares SQL projections, appends audit and outbox entries and commits together. A conflict records the expected and current version IDs. [CMS integration](PATHUP_DATABASE_V2_CMS_INTEGRATION_REPORT.md)
- Effective selections use half-open UTC intervals. A bounded backdated correction can split an interval and preserve both neighbors. The append-only before/after publication journal reconstructs the effective timeline at a prior committed position. Historical fact relationships use frozen version dependencies.
- A source requires an approved issuer and field scope. Document registration verifies SHA-256 over supplied artifact bytes and locators identify exact source locations. Publication rechecks scope, supporting and contradictory evidence, claimed-value digest, rights and freshness. A first-issuer charter can stage one retired regulator or awarding body in an empty disposable catalog. An independently reviewed publication must match that charter-backed identity before it becomes effective.
- SQL read models use release manifests and separately authorized activation. Exact fee partitions include year, audience, currency, basis, cohort and study year. Unverified required components suppress the entire schedule. Public reads, ordinary runtime, research, publisher and processor roles have separate tested MySQL grants on the disposable security schema. [Publication security](PATHUP_DATABASE_V2_PUBLICATION_SECURITY_REPORT.md)
- Research submissions verify a signed and size-bounded envelope, check registered artifact and locator digests, and create an existing CMS draft. Receipt uniqueness covers both producer idempotency keys and candidate revisions. [Intelligence handoff](PATHUP_INTELLIGENCE_HANDOFF_CONTRACT.md)

## Decisions recorded for review

The CMS bridges live under the opt-in Core V2 migration graph because Django also loads the existing CMS and colleges apps under legacy settings. Versioned Core links therefore have protected V2 sidecars. The original CMS and colleges table schemas retain their legacy IDs and URL contracts. Existing API routes and editorial article reviews keep their existing behavior.

The local implementation prepares a complete SQL generation during publication. This keeps mandatory projection writes atomic and makes public reads independent of mutable canonical facts. Publication cost grows with the selected catalog and its evidence. The stress query benchmark, isolated contention rehearsal, and governed microbenchmark measure different workloads. A full verified rebuild and dispatcher capacity rehearsal remain necessary before live traffic. [Performance](PATHUP_DATABASE_V2_PHASE_2C_PERFORMANCE_REPORT.md)

Merge impact is handled through explicit reviewed resolution of active dependents. Historical anchors and evidence remain frozen. Compensating proposals restore earlier approved values in new versions. The synthetic merge acceptance rejected an unresolved dependency and an exact tariff collision. Live legacy identity and redirect reconciliation stays in the verified cohort phase.

## Recovery

The Phase 2B recovery checkpoint is `.pathup-v2-local/phase-2c-before-20261203072518.zip.dpapi`, with SHA-256 `589150455f3a666a9907e29e9e47ec9afd50857f914576edd1eac330234475d1`. It is user-scoped and contains both repository patches and untracked work. The verified legacy backup ID is `20261202145009`.

The read-only serving database checkpoint is `.pathup-v2-local/phase-2c-v2-before-20261203080958.sql.dpapi`, with SHA-256 `947b65cd77c9f939d72a42150b9cbb5e8772075db586ed731838856d9f49d161`. Its encrypted inventory records the pre-apply DDL, migration history and table fingerprints.

If a publication fails, MySQL rolls the transaction back and the approved proposal can be retried with the same key. If a fact or merge is wrong after commit, use a reviewed compensating proposal. If a generation is unusable, disable activation or recover a previously activated generation that remains valid, with an operator reason. Recover a failed migration only from the approved V2 checkpoint and migration inventory with the instance isolated. MySQL DDL commits implicitly, so migration recovery is a separate operation from publication rollback.
