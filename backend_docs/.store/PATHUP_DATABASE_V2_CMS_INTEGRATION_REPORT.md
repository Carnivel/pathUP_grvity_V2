# PathUp Core Database V2 CMS Integration

**3 December 2026 IST · Implementation review**

The existing `cms.DataProposal` remains the decision record. `core_v2` is an internal target discriminator. Existing service entry points dispatch typed drafts, submissions, decisions, conflict revisions and agreed publication to the opt-in Core V2 adapter. The old CMS app remains usable with the original settings and migration graph.

| Workflow | Phase 2C behavior |
| --- | --- |
| Staging | A retained UUID identifies a new target. For an existing identity the expected immutable version must belong to the target. Models define the allowed field names and generated columns are excluded. Structured differences report prior and proposed values. |
| Submission and review | Submission freezes a canonical digest. A separately scoped reviewer records approval, rejection or changes requested with a note. Evidence is checked for approval and again in the publication transaction. |
| Conflict resolution | Publication checks every base under lock. A stale proposal becomes conflicted and returns expected and actual IDs. Reconciliation creates a new revision that requires its own approval. |
| Publication | The same MySQL connection writes version history, canonical data, intervals, audit, SQL projections, and an outbox event. Replaying the exact proposal, key and digest returns the committed result. |
| Compensation | CMS stages restoration or withdrawal against a cited publication. A merge compensation must account for every affected identity. Every compensating publication has its own version, audit record and position. |
| Historical articles | Frozen article content and the original block reference are retained. The historical reader follows the V2 sidecar to the exact approved version when present. An unresolved legacy reference remains traceable and explicitly unverified. `CoreVersionSnapshot` compatibility rows link CMS history to the frozen Core record version. |
| Corrections and careers | A linked correction resolves atomically with its publication. A course-to-career link needs explicit evidence and independent approval. The existing career IDs and legacy relations remain available to their current callers. |

`ArticleCampusLink`, `ArticleCourseLink`, `EducationalSnapshotVersion`, `EditorialTaskCampus`, `ProposalTarget`, `ProposalCorrection` and `PublicationOutboxLink` extend the CMS contract through opt-in protected V2 tables. `CareerCourse` links career guidance to a versioned catalog course and publication. Existing article publication and rollback stay separate from educational data publication. Phase 2C did not copy site, article, career, correction, user or application records.

The delivery adapter uses existing CMS claims, leases, bounded retry policies and attempt/dead-letter records. It consumes committed positions in order and uses generation-scoped search and cache keys. Generation revalidation is constrained to the isolated Next.js route in tests. The ordinary CMS sweeper excludes these events. The external worker and scheduled activation stay disabled at the review checkpoint.

Remaining integration work and acceptance evidence are in the [test report](PATHUP_DATABASE_V2_PHASE_2C_TEST_RESULTS.md). [CMS service entry points](../../Path_Up/pathup_backend/cms/proposal_services.py) · [Historical rendering](../../Path_Up/pathup_backend/core_v2/cms_history.py)
