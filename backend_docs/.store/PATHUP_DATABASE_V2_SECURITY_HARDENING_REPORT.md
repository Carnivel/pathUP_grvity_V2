# PathUp Core Database V2 Security Hardening

**3 December 2026 IST · Phase 3A**

| Boundary | Implemented evidence |
| --- | --- |
| Application exposure | The normal serving URL configuration still provides its existing health-only V2 surface. The compatibility profile is accepted only for the dedicated disposable application schema. Catalog requests check the current activated, unexpired, non-invalidated SQL release at read time and before sending the response. |
| Public SQL reader | Disposable checked grants allow SELECT only from active-generation views. Raw release, record-version and projection tables reject direct reads with the scoped reader. |
| CMS editor and reviewer | Disposable checked views and column-specific grants split draft contents from reviewer decision columns. Both identities are denied writes to the underlying shared proposal table. The application uses existing CMS roles, independent review, authorization and proposal digest checks. |
| Publisher and projector | Distinct disposable accounts exercised real Django publication, preparation, outbox processing and activation. The projector cannot update the activation cursor or read raw version snapshots. The publisher cannot rewrite immutable version snapshots or read Campus memberships. |
| Campus tenancy | Real application requests authenticate and filter institution membership, batch and student identities. Faculty and managers may mark attendance and managers may export. A scoped SQL rehearsal verified triggers for direct same-batch enforcement and preventing a student with attendance from moving batches. The application uses bounded input validation, actor attribution, transactional writes and formula-safe CSV escaping. |
| Public evidence and search | Responses use whitelisted projections; a search hit is rehydrated from the active SQL release. Citation metadata is included only when publication rights permit it. Private source documents and precise locators are available only under the gated, explicitly scoped Studio role. |

The checked views, restricted accounts, and triggers are confined to disposable schemas. The browser preview uses the applied public reader alias for catalog reads. Studio browser requests use the shared disposable application process. A serving design must cover how staff requests reach role-specific processes, whether publisher rights can narrow from table scope to approved transitions, and how Campus membership and same-batch guards are deployed. Serving V2 retains the Phase 2C grants.

At final acceptance, authenticated Campus browser requests used a dedicated loopback process and SQL principal. The principal's read-only roster and membership privileges were retained after attendance marking switched to shared locks on reference rows. Scoped browser checks exercised viewer denial, faculty marking, manager export, outsiders, cross-batch records, and CSRF. A governed Studio browser test passed using distinct human test roles under the shared disposable Studio database principal. [Serving role configuration](phase-3a/PATHUP_DATABASE_V2_SERVING_ROLE_CONFIGURATION.md)

[SQL rehearsal](../../Path_Up/pathup_backend/v2_phase3a_guards.py) · [CMS implementation](../../Path_Up/pathup_backend/core_v2/studio_compatibility.py) · [Campus application](../../Path_Up/pathup_backend/core_v2/campus_access.py)
