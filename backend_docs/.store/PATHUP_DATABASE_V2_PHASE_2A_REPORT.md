# PathUp Core Database V2 Phase 2A Implementation Report

**3 December 2026 IST · Local Phase 2A review**

Phase 2A passed its acceptance checks. `core_v2.0001_identity` was the only pending migration in the target plan and applied successfully to the isolated local `pathup_db_v2`. A runtime inspection verified all 21 new tables are empty and match their MySQL metadata specification. The schema now has 39 applied Django migrations, the runtime health endpoint returned HTTP 200, and Redis and Meilisearch isolation checks passed. `pathup_db` still matches the accepted Phase 1 backup for schema, row fingerprints and migration history.

## Implementation

`core_v2.0001_identity` contains the 21 identity and taxonomy models below. App registration is opt-in through `pathup_backend.settings_v2`. The legacy settings, URLs and apps keep their existing runtime. V2 has no public catalog routes, Admin registration, production seed data, or publication mechanism. No legacy educational, CMS, account or Campus data was transferred. Browser verification uses synthetic CMS fixtures in the disposable regression schema when available.

| Group | Django models and physical tables |
| --- | --- |
| Stable identity | `CatalogObject` → `cv2_catalog_object`, `Organization` → `cv2_organization`, `OrganizationRole` → `cv2_organization_role`, `Geography` → `cv2_geography`, `Campus` → `cv2_campus` |
| Authoritative identifiers | `IdentifierScheme` → `cv2_identifier_scheme`, `IdentifierSlot` → `cv2_identifier_slot`, `OrganizationIdentifier` → `cv2_organization_identifier`, `CampusIdentifier` → `cv2_campus_identifier`, `OfferingIdentifier` → `cv2_offering_identifier` |
| Alternate names and affiliation | `EntityAlias` → `cv2_entity_alias`, `Affiliation` → `cv2_affiliation` |
| Taxonomy and availability | `Degree` → `cv2_degree`, `Stream` → `cv2_stream`, `Discipline` → `cv2_discipline`, `Course` → `cv2_course`, `Offering` → `cv2_offering` |
| Compatibility and routing | `IdentityBinding` → `cv2_identity_binding`, `LegacyReference` → `cv2_legacy_reference`, `PublicRoute` → `cv2_public_route`, `PublicRouteCanonical` → `cv2_public_route_canonical` |

The migration depends on `admin.0003`, `auth.0012`, `campus.0001`, `cms.0008`, `colleges.0011`, `sessions.0001` and the swappable auth model. Django orders its internal foreign-key operations, including adding the offering-identifier owner relationship after the offering table exists. The migration contains schema operations and no catalog data inserts. Offering academic-year FKs are deferred to 2B and the publication-dependent `MergeDecision` to 2C. [Migration source](../../Path_Up/pathup_backend/core_v2/migrations/0001_identity.py) · [Physical schema](PATHUP_DATABASE_V2_PHYSICAL_SCHEMA.md)

## Enforcement and decisions

| Boundary | Implemented in Phase 2A |
| --- | --- |
| MySQL | Protected same-schema foreign keys, required grain columns, unique natural keys, binary comparison on identity codes, enum checks, coordinate pair and range, positive durations, interval bounds, and row-local status/target consistency. An indexed stored generated key enforces one marked canonical route per site/group even if a caller bypasses Django validation. The separate slot also has one route and one row per site/group. |
| Identity services | Validate typed anchor shape and reject missing, duplicate, or mismatched subtype rows. One typed record and its new anchor are created atomically. An organization can operate multiple campuses. Legal names and aliases are candidate lookup keys and carry no automatic merge authority. Geography checks enforce parent kind, ancestral country/state/district and cycles. Discipline parents must share a stream and form an acyclic chain. Degree award and level and campus/course offering dimensions are validated independently. |
| Identifier ownership | Scheme normalizer v1 applies Unicode NFKC, outer whitespace removal and case folding while preserving raw values, punctuation, interior spaces and leading zeroes. Issuer and owner type are checked. A unique `(scheme, normalized_value)` slot serializes competing requests. Permanent identifiers retain one owner over their lifetime. Time-bound identifiers may move across non-overlapping half-open intervals. Nonexclusive identifiers may have different owners with the same start and interval. The database assignment key therefore includes owner. Overlapping rows for one owner are rejected, and withdrawn assignments retain their closed historical interval. |
| Affiliation and compatibility | An eligible awarding organization and an offering at the specified campus are required. The service locks the campus for overlapping intervals of the same affiliation grain and derives the scope key. Typed legacy bindings keep numeric namespaces separate. Serving paths are internal and normalized, require a typed active object or exact site/path editorial-only binding, and reject redirect loops, cross-site hops, and chains without a serving target. |
| Write and publication boundary | `create_fixture` and `assign_identifier_fixture` fail before SQL outside named disposable MySQL schemas. Cross-row validations run at the service boundary. Direct SQL/ORM still observes database constraints and can bypass service-only semantics. Phase 2C will call the reusable validators within its restricted publisher transaction and create evidence, versions and CMS receipt/target relations against the same anchors. |

## Repository and security checkpoint

Both repositories were on `feature/pathup-database-v2`, with Phase 1 changes preserved. The preflight reviewed the Phase 1 diffs and tests and saved both Git statuses, index/worktree patches and untracked source/docs in `.pathup-v2-local/phase-2a-preimplementation-20261202152055.zip.dpapi`. The checkpoint ciphertext SHA-256 is `608f1ff0fb78f9986a2878873ec15b9b7d09431152a98a2f826c0e88dd3879ce`. V2 backup artifacts, credential vaults, binaries, and logs are ignored. Pre-existing legacy settings literals, tracked settings backup/bytecode and old Meilisearch files remain a separate remediation item. Moving those out of legacy source or rotating credentials requires the coordinated plan in the foundation report. [Foundation report](PATHUP_DATABASE_V2_FOUNDATION_REPORT.md)

New backend source includes `core_v2/apps.py`, `models.py`, `services.py`, `schema.py`, `benchmark.py`, `tests.py`, package initializers, and `migrations/0001_identity.py`. The V2 profile and operational helper were extended in `pathup_backend/settings_v2.py`, `v2_local.py` and `v2_test_targets.py`. The Playwright spec accepts an artifact directory within the workspace. Its assertions are unchanged. The physical specification and roadmap record the Phase 2A decisions. [Tests and benchmark](PATHUP_DATABASE_V2_PHASE_2A_TEST_RESULTS.md)

## Phase 2B readiness

The verified V2 schema is ready for a reviewed Phase 2B migration package on the same isolated instance. Phase 2B starts with academic-year and authority dimensions, offering year FKs, and the approved scoped academic facts. Real identity selection, catalog data transfer, private Campus access, public serving, and legacy credential remediation remain separately gated. Implementation stopped at the Phase 2A review checkpoint.
