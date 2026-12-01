# PathUp CMS Specification

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Editorial product owner

**Purpose and scope** · Specify editorial workflows, controls and delivery of published revisions.

**Current implementation status** · PARTIALLY IMPLEMENTED. Django admin supports catalogue work. A dedicated editorial CMS with revisions, approval and preview is PROPOSED.

## Contents

- [Catalogue editing today](#catalogue-editing-today)
- [Editorial baseline and content ownership](#editorial-baseline-and-content-ownership)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Catalogue editing today

CollegeAdmin provides tabbed fieldsets and inlines for images, video, offerings and reviews. Bulk publish and unpublish iterate over selected colleges and save each status change, triggering the model signal path. This makes an interrupted bulk operation capable of leaving a partly updated selection. Verify both the ORM status and derivative visibility after bulk editing. A correction submission validates its serializer, links the report to a college and returns 201 for later review. The submission itself does not change the profile.

~~~mermaid
flowchart LR
    Staff --> CollegeAdmin --> Save["Save draft or completed status"]
    Save --> Signal["Cache invalidation and index update"]
    Signal --> Finder["Public finder after refresh"]
~~~

Current catalogue administration changes live model state. The proposed article editor below needs a revision model and a distinct publication permission.

## Editorial baseline and content ownership

Django admin and Jazzmin expose catalogue maintenance. College.status separates draft and completed records. Guides live in frontend source. Dedicated block editing, autosave, preview tokens, scheduled editorial publication and revision rollback are NOT VERIFIED. A college's completion flag provides no article approval history.

PROPOSED content types include structured college and course references, university profiles, careers, FAQs, articles, admissions guides, landing pages and media. Store a stable slug and immutable revisions. Autosave writes a working draft. A reviewer approves a specific revision. A publisher atomically switches the public pointer to that revision. If a draft changes after approval, it needs another review. Previews resolve a signed, short-lived revision reference and should bypass public caches.

For AI-assisted rewriting, summaries, metadata suggestions and duplicate detection, retain the input revision and suggested diff. Editors verify factual changes against evidence before saving. Allow the assistant to suggest wording without publish authority. Measure review time, correction rate and search-to-profile clicks alongside traffic.

### PROPOSED ARCHITECTURE · AI-assisted editing

~~~mermaid
flowchart LR
    n0["Draft revision"] --> n1["Suggested diff"] --> n2["Human source review"] --> n3["Revised draft"]
~~~

Model suggestions enter the normal editorial review path.

### PROPOSED ARCHITECTURE · SEO publication

~~~mermaid
flowchart LR
    n0["Approved revision"] --> n1["Canonical and metadata"] --> n2["Sitemap update"] --> n3["Render verification"]
~~~

Check the public URL and publication timestamp after switching revisions.

### PROPOSED ARCHITECTURE · Publishing authority

~~~mermaid
flowchart LR
    n0["Author"] --> n1["Reviewer"] --> n2["Publisher"] --> n3["Public revision"]
~~~

Return a rejected revision to the author with its evidence gaps.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### CMS outcome

An editorial team can publish and correct sourced articles with independent review and a recoverable history. Demonstrate with four participants or equivalent authorized roles: author, fact reviewer, publisher and public reader. Record the authored and rendered revision IDs.

**Acceptance criterion** · Rehearse a fully sourced Bengaluru or Kerala guide using a synthetic draft.

### Baseline and platform choice

Existing Guides read local records. Evaluate Wagtail and custom Django with the same workflows, preview, fact evidence and upgrade scenarios. Score each option against identical work samples. Include editor training, extension complexity, migrations, dependency upgrades and operation without an AI provider.

**Acceptance criterion** · Document decision CMS-01 with scoring, deployment dependencies and maintenance owner.

### Roles and scope

Assign author, reviewer, publisher and administrator separately. Design explicit overrides with reason and audit history. Distinguish global settings access from article-level actions. Record role changes and revocation in the same audit boundary as publication.

**Acceptance criterion** · Verify an author can edit an assigned draft and cannot publish it.

### Article representation

Use stable content ID, canonical slug, taxonomy, title, summary, author, body, sources and timestamps. Store publication state separately from revision content. Agree validation for absent summary, malformed source URL, duplicate slug and body block types. Document what can be changed after first publication.

**Acceptance criterion** · Import one legacy guide and compare fields, links and values.

### Revision rules

Save immutable reviewable revisions and maintain a working draft with conflict detection. Approval seals a specific revision. Record draft version on each write. A conflict response must show enough context to recover local edits and merge deliberately.

**Acceptance criterion** · Edit an approved draft and verify the approved revision remains unchanged.

### Editorial lifecycle

Require permitted transitions, an optional return-for-changes reason and one selected revision for publication. Specify who can transition each state and what fields must pass validation. Returning a draft should preserve the reviewer reason and assignment.

**Acceptance criterion** · Exercise full transitions including rejected review and archived content.

### PROPOSED ARCHITECTURE · Editorial lifecycle

~~~mermaid
flowchart LR
    n0["Brief"] --> n1["Draft"] --> n2["Review"] --> n3["Approved"] --> n4["Published"] --> n5["Archived"]
~~~

Require permitted transitions, an optional return-for-changes reason and one selected revision for publication.

### Content editor

Support headings, lists, accessible tables, links and managed images. Choose storage format with deterministic rendering and migration path. Portable body format matters for migration and preview parity. Specify headings, links, sources and how malformed blocks are surfaced for correction.

**Acceptance criterion** · Round-trip supported blocks and flag unsupported or invalid input.

### Autosave and collisions

Show saved time and revision, preserve unsent changes on failure and surface concurrent edits with recovery paths. Autosave shows local, pending, saved and failed states. Use a known revision marker to detect edits in a second session.

**Acceptance criterion** · Open two sessions, save in each and confirm conflicts do not overwrite approved content.

### Fact review

Attach sources and verification date to claims or article sections. Identify fees, eligibility and deadlines as consequential statements. Consequential claim records need evidence location, source type, applicable year, verifier and status. Missing facts remain unpublished or explicitly qualified.

**Acceptance criterion** · Trace the published claims to reviewed references and inspect invalid-date handling.

### College references

Bind to Core stable IDs and show display values per approved policy, with explicit stale and unavailable outcomes. Define whether the published revision freezes presentation values or uses live references. Establish rules for withdrawn entities and changed fee years.

**Acceptance criterion** · Withdraw a referenced college and confirm the article avoids a broken or misleading entry.

### Metadata and search controls

Capture title, description, canonical intent and public visibility with validation on approval. Keep editor intent separate from derived effective metadata. Validate approved host, canonical path and conditions for noindex before public rendering.

**Acceptance criterion** · Compare a publication with its rendered metadata and public sitemap output.

### Taxonomy

Define categories as navigational groups and tags as editorial facets. Keep a controlled vocabulary and redirect merged terms if exposed. Decide taxonomy slug lifecycle, category ownership and whether tags are public. Update discovered URLs if a public term is merged.

**Acceptance criterion** · Merge a synthetic term and check impacted routes, articles and owners.

### Asset lifecycle

Store rights, attribution, accessibility description, requested derivatives and usage links. Upload candidate assets to a restricted area until processing and clearance. Preserve a mapping from article usage to the rights record.

**Acceptance criterion** · Try publishing when mandatory asset metadata is missing or rights have expired.

### Preview boundary

Require authenticated or explicitly scoped preview access and prevent draft caches from sharing public keys. Use private cache policy and show a clear preview badge with revision and expiry. Do not include previews in intended public listing generation.

**Acceptance criterion** · Check expired grant, wrong revision and unauthorized actor outcomes.

### PROPOSED ARCHITECTURE · Preview boundary

~~~mermaid
flowchart LR
    n0["Revision"] --> n1["Short-lived grant"] --> n2["Preview renderer"]
~~~

Require authenticated or explicitly scoped preview access and prevent draft caches from sharing public keys.

### Approval and separation

Define reviewer and publisher responsibilities and any exceptional emergency path. Record approval actor, time and revision. Review roles at both the UI and write boundary. Store approver, rule outcome and timestamp against the sealed revision.

**Acceptance criterion** · Check approval becomes inapplicable when content changes.

### Publishing transaction

Store published revision and audit event atomically. Persist delivery work for retries and independently verify the public surface. Use publication action ID for retries. A reconciliation view should show intended revision, rendered revision and any lag.

**Acceptance criterion** · Simulate a delayed cache refresh and show pending propagation to the publisher.

### Scheduling

Store target instant and display editor time zone. Confirm approved revision and handle cancellations and missed executions. Store the original scheduling timezone alongside the instant. Verify start-of-day and ambiguous local time handling if relevant to the supported zones.

**Acceptance criterion** · Verify rescheduling, duplicated work and a deadline across a timezone boundary.

### Unpublish and rollback

Take content out of public surfaces with a recorded reason. Roll back by promoting a prior approved revision through a new action. Handle unpublish as an explicit action with reason. Re-exposure requires an approved publishing action and complete re-verification.

**Acceptance criterion** · Rehearse removal from list, detail, related links and sitemap.

### Content calendar

Record owner, due dates, blockers and desired publication time. Preserve separation from the final publish state. List calendar entries by planned, at risk, in review and scheduled. Proposed dates remain distinct from publication jobs.

**Acceptance criterion** · Change the brief due date and verify public scheduling remains explicit.

### Editorial dashboard

Show actionable work queues for incomplete drafts, pending reviews, scheduled and recently published content. Prioritize staff actions needing attention. Lists must respect assignment and scope and show who owns the next step.

**Acceptance criterion** · Verify list counts match accessible records and handle an empty queue.

### Editorial analytics

Join article IDs to approved aggregated metrics. Display collection lag and unavailable states. Use a stable article ID so slug changes do not reset historical reporting. Define event freshness and staff exclusions.

**Acceptance criterion** · Compare a reporting period with an approved source export.

### AI drafting option

Allow opt-in outline or copy support with approved data inputs. Keep generated claims flagged until human review. Approval flow applies to all generated text and citations. An opt-in drafting workflow must keep unverified suggestions in staff-only views.

**Acceptance criterion** · Verify the assistant lacks approval access and drafts retain provenance labels.

### Audit trail

Record actor, role, action, record ID, revision and reason. Protect logs from ordinary editor modification. Define intentional policy for audit retention, searchable filters and read access. Redact sensitive text from operational logs where possible.

**Acceptance criterion** · Trace changes, publication, withdrawal and emergency override end to end.

### Migration from Guides

Inventory local content and media. Dry-run conversion, identify unsupported blocks and reconcile public URL mapping. Map old HTML or body blocks structurally and flag losses before publishing. Resolve owner for unmatched images and author profiles.

**Acceptance criterion** · Sign off counts, mapping and rendered fidelity before switching public routes.

### Operational controls

Record failed jobs, preview permission changes and media cleanup. Assign editorial and platform responsibilities. Set escalation owner and expected response for stuck publish, repeated retries and invalidated preview grants.

**Acceptance criterion** · Perform a failed publish rehearsal and observe recovery through a durable queue.

### Decisions and assumptions

CMS-01 platform, CMS-02 body format, CMS-03 preview, CMS-04 roles and CMS-05 scheduler remain proposed. Assume staffed editorial review until verified. Confirm editorial staffing and article evidence supply before finalizing workflow roles and tool purchase.

**Acceptance criterion** · Resolve implementation choices with editorial, engineering and security owners.

### CMS acceptance

Require verified editor workflow, scoped permissions, accessible preview, publish retry, rollback and migration evidence. Signoff evidence should include mobile public render, author correction from a failed save and measured unpublish propagation.

**Acceptance criterion** · Approve the release cohort and link results to Volumes 06 and 13.

### PROPOSED ARCHITECTURE · Editorial storage and delivery

~~~mermaid
flowchart TD
    Editor --> CMS["Staff-only editor"] --> Drafts["Revision store"]
    CMS --> Media["Approved media"]
    Reviewer --> Decision["Revision approval"]
    Drafts --> Decision --> Pointer["Published revision pointer"]
    Pointer --> Public["Insights renderer"]
~~~

Preview resolves a specific draft with restricted authorization. The public reader resolves the approved revision pointer.

## Worked example

**Publication rehearsal** · Revision bound approval

Synthetic article A-001 moves to review at revision R-05. A reviewer checks scope and sources and approves R-05. The author then drafts R-06 while the publisher acts on R-05. The CMS displays which revision will appear, records the publisher action and tracks delivery until the public renderer confirms R-05.

When correction R-06 is approved and delivered, confirm the original action history still identifies R-05. For withdrawal, check listing, detail, related links, canonical policy and sitemap after the agreed propagation window.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. Django admin supports catalogue work. A dedicated editorial CMS with revisions, approval and preview is PROPOSED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Rehearse a fully sourced Bengaluru or Kerala guide using a synthetic draft.

## Sources and related documentation

- [Path_Up/pathup_backend/colleges/admin.py](../Path_Up/pathup_backend/colleges/admin.py)
- [Path_Up/pathup_backend/colleges/models.py](../Path_Up/pathup_backend/colleges/models.py)
- [next_frontend/src/lib/data/guides.js](../next_frontend/src/lib/data/guides.js)

Prior planning reference: [PathUp Master Documentation v1.0/build-05.json](../PathUp%20Master%20Documentation%20v1.0/build-05.json).

[PathUp Insights and SEO Strategy](06_PATHUP_INSIGHTS.md) · [PathUp Intelligence Technical Specification](07_PATHUP_INTELLIGENCE.md) · [Cybersecurity and Access Control](09_SECURITY_ARCHITECTURE.md) · [Completion checklist](README.md)
