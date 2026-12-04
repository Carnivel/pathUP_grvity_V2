# PathUp Core Database V2 Serving Role Configuration

**3 December 2026 IST · Deployment acceptance pending**

The acceptance topology is local MySQL on port 13306, isolated cache, broker and search namespaces, test-only catalog routes, and a separate loopback Campus process on port 18101. The default serving V2 URL configuration remains health-only. Each platform process must use its configured database identity, and public or staff requests cannot supply a database identity, alias or connection target.

| Process | Intended credential boundary | Verified disposition |
| --- | --- | --- |
| Ordinary application | Existing ordinary account, content and authentication tables. Explicit public read access only. | Phase 2C serving grants unchanged. The Phase 3A general browser application has the disposable test principal. Final runtime split pending. |
| Public reader | SELECT from active-only release, college, offering, fee and reference views. | Real restricted reader in the disposable application. SQL probes reject raw ledger, projection tables and writes. |
| CMS editor | Checked draft insertion and scoped proposal columns, plus owned staging links and audit insert. | Restricted Django test process verified editing and submission. Browser-facing operational dispatch remains pending. |
| Independent reviewer | Checked in-review/decision view with limited decision columns. | Restricted Django test process verified decisions. Raw proposal writes and payload rewrites denied. Browser-facing operational dispatch remains pending. |
| Publisher | Atomic canonical and outbox transaction through one connection, followed by deliberate release activation. | Scoped disposable principal verified positive workflow and immutable-history write denial. Browser is still on shared disposable process. |
| Projection preparation and delivery | Publisher currently opens shadow preparation, seals and links it. The separate projector consumes sealed generations and updates delivery state. | Projector cannot switch the active cursor or read version snapshots. A dedicated preparation principal and operational recovery topology remain pending. |
| Campus | Independent process and local principal. Read identity, tenant and roster tables. Write only attendance sessions and records. | Disposable application schema contains same-batch triggers. SQL checks deny membership changes, roster reparenting and canonical catalog reads. Application enforces institution and role per request. |
| Migration | Dedicated administrator-equivalent schema migration principal for the exact isolated V2 database. | Serving migration plan is read-only until final acceptance. |
| Research producer | Proposal staging and receipt only, with checked draft eligibility. | Phase 2C boundaries retained, including explicit approval/publish denial. Provisioning and handoff stay gated. |

The database accounts and view definitions are installed by a loopback-only rehearsal command scoped to the accepted disposable schemas. The local encrypted vault protects test credentials. The Next.js Campus proxy uses a server-side fixed local URL with authentication and CSRF. The Campus SQL identity sees the private roster tables across synthetic institutions, so Django remains the tenant decision boundary. Campus verifies token signatures, durable session status and account security epoch. It leaves session activity timestamps to the authentication runtime so its principal needs no writes to identity tables. Definer views and triggers are privileged deployment objects. Verify schema ownership, definer identity, column grants and direct denial probes before any serving installation.

Start by capturing an encrypted serving V2 backup and confirming the exact endpoint, database and grants. Apply `0007` only after the full Phase 3A gate passes. Verify the database metadata and actual identities through isolated process smoke tests. For rollback, stop serving workers and publication, restore the approved serving V2 checkpoint if needed, reverify grants and the active release, and verify the legacy fingerprint against its accepted backup. Recovery of a prior release must use a previously activated eligible release and record an operator reason.

[Database boundaries](../../../Path_Up/pathup_backend/v2_phase3a_guards.py) · [Phase 3A security evidence](../PATHUP_DATABASE_V2_SECURITY_HARDENING_REPORT.md)
