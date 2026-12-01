# PathUp Insights and SEO Strategy

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Insights owner

**Purpose and scope** · Define a public content experience built around useful educational guidance and measurable discovery.

**Current implementation status** · PARTIALLY IMPLEMENTED. Public Guides use source-controlled content. The broader Insights publishing and measurement system is PROPOSED.

## Contents

- [Public guides, content strategy and measurement](#public-guides-content-strategy-and-measurement)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Public guides, content strategy and measurement

The present guide index calls getAllGuides, getFeaturedGuides and getPopularGuides. Detail routes derive static params and page metadata from local records. Insights is the proposed editorial product name. Fee Atlas already uses an insights API namespace for fee analysis.

PROPOSED editorial pillars include career paths, course and college comparisons, entrance exams, admissions deadlines, scholarships, study abroad and student resources. An ordinary explainer answers one question. A structured guide must additionally define geography, intake, eligibility, evidence date, selection method and next action. Link to a canonical college or course slug and avoid implying that an institution offers a programme solely because it appears in an article.

Assign an editor and reviewer per brief. Review deadline-based pages on each announced change and evergreen pages on a defined review cycle. Set publication frequency to the volume reviewers can verify. Report eligible article sessions, sessions with a profile click and correction turnaround by article type. Personalized discovery and AI-assisted navigation are PROPOSED.

### PROPOSED ARCHITECTURE · Guide navigation

~~~mermaid
flowchart LR
    n0["Guide category"] --> n1["Article"] --> n2["Course or career"] --> n3["College profile"]
~~~

A structured guide would link from claims to relevant public catalogue entities.

### PROPOSED ARCHITECTURE · Editorial analytics

~~~mermaid
flowchart LR
    n0["Article entrance"] --> n1["Eligible session"] --> n2["Profile click"] --> n3["Aggregated report"]
~~~

Count at most one qualifying onward click per eligible session.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Editorial proposition

Use public content to answer real educational decisions and guide readers to relevant college discovery. Use completion questions such as which institutions qualify and where to check current admission rules. Record feedback before finalizing launch examples.

**Acceptance criterion** · Validate two sample briefs with students and teaching or admissions reviewers.

### Audience intent

Group requests by location, course, affordability, admissions deadlines and comparison. Each article has one primary decision to support. Keep one primary intent while linking subsequent tasks. Avoid duplicating an existing page for minor keyword variants.

**Acceptance criterion** · Review title, introduction, evidence and next action against the chosen intent.

### Regional launch

Treat Kerala and Bengaluru as candidate starting topics from the conversation. Set language, depth and publication volume after reviewing available evidence. Select the initial cohort by verified evidence and reviewer capacity. Use a backlog for regional expansion and other languages.

**Acceptance criterion** · Approve launch regions, article briefs and owners.

### Bengaluru college guide

Separate city boundary, institution types and course categories. Explain how the shortlist was assembled and why some institutions are omitted. Define geography consistently, and state which institutions sit outside the selected boundary. Include practical next-step filters and profile links.

**Acceptance criterion** · Check a reviewer can reproduce the inclusion set from the brief.

### Kerala engineering guide

Define programme, applicable year, geography and source criteria. Show fee and admission context only where verified. Use comparison columns with period, amount basis and admissions context. If a trustworthy ordered score is unavailable, explain an unranked shortlist.

**Acceptance criterion** · Trace each example college to a valid Core profile and an authoritative source.

### Admissions guide

Show applicable intake, eligibility, dates and authoritative sources. Group historical information separately and assign an update date. Include last checked time and a stated next review. If a deadline changes, show a verified new date and explain the correction where material.

**Acceptance criterion** · Review date handling across admission cycles.

### Course comparison

Compare eligible degrees using duration, prerequisites, cost and progression. Identify variations by institution. Describe degree and institution differences. Give the reader a decision checklist based on eligibility, cost, area of interest and career direction.

**Acceptance criterion** · Exercise an example where the same degree name refers to different offerings.

### Editorial evidence hierarchy

Prefer official institution and admission notices for consequential facts. Record source date and explain conflicts. Keep a source inventory with relevance, issue date and claim scope. Avoid mixing claims across years without a visible distinction.

**Acceptance criterion** · Independently verify a sample of deadlines, fees and eligibility claims.

### Article page structure

Use a clear title, useful summary, last verified date, readable sections, citations and actionable links. Include an article title, plain-language summary, byline, verification date, sources and a contextual discovery link in the first approved template.

**Acceptance criterion** · Evaluate on mobile and verify key information is available in rendered article text.

### PROPOSED ARCHITECTURE · Article page structure

~~~mermaid
flowchart LR
    n0["Search landing"] --> n1["Summary"] --> n2["Methodology"] --> n3["Evidence"] --> n4["Next step"]
~~~

Use a clear title, useful summary, last verified date, readable sections, citations and actionable links.

### Hub and category navigation

Choose a clear taxonomy with browsing paths and stable listing pagination. Promote topics with useful distinct content. Page navigation shows article topic and active scope. Ensure each category offered to readers has a usable content collection and stable destination.

**Acceptance criterion** · Check empty and deep category states do not produce unclear navigational dead ends.

### Guides URL strategy

Inventory existing /guides URLs and check traffic, backlinks and external references. Approve retain, move or retire per slug. Capture incoming links, actual public response and measured landing traffic where available. Preserve URL-level evidence for the chosen redirect plan.

**Acceptance criterion** · Test the complete mapping and validate chosen HTTP and canonical behaviour.

### Canonical rules

Generate canonical and social URLs from approved host policy. Consolidate duplicate routes based on an approved mapping. Validate canonical and share links relative to the selected host. Distinguish production from staging configuration and enforce host consistency.

**Acceptance criterion** · Verify staging and production-like outputs use environment-appropriate canonical URLs.

### Redirects and retired pages

Use one-hop redirects for equivalent moved guides. Use intentional missing or retirement handling for removed content. Keep a mapping with old URL, expected status, destination and reviewer. Verify the final destination is the intended indexable equivalent.

**Acceptance criterion** · Check old URL, final destination, internal links and redirect loops.

### Sitemap eligibility

Include canonical indexable published routes only. Use meaningful edit times and account for complete pagination. Use publication status as eligibility. Compare reported URL totals to expected records when data spans multiple API pages.

**Acceptance criterion** · Compare generated entries to the approved inventory and remove withdrawn records.

### Robots and preview

Keep private preview and draft access scoped by authentication. Align public discovery rules with route visibility. Require authorization for private content regardless of crawler preferences. Review robots output against the actual environment host.

**Acceptance criterion** · Check an unauthenticated browser and crawler-like response against synthetic draft URLs.

### Rendered metadata

Render article title, description, canonical and relevant sharing metadata. Derive structured attributes from visible facts. Check article headline, description, author and update date across rendered HTML and metadata. Avoid promising eligibility for enhanced search display.

**Acceptance criterion** · Compare visible and machine-readable author and timestamps.

### Related content

Choose related links via topic, region and referenced schools. Provide meaningful link text and filter unavailable targets. Filter withdrawn links, surface updated relevant alternatives and observe click-through by destination type with approved analytics.

**Acceptance criterion** · Inspect related links after a referenced school or article is withdrawn.

### Accessibility and readability

Use scannable headings, scroll-friendly tables and useful image descriptions. Display missing values explicitly. Use a sticky or repeatable table header only when it improves context, and preserve readable row and column labels at mobile widths.

**Acceptance criterion** · Check zoom, keyboard reading order and mobile rows.

### Images and rights

Select evidence-appropriate images with documented usage rights and attribution. Keep image subject identity accurate. Attach record of licence or provider, expiry if applicable, credit requirement, image subject and usage locations.

**Acceptance criterion** · Verify provenance and asset withdrawal treatment.

### Organic measurement

Use impressions, clicks and landing sessions with period and cohort boundaries. Treat indexing and ranking as observed outcomes. Measure landed visitors and search interactions by canonical page group. Store source, date window and known gaps with reports.

**Acceptance criterion** · Reconcile definitions and sample reporting with approved analytics exports.

### Discovery conversion

Measure eligible onward clicks from articles to discover, profile or compare pages. Exclude staff previews and duplicate clicks. Define a discovery action and session denominator before instrumenting. Keep metric changes versioned and document when continuity breaks.

**Acceptance criterion** · Validate deduplication and consent gating against sample events.

### Content maintenance

Use due dates based on claim risk and update cycles. Re-verify consequential facts on schedule and after source changes. Editorial calendar should distinguish deadline-driven article updates from routine refresh. Escalate stale material claims to an authorized reviewer.

**Acceptance criterion** · Work an overdue guide from flagged queue to verified publication.

### Correction and retraction

Provide a reporting channel and clear editorial action. Remove unsafe details promptly and preserve review history. Document which changes require temporary removal, replacement or a visible correction. Check all public surfaces after retraction.

**Acceptance criterion** · Test public update, cache refresh and any correction notice.

### Publishing readiness

Inspect rendered output, source coverage, links, metadata and ownership before releasing a cohort. A publish review checks rendered page, controls, sources, site links and assigned future verification date.

**Acceptance criterion** · Review one normal and one boundary-case article from draft through public verification.

### SEO experiments

Use explicit hypotheses, comparable cohorts and change notes. Avoid attributing all traffic changes to one edit. Record what changed and when, then compare with season, device and page cohort before acting on a traffic movement.

**Acceptance criterion** · Review matched windows and interpret confounders before expanding.

### Decisions and assumptions

INS-01 owns host and route mapping, INS-02 launch taxonomy and INS-03 reporting approvals. Assume access to baseline reporting until verified. Confirm hostname and editorial categories with Product, and analytics availability and retention with Security.

**Acceptance criterion** · Resolve decisions with product and editorial owners before launch.

### Insights acceptance

Require reviewed content, tested migration, valid public routes, useful device experience and agreed reporting. Approval needs a known article cohort, complete guide mapping, measured baseline plan and responsible reviewer.

**Acceptance criterion** · Attach evidence and record responsibility for the first post-launch review.

### PROPOSED ARCHITECTURE · Content categories

~~~mermaid
flowchart TD
    Hub["Insights"] --> Choose["Choosing a path"]
    Hub --> Apply["Applying"]
    Hub --> Finance["Funding and support"]
    Choose --> Careers["Career and course guides"]
    Choose --> Colleges["College and location guides"]
    Apply --> Exams["Exams and admission updates"]
    Apply --> Abroad["Study abroad"]
    Finance --> Aid["Scholarships and student resources"]
~~~

Categories follow the student decision. Tags can span several categories without duplicating an article.

### PROPOSED ARCHITECTURE · Publication lifecycle

~~~mermaid
flowchart LR
    Brief --> Draft --> Review --> Approved --> Published --> Recheck
    Review --> Revision --> Review
    Recheck --> Correction --> Review
~~~

A correction creates a reviewable revision. Preserve the stable public URL when the topic and audience stay the same.

## Worked example

**Pilot editorial brief** · Illustrative Kerala engineering guide

Question: Which engineering options in Kerala fit my intended programme and cost constraints? Scope: an intake year to be approved, applicable institutions in Kerala and comparison by programme-specific price and admissions criteria. Include a dated source for each material field, and explain why unknown fees remain absent.

Pass criteria: source dates and fee periods are visible, sample links resolve, methods let a reviewer reproduce inclusion, and the article provides mobile-friendly actions into approved public profiles or filters.

## Known limitations and recommendations

PARTIALLY IMPLEMENTED. Public Guides use source-controlled content. The broader Insights publishing and measurement system is PROPOSED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Validate two sample briefs with students and teaching or admissions reviewers.

## Sources and related documentation

- [next_frontend/src/app/guides/page.jsx](../next_frontend/src/app/guides/page.jsx)
- [next_frontend/src/app/guides/[slug]/page.jsx](../next_frontend/src/app/guides/%5Bslug%5D/page.jsx)
- [next_frontend/src/lib/data/guides.js](../next_frontend/src/lib/data/guides.js)
- [next_frontend/src/app/sitemap.js](../next_frontend/src/app/sitemap.js)
- [next_frontend/src/app/robots.js](../next_frontend/src/app/robots.js)

Prior planning reference: [PathUp Master Documentation v1.0/build-06.json](../PathUp%20Master%20Documentation%20v1.0/build-06.json).

[PathUp Core Technical Specification](04_PATHUP_CORE.md) · [PathUp CMS Specification](05_PATHUP_CMS.md) · [User Experience and Design System](11_UI_UX_DESIGN_SYSTEM.md) · [Completion checklist](README.md)
