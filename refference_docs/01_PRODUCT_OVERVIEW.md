# Product Overview and Business Requirements

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Product owner

**Purpose and scope** · Define the student-facing product, the editorial opportunity, and the decisions required before implementation.

**Current implementation status** · PARTIALLY IMPLEMENTED. Student discovery, static guides and Campus attendance have source implementations. The revenue streams are hypotheses. Signed partnerships, pricing and receipts from customers are NOT VERIFIED.

## Contents

- [Product ecosystem](#product-ecosystem)
- [Market, mission and commercial model](#market-mission-and-commercial-model)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Product ecosystem

~~~mermaid
flowchart TD
    Students --> Core["Core: college discovery"]
    Students --> Guides["Insights baseline: public Guides"]
    Editors --> Admin["Django catalogue admin"]
    Admin --> Core
    Institutions --> Campus["Campus: attendance and demo leads"]
    Research["PROPOSED Intelligence review"] -. approved facts .-> Core
    CMS["PROPOSED editorial CMS"] -. approved revision .-> Guides
~~~

Students consume public data. Institutions use a separate set of workflows that handle identifiable records. Approved facts and revisions are the proposed integration points. The tagline is *Where Potential Meets Opportunity*. The long-term vision is integrated access to education opportunities in India and abroad. The near-term goal is trustworthy undergraduate discovery. Proposed operating values are traceable claims, clear sponsorship and limited collection of student information.

## Market, mission and commercial model

PathUp aims to connect higher-secondary students choosing undergraduate courses with institutions that need discovery and administrative tools. A parent comparing two fee figures needs the year, inclusion of hostel charges and duration. A tuition centre needs to know which pupils missed class today. A college needs accurate public course information. These jobs require different records, permissions and distribution channels.

PROPOSED acquisition starts with school visits and student ambassadors for discovery, searchable guides for families, and demonstrations and direct sales for tuition centres, coaching institutes, schools and colleges. Education providers can refer students under a documented agreement. Measure leads, attended demos, trial activation and renewal separately. Regional catalogue accuracy and links between guidance and college profiles are differentiation hypotheses. Market share, competitors' performance and paying customers are NOT VERIFIED.

| Proposed income | Payer and mechanism | Value and operational dependency | Risk and scaling constraint |
|---|---|---|---|
| Institutional SaaS | Institution pays recurring subscription | Attendance and administration with onboarding and support | Tenant isolation and repeatable onboarding determine growth |
| Additional modules | Institution purchases fee or reporting module | Reconciliation, receipts and support | Accounting errors compound across renewals |
| Admission referrals | College pays on eligible enrolment | Attributed enquiry, consent and reconciliation | Bias and disputed attribution limit trust |
| Education partnerships | Provider pays contracted service fee | Qualified introductions and partner review | Quality depends on partner capacity |
| Study abroad | Adviser pays per agreed milestone | Case tracking and qualified counselling | Outcomes and intake schedules vary |
| IELTS training | Training provider pays referral fee | Course matching and verified enrolment | Duplicate leads reduce margins |
| Visa assistance | Service provider pays referral fee | Consented handoff and status reconciliation | Sensitive documents require restricted handling |
| Accommodation | Hostel operator pays per confirmed booking | Availability and cancellation reconciliation | Local supply needs verification |
| Banking | Financial partner pays agreed referral fee | Consented introduction and reporting | Financial incentives require visible disclosure |
| Promotion | Institution purchases labelled placement | Reach and campaign measurement | Separate editorial rankings and sponsorship |
| Ambassador programme | Partner-funded acquisition or institutional campaign | Verified referrals and ambassador payouts | Fraud and acquisition cost constrain scale |

People, verified catalogue data, editorial review and service infrastructure are key resources. Costs include onboarding, data verification, media delivery, operations and referral settlement. Pricing, contract terms, margins and revenue totals are NOT VERIFIED.

### PROPOSED ARCHITECTURE · Institution customer journey

~~~mermaid
flowchart LR
    n0["School visit"] --> n1["Demo request"] --> n2["Scoped pilot"] --> n3["Subscription renewal"]
~~~

Validate onboarding effort and renewal intent with the institution owner.

### PROPOSED ARCHITECTURE · Revenue and stakeholders

~~~mermaid
flowchart LR
    n0["Student enquiry"] --> n1["Consented partner handoff"] --> n2["Verified enrolment"] --> n3["Commission settlement"]
~~~

The partner would pay on a verified outcome under agreed attribution terms.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Product mandate

PathUp helps students navigate higher education. The documentation-first decision governs the work. The requested expansion is a public editorial area for college, course and admissions guides supported by a full editorial system.

**Acceptance criterion** · Approve student discovery and editorial workflows as the first product definitions. Release implementation only after the relevant specifications are reviewed.

### Student problem

A student researching colleges in Bengaluru or engineering in Kerala needs comparable and dated facts about options. A useful article helps the student understand the method, terms and limits, and then find relevant profiles.

**Acceptance criterion** · Review two article briefs with students. Capture what they can explain about inclusion, dates and their next action.

### Audience and jobs

Prioritize students comparing undergraduate options and guardians helping evaluate costs. Distinguish location exploration, eligibility checks, affordability and shortlisting. Treat institutional staff as a separate audience with its own workflows.

**Acceptance criterion** · Choose launch audience and region. Validate representative mobile journeys and collect the unresolved terminology students encounter.

### Product boundary

Core supports college discovery. Insights presents public educational content. CMS manages editorial work. Intelligence collects and verifies candidate facts. These are responsibility boundaries and allow multiple deployment shapes.

**Acceptance criterion** · Approve one named owner per product and identify who arbitrates boundary changes.

### PROPOSED ARCHITECTURE · Product boundary

~~~mermaid
flowchart LR
    n0["Research evidence"] --> n1["Reviewed facts"] --> n2["Core catalog references"] --> n3["Insights article"]
~~~

Core supports college discovery.

### PathUp Core

College discovery, detail, comparison and search have source-level implementations. Core should own public college identities, visibility and reusable verified catalog facts. Editorial references use this data within their approved context.

**Acceptance criterion** · Record the minimum public college data contract and how articles react when a reference is unavailable.

### PathUp Insights

Offer public guides whose page structure supports skimming, context and onward discovery. Initial article types include location guides, course-specific shortlists and admissions explainers. Show sources and the last verified date near high-impact claims.

**Acceptance criterion** · Review representative Kerala and Bengaluru editorial outlines, including next-step links and a visible methodology section.

### PathUp CMS

Provide editorial planning, an editor, references, review, preview, publishing and revision history. Separate draft editing from publication permissions. Keep the first delivery small enough for editors to publish manually verified work.

**Acceptance criterion** · Walk an author, reviewer and publisher through one article from brief to public verification and correction.

### PROPOSED ARCHITECTURE · PathUp CMS

~~~mermaid
flowchart LR
    n0["Brief"] --> n1["Draft"] --> n2["Fact review"] --> n3["Approval"] --> n4["Publish"] --> n5["Verify"]
~~~

Provide editorial planning, an editor, references, review, preview, publishing and revision history.

### PathUp Intelligence

Capture candidate data with origin, collection date and evidence. Review field-level changes before proposing a Core handoff. Preserve the trace from the public fact back to approved evidence under the applicable privacy rules.

**Acceptance criterion** · Review one candidate change end to end with synthetic evidence, including the reject and resubmit paths.

### Campus and adjacent tools

Campus attendance and institution lead code exists. Fee Atlas and predictor routes also exist. The editorial milestone depends on approved public Core data. Campus launch, data sharing and institutional roles require their own scope decision.

**Acceptance criterion** · Assign ownership for Campus, Fee Atlas and predictor. Write release scope and access readiness for each surface separately.

### Journey from search to discovery

A student arrives on an article, reads what qualifies colleges for inclusion and follows a profile or filtered search link. The journey supports reading without a login. The link retains editorial context where helpful and exposes usable empty states.

**Acceptance criterion** · On mobile, use one intended article landing and reach the correct discovery result, then return without losing reading position.

### PROPOSED ARCHITECTURE · Journey from search to discovery

~~~mermaid
flowchart LR
    n0["Search result"] --> n1["Article"] --> n2["College profile"] --> n3["Compare options"]
~~~

A student arrives on an article, reads what qualifies colleges for inclusion and follows a profile or filtered search link.

### College comparison journey

Present comparable facts using matching years and units. When the source mixes hostel-inclusive costs, per-year tuition and total tuition, disclose the distinction and keep incompatible figures visibly separate.

**Acceptance criterion** · Review incomplete compare fixtures for fee scope, eligibility, location, missing values and keyboard navigation.

### Ranking and shortlist policy

Define geography, programme, year, qualifying sources and tie handling before selecting institutions. Specify whether the output is ordered and how any ordering was produced. Record conflicts and sponsored placement decisions in the brief.

**Acceptance criterion** · Require a signed methodology and source coverage check before publishing any college list described as best or top.

### Editorial evidence

For fees, eligibility, deadlines and recognition, record the applicable year, scope, source URL or reference and verification date. Preserve editorial changes in review history and use only approved materials for publication.

**Acceptance criterion** · Have the fact reviewer trace three consequential statements to source evidence and log any unsupported claim for correction.

### Corrections and freshness

Show a clear corrections channel. Treat stale admissions deadlines and material eligibility errors as urgent. Define which edits need another approval, which updates need a visible correction note and what happens when sources disappear.

**Acceptance criterion** · Exercise a correction from intake through replacement revision and confirm the public surface and index present the approved update.

### Existing Guides transition

The existing /guides routes use source-controlled records. Potential paths are retaining /guides, redirecting selected legacy URLs to /insights, or keeping distinct sections with separate subjects. The selected public URL strategy needs an owner and inventory.

**Acceptance criterion** · Approve one route disposition per existing slug after checking current traffic, links and rendered canonicals. Confirm redirects and update internal links.

### Hosting and backend options

The earlier discussion proposed shared Django for Core and CMS and an independently isolated Intelligence backend. Compare that with a shared modular deployment and with separately deployed editorial services. Evaluate access isolation, editorial speed, ops ownership and failure dependencies.

**Acceptance criterion** · Record the selected option and rationale in Volume 03 after the audit evidence and team operating capacity are reviewed.

### CMS option assessment

Evaluate Wagtail and a custom Django approach against editorial workflow, evidence capture, preview integration, roles, revision control and maintenance burden. Treat Tiptap, storage, worker and analytics choices as dependent decisions.

**Acceptance criterion** · Choose a small proof using identical article and permission scenarios after documentation approval. Record criteria and pass evidence in Volume 05.

### Editorial release scope

First release should support authoring, evidence review, approval, publication, rollback, website listing/detail, and collection of baseline metrics. Proposed later items include AI assistance, advanced workflow automation and cross-tool integration.

**Acceptance criterion** · Obtain named approvers for launch and deferred scope. Treat missing preview isolation or content rollback as release blockers.

### AI assistance

Editors may use a later drafting assistant for outlines or wording. Treat generated claims and citations as candidates requiring human verification. Authors retain responsibility for accuracy and the editorial owner defines acceptable inputs.

**Acceptance criterion** · Use synthetic drafts to confirm generated references need verification and the assistant lacks permission to approve or publish.

### Success measures

Define organic entrances, discovery click-through and editorial quality. Discovery click-through uses eligible article sessions as denominator and one qualifying onward click per session as numerator. Review by page group, device and period. Set numerical targets after measuring a baseline.

**Acceptance criterion** · Name a metric owner, approved event rules, exclusions, attribution windows and weekly reporting output.

### User trust and privacy

Allow anonymous reading. Use minimum necessary telemetry and avoid recording sensitive search text or form content in analytics. Keep public educational content clearly separated from Campus records and other restricted information.

**Acceptance criterion** · Review event examples, article metadata and public profile responses for restricted fields before rollout.

### Accessibility and devices

Support an end-to-end keyboard path, visible focus, readable tables on narrow screens and useful text when visuals are absent. An editor should be able to describe informative images and mark decorative assets at publication.

**Acceptance criterion** · Review article, college search and approval screens with keyboard, text zoom and assistive technology checks.

### Operational readiness

Name an owner for publication, technical incidents, data corrections and retraction. Document handoff coverage per environment and how owners confirm content state after a deployment or outage.

**Acceptance criterion** · Complete a rehearsal for bad publish, stale public cache and delayed worker using synthetic content.

### Assumptions register

PA-01 assumes student-facing coverage initially focuses on selected Indian regions. PA-02 assumes authorized editors are available. PA-03 assumes the team can collect verifiable evidence and obtain suitable assets. PA-04 assumes reliable access to the intended staging baseline.

**Acceptance criterion** · Confirm or reject each assumption with owner and deadline. Change editorial cohort, scope or launch sequence when an assumption fails.

### Product decision log

PD-01 deployment boundary. PD-02 CMS platform. PD-03 public hostname and Guides transition. PD-04 initial geography and article set. PD-05 research integration scope. Set owners before implementation approval.

**Acceptance criterion** · For every decision record alternatives, evidence, consequences, status, date and conditions for reopening.

### Product approval checklist

Product owner approves audience, launch scope and outcomes. Editorial owner approves evidence and corrections policy. Engineering approves feasibility and route dependencies. Security approves data boundary assumptions. Operations confirms release and rollback ownership.

**Acceptance criterion** · Capture the signed scope, open risk register and link to roadmap phase gates. Development may begin only for approved documentation and scope.

## Worked example

**Launch requirements worked example** · Illustrative Bengaluru guide

A student wants to build a shortlist of Bengaluru colleges and understand the first application step. The article brief defines whether the geographic boundary is the city or the metropolitan area, the intake year and the eligible institution types. Each included profile has a verified Core identity. Tuition values are comparable only if they share the same scope and period.

Reviewer approval requires a disclosed inclusion method, two or more sourced options where coverage supports comparison, and an onward discovery action that works on mobile. If coverage fails, publish an explainable location guide without an ordered list or defer the article.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. Student discovery, static guides and Campus attendance have source implementations. The revenue streams are hypotheses. Signed partnerships, pricing and receipts from customers are NOT VERIFIED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Approve student discovery and editorial workflows as the first product definitions. Release implementation only after the relevant specifications are reviewed.

## Sources and related documentation

- [next_frontend/src/app/colleges/page.jsx](../next_frontend/src/app/colleges/page.jsx)
- [Path_Up/pathup_backend/campus/urls.py](../Path_Up/pathup_backend/campus/urls.py)
- [next_frontend/src/app/ambassador/page.jsx](../next_frontend/src/app/ambassador/page.jsx)

Prior planning reference: [PathUp Master Documentation v1.0/build-01.json](../PathUp%20Master%20Documentation%20v1.0/build-01.json).

[Existing System Technical Audit](02_EXISTING_SYSTEM_AUDIT.md) · [Master System Architecture](03_SYSTEM_ARCHITECTURE.md) · [Development Roadmap and Implementation](12_DEVELOPMENT_ROADMAP.md) · [Completion checklist](README.md)
