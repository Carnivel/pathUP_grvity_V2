# PathUp Core Database V2 Phase 3A Final Acceptance

**3 December 2026 IST · Review checkpoint · Serving approval withheld**

The isolated Phase 3A implementation advanced through authenticated Campus attendance, governed Studio publication and compensation, executable API inventory, and repeated capacity measurement. Mandatory acceptance remains open. Serving `pathup_db_v2` is on the 44-migration Phase 2C state. The only pending migration is `core_v2.0007_application_compatibility`. Phase 3B and Phase 4 remain gated.

The disposable regression passed 110 Django tests, 27 Vitest tests, and ten Playwright scenarios across the V2 and legacy profiles. The privileges and trigger rehearsal passed. The capacity rehearsal failed two provisional latency gates.

## Acceptance decisions

| Criterion | Decision | Evidence and remaining work |
| --- | --- | --- |
| Recoverable development checkpoint | Pass | DPAPI-protected workspace snapshot `phase-3a-acceptance-before-20261203191108.zip.dpapi`, SHA-256 `1f2a8aaf42fc3c9619e359cff7afe7e0b4bc7e9e76d1567f7210b0950baa8322`. The decrypted archive passed its integrity check and held 216 entries. |
| Executable API matrix | Pass for dispatch. Incomplete for full behavior. | All 140 legacy registrations have an executable disposition. Django verifies route identity and representative guarded handlers. The suite also probes anonymous access for Studio routes. Populated response parity, filter/sort/pagination combinations, and complete frontend consumer coverage are still open. The two legacy article entity picker routes still require a version-bound V2 integration. |
| Frontend integration | Partial | Verified course-to-career navigation and university profiles augment the existing catalog. The preview keeps numeric editorial career routes without inferring a catalog mapping. Studio can link corrections to typed proposals, inspect previous versions and activate a sealed release under the publisher gate. Article entity reference pickers still require a safe version-bound integration. Full populated browser coverage of university, careers, media, moderated reviews, scholarships and preserved filters remains incomplete. |
| CMS educational workflow browser checks | Pass for proposal through recovery. Source registration browser coverage incomplete. | Separate human accounts exercised creation, exact evidence inspection, self-approval and premature publication denial, missing or restricted evidence, a public course update, conflict reconciliation, historic reads, compensation and restoration. Source and document registration used the real guarded services during fixture setup. Browser controls for registration and the complete deferred process remain open. |
| Campus tenant browser checks | Pass in disposable scope | Membership, viewer denial, faculty marking, manager export, outsider and cross-tenant denial, invalid IDs, same-batch rules and CSRF passed. Direct SQL probes verified attendance triggers and the Campus principal's denial of membership and roster changes. |
| Serving role separation | Incomplete | Public reads and Campus use separate SQL principals in the disposable preview. Distinct editor, reviewer, publisher and projector credentials passed scoped Django workflows. The browser Studio request process still uses the disposable test principal, and serving privilege installation remains pending. |
| Deferred publication capacity | Fail | Five-target commit p95 reached 3.172 s against the provisional 3 s cap. Public p95 ranged from 345 to 783 ms across three endpoints, above the 150 ms target. Publication-to-activation p95 reached 153.61 s against a 180 s target. One stale preparation rolled back and the latest release converged. Sustained writer fairness and ordered delivery at full scale remain unqualified. |
| Pilot readiness | Prepared. Operational acceptance incomplete. | All 78 editorial course IDs are accounted for. Four existing college paths have a hold disposition for V2 pending verified identities. The ten-campus pilot, transfer sign-off, verification and recovery procedures are documented. Real transfer, research, and release remain gated. |
| Isolated migration and legacy protection | Pass for preflight. Apply gated. | Runtime health reported HTTP 200, 44 migrations, isolated Redis and Celery route settings, and an empty dedicated Meilisearch index. The migration plan lists only `0007`, and model state matches the migrations. Legacy schema, row fingerprints and migration history match backup `20261202145009`. |

## Promotion decision

The serving migration and grant installation remain gated. The next acceptance review needs full executable endpoint behavior for remaining legacy consumers, browser-facing Studio database process separation, and a repeatable performance pass for five-target commits and public read latency during active generation preparation. Keep live serving, scheduled processing, acquisition and Intelligence handoff disabled.

[API parity matrix](PATHUP_DATABASE_V2_API_PARITY_MATRIX.md) · [Serving role configuration](PATHUP_DATABASE_V2_SERVING_ROLE_CONFIGURATION.md) · [Publication capacity](PATHUP_DATABASE_V2_PUBLICATION_CAPACITY_REPORT.md) · [Test results](../PATHUP_DATABASE_V2_PHASE_3A_TEST_RESULTS.md) · [Pilot plan](../PATHUP_DATABASE_V2_PHASE_3B_PILOT_PLAN.md)
