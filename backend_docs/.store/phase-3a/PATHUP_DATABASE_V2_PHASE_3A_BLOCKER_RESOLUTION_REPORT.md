# PathUp Core Database V2 Phase 3A Blocker Resolution

**4 December 2026 IST · Disposable acceptance and promotion review**

The serving schema remains on Phase 2C, with `core_v2.0007_application_compatibility` pending. The work in this report used disposable schemas and synthetic evidence, institutions, accounts, articles and catalog records. Phase 3B and production deployment remain gated.

## Application and role boundaries

- The two original Studio reference URLs now use the currently eligible Core V2 release in the preview. Staff search by verified name or slug. Each result carries a server-signed binding to its type, catalog object, record version, release and public card facts. The structured article editor preserves the binding across save and reload. Published article enrichment uses the bound historical facts and obtains the current link from the active projection. An unresolvable or withdrawn identity renders unavailable. The public serializer removes the signed binding and private draft label. Legacy numeric references retain their existing format. Secondary legacy numeric pickers omit unmapped V2 selections until they can save version bindings.
- The browser sends educational mutations through an allowlisted dispatch that selects a fixed loopback process by operation. Editor, reviewer, publisher, preparation and delivery processes each enforce the same mapping in Django and run with separate MySQL principals. The split runtime handles CMS account and ordinary article operations. Its public catalog reads use the active-only SQL reader alias. Campus stays on its own restricted process.
- Preparation reads the canonical versions and evidence it needs, appends projections and links its sealed release under a cursor fence. The publisher commits canonical history and its outbox atomically on one connection. The projector delivers events in order with the existing leases and watermarks. The split publisher checks delivery before explicitly activating a sealed release. The research producer remains draft-only under the existing role policy.
- A Studio reviewer issues a short-lived signed approval for an exact source authority and its rights and trust scope. An independent publisher registers that source. Existing approved document and precise locator services remain in use. The workflow preserves the separate actor check and rejects tampered approvals.

The earlier all-purpose application schema principal is still used for fixture setup. The role services are disposable-only. MySQL connections verify the authenticated identity as well as the exact schema and port. Studio verification also checks the actual process role on successful browser operations. The public reader has a separate SQL identity within the ordinary HTTP process. The runtime has article and account access needed for the retained application handlers. It has no raw catalog version reads and can enqueue editorial outbox event types only, as enforced by a disposable MySQL trigger. Preparation legitimately reads unpublished canonical evidence needed to build the next release and cannot update the activation cursor or the delivery status.

Signed article bindings use the application's signing key. Rotation must preserve the ability to verify existing bindings through an approved key transition. The article renderer treats a binding it cannot verify as unavailable. A reviewed key transition and scope checks for the remaining legacy editorial handlers are still required before deployment.

| Change | Implementation |
| --- | --- |
| Verified article cards | The picker, block validation and public serializer carry the server-issued reference. The editor invokes the selected node's callback directly and excludes empty insertion placeholders from the saved article. Preview guide responses bypass the editorial detail cache so an invalidated catalog release cannot leave a cached card visible. [Reference adapter](../../../Path_Up/pathup_backend/core_v2/article_references.py) · [Editor](../../../next_frontend/src/app/studio/components/editor/ArticleEditorV2.jsx) |
| Process isolation | The proxy dispatches fixed operations to local services. MySQL grants protect the tables, the checked proposal views protect editable fields, and the preparer has narrow release/outbox update columns. [Studio proxy](../../../next_frontend/src/lib/studioServer.js) · [SQL guards](../../../Path_Up/pathup_backend/v2_phase3a_guards.py) |
| Evidence and release work | Independent source approval is signed for an exact metadata payload. Deferred preparation and ordered delivery retain the existing canonical transaction and release guards. [Source operations](../../../Path_Up/pathup_backend/core_v2/studio_sources.py) · [Shadow preparation](../../../Path_Up/pathup_backend/core_v2/shadow_publication.py) |
| Profile and capacity | Added exact authority and assertion loading, restricted citation queries, the bounded read cache and an instrumented ordered burst runner. [Release preparation](../../../Path_Up/pathup_backend/core_v2/releases.py) · [Profiler](../../../Path_Up/pathup_backend/core_v2/phase3a_profile.py) · [Benchmark](../../../Path_Up/pathup_backend/core_v2/phase3a_capacity.py) |

## Profiling and targeted changes

