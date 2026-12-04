# PathUp Core Database V2 Phase 3A Review

**3 December 2026 IST · Implementation checkpoint**

Phase 3A adds an isolated application profile with release-scoped compatibility reads, a private Studio workspace, and authenticated Campus attendance. The legacy app and serving V2 activation gates are preserved. The work uses synthetic fixtures in disposable schemas. No educational facts, Campus records, accounts, or CMS content were transferred into the serving database. Migration `0007_application_compatibility` remains pending on serving V2.

The pre-change checkpoint is `.pathup-v2-local/phase-3a-before-20261203082913.zip.dpapi`, SHA-256 `5fc97b9ee0270282086a06aad3543d8329f9dd282d654f4f927b2500bb70fcba`. It captures both repository revisions, working changes and untracked files. The prior Phase 2C serving database checkpoint and original legacy backup remain available.

## Implementation

The compatibility adapter hydrates verified college, offering and fee projections from the active release. A new reference projection stores bounded course, approved route, exam, institution, scholarship and scope DTOs. A private membership table binds Campus users to institutions and role-specific operations. The activation cursor, immutable version history, evidence requirements, archive and research boundaries retain their Phase 2C architecture.

The frontend includes scoped Finder and Fee Atlas requests, verified course routes and regional pages, release-aware paging, an insufficient-data predictor and existing Studio shell controls for educational proposals. The separate Campus preview uses existing credentials and tenant checks. The reviewed course crosswalk covers all 78 existing public IDs without creating real canonical mappings.

## Review boundaries

Disposable MySQL verified the Django draft, review, publication, projection and activation flow with separate SQL identities. The public preview uses the restricted SQL reader for active-generation views. The general Studio preview still runs under the disposable application principal. Deploying process separation and choosing the serving grant changes remain review items. The source route inventory covers all 140 registered legacy routes. Endpoint-by-endpoint comparisons of filters, sorting, validation and error responses are still incomplete.

The optional shadow path commits canonical history and its outbox event together, then prepares the full generation separately. At 5,000 offerings, the measured one- and five-target CMS commits took 690 ms and 984 ms. A full shadow build took 84.69 seconds, followed by a measured 71 ms commit fence and 214 ms activation. This separates canonical commit latency from release freshness. The isolated flag is off by default.

## Recommendation for Phase 3B

Keep the pilot prepared and gated. Review the acceptable publication-to-activation delay, qualify the deferred path under repeated concurrent publishing, and complete endpoint and browser parity plus serving role design before authorizing Phase 3B. Migration `0007` remains pending on the serving V2 schema while these acceptance items are open. The legacy schema, row fingerprints and migration history matched the approved backup after the disposable runs.

[API inventory](PATHUP_DATABASE_V2_API_COMPATIBILITY_REPORT.md) · [Frontend integration](PATHUP_DATABASE_V2_FRONTEND_INTEGRATION_REPORT.md) · [Test results](PATHUP_DATABASE_V2_PHASE_3A_TEST_RESULTS.md) · [Performance](PATHUP_DATABASE_V2_PHASE_3A_PERFORMANCE_REPORT.md) · [Security](PATHUP_DATABASE_V2_SECURITY_HARDENING_REPORT.md) · [Course ID crosswalk](PATHUP_DATABASE_V2_COURSE_ID_CROSSWALK.md) · [Phase 3B pilot plan](PATHUP_DATABASE_V2_PHASE_3B_PILOT_PLAN.md)
