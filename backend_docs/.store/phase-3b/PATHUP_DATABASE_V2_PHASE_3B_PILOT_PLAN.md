# PathUp Core Database V2 Phase 3B Pilot Plan

**4 December 2026 IST · Prepared for review**

## Promotion dependency

Use the [Phase 3A blocker-resolution review](../phase-3a/PATHUP_DATABASE_V2_PHASE_3A_BLOCKER_RESOLUTION_REPORT.md) for the separate private-pilot and public-production decisions. A private pilot requires explicit migration and security approval, reviewed source authority, an independent publisher, the ordered projector watermark before activation, and an eligible rollback release. Begin with a bounded publication window so an operator can observe generation, delivery and activation end to end. Wider public service remains separately gated by production capacity and operational readiness.

Run a manual research-to-publication pilot for ten Karnataka campuses. Priority slots 1–4 preserve the four existing published routes. Their IDs and route names below were read from the legacy catalog and identify verification work. They confer no claim about affiliation, ownership, geography, accreditation or fees.

| Priority | Legacy public ID | Existing route | Work before publication |
| --- | ---: | --- | --- |
| 1 | 945 | `/colleges/bahubali-college-of-engineering` | Establish campus identity and verified offering list, then approve route continuity. |
| 2 | 1026 | `/colleges/a-p-s-college-of-engineering` | Establish exact identity, awarding affiliations and verified offering scope. |
| 3 | 1659 | `/colleges/alliance-university` | Separate the university identity from its campus and awarding or operating role. |
| 4 | 1667 | `/colleges/yenepoya-deemed-to-be-university` | Determine the legal institution and applicable Karnataka campus before assigning course and fee facts. |
| 5–10 | Pending | Pending | Select six additional Karnataka campuses after confirming authority, public routes, and evidence availability. Record selected and excluded candidates in the approved pilot manifest. |

## Coverage and source requirements

- Require an authoritative name, stable institutional and campus identity, accurate geography and ownership, and a verified official institutional or issuer identifier when applicable. Publish an alias only after resolving exact ownership and historical ambiguity.
- Require an exact award and discipline, delivery mode, institution and applicable academic period for each offering. Check awarding and regulatory scope, intake, admission route and exam references independently.
- Require an issue date or review window and a precise page or table locator for each financial assertion. A comparable fee needs an academic year, cohort, audience or explicit quota, currency, study year, basis, effective dates and component taxonomy. Keep one-time, refundable, optional, unknown and confirmed-zero amounts distinct.
- Prefer approval or affiliation registers for identity, institution or regulator prospectuses and orders for structure and fees, counselling authority publications for admissions and ranks, and accrediting-body registers for accreditation. Verify publisher scope, provenance and usage rights for each field. Record contradictory evidence and its resolution.
- Leave an unverified fact, ambiguous course ID, unavailable document, or restricted citation explicitly withheld. Do not use sample prices, assumed durations, staffing claims, rankings or inferred cutoffs.

## Human review and release rehearsal

A curator records source identity, document digest and a precise field locator, then creates a CMS draft. An independent reviewer verifies the claims, exact versions and comparability scopes. A separate publisher commits the proposed facts and checks SQL generation, holdbacks, search parity, canonical URLs and release manifests. Approve the first cohort only after all ten campuses have verified identities, all four legacy routes have an explicit disposition, and every displayed value traces to approved evidence. Report evidence coverage by campus, year, audience and entity type. Open the predictor gate only through its separate comparable-history acceptance.

## Proposed non-catalog transfer manifest

| Data | Ownership and gate |
| --- | --- |
| Approved editorial content, published revisions, and rights-cleared media | CMS owner approves exact IDs, slugs, frozen block shapes, links, fingerprints and media rights. Keep historical references explainable even while unmapped. |
| User accounts and role assignments | Security and CMS owners approve an explicit account allowlist and migration mapping. Re-enroll privileged MFA in the target. Leave tokens, sessions, secrets, reset and invitation grants behind. |
| Career, skill and job editorial data | Domain owner approves field-level disposition, existing identifiers and career-course mappings. Keep related course links gated by independently verified course identity. |
| Campus, lead, review and application records | Each tenant and domain owner must separately authorize transfer. Require tenant membership, legal basis, identifier mapping, privacy minimization and validation. No private Campus data is part of this initial pilot. |

The pilot remains unexecuted. Ordinary Site, CMS and Campus traffic stay on their existing profiles. Preserve release rollback pointers and the encrypted V2 checkpoint. Any proposed scope expansion goes through the same review and publish process.

The Phase 3A disposition for all four legacy college routes is to keep their existing routing and hold V2 aliases until reviewers verify identity and evidence for each campus. The six additional candidates remain unselected. Each transfer manifest row must record owner sign-off, source and destination IDs, approved fields, fingerprints, validation, and a rollback artifact before execution. The plan supplies the manifest rules. It authorizes no record transfer.

Before pilot acceptance, define the expected publication-to-activation duration and the bounded editorial rate that supports it. Assign distinct curator, evidence reviewer, publisher and operations owners. Verify the active release, Meilisearch index and Redis stamp on every release. Recover by selecting a previously activated eligible release with an audit reason, then confirming SQL and search match before re-enabling publication. Keep Phase 3B gated until the mandatory migration and security criteria in the blocker-resolution review are accepted.

[Course ID crosswalk](../PATHUP_DATABASE_V2_COURSE_ID_CROSSWALK.md) · [Transfer and rollback plan](../PATHUP_DATABASE_V2_MIGRATION_PLAN.md)