The benchmark reused 400 campuses, 5,000 offerings and 5,000 fee schedules, with multiple academic years, audiences and approximately 160,000 field assertions. The profiler sampled the MySQL process and server status every second, collected schema-scoped statement digest deltas, captured the Django process working set, and captured JSON EXPLAIN for the release directory and fee scope queries. It did not modify MySQL settings. The in-process Django client exercised complete view and serializer paths. Measurements are sensitive to machine load and the number of retained disposable release generations.

| Measure | Before, three rounds | Compact evidence, five rounds |
| --- | ---: | ---: |
| Evidence verification per build | 46.98–57.57 s | About 9–10 s |
| Projection stage per build | 13.67–15.94 s | About 6–8 s |
| Single-target commit p95 | 616 ms | 440 ms |
| Five-target commit p95 | 2,258 ms | 3,157 ms |
| Oldest covered commit through activation p95 | 143.21 s | 45.60 s |
| MySQL CPU seconds, whole measured run | 94.61 | 54.78 |
| MySQL process I/O read / written bytes | 406 MB / 630 MB | 516 MB / 1,118 MB |
| Peak Django process RSS | 541 MB | 348 MB |
| InnoDB row-lock waits/time added | 0 / 0 ms | 0 / 0 ms |
| Buffer pool reads / requests | 10,753 / 14.94M | 14,824 / 19.25M |
| Buffer pool free-page waits | 0 | 0 |
| Peak connected / running threads sampled | 4 / 3 | 4 / 4 |

The baseline's two largest evidence-edge digests totaled **66.82 s** of SQL time and about **594,000 examined rows** across four builds, including one stale build. Field assertions added about 938,000 examined rows. The baseline joined the locator, document and source for every supporting edge, transferring repeated JSON and metadata and constructing repeated Django model objects. The change fetches compact edges and unique documents by chunk, checks the exact assertion digest once, and reads only eligible citation fields. The same authority, rights, expiry and support rules apply. The bulk offering and fee inserts became the largest SQL digest groups after the change. The runs differ in build count, so aggregate I/O totals cannot establish per-build savings on their own.

Directory EXPLAIN found a release-index lookup followed by a JSON-name sort. Fee scopes used a covering release index followed by temporary deduplication. A release-scoped cache now covers the default directory first page and fee scope facets. Every response still checks the active eligible release before use. Cache misses and failures retain SQL resolution. The largest observed latency spikes have no proven single cause. Row locks, free-page stalls and connection exhaustion did not explain the recorded measurements. The read and write CPU and I/O workload remains shared with the active catalog reader on this instance.

Projection writes retain 500-row batches. That batching was measured through statement digest counts and cumulative time. Smaller batch sizes and an isolated serving database resource pool have not been qualified. No incremental generation design was introduced. The bounded burst rehearsal uses the current coalescing rule and chooses the latest durable head for release preparation.

Percentiles use the nearest-rank method, index `ceil(0.95 × n)` in ascending order. For the early three- and five-round commit and activation samples, p95 is the maximum observation. The compact-evidence run recorded 14 public observations per endpoint, with p95 **6,672 ms** for Finder, **469 ms** for fee scopes, and **576 ms** for search. It preceded the release-scoped read cache. This is why preparation speed alone is insufficient as a public latency acceptance result.

## Ordered delivery and final capacity run

The final run offered five bursts of eight governed writes. It alternated one- and five-target commits during preparation, with a 250 ms delay after each of the seven follow-on commits. The next burst waited for the current release to activate. The benchmark initialized the synthetic position-one outbox link and drained older disposable events through the real consumer before timing. Each timed burst rejected its stale build, prepared the current head, durably processed predecessor events, checked the Redis manifest and Meilisearch document counts, and activated the sealed release. The run retained **40 ordered publication events and 120 immutable versions**, and the activated names matched the latest approved campus names. Superseded positions retained their committed history and recorded the newer delivery position. There were zero observed release-conflict responses from the sampled readers.

| Provisional objective | Median | p95 | Samples | Result |
| --- | ---: | ---: | ---: | --- |
| Single-target commits below 2 s | 226 ms | 589 ms | 20 | Pass under this workload |
| Five-target commits below 3 s | 1,227 ms | 2,789 ms | 20 | Pass under this workload |
| Finder below 150 ms | 53 ms | 639 ms | 54 | Miss |
| Fee scopes below 150 ms | 9 ms | 238 ms | 54 | Miss |
| Search below 150 ms | 30 ms | 170 ms | 54 | Miss |
| Oldest covered commit through activation below 180 s | 40.07 s | 59.22 s | 5 | Pass under this workload |

