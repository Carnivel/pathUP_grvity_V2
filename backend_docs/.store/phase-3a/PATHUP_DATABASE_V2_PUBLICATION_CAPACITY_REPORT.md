# PathUp Core Database V2 Publication Capacity

**3 December 2026 IST · Disposable MySQL, Redis and Meilisearch**

The acceptance runner reused the historical fixture with 400 campuses, 5,000 offerings, 5,000 fee schedules, four academic years, multiple audiences, and 159,753 field assertions at initial load. Each round committed independently reviewed one-target and five-target proposals against disjoint campus identities. Round 1 started a shadow build before the second write, then verified that the build rolled back and prepared the latest head. Each subsequent round coalesced its two commits before starting preparation. The runner verified that replay returned the same prepared release and that the real search and cache targets matched the sealed SQL release before activation.

| Round | One target | Five targets | Successful preparation | Search and cache | Oldest included commit through activation |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 447 ms | 3,264 ms | 74.59 s | 5.36 s | 143.49 s |
| 2 | 226 ms | 778 ms | 67.75 s | 4.03 s | 73.06 s |
| 3 | 179 ms | 697 ms | 68.68 s | 4.72 s | 74.54 s |
| 4 | 191 ms | 735 ms | 71.82 s | 4.26 s | 77.29 s |

The first run ended after the public reader hit the inherited anonymous API limit of 100 requests per day. The second run recorded the four successful activations above before its reader also hit that limit. The completed third run used the in-process Django HTTP client with three fixed synthetic client IPs, one per endpoint, at one request per endpoint every ten seconds. The application throttle stayed enabled. It recorded three publication pairs, 29 successful requests per endpoint, six durable publication links, and zero stale-release conflict responses. One preparation rolled back after a newer commit, then the latest release sealed and activated. Raw evidence is in `.pathup-v2-local/phase-3a-capacity-acceptance.log`, `phase-3a-capacity-bounded.log` and `phase-3a-capacity-final.log`.

| Gate | Decision | Evidence |
| --- | --- | --- |
| Single-target commit p95 below 2 seconds | Pass for bounded workload | Completed-run median 212.36 ms and p95 535.31 ms across three writes. |
| Five-target commit p95 below 3 seconds | Fail | Completed-run median 746.48 ms and p95 3,171.84 ms. An earlier overlap measured 3,264 ms. Both misses occurred during a shadow build. |
| Public API p95 below 150 ms | Fail | Finder median/p95 218.00 / 782.72 ms, fee scopes 81.23 / 345.21 ms, search 219.63 / 619.19 ms. Each endpoint had 29 observations under local shadow preparation and delivery. |
| Publication through activation p95 below 180 seconds | Pass for bounded workload | Completed-run median 83.10 s and p95 153.61 s from the oldest included commit. The process waited for activation before beginning the next pair. |
| No starvation under sustained writes | Incomplete | One interrupted build rolled back and recovered. The bounded schedule guaranteed a quiet interval between pairs and cannot establish sustained writer fairness. |
| No lost commits or exposures across failures | Incomplete at full scale | Each reported round had durable pending outbox links, matching SQL and search counts, an exact cache manifest, and the expected active release. The synthetic benchmark bootstrap lacks the first governed outbox event. Its delivery verified Meilisearch and Redis through the real generation adapter. Ordered consumer watermarks, dead-letter replay, withdrawal and interruption use the separate disposable transaction and regression tests. |

Nearest-rank p95 of three publication observations is the maximum sample. Both the concurrent five-target writes and the public reads missed their provisional targets. The slower results coincided with full preparation on the same local MySQL instance, but the run did not isolate CPU, I/O, lock waits, or query plan effects. Profile those costs by measured operation, then compare a bounded coalescing window with smaller incremental projection work using the same workload. Sustained-writer qualification remains open.

[Benchmark implementation](../../../Path_Up/pathup_backend/core_v2/phase3a_capacity.py) · [Prior Phase 3A performance](../PATHUP_DATABASE_V2_PHASE_3A_PERFORMANCE_REPORT.md)
