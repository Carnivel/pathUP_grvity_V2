# PathUp Core Database V2 Phase 3A Test Results

**3 December 2026 IST · Isolated local V2 stack**

| Gate | Observed evidence |
| --- | --- |
| Phase 2C preflight | Both repositories were on `feature/pathup-database-v2`. The 44-migration starting profile passed grant isolation and V2 HTTP 200, Redis and Meilisearch checks. Legacy fingerprints matched backup `20261202145009`. |
| Contract baseline | Two source-based Django tests recorded public and Campus URL contracts and the legacy college list, detail and comparison DTO fields before adding V2 handlers. |
| Backend regression | 105 Django tests passed with disposable MySQL, Redis and Meilisearch. |
| Schema and SQL boundaries | The additive Phase 3A migration applied on disposable schemas. Schema verification found 87 Core V2 tables, 317 indexes, 146 enforced checks and 246 foreign keys. Separate editor, reviewer, publisher and projector credentials ran the governed workflow. The restricted reader saw the activated generation. SQL rejected cross-batch attendance and direct reads or writes outside the intended scope. |
| Phase 3A backend coverage | Synthetic governed catalog tests cover exact numeric/slug aliases, fee filters on one offering, confirmed zero, insufficient predictor coverage, release pinning, withdrawal, gate rejection and institution-scoped Campus marking/export. |
| Deferred publication | Tests exercised ledger and outbox atomicity, preparation replay, superseded pending events, stale release activation and a concurrent commit invalidating an in-flight build. |
| Frontend unit regression | 27 Vitest tests across seven files passed. |
| Existing CMS browser regression | The three article editor scenarios passed with their original assertions. |
| Phase 3A browser regression | All five isolated Playwright scenarios passed with the restricted public reader. They covered homepage, Finder, detail, release-pinned and editorial course pages, stale release recovery, scoped Fee Atlas, insufficient predictor coverage, search, comparison, sitemap, anonymous access checks, and explicit scholarship and exam empty states. |
| Serving and legacy isolation | Legacy schema, row fingerprints and migration history matched backup `20261202145009` after the rehearsals. Serving V2 returned HTTP 200 on migration 44 and had an empty dedicated search index. The migration dry run reported only `core_v2.0007_application_compatibility`, with no model drift. |

The first new catalog integration run failed because Django's test settings override cleared `SETTINGS_MODULE`. Explicitly retaining the disposable settings identity let the fixture security check run unchanged. The next assertion expected the smallest fee from the default closest-to-budget sort. Requesting fee ascending corrected the test fixture. The first standalone Next.js attempt collided with an existing build lock. Subsequent tests used the dedicated frontend mirror without stopping the user's other instance. An initial Fee Atlas selector used “Annual” where the button label is “Per Year”. The first release-pinned browser run caught a missing state slug. The verified rerun used the existing slug normalization for state summaries.

Raw local outputs are in `.pathup-v2-local/phase-3a-backend-verified.log`, `phase-3a-security-complete.log`, `phase-3a-vitest.log`, `phase-3a-legacy-playwright.log`, `phase-3a-playwright.log` and the benchmark logs. CMS educational Studio browser workflows, authenticated Campus browser workflows, and endpoint-by-endpoint legacy parity remain open. The security rehearsal used the real Django workflow with separate SQL identities and a projector callback that checked the manifest. Real Meilisearch and Redis delivery was exercised separately in the benchmark and application stack.

The final browser run captured the [verified Fee Atlas](../../.pathup-v2-local/phase-3a-playwright-output/catalog-v2-Isolated-govern-2a074-ictor-coverage-stay-factual/verified-fee-atlas.png) and [predictor with insufficient verified coverage](../../.pathup-v2-local/phase-3a-playwright-output/catalog-v2-Isolated-govern-2a074-ictor-coverage-stay-factual/predictor-insufficient-coverage.png).

## Final acceptance extension

The final acceptance run added resolver, guarded route, anonymous Studio, university, rights-cleared media, corrections and published SEO tests. All 110 Django tests passed. Vitest passed all 27 tests. All seven V2 Playwright scenarios and all three existing article scenarios passed in their respective profiles. The legacy profile skipped seven preview-only cases, which were exercised in the V2 run. The Campus scenario used its own restricted database process. The Studio scenario exercised independently authorized proposal creation, evidence checks, approval, publication, activation, version inspection, stale conflict reconciliation, compensation, and restoration on the public course page. The source registry and document services ran during setup.

The first Campus browser rehearsal returned HTTP 500 because exclusive reference locks required privileges the Campus principal lacked. Shared locking retained read-only access to roster and membership tables. A later combined browser run found that JWT validation attempted an activity timestamp update after 60 seconds. The Campus authenticator now validates the durable session with read-only privileges. The full fixture explicitly ages the Campus session activity timestamp while retaining a valid token. Final local evidence includes `phase-3a-final-backend-verified.log`, `phase-3a-final-security.log`, `phase-3a-acceptance-playwright.log` and `phase-2c-playwright.log` in `.pathup-v2-local/`. The final acceptance report records remaining browser and serving gates.

[Final acceptance](phase-3a/PATHUP_DATABASE_V2_PHASE_3A_FINAL_ACCEPTANCE_REPORT.md) · [API parity](phase-3a/PATHUP_DATABASE_V2_API_PARITY_MATRIX.md) · [Capacity](phase-3a/PATHUP_DATABASE_V2_PUBLICATION_CAPACITY_REPORT.md)
