# User Experience and Design System

Version 1.0 · Created 2026-11-30 · Updated 2026-11-30 · Documentation status: complete · Suggested review owner: Design owner

**Purpose and scope** · Specify accessible experience patterns for discovery, editorial and research tools.

**Current implementation status** · IMPLEMENTED in source for the shared palette, typography, providers and route-specific styles. Cross-product accessibility conformance is NOT VERIFIED.

## Contents

- [Shared design tokens](#shared-design-tokens)
- [Layout and page templates](#layout-and-page-templates)
- [Requirements and decision criteria](#requirements-and-decision-criteria)
- [Worked example](#worked-example)
- [Known limitations and recommendations](#known-limitations-and-recommendations)
- [Sources and related documentation](#sources-and-related-documentation)

## Shared design tokens

| CSS custom property | Declared value |
| --- | --- |
| --color-primary | #1f3d2b |
| --color-primary-light | #355e45 |
| --color-primary-dark | #14291c |
| --color-secondary | #2e5940 |
| --color-accent | #a67c52 |
| --color-sand | #e8dcc4 |
| --color-sand-light | #f6f1e5 |
| --color-bg | #f6f1e5 |
| --color-surface | #fcf9f2 |
| --color-text-primary | #142218 |
| --color-text-secondary | #3f4f44 |
| --color-text-muted | #6c7a70 |
| --color-border | #d9cbb0 |
| --font-family-base | 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif |
| --font-family-heading | 'Outfit', 'Inter', sans-serif |
| --spacing-xs | 0.25rem |
| --spacing-sm | 0.5rem |
| --spacing-md | 1rem |
| --spacing-lg | 1.5rem |
| --spacing-xl | 2rem |
| --spacing-2xl | 3rem |
| --spacing-3xl | 4rem |
| --spacing-4xl | 6rem |
| --radius-sm | 0.25rem |
| --radius-md | 0.5rem |
| --radius-lg | 1rem |
| --radius-xl | 1.5rem |
| --radius-full | 9999px |
| --shadow-sm | 0 1px 2px 0 rgb(0 0 0 / 0.05) |
| --shadow-md | 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1) |
| --shadow-lg | 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1) |
| --shadow-xl | 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1) |
| --transition-fast | 150ms cubic-bezier(0.4, 0, 0.2, 1) |
| --transition-normal | 300ms cubic-bezier(0.4, 0, 0.2, 1) |
| --transition-slow | 500ms cubic-bezier(0.4, 0, 0.2, 1) |

Body text uses Inter at a root size of 16px and line-height 1.5. Headings use Outfit, weight 700 and line-height 1.2. The font import requests Inter 400/500/600 and Outfit 500/700/800. The global container adjusts at 768px. Page CSS can override this baseline. Semantic success, warning and error colors require a documented cross-product mapping.

![PathUp color tokens with names and hex values](assets/ui/palette.svg)

The swatches reproduce the shared stylesheet. Pages can define local colors. Existing brand artwork is available in [next_frontend/public/new_logo.png](../next_frontend/public/new_logo.png).

## Layout and page templates

The global container caps width at 1280px, centers with automatic margins and uses 1rem horizontal padding, increasing to 2rem at 768px. The root shell places navigation, main content, footer, search modal and compare basket within shared providers. College listing needs visible active filters, sortable results and pagination. College detail groups identity, offerings and evidence. Course and career pages combine editorial context with onward discovery. Guides use a headline, sections and related navigation. Institutional routes switch to AcadamixLayout.

PROPOSED dashboard layouts should retain institution and batch context across roster, attendance, fees, staff and reports. On narrow screens keep names and attendance actions visible and scroll wide tables within a labelled region. Return focus to the triggering control after closing a modal. Announce form errors near their fields and asynchronous save results through a status region. Verify keyboard, zoom, contrast and screen reader order on each template.

### PROPOSED ARCHITECTURE · Responsive institution screen

~~~mermaid
flowchart LR
    n0["Institution and batch"] --> n1["Roster table"] --> n2["Attendance action"] --> n3["Save confirmation"]
~~~

Preserve context and row identity as the viewport narrows.

## Requirements and decision criteria

PROPOSED requirements and acceptance criteria below retain the prior master specification. Current implementation is identified in the baseline above.

### Design principles

Make educational choices understandable, dated and comparable. Use plain language and disclose important limits close to the decision. A good page lets a student explain what the information applies to and take a next step. Place caveats and dates where readers make decisions.

**Acceptance criterion** · Review representative student and editor tasks with users.

### Audience journeys

Map reader, student comparer, editorial reviewer and research verifier. Record entry, goal, decision and exit. Capture the main question, allowed actions and recovery from errors for each persona. Validate with moderated task walkthroughs.

**Acceptance criterion** · Confirm each prototype completes the intended journey without relying on hover.

### Information architecture

Separate college discovery, editorial guides and tools in the public navigation. Keep staff workspaces clearly scoped. Review labels against actual pages and top user tasks. Use breadcrumb or active indicators where they restore context.

**Acceptance criterion** · Test three navigation tasks and ambiguous labels.

### Public navigation

Provide mobile and desktop navigation, accessible search and clear active states. Public navigation should retain usable search and action paths on mobile. Verify accessible labels for controls and icon-only actions.

**Acceptance criterion** · Verify keyboard focus, route change and back navigation.

### Article landing layout

Prioritize the answer and primary action, then sources and context. Use an editorial wireframe for narrow and wide screens. Show a sample article wireframe with summary, byline and date, methodology, comparison table, sources and discovery CTA.

**Acceptance criterion** · Review a long title, wide table and incomplete source fixture.

### PROPOSED ARCHITECTURE · Article landing layout

~~~mermaid
flowchart LR
    n0["Heading and summary"] --> n1["Updated date and method"] --> n2["Article body"] --> n3["Related discovery"]
~~~

Prioritize the answer and primary action, then sources and context.

### College search layout

Keep filters, criteria summary, list and navigation visually connected. Explain how to clear filters. Make filter effects clear on mobile by showing active selections, result count and an obvious reset. Provide an alternative when results are empty.

**Acceptance criterion** · Test a narrow screen with multiple active filters and no results.

### College detail layout

Group overview, programmes, costs, admissions and related references. Show verification dates for material facts. Group high-impact fields by task. An absent fee should be labelled unavailable for that year, with appropriate link or next action.

**Acceptance criterion** · Review profile with absent fees, withdrawn content and several campuses.

### Comparison layout

Use consistent rows, visually aligned units and fallbacks for small screens. Preserve context when scrolling. Use row names as stable anchors and let readers distinguish tuition period from total fees. Verify the comparison on a touch screen.

**Acceptance criterion** · Compare three colleges with mixed fee scopes without hiding labels.

### Fee and cutoff tools

Pair inputs with units and data period. Place limitations beside results and use accessible tabular equivalents. Present sample size and relevant year beside results. Give no-results or insufficient-observation messages that explain user options.

**Acceptance criterion** · Review missing observations, no matches and sparse coverage.

### Sage design direction

Treat prior sage palette as a candidate. Define neutral backgrounds, text, accents, focus and critical colours by role. Select brand colours by semantic role and validate the visual contrast of text, links, focus and disabled states in actual components.

**Acceptance criterion** · Approve visual samples after contrast and usability review.

### Typography

Define scale and spacing for titles, sections, body, metadata and data tables. Preserve readability on small screens. Specify line height, readable text widths and treatment of data labels. Keep critical information legible under text zoom.

**Acceptance criterion** · Review common and long labels, zoom and translated terms if scoped.

### Spacing and layout

Define consistent gaps, content width and breakpoint transitions. Let components grow with text. Define reading column widths and responsive grid behaviour. Test how long titles, multiple filters and validation errors shift the layout.

**Acceptance criterion** · Verify long content at narrow, intermediate and wide sizes.

### Buttons and links

Distinguish page navigation and actions by semantic control. Use specific verbs and disabled-state explanations when useful. Use buttons for state changes and links for navigation. Include focus, active, hover, disabled and loading treatment with appropriate semantics.

**Acceptance criterion** · Confirm a keyboard user can distinguish action and destination.

### Forms and errors

Use labels, examples, field feedback and an error summary where appropriate. Retain user-entered data safely during failure. Associate each error with its input and preserve values across a failed submit when appropriate. Provide visible status updates after recovery.

**Acceptance criterion** · Review form submissions with missed required fields and a service interruption.

### Empty and loading states

Communicate initial loading, no data, failed retrieval and lack of permissions distinctly. Initial loading should maintain important context. A stale page should display only when it is safe and label relevant freshness.

**Acceptance criterion** · Test announcements and screen transitions without layout jumps.

### CMS workspace

Present content status, review responsibilities, working revision and next action in one consistent view. The editorial queue should show title, assignment, status, ages and filtering. A detail view must explain the currently allowed action.

**Acceptance criterion** · Walk draft, review and scheduled scenarios with an editor.

### CMS editor and preview

Organize editing, source evidence and preview without obscuring unsaved changes or revision status. Display latest persisted revision, pending edits, sources and preview status without combining draft and public state.

**Acceptance criterion** · Verify preview from a keyboard path and recover from a failed autosave.

### Research workbench

Place candidate, evidence and current public fact together. Show rationale and differences with text labels. Provide the candidate and public value together with source scope and observation date. Always expose review and conflict reasons as text.

**Acceptance criterion** · Review one approve, reject and conflict scenario on a small laptop.

### Accessibility baseline

Define keyboard order, visible focus, text alternatives, navigation landmarks and accessible dialogs. Test representative flows with keyboard and assistive technologies, including dialogs, pagination and scrollable comparisons.

**Acceptance criterion** · Complete end-to-end screen reader and keyboard checks on launch surfaces.

### Responsive tables

Prefer semantic tables for comparisons. Offer horizontal scroll or labelled cards where useful while preserving units. Keep unit labels and header association in every layout. Confirm missing values and truncation do not change meaning.

**Acceptance criterion** · Review large comparisons on a phone and at text zoom.

### Content voice

Use student-friendly educational language and avoid unsupported guarantees. Provide clear error, correction and privacy content. Use plain verbs and dates. Avoid implying an admissions prediction is a guarantee or outdated guidance is current.

**Acceptance criterion** · Review a representative article, predictor state and staff conflict notice.

### Images and icons

Use relevant assets with meaningful text alternatives where informative. Avoid conveying business status by colour alone. Document how decorative icons and informative images are treated. Avoid using generic imagery as a claim about a specific institution.

**Acceptance criterion** · Review informative, decorative and missing image states.

### Design tokens and components

Assign token semantics and component owners. Include variants, interaction states and accessible defaults. Keep ownership for input, buttons, feedback banners, content cards and tables. Record how variants and version changes are approved.

**Acceptance criterion** · Map approved designs to implementation contracts and verify reuse.

### Design QA process

Review state matrix by viewport and input method. Capture approved designs, exception and owner decisions. Build a matrix of component states, inputs and breakpoints, then review task-level outcomes. Archive evidence against the approved revision.

**Acceptance criterion** · Have product, design and quality review a pre-release prototype.

### Design assumptions

Initial audience and brand palette, multilingual scope and mobile usage patterns remain subject to validation. Test mobile readership and staff device scope before freezing design priorities. Treat palette and language scope as candidate decisions.

**Acceptance criterion** · Record owner and evidence plan for each design assumption.

### Decision log

UX-01 navigation, UX-02 design tokens, UX-03 accessibility target and UX-04 staff layouts await approval. Keep annotated prototypes and approval date in the design decision log. Note any pending evidence and accepted limitations.

**Acceptance criterion** · Review user evidence and sign off a versioned design baseline.

### Design acceptance

Require approved journeys and component states plus accessibility and content review evidence. Approval package includes navigation map, responsive and staff mockups, accessibility checks and content guidance.

**Acceptance criterion** · Use findings to prioritize fixes before engineering begins.

### Source · Component hierarchy

~~~mermaid
flowchart TD
    RootLayout --> AppProviders --> CompareProvider --> SearchProvider
    SearchProvider --> Institutional["AcadamixLayout on Campus and Solutions"]
    SearchProvider --> Public["Discovery shell"]
    Public --> Navbar
    Public --> Main
    Public --> Footer
    Public --> GlobalSearchModal
    Public --> CompareBasketBar
~~~

Both shells inherit the outer providers. The pathname determines the navigation and page chrome.

## Worked example

**Article wireframe** · Illustrative mobile reading order

Start with page context, article headline, summary, byline and date. Place a short methodology explanation before a comparison section and carry labels for cost basis and intake year. Follow with sources, related guidance and one prominent link to continue discovery.

Review at a narrow width and increased text size. A reader should find the applicability year, navigate via headings and reach a related Core profile using keyboard or touch.

## Known limitations and recommendations

IMPLEMENTED in source for the shared palette, typography, providers and route-specific styles. Cross-product accessibility conformance is NOT VERIFIED. Production acceptance: Not verified in the available repository.

**RECOMMENDATION** · Review representative student and editor tasks with users.

## Sources and related documentation

- [next_frontend/src/app/globals.css](../next_frontend/src/app/globals.css)
- [next_frontend/src/app/layout.js](../next_frontend/src/app/layout.js)
- [next_frontend/src/components/AppProviders.jsx](../next_frontend/src/components/AppProviders.jsx)
- [next_frontend/src/app/colleges/CollegeFinder.css](../next_frontend/src/app/colleges/CollegeFinder.css)
- [next_frontend/src/app/campus/CampusPortal.css](../next_frontend/src/app/campus/CampusPortal.css)

Prior planning reference: [PathUp Master Documentation v1.0/build-12.json](../PathUp%20Master%20Documentation%20v1.0/build-12.json).

[PathUp Core Technical Specification](04_PATHUP_CORE.md) · [PathUp CMS Specification](05_PATHUP_CMS.md) · [PathUp Insights and SEO Strategy](06_PATHUP_INSIGHTS.md) · [Completion checklist](README.md)