Each synthetic client requested one endpoint every four seconds. These results follow the directory and fee-scope cache change and use a different writer cadence from the earlier capacity profile. Treat the changes as observations under the stated workloads. The test proves convergence for finite overlapping bursts. It does not establish starvation resistance under indefinite submissions or process interruption at production scale. Existing disposable regression tests exercise ordered retry, expired or invalidated releases, dispatch interruption and rollback.

The remaining production cost is public tail latency during shared MySQL work. Finder users may wait longer for requests during preparation, and bursts amplify slow search and fee-scope responses even though median reads are faster. The remaining bottleneck is consistent with shared CPU and I/O plus per-request active-release checks and cold scans. The captured data does not isolate the cause of individual spikes. First, profile the miss paths and tune planner work and batch size on a fixed workload, a moderate engineering task. Dedicated MySQL capacity for serving or projection is a higher-cost operational option if contention remains. Neither option requires approval to relax evidence or publication safety. The 400-campus public tail misses alone do not block a private ten-college pilot with controlled access and bounded publishing. That pilot still needs its explicit migration and security approval.

## Verification evidence

The full disposable backend regression passed 112 tests and the frontend unit suite passed 28. The split browser profile passed the seven existing catalog and workflow scenarios. Subsequent focused runs passed the retained Finder filters, signed source registration, role-specific publication and the new article scenario. The latter selected both cards in the editor, reloaded the saved draft, submitted and approved it with separate actors, published it through the restricted ordinary runtime and rendered both cards on the public guide. The disposable role and trigger checks passed, including a real denied ordinary-runtime attempt to insert a governed outbox event. The 11-test final backend rerun passed, including the pagination link normalization.

| Surface | Exercised behavior |
| --- | --- |
| Finder, Fee Atlas and course navigation | Same-offering filters, confirmed zero fees, explicit fee scope, deterministic continuation with the same filters and release, stale-link recovery, and editorial-only route behavior. |
| University, media and student reviews | Populated API tests verify university navigation, approved media filtering and moderated review publication. The tests also confirm suppression of ordinary unpublished review content and unlicensed media. |
| Careers and scholarships | Populated governed backend tests verify a reviewed career relationship and a scholarship window with its exact INR value in the current release. Browser coverage checks unavailable and empty behavior. |
| Studio authority and educational release | Role-verified browser requests cover independent source registration, invalid signed approvals, evidence checks, governed publication, delivery before activation, conflicting changes, immutable history and compensating recovery. |
| Campus and unchanged article handlers | Browser and SQL evidence covers tenant isolation, CSRF, read-only viewer privileges, attendance, CSV export and restricted credentials. The standard backend regression exercises preserved article/authentication handlers without requiring their reimplementation. |
| Legacy and serving preflight | Legacy schema, row and migration fingerprints matched backup `20261202145009`. Serving V2 health returned HTTP 200 on 44 migrations. Redis and Celery routing remained isolated and the dedicated Meilisearch index remained empty. The dry run lists only `0007_application_compatibility`, with no model drift. |

Raw evidence lives under `.pathup-v2-local/` in `phase-3a-blocker-profile-before.log`, `phase-3a-blocker-profile-after.log`, `phase-3a-blocker-bursts.log`, `phase-3a-blocker-role-final.log`, and the blocker backend and browser logs. The test-only profiler uses the locally installed `psutil` package. The timed workload and core correctness paths remain independent of that profiler.

## Promotion review

| Readiness decision | Gate |
| --- | --- |
| Private operator-controlled ten-college pilot | The design supports a private review deployment after approval of the migration and its exact installed grants. Keep verified source onboarding, independent review, delivery before activation, a bounded publication window, and a tested rollback release as mandatory gates. The large synthetic public-tail targets are provisional for a ten-college private pilot. Actual Phase 3B acquisition remains gated at this checkpoint. |
| Public production deployment | Hold. Qualify public read tail latency and repeated concurrent publication reliability, review serving secret and process configuration, and verify the migration/privilege install on the exact isolated target before requesting promotion. |

Serving migration `0007` requires explicit approval of the relevant migration and security gates. The legacy database remains the protected source of record.

[Course ID crosswalk](PATHUP_DATABASE_V2_COURSE_ID_CROSSWALK.md) · [Phase 3B private pilot plan](../phase-3b/PATHUP_DATABASE_V2_PHASE_3B_PILOT_PLAN.md)
