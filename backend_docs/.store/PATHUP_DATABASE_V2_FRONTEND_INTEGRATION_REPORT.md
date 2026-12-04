# PathUp Core Database V2 Frontend Integration

**3 December 2026 IST · Phase 3A**

The compatibility client uses the current brand, components and navigation. V2 routing and data are enabled only with `NEXT_PUBLIC_PATHUP_CORE_V2=1` against the dedicated disposable backend. The application normally renders through its existing API and routing profile.

| Surface | Implemented change |
| --- | --- |
| Homepage and College Finder | Existing catalog request paths use the V2 response envelopes in preview. The Finder adds approved fee scopes and pins a release across Load More. Stale pagination prompts the user to refresh. |
| College detail | The current detail tabs display verified offerings, financial components, admissions, cutoffs, placement cohorts, scholarships and approved citation locations. Missing facts stay unavailable. |
| Compare | Existing basket IDs, slugs and URLs are retained. Phase 3A comparison uses current verified records and explicit fee scopes. Withdrawn or unavailable results do not fall back to cached basket facts. |
| Course explorer, course and state pages | Verified course results coexist with clearly identified editorial guides. Reviewed slug and numeric aliases resolve through the catalog. State lists and college pagination carry the same active release. Editorial-only pages omit college results, and stale links offer a link to the current release. |
| Fee Atlas and predictor | Removed client-side sample prices and cutoff fallbacks. Added a complete approved fee-scope selector and explicit insufficient-data or unavailable states. Full-program fees are shown without client annualization. |
| Global search | College and verified course hits use the active release. Static course guidance is labeled editorial. |
| Studio and Campus | Educational proposal controls live in the existing Studio. The preview Campus proxy forwards membership credentials and requires a CSRF token for attendance writes. Export follows the guarded API. |

Remaining work includes coverage for approved media, moderated reviews, complete career guidance associations and retained filters across every navigation path. Phase 3A did not use real source facts or transfer editorial or student records. The browser tests use approved synthetic releases in an isolated frontend mirror.

[API compatibility](PATHUP_DATABASE_V2_API_COMPATIBILITY_REPORT.md) · [Test evidence](PATHUP_DATABASE_V2_PHASE_3A_TEST_RESULTS.md)
