# 11 — PathUp UI/UX Design System and Interface Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Overview](#2-executive-overview)
- [3. Brand Identity and Visual Direction](#3-brand-identity-and-visual-direction)
  - [3.1 Logo Usage](#31-logo-usage)
  - [3.2 Visual Direction](#32-visual-direction)
- [4. Design Principles and UX Philosophy](#4-design-principles-and-ux-philosophy)
- [5. User Groups and Interface Requirements](#5-user-groups-and-interface-requirements)
- [6. Information Architecture and Navigation](#6-information-architecture-and-navigation)
  - [6.1 PathUp Core Navigation](#61-pathup-core-navigation)
  - [6.2 Administrative Navigation](#62-administrative-navigation)
  - [6.3 Information Hierarchy](#63-information-hierarchy)
- [7. Design Tokens and Visual Foundations](#7-design-tokens-and-visual-foundations)
  - [7.1 Colour System](#71-colour-system)
  - [7.2 Typography System](#72-typography-system)
  - [7.3 Spacing System](#73-spacing-system)
  - [7.4 Border and Radius System](#74-border-and-radius-system)
  - [7.5 Elevation and Shadows](#75-elevation-and-shadows)
  - [7.6 Layering and Z-index](#76-layering-and-z-index)
- [8. Layout and Grid System](#8-layout-and-grid-system)
- [9. Responsive Design Architecture](#9-responsive-design-architecture)
- [10. Component Architecture](#10-component-architecture)
  - [10.1 Foundation Components](#101-foundation-components)
  - [10.2 Navigation Components](#102-navigation-components)
  - [10.3 Action Components](#103-action-components)
  - [10.4 Form Components](#104-form-components)
  - [10.5 Display Components](#105-display-components)
  - [10.6 Feedback Components](#106-feedback-components)
  - [10.7 Data Visualization Components](#107-data-visualization-components)
- [11. Page Templates and Layout Patterns](#11-page-templates-and-layout-patterns)
- [12. College and Course Discovery Interface Patterns](#12-college-and-course-discovery-interface-patterns)
  - [12.1 College Cards](#121-college-cards)
  - [12.2 College Listing](#122-college-listing)
  - [12.3 College Detail Page](#123-college-detail-page)
  - [12.4 Course Discovery](#124-course-discovery)
  - [12.5 College Comparison](#125-college-comparison)
- [13. Forms and Interaction Design](#13-forms-and-interaction-design)
- [14. Tables and Data-Dense Interfaces](#14-tables-and-data-dense-interfaces)
- [15. Interaction States and User Feedback](#15-interaction-states-and-user-feedback)
- [16. Accessibility Architecture](#16-accessibility-architecture)
- [17. Content and Information Design](#17-content-and-information-design)
- [18. Iconography, Illustrations and Media](#18-iconography-illustrations-and-media)
- [19. Motion and Animation Guidelines](#19-motion-and-animation-guidelines)
- [20. Design System Implementation Architecture](#20-design-system-implementation-architecture)
- [21. Design Token Implementation](#21-design-token-implementation)
- [22. UI Performance Considerations](#22-ui-performance-considerations)
- [23. Design Consistency and Governance](#23-design-consistency-and-governance)
- [24. Current Design Audit](#24-current-design-audit)
- [25. Implementation Status Matrix](#25-implementation-status-matrix)
- [26. UX Limitations and Design Technical Debt](#26-ux-limitations-and-design-technical-debt)
- [27. Design System Evolution Roadmap](#27-design-system-evolution-roadmap)
- [28. Design Decisions and Open Questions](#28-design-decisions-and-open-questions)
- [29. Glossary](#29-glossary)
- [30. References](#30-references)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp UI/UX Design System and Interface Architecture |
| **Document ID** | `PATHUP-DOC-11` |
| **Version** | `2.0` (Verified against `next_frontend/src/` and aligned with Docs 01, 04, and 08) |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Document Status** | Source-Verified Baseline — Cross-Product Accessibility & Visual Tokens Pending Formal Approval |
| **Intended Audience** | UI/UX Designers, Product Designers, Frontend Engineers, Design System Engineers, Product Managers, Software Architects, AI Coding Agents |
| **Scope** | Visual identity, design tokens, component architecture, page layouts, responsive behavior, accessibility, and styling governance across PathUp Core, CMS, Insights, Intelligence, and Institutional |
| **Related Documentation** | [01_PRODUCT_OVERVIEW.md](01_PRODUCT_OVERVIEW.md), [04_PATHUP_CORE_ARCHITECTURE.md](04_PATHUP_CORE_ARCHITECTURE.md), [08_DATABASE_DESIGN.md](08_DATABASE_DESIGN.md), `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `refference_docs/03_SYSTEM_ARCHITECTURE.md`, `refference_docs/05_PATHUP_CMS.md`, `refference_docs/06_PATHUP_INSIGHTS.md`, `refference_docs/07_PATHUP_INTELLIGENCE.md`, `refference_docs/09_SECURITY_ARCHITECTURE.md`, `refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md`, `refference_docs/11_UI_UX_DESIGN_SYSTEM.md` |

---

## 2. Executive Overview

The **PathUp UI/UX Design System** defines the shared visual foundations, interaction contracts, and frontend component architecture powering the PathUp education ecosystem.

### Products Covered and Multi-Surface Philosophy
PathUp serves fundamentally different audiences who cannot share identical layouts or information density:
1. **PathUp Core (Student Discovery — IMPLEMENTED)**: Warm, approachable **Forest Green on Sand Beige** interface (`#1f3d2b` on `#f6f1e5`/`#fcf9f2`) built for stress-free browsing, comparison, and zero-login calculators.
2. **PathUp Institutional (`PathUp Acadamix` / `Campus` — PARTIALLY IMPLEMENTED)**: High-contrast **Dark Forest Enterprise** shell (`.ax-app`, `#14291c` / `#1f3d2b` surfaces with `#e8dcc4` sand accents) tailored for faculty attendance marking, batch tables, and B2B onboarding.
3. **PathUp Insights (Editorial Guides — PARTIALLY IMPLEMENTED)**: Long-form reading layout (`/guides`, `/guides/[slug]`) prioritizing typographic legibility, TOC navigation, and onward college discovery.
4. **PathUp CMS (IMPLEMENTED Baseline / PROPOSED Editorial UI)**: Currently uses Django Jazzmin (`darkly` theme) for catalog management; dedicated editorial authoring/review UI is **PROPOSED**.
5. **PathUp Intelligence (PROPOSED)**: High-density research validation and diff-review workbench (currently CLI scripts only; no UI implemented).

### Current Maturity vs. Target Direction
- **Existing Implementation**: Shared CSS custom properties in `next_frontend/src/app/globals.css`, dual-shell switching in `AppProviders.jsx`, Lucide iconography (`lucide-react`), and domain-specific feature styles (`CollegeFinder.css`, `CampusPortal.css`, `AcadamixGlobals.css`). However, styling is fragmented across 5 methods (CSS tokens, route CSS files, CSS Modules, Tailwind v4 utilities, and inline `style={{}}` blocks), semantic/z-index tokens are missing, and residual blue/purple/slate colors appear on legacy pages.
- **Target Design System**: Consolidate tokens (adding semantic status, z-index, and dark-shell theme variables), build an accessible shared UI primitive layer, enforce WCAG 2.1 AA contrast/keyboard standards, and preserve distinct layout densities per product.

```mermaid
flowchart TB
    subgraph Foundations["Shared Design System Foundations"]
        Brand["Brand Identity (PathUp + Forest/Sand Palette)"]
        Tokens["Design Tokens (Color, Type, Spacing, Radius, Shadow, Z-Index)"]
        A11y["Accessibility & Interaction Standards (WCAG AA Target)"]
    end

    subgraph Surfaces["Product-Specific Interface Shells"]
        CoreUI["PathUp Core\n(Light Sand Shell, Discovery & Tools)"]
        InsightsUI["PathUp Insights\n(Editorial Reading & Citation Shell)"]
        InstUI["PathUp Institutional (Acadamix)\n(Dark Forest Enterprise Shell, Dense Tables)"]
        CMSUI["PathUp CMS\n(Django Jazzmin Today -> Editorial Workspace PROPOSED)"]
        IntelUI["PathUp Intelligence\n(Research & Diff Workbench PROPOSED)"]
    end

    Foundations --> CoreUI & InsightsUI & InstUI & CMSUI & IntelUI
```

---

## 3. Brand Identity and Visual Direction

### 3.1 Logo Usage

Verified assets in the repository:
- **Primary Web Logo**: `next_frontend/public/new_logo.png` (241 KB PNG). Used across student `Navbar.jsx` (`40×40`), `Footer.jsx` (`40×40`), `AcadamixNavbar.jsx` (`36×36`), and `AcadamixFooter.jsx` (`40×40`).
- **Admin Logo**: `Path_Up/pathup_backend/static/img/pathup_logo.png`. Used by Django Jazzmin (`site_logo`, `login_logo`, `site_icon`).
- **Favicon**: `next_frontend/src/app/favicon.ico`.
- **Leftover Template Assets (Cleanup Needed)**: `next.svg`, `vercel.svg`, `react.svg`, `globe.svg`, `file.svg`, `window.svg` in `next_frontend/public/`, and `vite.svg` in `public/`.

| Usage Context | Verified Implementation | Recommended Standards (**PROPOSED**) |
|---|---|---|
| **Light-Background Usage** | `new_logo.png` rendered directly on `#f6f1e5` (`Navbar.css`, `height: 44px; width: auto`) paired with Outfit 800 `#1f3d2b` wordmark `"PathUp"`. | Minimum height `32px` (mobile) / `40px` (desktop); maintain clear space ≥ `0.5×` logo height. |
| **Dark-Background Usage** | `AcadamixNavbar.css` applies `filter: brightness(0) invert(1)` to `new_logo.png` on `#1f3d2b` and pairs it with white `"PathUp"` + sand pill `"Acadamix"`. | Replace CSS invert filter with a dedicated vector SVG light-mode/dark-mode logo pair for crisp rendering. |
| **Secondary / Product Badge** | `PathUp Acadamix` appends an uppercase sand badge (`#e8dcc4` bg, `#1f3d2b` text). | Extend badge pattern cleanly only if other external products require distinct branding. |
| **Incorrect Usage** | No formal brand book exists yet. | **Do not** stretch aspect ratio, apply low-contrast gradients over the mark, or ship leftover template SVGs in UI. |

### 3.2 Visual Direction
PathUp's visual identity centers on **academic trust and natural warmth**—replacing typical SaaS neon-blue gradients with **Forest Green (`#1f3d2b`)** and **Warm Sand (`#e8dcc4` / `#f6f1e5`)**, paired with **Outfit** display headings and **Inter** body typography:
- **Student-Facing (`Core`, `Insights`)**: Calm, editorial, approachable—light sand canvas (`#f6f1e5`), crisp off-white cards (`#fcf9f2` / `#ffffff`), generous whitespace, and clear visual hierarchy without corporate stiffness.
- **Institution & Staff-Facing (`Institutional`, `CMS`, `Intelligence`)**: Operational clarity—structured surfaces, higher data density, clear action/status indicators, and restrained motion.

*(Note: `PathUP_Website_Evaluation.txt` describes an earlier blue glassmorphism aesthetic that has since been superseded by the Forest Green & Sand palette in `globals.css`, though isolated blue/purple leftovers remain in `guides/page.jsx` and `guides/[slug]/page.jsx`.)*

---

## 4. Design Principles and UX Philosophy

| Principle | Practical Application in PathUp | Codebase Evidence / Gap |
|---|---|---|
| **1. User-First & Ungated Utility** | Students access College Finder, Predictor, Fee Atlas, and Calculators immediately without login walls. | Implemented in `/predictor`, `/fee-atlas`, `/tools/*`. |
| **2. Information Clarity & Dated Context** | Disclose fee basis (`Total Course` vs. `Per Year`), quota (`AI`/`HS`/`OS`), and sample vs. live state beside results. | Implemented in `/fee-atlas` and `/predictor`; **missing** on mocked `/colleges/[slug]` tabs (`PlacementsTab`, `CutoffsTab`). |
| **3. Reduced Cognitive Load** | Break dense college profiles into 10 focused tabs; group tools into single-purpose shells (`ToolShell`). | Implemented in `CollegeDetailClient.jsx` and `ToolShell.jsx`. |
| **4. Consistent & Honest Feedback** | Never silently swallow errors or render fake success/placeholder data indistinguishable from live records. | **Gap**: `CollegeSidebar.jsx` shows success on failed correction POST; `api.js` serves silent dummy colleges offline. |
| **5. Product-Appropriate Density** | Student discovery favors breathable cards; institutional attendance (`/campus`) favors tabular rows with bulk toggles. | Implemented via `AppProviders` shell switching. |
| **6. Mobile-First & Keyboard Inclusive** | Filter drawers, sticky compare baskets, and responsive tables must work via touch and keyboard without relying on hover. | **Gap**: `Navbar` uses hover mega-menus (`onMouseEnter`) alongside click; only 1 `focus-visible` rule exists across codebase. |

---

## 5. User Groups and Interface Requirements

| User Group | Primary Goals & Common Tasks | Device Context (Assumed Until Validated) | Key Interface & Accessibility Requirements |
|---|---|---|---|
| **Higher-Secondary & UG Students** | Search colleges, estimate rank chances, compare fees, run CGPA/attendance calculators, read guides. | Mobile-heavy (smartphones on variable networks) + desktop. | Fast first paint, zero-login flows, thumb-friendly filters/drawers, simple plain-English labels, clear empty states. |
| **Parents & Guardians** | Verify total 4-year tuition + loan EMI, check NAAC/NBA/ownership legitimacy, compare safety/hostels. | Mobile & tablet/desktop. | Readable font sizes (`>= 16px` body), high contrast, transparent annual-vs-total fee labels, zero misleading placeholders. |
| **Institution Administrators** | Manage institution setup, batches, rosters, 75% shortage exports, and onboarding requests. | Desktop/laptop primary; tablet secondary. | Persistent institution/batch context, bulk CSV export, clear error summaries, accessible multi-column tables. |
| **Teachers & Faculty** | Mark period-wise attendance (`Present`/`Absent`/`Late`) rapidly during/after class. | Mobile/tablet in classrooms + desktop. | One-tap bulk marks ("Mark All Present"), sticky student names on narrow screens, unmistakable save confirmation. |
| **Content Authors, Editors & Reviewers (`CMS`)** | Draft guides, attach dated citations, review diffs, preview drafts, publish/rollback revisions (**PROPOSED**). | Desktop/laptop. | Split editor/citation view, explicit draft-vs-published badges, keyboard shortcuts, collision warnings. |
| **Data Researchers (`Intelligence`)** | Inspect scraped/imported candidate facts alongside live Core values and source URLs (**PROPOSED**). | Desktop/wide screens. | Side-by-side diff tables, provenance links, explicit conflict/reject reason controls. |

---

## 6. Information Architecture and Navigation

### 6.1 PathUp Core Navigation
- **Primary Desktop Navbar (`Navbar.jsx`)**:
  - Brand (`/`), **Colleges** mega-menu (`All Indian Colleges`, `Fee Atlas`, `Browse by Course`, `Cutoff & Rank Predictor`, `Compare Colleges`, 8 `INDIA_STREAMS`, top 6 cities, top 4 states), **Tools** mega-menu (6 student tools + `/tools`), direct **Predictor** (`/predictor`), **For Institutions** (`/solutions`), **Learn** dropdown (`Entrance Exams`, `Courses`, `Career Paths`, `Guides & Insights`, `Scholarships`, `Admissions`, `About PathUp`).
  - Right Utility Actions: `Search... (Ctrl K)` trigger, conditional Compare pill (when `>= 2` colleges selected), `Counsellor` CTA (`/admissions`).
- **Mobile Navigation (`Navbar.jsx`)**: Slide/drawer menu with Search button, 3 accordions (`Colleges`, `Student Tools`, `Learn & Explore`), flat links (`Cutoff Predictor`, `PathUp for Institutions`), and `Talk to Counsellor` CTA.
- **Secondary & Utility Navigation**: Sticky `CompareBasketBar` (bottom dock), `CollegeDetailClient` 10-tab sticky strip, `ToolShell` back-link + related tools sidebar, and `Footer.jsx` (4 link groups: `Indian Colleges`, `Student Tools`, `Explore`, `Locations`).
- **Gaps Identified**: No breadcrumb component exists on nested routes (`/colleges/[slug]`, `/courses/[slug]/[state]`, `/guides/[slug]`); `/ambassador` is not linked in the primary Navbar or Footer.

### 6.2 Administrative Navigation
- **PathUp Institutional (`AcadamixNavbar.jsx` + `AcadamixFooter.jsx`)**:
  - Activated automatically by `AppProviders.jsx` on `/solutions*` and `/campus*`.
  - Dark Forest Enterprise top bar: `PathUp Acadamix` brand, `Overview` (`/solutions`), `Products` mega-dropdown (6 module anchors), `Attendance Portal` (`/campus`), `Resources` (`#request-demo`), `PathUp for Students →` (`/`), `Request Demo` CTA.
  - **Proposed Evolution**: When authenticated institutional workspaces expand beyond Attendance to Fees, Timetables, Staff, and Placements, transition `/campus` into a left-sidebar workspace (`Institution` + `Academic Year` switcher at top) while keeping `/solutions` as the public B2B marketing landing page.
- **PathUp CMS (`Django Jazzmin`)**: Currently uses Django Admin grouped sidebar (`College Core Data`, `Academic Structure`, `Admissions & Career`, `Campus & Facilities`, `Media & Reviews`). Proposed Editorial CMS and Intelligence workbenches should use task-oriented queues (`Drafts`, `Review Queue`, `Published`, `Corrections` for CMS; `Sources`, `Candidates`, `Conflicts`, `Handoffs` for Intelligence) rather than sharing one generic sidebar.

### 6.3 Information Hierarchy

```mermaid
flowchart TB
    Root["AppProviders (CompareProvider + SearchProvider)"]
    Root -->|"Public routes"| CoreNav["Core Shell (Navbar + Footer + GlobalSearchModal + CompareBasketBar)"]
    Root -->|"/solutions* & /campus*"| InstNav["Institutional Shell (AcadamixNavbar + AcadamixFooter)"]

    CoreNav --> Home["/ (Homepage)"]
    CoreNav --> Colleges["/colleges -> /colleges/[slug]"]
    CoreNav --> Tools["/tools -> /tools/* & /fee-atlas & /predictor"]
    CoreNav --> Learn["/courses, /careers, /exams, /scholarships, /guides"]
    CoreNav --> Compare["/compare (and CompareModal)"]

    InstNav --> Sol["/solutions (Acadamix Overview & Lead Form)"]
    InstNav --> Campus["/campus (Attendance Portal -> Planned Workspace Sidebar)"]

    Admin["/admin (Django Jazzmin — Internal Staff Only)"]
    Admin -.->|"PROPOSED Split"| CMSNav["CMS Editorial Workspace"]
    Admin -.->|"PROPOSED Split"| IntelNav["Intelligence Review Workbench"]
```

---

## 7. Design Tokens and Visual Foundations

### 7.1 Colour System

#### Verified Existing Tokens (`next_frontend/src/app/globals.css`)

| Token Name | Verified Value | Role / Usage | Contrast & Notes |
|---|---|---|---|
| `--color-primary` | `#1f3d2b` | Forest Green: primary CTAs, brand mark, active badges, headings | High contrast (`>11:1`) against `#f6f1e5` and `#fff`. |
| `--color-primary-light` | `#355e45` | Hover/gradient accent green | Verify contrast when used for small text on `#e8dcc4`. |
| `--color-primary-dark` | `#14291c` | Deep Forest: hover states, active tabs, Institutional `.ax-app` base background | Very high contrast with `#f6f1e5` / `#e8dcc4`. |
| `--color-secondary` | `#2e5940` | Mid Forest: secondary accents, gradient pairs, meta labels | Verify AA (`4.5:1`) on `#e8dcc4`. |
| `--color-accent` | `#a67c52` | Warm Sand Ochre: decorative accent, category highlights | **Low contrast** on `#f6f1e5` / `#ffffff` for small text—restrict to borders/icons/large accents or darken. |
| `--color-sand` | `#e8dcc4` | Sand Beige: subtle cards, secondary pills, dark-mode primary button fill (`Acadamix`) | High contrast with `#1f3d2b` text. |
| `--color-sand-light` | `#f6f1e5` | Warm Alabaster: primary page background (`--color-bg`) and dark-mode primary text | Core light canvas. |
| `--color-bg` | `#f6f1e5` | Alias for `--color-sand-light` | Page canvas. |
| `--color-surface` | `#fcf9f2` | Elevated surface: cards, modals, inputs | Subtle warmth over `#ffffff`. |
| `--color-text-primary` | `#142218` | Primary body and heading text | Exceeds WCAG AAA against `#f6f1e5` / `#fcf9f2`. |
| `--color-text-secondary` | `#3f4f44` | Secondary descriptions, nav links | Strong contrast on `#f6f1e5` / `#fcf9f2`. |
| `--color-text-muted` | `#6c7a70` | Placeholders, captions, muted metadata | **Verify WCAG AA (`4.5:1`)**—borderline on `#e8dcc4` sand backgrounds. |
| `--color-border` | `#d9cbb0` | Card borders, dividers, input borders | Structural border token. |

#### Proposed Semantic & Dark-Theme Tokens (Missing from `globals.css`)
Currently, semantic colors are hardcoded ad-hoc across components (e.g., `#059669`/`#10B981`, `#D97706`/`#F59E0B`, `#E11D48`). The following consolidated tokens are **PROPOSED** for addition to `globals.css`:

| Proposed Token | Proposed Value (Light / Dark) | Usage |
|---|---|---|
| `--color-success` / `--color-success-bg` | `#047857` / `#ECFDF5` | Safe predictor band, eligible attendance, verified/saved confirmation (`#047857` gives stronger AA contrast than `#10B981` on white). |
| `--color-warning` / `--color-warning-bg` | `#B45309` / `#FFFBEB` | Moderate/Ambitious bands, deadline cautions, stale-data warnings. |
| `--color-error` / `--color-error-bg` | `#BE123C` / `#FFF1F2` | Attendance shortage (`<75%`), form validation errors, outage banners. |
| `--color-info` / `--color-info-bg` | `#1F3D2B` / `#E8DCC4` | Neutral informational callouts (replacing legacy `blue-500` / `blue-100` in `/guides`). |
| `--ax-bg` / `--ax-surface` / `--ax-border` | `#14291c` / `#1f3d2b` / `rgba(232,220,196,0.16)` | Formalize `AcadamixGlobals.css` hardcoded hex overrides into theme tokens. |

### 7.2 Typography System

Verified in `next_frontend/src/app/globals.css`:
- **Base Font (`--font-family-base`)**: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` (weights imported: `400, 500, 600`).
- **Heading Font (`--font-family-heading`)**: `'Outfit', 'Inter', sans-serif` (weights imported: `500, 700, 800`).
- **Root Base**: `16px` (`1rem`), `line-height: 1.5`; Headings default to `font-weight: 700`, `line-height: 1.2`.

| Role | Font Family | Implemented Pattern | Proposed Standardized Token |
|---|---|---|---|
| **Display / Hero (`h1`)** | `Outfit` | `clamp(1.75rem, 3.4vw, 2.75rem)` (`Solutions`/`Campus`) or Tailwind `text-4xl md:text-6xl lg:text-7xl` (`Home`) | `--text-display`: `clamp(2rem, 4vw, 3.25rem)` / `lh 1.15` / `700–800` |
| **Section Heading (`h2`)** | `Outfit` | `1.25rem`–`2rem`, weight `700`–`800` | `--text-h2`: `clamp(1.5rem, 2.5vw, 2rem)` / `lh 1.2` / `700` |
| **Card / Subheading (`h3`)** | `Outfit` | `1.05rem`–`1.25rem`, weight `700`–`800` | `--text-h3`: `1.125rem`–`1.25rem` / `lh 1.3` / `700` |
| **Body Copy** | `Inter` | `1rem` (`16px`), `line-height: 1.5`–`1.7` | `--text-base`: `1rem` / `lh 1.6` / `400` |
| **UI Label / Nav / Button** | `Inter` | `0.85rem`–`0.95rem`, weight `500`–`700` | `--text-sm`: `0.875rem` / `lh 1.4` / `500–600` |
| **Caption / Badge / Table Header** | `Inter` | `0.72rem`–`0.8rem`, weight `600`–`700`, uppercase tracking | `--text-xs`: `0.75rem` / `lh 1.35` / `600–700` |
| **Tabular Numbers (`PROPOSED`)** | `Inter` (`font-variant-numeric: tabular-nums`) | Not yet standardized | Required for fees, ranks, percentages, and attendance counts. |

### 7.3 Spacing System

Verified in `globals.css` (4px/8px-aligned `rem` scale):

| Token | Value | Pixel Equivalent (at 16px) | Typical Usage |
|---|---|---|---|
| `--spacing-xs` | `0.25rem` | `4px` | Tight icon-text gaps, badge padding |
| `--spacing-sm` | `0.5rem` | `8px` | Inline button gaps, form label margins |
| `--spacing-md` | `1rem` | `16px` | Base container padding (mobile), grid gaps, card inner gaps |
| `--spacing-lg` | `1.5rem` | `24px` | Standard card padding (`1.5rem`), section element spacing |
| `--spacing-xl` | `2rem` | `32px` | Desktop container padding (`>=768px`), major layout gaps |
| `--spacing-2xl` | `3rem` | `48px` | Section vertical padding |
| `--spacing-3xl` | `4rem` | `64px` | Hero / feature section spacing |
| `--spacing-4xl` | `6rem` | `96px` | Large landing page vertical rhythm |

### 7.4 Border and Radius System
- **Verified Radii (`globals.css`)**: `--radius-sm` (`0.25rem`), `--radius-md` (`0.5rem`), `--radius-lg` (`1rem`), `--radius-xl` (`1.5rem`), `--radius-full` (`9999px` — used heavily for pills, search bars, and primary buttons).
- **Borders & Dividers**: Standard `1px solid var(--color-border)` (`#d9cbb0`) on light surfaces; `1px dashed #d9cbb0` in `CollegeSidebar` and `Courses` lists; `1px solid rgba(232, 220, 196, 0.14–0.28)` on dark `.ax-app` surfaces.

### 7.5 Elevation and Shadows
Verified in `globals.css`:
- `--shadow-sm`: `0 1px 2px 0 rgb(0 0 0 / 0.05)` (cards, inputs)
- `--shadow-md`: `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)` (elevated cards, dropdown triggers)
- `--shadow-lg`: `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` (mega-menus)
- `--shadow-xl`: `0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)` (`GlobalSearchModal`)
- **Focus Indicators (`PROPOSED` Standard)**: `outline: 2px solid var(--color-primary); outline-offset: 2px;` (light) and `#e8dcc4` (dark `.ax-app`).

### 7.6 Layering and Z-index
Currently **unstandardized** in CSS (ad-hoc numbers `0`–`9999` cause fragile overlaps—for example `CollegeFinder.css` mobile filter drawer uses `1000`/`1001`, competing with `CourseCompareModal` at `1000` and `CompareBasketBar` at `950`).

| Layer | Current Verified `z-index` | Proposed Token (`--z-*`) |
|---|---|---|
| Base / Decorative shapes | `0`–`2` | `--z-base: 0` |
| Sticky section headers / tabs | `10`–`100` (`CollegeDetailClient` tab strip `100`) | `--z-sticky: 100` |
| Sticky Navbar (`Navbar`, `AcadamixNavbar`) | `500` | `--z-navbar: 500` |
| Navbar Mega-Menus / Dropdowns | `600` | `--z-dropdown: 600` |
| Sticky Bottom Compare Basket | `950` | `--z-dock: 700` |
| Mobile Filter Drawers / Overlays | `999`–`1001` (`CollegeFinder.css`) | `--z-drawer: 800` |
| Modals (`CourseCompare`, `GlobalSearch`, `CompareModal`) | `1000`, `1200`, `9999` | `--z-modal: 900` |
| Toasts / Live Announcements (`PROPOSED`) | None | `--z-toast: 1000` |

---

## 8. Layout and Grid System

- **Global Container (`globals.css`)**: `.container` sets `width: 100%; max-width: 1280px; margin: 0 auto; padding: 0 1rem;` (`2rem` horizontal padding at `@media (min-width: 768px)`). Note: `CompareBasketBar` uses `1240px` and `/guides` uses Tailwind `max-w-7xl` (`1280px`) / `max-w-5xl` (`1024px`).
- **Product-Specific Layout Patterns**:
  1. **Public Discovery (`Core`)**: Full-bleed hero banner -> centered `.container` -> 2-column sidebar + results grid (`/colleges`: `280px` filter sidebar + fluid card grid; `/colleges/[slug]`: `1fr 300px` main tabs + sticky sidebar).
  2. **Editorial (`Insights` / `/guides`)**: Narrow optimal reading measure (`max-w-5xl` article container with main prose column + sticky `TableOfContents` sidebar).
  3. **Student Calculators (`ToolShell`)**: Split workspace (`1fr` calculator card + math steps/FAQ on left, `Try These Next` related-tools aside on right).
  4. **Institutional Operations (`Acadamix` / `/campus`)**: Full-width KPI strip -> asymmetric 2-column workspace (wide marking table on left + `75% Eligibility Tracker` & `Recent Sessions` cards on right).
  5. **Proposed CMS & Intelligence Workbenches**: Queue list + detail split or 3-pane evidence-candidate-diff layout (`refference_docs/11_UI_UX_DESIGN_SYSTEM.md`).

---

## 9. Responsive Design Architecture

Inspection of `@media` queries across `next_frontend/src/` reveals **fragmented breakpoint values** (`480px`, `600px`, `640px`, `768px`, `900px`, `960px`, `991px`/`992px`, `1024px`) mixed with Tailwind v4 defaults.

### Consolidated Breakpoint Architecture

| Tier | Current Observed Queries | Proposed Standard Scale (`PROPOSED`) | Layout & Component Adaptation |
|---|---|---|---|
| **Mobile (Base)** | `< 480px` / `< 600px` / `< 640px` | `< 640px` (Base mobile-first) | Single-column grids; hamburger nav drawer; full-screen mobile filter drawer (`CollegeFinder`); stacked action buttons; compact `CompareBasketBar`. |
| **Tablet / Small** | `640px`, `768px` | `>= 640px` (`sm`) & `>= 768px` (`md`) | `.container` padding grows `1rem -> 2rem`; 2-column card grids; horizontal-scroll table wrappers appear. |
| **Desktop** | `900px`, `960px`, `992px`, `1024px` | `>= 1024px` (`lg`) | Desktop mega-menu navbar active (currently switches at `992px`); persistent left filter sidebar (`/colleges`); 2-column detail + sticky sidebar; 3–4 column grids. |
| **Large Desktop** | `1280px` container cap | `>= 1280px` (`xl`) | Centered `1280px` max-width container; wide comparison tables and admin diff queues. |

```mermaid
flowchart LR
    Mobile["Mobile (<640px)\n1-col cards, Drawer nav,\nFilter modal, Scrollable tables"] -->|"640px - 1023px"| Tablet["Tablet (768px)\n2-col grids, 2rem padding,\nSticky compare bar"]
    Tablet -->|">=1024px"| Desktop["Desktop (1024px-1280px)\nMega-menu navbar, Persistent sidebar,\nMulti-pane Campus & Detail grids"]
```

- **Mobile Institutional Usability**: `/campus` tables require horizontal scroll containers with sticky student name/roll-number columns on narrow screens so faculty can mark `Present`/`Absent`/`Late` without losing row context.

---

## 10. Component Architecture

### Component Taxonomy & Ownership

```mermaid
flowchart TB
    subgraph Shared["Shared Across All Products"]
        F["Foundations: Container, Typography, Lucide Icons"]
        Act["Actions: Primary/Secondary Pill Buttons, Links"]
        Frm["Forms: Input, Select, Textarea, Field Error (PROPOSED unified)"]
        Fdbk["Feedback: Loaders, Empty States, Error Banners, Modals"]
    end

    subgraph CoreOnly["PathUp Core & Insights Components"]
        CNav["Navbar, Footer, GlobalSearchModal, CompareBasketBar"]
        CCards["CollegeCard, StreamCard, GuideCard, ToolShell"]
        CModals["CompareModal, CourseCompareModal, Gallery Lightbox"]
        CTabs["CollegeHero, CollegeActionStrip, CollegeSidebar, 10 Detail Tabs"]
    end

    subgraph InstOnly["PathUp Institutional (Acadamix) Components"]
        INav["AcadamixNavbar, AcadamixFooter, AcadamixLayout"]
        IWork["Attendance Marking Grid, Eligibility Tracker, Module Filter Pills"]
    end

    Shared --> CoreOnly & InstOnly
```

### 10.1–10.7 Component Catalog (Verified vs. Proposed)

| Category | Component / Pattern | Status | Verified Location & Notes | Variants / States / A11y / Responsive Notes |
|---|---|---|---|---|
| **10.1 Foundation** | `.container`, Typography, `lucide-react` icons, `PageTransition` | **IMPLEMENTED** | `globals.css`, `PageTransition.jsx` | Missing `prefers-reduced-motion` guard; inline `font-sans` override in `CollegeDetailClient`. |
| **10.2 Navigation** | `Navbar`, `AcadamixNavbar`, `Footer`, `AcadamixFooter`, `CollegeDetailClient` tabs | **IMPLEMENTED** | `components/Navbar.jsx`, `pathup_Acadamix/components/` | Desktop mega-menu + mobile accordion drawer; **Gap**: hover triggers need clean keyboard focus management; no `Breadcrumb` component exists. |
| **10.2 Navigation** | `Pagination` | **PARTIALLY IMPLEMENTED** | `LoadMoreColleges.jsx` (offset button); `guides/page.jsx` (static dummy buttons!) | Replace static pagination buttons in `/guides` with real interactive pagination. |
| **10.3 Actions** | Primary/Secondary Pill Buttons, Filter Pills, `Compare` toggle buttons | **PARTIALLY IMPLEMENTED** | Reimplemented per CSS file (`.btn-primary`, `.sol-primary-btn`, `.campus-save-btn`, inline styles) | **Gap**: No shared `<Button>` primitive; inconsistent padding/colors; `Apply Now` & `Brochure` buttons have no click handlers. |
| **10.4 Forms** | Search inputs, Select dropdowns, Range slider (`/fee-atlas`), Textarea (`/solutions`) | **PARTIALLY IMPLEMENTED** | `GlobalSearchModal`, `FilterSidebar`, `FeeAtlas`, `Predictor`, `CampusPortal`, `Solutions`, `Ambassador` | **Gap**: No shared `<Input>`/`<Select>`/`<FormField>` primitives; `/solutions` lacks `<label>` tags; no shared inline validation UI; no DatePicker/FileUpload primitives yet. |
| **10.5 Display** | College cards, Module cards, Guide cards, KPI cards, Accordions (`FAQSection`, `Acadamix` FAQ), Tables (`/campus`, `/compare`) | **IMPLEMENTED** | `LoadMoreColleges`, `Solutions`, `guides/page.jsx`, `campus/page.jsx`, `compare/page.jsx` | `campus-table` uses semantic `<table>`; `FAQSection` has `focus-visible`; no shared `<Card>`, `<Badge>`, or `<Table>` wrapper yet. |
| **10.6 Feedback** | `Loader2` spinners, Empty state cards, `GlobalSearchModal`, `CompareModal`, `CourseCompareModal` | **PARTIALLY IMPLEMENTED** | `FeeAtlas`, `Predictor`, `CoursesAndFeesTab`, modals | **Gap**: No shared `<Modal>` with focus-trapping; no `<Skeleton>`, `<Toast>`, `<Alert>`, or `<ConfirmDialog>` primitives; silent failure in `CollegeSidebar`. |
| **10.7 Data Viz** | `campus-kpi-card` metric cards, Fee Atlas state median cards, Export CSV button | **IMPLEMENTED** (Basic) / **PROPOSED** (Charts) | `campus/page.jsx`, `fee-atlas/page.jsx` | No charting library installed (`package.json`); charts/analytics dashboards are **PROPOSED** (`CAMPUS_MODULES_UPCOMING`). |

---

## 11. Page Templates and Layout Patterns

| Product | Page / Template | Status | Structure & Sections | Empty / Loading / Error & Responsive Behavior |
|---|---|---|---|---|
| **Core** | Homepage (`/`) | **IMPLEMENTED** | Hero + search bar + floating cards -> Stream grid (8) -> Fee Atlas degree strip -> Tools strip -> Articles & Alerts -> FAQs | Client-rendered; responsive 2-col -> 1-col collapse at `<=992px`/`768px`. |
| **Core** | College Listing (`/colleges`) | **IMPLEMENTED** | `FinderHeroAndQuickStrips` -> `FilterSidebar` (left) + `LoadMoreColleges` grid (right) | SSR initial 30; **Gap**: `api.js` renders silent dummy colleges if offline; mobile filter converts to fixed drawer. |
| **Core** | College Detail (`/colleges/[slug]`) | **IMPLEMENTED** (Shell) / **PARTIALLY IMPLEMENTED** (Tabs) | `CollegeHero` -> `CollegeActionStrip` -> 10-tab sticky card + `CollegeSidebar` -> `RelatedColleges` | 404 via `notFound()`; Courses/Gallery have empty states; 7 tabs/widgets display hardcoded mocks. |
| **Core** | Compare (`/compare`) | **IMPLEMENTED** | Quick-add search -> 4-tab comparison table (Overview, Fees, Placements, Facilities Matrix) | Horizontal scroll table on mobile; handles `<2` colleges with prompt. |
| **Core** | Fee Atlas & Predictor | **IMPLEMENTED** | Degree/Exam hero form -> Budget slider / Band tabs (`Safe`/`Moderate`/`Ambitious`) -> Result cards | `Loader2` spinner, empty-filter reset CTA, labelled sample-data note when DB unseeded. |
| **Core** | Student Tools (`/tools/*`) | **IMPLEMENTED** | `ToolShell`: Hero -> Input & Output card + Math explanation + FAQs + Related Tools aside | Single-column below `900px`; instant client feedback. |
| **Insights** | Guides (`/guides`, `/guides/[slug]`) | **IMPLEMENTED** (Static) / **PROPOSED** (CMS) | Hero -> `FeaturedGuides` -> Category pills (non-functional today) -> Article grid + Popular list; Article adds `ReadingProgress` + `TableOfContents` | **Proposed**: Add visible "Last Verified Date", source citations block, and working category filters. |
| **Institutional** | Solutions (`/solutions`) & Portal (`/campus`) | **IMPLEMENTED** (Attendance MVP) | Dark Forest `.ax-app` hero -> KPI strip -> Marking grid + Eligibility tracker & Session log -> Onboarding form | Demo mode works offline; live mode syncs via `/api/campus/*`; collapses to 1-col at `960px`/`900px`. |
| **Institutional** | Fees, Receipts, Student/Staff Management | **PROPOSED** | Tenant sidebar + batch/year header + paginated tables + payment/receipt drawers | Not implemented; must follow Section 14 table & confirmation standards. |
| **CMS & Intelligence** | Editorial Queue/Editor/Preview & Research Workbench | **PROPOSED** | Status queue -> Split editor/citation/preview (`CMS`); Source/Observation/Diff queue (`Intelligence`) | Not implemented; Django Jazzmin serves catalog admin today. |

---

## 12. College and Course Discovery Interface Patterns

```mermaid
flowchart LR
    Card["College Card\n(Logo, Name, City/State, Rating, Min Fee, Compare Checkbox)"] -->|"Click"| Detail["College Detail\n(Hero -> Action Strip -> 10 Tabs + Sidebar)"]
    Detail -->|"Compare Toggle"| Basket["Sticky CompareBasketBar (Max 5)"]
    Basket -->|"Compare CTA"| Matrix["CompareModal / /compare Page\n(Overview, Fees, Placements, Facilities Matrix)"]
```

- **12.1 College Cards (`LoadMoreColleges.jsx`, `FeeAtlas`, `Predictor`)**: Present logo/fallback icon, ownership tag, rating badge, college name, `city, state`, course count / min annual fee, and an independent `Compare` toggle button (`card-link-overlay` pattern avoids nesting interactive buttons inside `<a>`).
- **12.2 College Listing (`/colleges`)**: Combines URL-synced `FilterSidebar` (stream, state, city, degree, ownership, fee range, accreditation), sort selector, total result count, and incremental `LoadMore` pagination. *Improvement needed*: surface active filter chips with one-click clear on mobile.
- **12.3 College Detail Page (`/colleges/[slug]`)**: Sticky 10-tab navigation keeps long institutional records navigable; `CollegeSidebar` houses inquiry, location, contact, predictor CTA, and correction report form. *Critical fix*: replace hardcoded numbers in Overview/Placements/Cutoffs/Reviews/Admissions/Scholarships/CampusLife tabs with real DB fields or honest "Data pending" states.
- **12.4 Course Discovery (`/courses`)**: Stream-grouped accordion cards with inline search and 3-course `CourseCompareModal`; `/courses/[slug]` links to state listings (currently broken by missing backend route).
- **12.5 College Comparison**: Supports up to **5** colleges with URL-shareable `?colleges=slug1,slug2` state and shared/all facilities intersection. *Rule*: Missing fees or placements must display `"Not reported"` rather than `₹0` or inferred averages.

---

## 13. Forms and Interaction Design

| Form Surface | Current Implementation | Gaps & Required Standard |
|---|---|---|
| **Cutoff Predictor (`/predictor`)** | `<label htmlFor>`, `required`, `min={1}`, loading spinner, submits on button click. | Standardize inline validation messages for invalid ranks. |
| **Campus Attendance (`/campus`)** | `<label htmlFor>`, `required` subject, `<datalist>` helpers, optimistic/API save status message (3.5s auto-clear). | Use an `aria-live="polite"` status region; keep confirmation visible until dismissed or superseded on critical saves. |
| **Acadamix Lead Form (`/solutions`)** | Uses `placeholder` attributes **without** `<label>` tags; `catch` block sets `status='sent'` identically to success! | **Must fix**: Add visible/accessible `<label>`s, display real error messages on failed submit, preserve entered values on error. |
| **Correction Report (`CollegeSidebar.jsx`)** | Inline collapsible form; `catch` block silently sets `reportStatus('done')`. | **Must fix**: Surface API errors clearly; add `<label>` elements. |
| **Ambassador Form (`/ambassador`)** | Has `<label>` (without `htmlFor`), logs to `console.log`, fakes submission success. | Wire to real backend endpoint or mark explicitly as preview/unavailable. |
| **Future Sensitive Forms (Fees, Receipts, CMS Publish, Intelligence Approve)** | **PROPOSED** | Require explicit review step / confirmation dialog, disabled submit-while-pending state, idempotency protection, and server error summaries linked to fields. |

---

## 14. Tables and Data-Dense Interfaces

Verified tables exist in `/campus` (`campus-table` attendance marking grid) and `/compare` / `CompareModal` (college comparison matrix).
- **Standards for Current & Planned Tables (`Acadamix` Rosters, Fees, Receipts, CMS Queues, Intelligence Diffs)**:
  1. **Semantic Markup**: Always use `<table>`, `<thead>`, `<tbody>`, `<th scope="col">`, and `<th scope="row">` for row anchors (college names in Compare, student roll/names in Campus).
  2. **Tabular Alignment**: Apply `font-variant-numeric: tabular-nums` and right-align currency (`₹`), rank numbers, and percentages.
  3. **Responsive Overflow**: Wrap wide tables in a focusable scroll container (`overflow-x: auto`, `tabIndex={0}`, `aria-label`) with sticky first column on narrow viewports so student/college names stay visible.
  4. **Bulk & Row Actions**: Keep bulk actions (`Mark All Present`, future bulk publish/export) clearly separated above the table header with selection counts; keep destructive actions inside confirmation dialogs.
  5. **Explicit Empty/Loading States**: Distinguish `0 matching rows` (offer "Clear filters") from `API loading` or `Request failed` (offer "Retry").

---

## 15. Interaction States and User Feedback

```mermaid
stateDiagram-v2
    [*] --> Default
    Default --> Hover : "Pointer enter"
    Default --> FocusVisible : "Keyboard Tab"
    Default --> Active : "Click / Enter / Space"
    Active --> Loading : "Async submit / fetch"
    Loading --> Success : "2xx Response (live status)"
    Loading --> Error : "4xx / 5xx / Network fail (preserve input)"
    Success --> Default : "Reset / continue"
    Error --> Default : "Retry / edit input"
    Default --> Disabled : "Precondition unmet (e.g., <2 in Compare)"
```

| State | Visual & Behavioral Standard | Current Implementation Gap |
|---|---|---|
| **Default / Hover / Active / Selected** | Distinct border/surface shift (`--transition-fast: 150ms`); selected pills use `#1f3d2b` fill (light) or `#e8dcc4` fill (dark `.ax-app`). | Generally consistent across pills and cards. |
| **Focus (`focus-visible`)** | High-contrast 2px outline (`--color-primary` or `#e8dcc4`) with `2px` offset. | **Critical Gap**: Missing globally (only 1 instance in `FAQSection.jsx`). |
| **Disabled** | Reduced opacity (`0.5–0.6`), `cursor: not-allowed`, `disabled` attribute + tooltip/hint explaining why (e.g., `"Add 1 more to compare"` in `CompareBasketBar`). | Partially implemented. |
| **Loading** | `Loader2` icon spin (`FeeAtlas`, `Predictor`, `GlobalSearchModal`). **Proposed**: Skeleton placeholders matching card/table heights to prevent CLS. | Missing on SSR transitions and button submit states in several forms. |
| **Empty vs. Error vs. Unavailable** | Distinct messaging + recovery action (`Reset Filters`, `Retry`). | **Critical Gap**: `CollegeSearchAPIView`, `api.js`, `Solutions`, and `CollegeSidebar` mask failures as empty or success states. |

---

## 16. Accessibility Architecture

**Target Compliance Level (PROPOSED Decision `UX-03`)**: **WCAG 2.1 Level AA** across all public (`Core`, `Insights`) and institutional (`Acadamix`) surfaces. *(Current conformance is **NOT VERIFIED**.)*

| Requirement | WCAG Criterion (Target) | Current Codebase Findings | Required Remediation |
|---|---|---|---|
| **Keyboard Navigation & Focus Order** | `2.1.1` Keyboard, `2.4.3` Focus Order | `GlobalSearchModal` & `GalleryTab` support `Escape`/arrows; `Navbar` uses mouse hover (`onMouseEnter`) to open menus; modals lack focus trapping. | Implement focus traps + focus restoration on all modals/drawers; ensure dropdowns open/close cleanly via `Enter`/`Space`/`Escape` and `Tab` order. |
| **Visible Focus Indicators** | `2.4.7` Focus Visible | Only `FAQSection.jsx` defines `focus-visible`; `GlobalSearchModal` & `ToolsHubPage` set `outline: none` on inputs without container focus rings. | Add global `:focus-visible` rule in `globals.css` and visible `:focus-within` styles on custom search bars. |
| **Color Contrast** | `1.4.3` Contrast (Minimum 4.5:1 text, 3:1 large/UI) | `#142218` on `#f6f1e5` is high contrast; **risks** include `--color-text-muted` (`#6c7a70`), `--color-accent` (`#a67c52`) on sand, `#10B981` green text on light backgrounds, and `rgba(232,220,196, 0.45–0.65)` in `.ax-app`. | Audit all token pairs with a contrast checker; darken green/amber semantic text tokens and brighten muted dark-mode text (`>= 0.75` alpha or `#c7bba4`). |
| **Form Labels & Error Association** | `1.3.1` Info & Relationships, `3.3.1` / `3.3.3` | `CampusPortal` & `Predictor` use `<label htmlFor>`; `Solutions` demo form and `CollegeSidebar` use placeholders only; `Ambassador` lacks `htmlFor`. | Associate explicit `<label htmlFor>` + `aria-describedby` error messages on every input. |
| **Landmarks & Headings** | `1.3.1`, `2.4.1` Bypass Blocks | `<nav>`, `<main>`, `<footer>` exist; no "Skip to main content" link; several pages skip heading levels. | Add skip link in `AppProviders` and enforce sequential `h1 -> h2 -> h3` per page. |
| **Motion & Text Scaling** | `2.3.3` Animation, `1.4.4` Resize Text | `PageTransition.jsx` always animates; zero `prefers-reduced-motion` rules exist. | Respect `prefers-reduced-motion: reduce` in `PageTransition` and CSS keyframes; test at 200% zoom. |
| **Touch Targets** | `2.5.5` / `2.5.8` Target Size | Small close/remove buttons (e.g., `compare-chip-remove`, `X` buttons) may fall below `44×44px` hit area. | Enforce minimum `44×44px` interactive hit targets on mobile controls. |

---

## 17. Content and Information Design

| Surface | Audience Voice & Tone | Content Rules |
|---|---|---|
| **PathUp Core (Student UI)** | Clear, encouraging, plain Indian academic English—zero jargon. | Spell out acronyms on first reference where helpful (`AI` = All India, `HS` = Home State); always qualify predictions (`"Safe <= 3-yr lowest closing rank"`, never `"Guaranteed admission"`). |
| **PathUp Insights (Guides)** | Informative, transparent, evidence-first. | Lead with summary answer; show `Last Verified Date`, inclusion criteria, and direct links to Core college/course profiles. |
| **PathUp Institutional (`Acadamix`)** | Concise, operational, action-oriented. | Use exact academic terms (`Period`, `Batch`, `Shortage (<75%)`, `CSV Register`); confirm counts explicitly after saves (`"Attendance session saved"`). |
| **PathUp CMS & Intelligence (`PROPOSED`)** | Precise, audit-oriented. | Expose raw vs. normalized units, source URLs, conflict reasons, and explicit publish/withdraw states without ambiguity. |

---

## 18. Iconography, Illustrations and Media

- **Icon Library**: `lucide-react` (`^0.575.0`) is used consistently across all Next.js Core and Acadamix interfaces (`13px`–`18px` inline UI, `20px`–`28px` feature cards, `32px`–`56px` empty/success states). *(Minor gap: `guides/page.jsx` contains two raw inline `<svg>` icons instead of Lucide imports, and Django Jazzmin uses FontAwesome 5.)*
- **Photography & Media Rules**:
  - **College Logos**: Backend auto-pads to `200×200` RGBA WebP (`image_utils.py`); frontend should render `object-fit: contain` on neutral surface with graceful fallback icon (`Building2`) on `onError` or missing `logo_url`.
  - **Gallery Photos**: Backend optimizes to max `1200×800` RGB WebP (`is_primary` sorted first); render in `16:10` or `4:3` containers with `object-fit: cover` and `alt` captions.
  - **Prohibition on Misleading Stock Images**: Replace generic Unsplash placeholders (e.g., `CollegeSidebar.jsx` fake Google Maps photo, `api.js` offline dummy photos) with honest map links or branded neutral placeholders clearly marked when institutional photos are unavailable.

---

## 19. Motion and Animation Guidelines

- **Verified Motion Implementation**:
  - CSS transitions (`globals.css`): `--transition-fast` (`150ms`), `--transition-normal` (`300ms`), `--transition-slow` (`500ms`) with `cubic-bezier(0.4, 0, 0.2, 1)`.
  - Page wrapper (`PageTransition.jsx`): Framer Motion `opacity: 0->1, y: 20->0` over `0.5s` (`ease: 'anticipate'`).
  - `CompareBasketBar.css`: `basketSlideUp` (`0.25s`).
- **Guidelines & Required Fixes**:
  1. **Respect `prefers-reduced-motion`**: Use Framer Motion's `useReducedMotion()` hook in `PageTransition.jsx` and add `@media (prefers-reduced-motion: reduce)` in `globals.css` to disable/shorten transforms and transitions.
  2. **Avoid Heavy Page-Load Delays**: Reduce `PageTransition` duration from `500ms` (`y: 20`) to `<= 200ms` subtle opacity/short-slide (or remove on SSR navigation) so fast browsing feels instantaneous.
  3. **Animate GPU Properties Only**: Restrict animations to `opacity` and `transform` (avoid animating `height`, `width`, or `box-shadow` continuously).

---

## 20. Design System Implementation Architecture

### Current Codebase Mapping (`next_frontend/src/`)
- **Global Entry**: `app/layout.js` loads `globals.css` and `AppProviders.jsx`.
- **Dual Shell Switching**: `AppProviders.jsx` inspects `usePathname()`—rendering `AcadamixLayout` (`AcadamixGlobals.css`, `AcadamixNavbar`, `AcadamixFooter`) for `/solutions` and `/campus`, and the standard Core shell (`Navbar`, `Footer`, `GlobalSearchModal`, `CompareBasketBar`) for all other routes.
- **Styling Fragmentation Observed**:
  1. Global CSS variables (`globals.css`) + Tailwind v4 (`@import "tailwindcss";`)
  2. Route-scoped plain CSS (`Home.css`, `CollegeFinder.css`, `CampusPortal.css`, `Solutions.css`, etc.)
  3. CSS Modules (`Guides.module.css`, `Article.module.css`)
  4. Inline `style={{...}}` + `<style jsx global>` (`CollegeDetailClient.jsx`, `CollegeSidebar.jsx`, `CollegeActionStrip.jsx`, `tools/page.jsx`)
  5. Dark-mode class overrides (`.ax-app` in `AcadamixGlobals.css`)

### Target Component & Package Structure (**PROPOSED**)

```mermaid
flowchart TB
    subgraph TargetUI["Proposed Shared UI Architecture (next_frontend/src/)"]
        TokensCSS["styles/tokens.css\n(Color, Semantic, Type, Space, Radius, Shadow, Z-index, Motion)"]
        ThemesCSS["styles/themes.css\n(Light Core Default + .ax-app Dark Forest Tokens)"]
        Primitives["components/ui/\n(Button, Input, Select, Badge, Card, Modal, Table, Alert, Breadcrumb)"]
        CoreMod["components/core/\n(CollegeCard, CompareBasket, FilterSidebar, ToolShell)"]
        InstMod["pathup_Acadamix/components/\n(AcadamixNavbar, AttendanceGrid, Future Fee/Roster Views)"]
        EdMod["components/editorial/\n(ArticleLayout, CitationBox, ReadingProgress)"]
    end

    TokensCSS --> ThemesCSS --> Primitives
    Primitives --> CoreMod & InstMod & EdMod
```

- **Sharing Boundary Rule**:
  - **Ecosystem-Wide (`components/ui/`)**: Primitives (`Button`, `Input`, `Modal`, `Table`, `Badge`, `Alert`, `Skeleton`, `Breadcrumb`) and design tokens.
  - **Product-Family Shared**: Navigation shells (`Navbar` vs. `AcadamixNavbar`) and `ToolShell`.
  - **Product-Specific**: `CollegeCard`/`CompareBasketBar` (Core), `AttendanceGrid` (Acadamix), `CitationBox`/`DiffViewer` (proposed CMS/Intelligence).

---

## 21. Design Token Implementation

```mermaid
flowchart LR
    Primitives["Primitive Tokens\n(--palette-forest-700: #1f3d2b,\n--palette-sand-200: #e8dcc4)"] --> Semantics["Semantic Tokens\n(--color-primary, --color-surface,\n--color-success, --color-error)"]
    Semantics --> Themes["Theme Overrides\n(Default Light Core vs. .ax-app Dark)"]
    Themes --> Components["Component Usage\n(.btn-primary, .campus-card, Tailwind @theme)"]
```

- **Tailwind v4 Integration (`PROPOSED`)**: Since `globals.css` already loads `@import "tailwindcss";`, map PathUp's CSS variables into Tailwind's `@theme` block so `/guides` and future Tailwind-styled pages reference `bg-surface`, `text-primary`, `border-border` instead of hardcoded `bg-[#f6f1e5]` or leftover `border-blue-500`.
- **Single Source of Truth Rule**: Prohibit new hardcoded hex colors in component JSX or route CSS; introduce semantic tokens (`--color-success`, `--color-warning`, `--color-error`, `--z-*`) in `globals.css` first.

---

## 22. UI Performance Considerations

- **Current Optimizations Verified**:
  - Next.js `<Image>` component used in `Navbar`, `Footer`, `AcadamixNavbar`, `AcadamixFooter`, `guides/page.jsx` for responsive image delivery.
  - Backend Pillow pipeline pre-optimizes uploaded logos (`200×200` WebP) and gallery photos (`1200×800` WebP).
  - Debounced global search in `GlobalSearchModal` limits API bursts.
- **Performance Bottlenecks & Recommendations**:
  1. **Google Fonts `@import` in `globals.css`**: Blocking CSS `@import url('https://fonts.googleapis.com/...')` delays First Contentful Paint; migrate to `next/font/google` (`Inter`, `Outfit`) in `app/layout.js` for zero-CLS self-hosted font preloading.
  2. **Heavy Inline `<style jsx global>` & Large `PageTransition`**: `PageTransition` wraps full SSR pages in client Framer Motion `motion.div` (`opacity: 0` initial state!), which can delay perceived LCP on initial page load. Keep initial hero visible without `opacity: 0` fade-in on SSR pages.
  3. **Client-Side Bundle Size**: `coursesData.js` (4,053 lines) and `careersData.js` (1,409 lines) bundle into client components (`/courses`, `/careers`, `GlobalSearchModal` via `searchCatalog.js`). Migrating to API/Server-Component queries reduces client JS payload.
  4. **Measured Core Web Vitals (LCP, INP, CLS)**: **NOT VERIFIED** (no Lighthouse/RUM metrics recorded in repo).

---

## 23. Design Consistency and Governance

*(Recommended governance model — **PROPOSED**)*

1. **Token Change Gate**: All color, typography, spacing, and z-index additions must be registered in `globals.css` (`@theme` + `:root`) before use in any feature stylesheet.
2. **Component Promotion Rule**: Only promote a component to `components/ui/` if used across `>= 2` products or `>= 3` routes; keep single-product widgets inside their product directory.
3. **Deprecation Path**: Mark superseded CSS classes or inline styles as deprecated during refactors and migrate callers incrementally (starting with `/guides` residual blue/purple classes and `CollegeDetailClient` inline styles).
4. **Design & Accessibility Review Checklist**: Before merging UI changes, verify (a) token usage vs. hardcoded hexes, (b) `375px` mobile + `768px` + `1280px` desktop layout, (c) keyboard Tab/Escape flow + `focus-visible`, and (d) explicit loading/empty/error states.

---

## 24. Current Design Audit

Summary of what was directly verified across `next_frontend/src/`:
- **Implemented Foundations**: Cohesive Forest Green & Sand palette (`#1f3d2b`, `#e8dcc4`, `#f6f1e5`, `#fcf9f2`) and `Inter` + `Outfit` fonts in `globals.css`; Lucide icons (`lucide-react`); dual-shell provider architecture (`AppProviders.jsx`) cleanly separating Core and Acadamix (`AcadamixLayout`).
- **Implemented Reusable Patterns**: `ToolShell.jsx` (shared across 5 tools), `CompareBasketBar` + `CompareModal`, `GlobalSearchModal`, `GalleryTab` lightbox, `FAQSection`, `LoanEMICalculator`.
- **Inconsistencies & Gaps Found**:
  - 5 competing styling mechanisms (`globals.css`, route `.css`, `.module.css`, Tailwind utilities, inline `style={{}}` + `<style jsx>`).
  - Residual non-brand Tailwind colors (`border-blue-500`, `border-blue-100`, `text-purple-900`) in `guides/page.jsx` and `guides/[slug]/page.jsx`; slate grays (`#64748B`, `#FAFAFB`) in `CollegeDetailClient`/`CollegeSidebar`.
  - Unstandardized `z-index` values (`0` to `9999`) and 9+ fragmented `@media` breakpoints (`480px`–`1024px`).
  - Zero semantic status tokens, only 1 `focus-visible` rule, zero `prefers-reduced-motion` support, and missing `<label>` tags on `/solutions` lead form.
  - Non-functional UI controls (`Apply Now`, `Brochure`, `Download Fee Structure`, static pagination buttons in `/guides`).
  - Leftover starter template SVGs (`vite.svg`, `vercel.svg`, `next.svg`, `react.svg`) in `public/`.

---

## 25. Implementation Status Matrix

| Design Area | Component or Capability | Status | Evidence | Notes |
|---|---|---|---|---|
| **Visual Foundations** | Core Forest & Sand color, typography, spacing, radius, shadow tokens | **IMPLEMENTED** | `next_frontend/src/app/globals.css` | Missing semantic status (`success`/`warning`/`error`) & `--z-*` tokens. |
| **Visual Foundations** | Institutional Dark Forest theme (`.ax-app`) | **IMPLEMENTED** | `next_frontend/src/pathup_Acadamix/styles/AcadamixGlobals.css` | Implemented via hardcoded selector overrides rather than CSS theme tokens. |
| **Brand Assets** | `new_logo.png` & `pathup_logo.png` | **IMPLEMENTED** | `next_frontend/public/new_logo.png`, `Path_Up/.../pathup_logo.png` | Dark mode relies on CSS `invert(1)` filter; vector SVG brand kit missing. |
| **Navigation Shells** | `AppProviders` dual-shell switching (`Navbar` vs. `AcadamixNavbar`) | **IMPLEMENTED** | `AppProviders.jsx`, `Navbar.jsx`, `AcadamixNavbar.jsx` | Missing breadcrumbs; `/ambassador` not linked in nav/footer. |
| **Shared UI Primitives** | Unified `<Button>`, `<Input>`, `<Modal>`, `<Table>`, `<Alert>`, `<Skeleton>` | **PROPOSED** | Currently ad-hoc per route CSS / JSX | `ToolShell.jsx` & `GlobalSearchModal.jsx` exist as composite patterns. |
| **Core Discovery UI** | `/colleges`, `FilterSidebar`, `LoadMoreColleges`, `/fee-atlas`, `/predictor`, `/compare`, `/tools/*` | **IMPLEMENTED** | `next_frontend/src/app/*` | Needs mobile active-filter chips and real error states instead of silent fallbacks. |
| **College Detail UI** | `/colleges/[slug]` shell, Hero, Courses tab, Gallery lightbox | **IMPLEMENTED** | `CollegeDetailClient.jsx`, `CoursesAndFeesTab.jsx`, `GalleryTab.jsx` | 7 tabs/widgets render hardcoded mock data; `Apply Now` & `Brochure` unwired. |
| **Insights / Guides UI** | `/guides` & `/guides/[slug]` reading layout | **PARTIALLY IMPLEMENTED** | `app/guides/*`, `app/components/guides/*` | Contains leftover blue/purple classes, static pagination, and unfunctional search/filter UI. |
| **Institutional UI** | `/solutions` & `/campus` attendance workspace | **IMPLEMENTED** (Attendance MVP) | `app/solutions/page.jsx`, `app/campus/page.jsx`, `CampusPortal.css` | Fees, Timetables, Analytics, Parent Portal UIs are **PLANNED/PROPOSED** only. |
| **CMS & Intelligence UI** | Dedicated Editorial CMS & Research Workbench | **PROPOSED** | `refference_docs/05`, `07`, `11` | Django Jazzmin (`settings.py`) currently covers catalog admin. |
| **Accessibility & Motion** | Keyboard traps, `:focus-visible`, WCAG AA contrast, `prefers-reduced-motion` | **PARTIALLY IMPLEMENTED** / **NEEDS VERIFICATION** | `FAQSection.jsx`, `GalleryTab.jsx`, `PageTransition.jsx` | Formal WCAG audit not executed; global focus & reduced-motion missing. |
| **Performance** | `next/font` migration, Core Web Vitals benchmarks | **PROPOSED** / **NEEDS VERIFICATION** | `globals.css` (`@import` Google Fonts) | No Lighthouse/CWV measurements verified. |

---

## 26. UX Limitations and Design Technical Debt

| Issue | Evidence | Affected Product | User Impact | Severity | Recommended Direction |
|---|---|---|---|---|---|
| **Global missing `:focus-visible` & modal focus traps** | `rg` across `next_frontend/src/` (only 1 `focus-visible`) | All Web Products | Keyboard and screen-reader users lose track of focus and can tab behind open modals. | **High** | Add global `:focus-visible` styles in `globals.css` and focus-trap utility in modals/drawers. |
| **False success / silent mock fallbacks** | `CollegeSidebar.jsx`, `solutions/page.jsx`, `api.js` | Core, Institutional | Users believe failed forms succeeded or mistake dummy colleges for real institutions. | **High** | Separate loading, empty, error, and sample states explicitly; preserve form values on failure. |
| **Unwired action buttons & dead controls** | `CollegeActionStrip.jsx`, `CoursesAndFeesTab.jsx`, `guides/page.jsx` pagination/filters | Core, Insights | Clicking `Apply Now`, `Brochure`, `Download Fee Structure`, or guide filters does nothing. | **High** | Wire controls to real actions/links or remove unimplemented buttons until ready. |
| **No `prefers-reduced-motion` & SSR `opacity: 0` wrapper** | `PageTransition.jsx` | Core, Institutional | Can cause motion discomfort and delay LCP/first-paint visibility on SSR pages. | **Medium** | Honor `useReducedMotion()` and avoid hiding initial SSR hero content at `opacity: 0`. |
| **Fragmented styling & residual off-brand colors** | `guides/*.jsx` (`blue-500`, `purple-900`), `CollegeDetailClient` inline styles, 9+ breakpoints | Core, Insights | Visual inconsistency and difficult maintenance across routes. | **Medium** | Consolidate Tailwind `@theme` + `globals.css` tokens and standardize breakpoints (`640/768/1024/1280`). |
| **Ad-hoc `z-index` layering (`0` to `9999`)** | `CompareModal.css` (`9999`), `GlobalSearchModal.css` (`1200`), `CollegeFinder.css` (`1001`) | Core | Drawers, sticky docks, and modals risk overlapping unpredictably. | **Medium** | Adopt `--z-*` semantic scale in `globals.css`. |
| **Missing `<label>` associations on forms** | `solutions/page.jsx`, `ambassador/page.jsx`, `CollegeSidebar.jsx` | Core, Institutional | Hurts screen-reader usability and browser autofill accuracy. | **Medium** | Pair every form control with an explicit `<label htmlFor>`. |
| **Unverified dark-mode & muted-sand contrast** | `AcadamixGlobals.css` (`rgba(..., 0.45–0.65)`), `globals.css` (`#6c7a70`, `#a67c52`) | Core, Institutional | Low readability on mobile screens in bright daylight or for low-vision users. | **Medium** | Run automated/manual contrast audit and adjust muted/semantic token values to pass 4.5:1. |

---

## 27. Design System Evolution Roadmap

*(Sequenced without invented delivery dates.)*

1. **Current Priorities (Accessibility, Honesty & Token Hygiene)**
   - Add global `:focus-visible`, `prefers-reduced-motion`, skip-to-content link, and `<label>` fixes on `/solutions` and `CollegeSidebar`.
   - Fix silent error-as-success handlers (`CollegeSidebar`, `/solutions`), unwired buttons (`CollegeActionStrip`), and `/guides` residual blue/purple classes.
   - Standardize semantic colors (`--color-success`/`warning`/`error`), `--z-*` layering tokens, and responsive breakpoints in `globals.css`.
2. **Near-Term Improvements (Shared UI Primitives & Performance)**
   - Migrate Google Fonts `@import` to `next/font/google` (`Inter`, `Outfit`) and optimize `PageTransition` for SSR LCP.
   - Extract shared `components/ui/` primitives (`Button`, `Input`, `Select`, `Modal` with focus trap, `Badge`, `Alert`, `Skeleton`, `Breadcrumb`) and map tokens into Tailwind `@theme`.
   - Clean up unused starter template SVGs from `public/` and create vector SVG logo variants (light & dark).
3. **Medium-Term Development (Product-Specific Workspaces)**
   - Build responsive **Insights** article templates (verification dates, methodology block, comparison tables, working taxonomy filters).
   - Expand **PathUp Acadamix** UI from `/campus` attendance portal into a sidebar-navigated multi-module institutional workspace (rosters, fees, receipts, timetables) once backend tenant auth is ready.
   - Design **PathUp CMS** editorial workspace and **PathUp Intelligence** diff/review workbench.
4. **Long-Term Possibilities (Maturity & Governance)**
   - Automated Playwright visual regression + axe-core accessibility CI gates across `375px`, `768px`, and `1280px` viewports.
   - Interactive component catalog (e.g., Storybook) and multilingual typography validation if regional languages are scoped.

---

## 28. Design Decisions and Open Questions

| Decision ID | Context | Options | Recommendation | Status | Required Approval |
|---|---|---|---|---|---|
| **`UX-01`** | Navigation & Shell Splitting | Keep `/solutions` & `/campus` under `AppProviders` path switch vs. separate subdomain/app | Keep `AppProviders` path switch near-term; evolve `/campus` to workspace sidebar when authenticated ERP modules launch. | **PROPOSED** | Product & Engineering Owners |
| **`UX-02`** | Design Token & Styling Consolidation | Standardize CSS tokens + Tailwind v4 `@theme` vs. pure CSS modules | Consolidate tokens in `globals.css` + `@theme`; phase out inline styles & ad-hoc hexes incrementally. | **PROPOSED** | Frontend Lead & Design Owner |
| **`UX-03`** | Accessibility Target Baseline | WCAG 2.1 Level AA vs. partial best-effort | Adopt **WCAG 2.1 AA** as mandatory release gate for Core, Insights, and Institutional. | **PROPOSED** | Founder / Product Owner |
| **`UX-04`** | Institutional Dark Theme (`Acadamix`) | Keep `.ax-app` Dark Forest default vs. user-togglable Light/Dark | Keep Dark Forest on `/solutions` marketing, evaluate high-contrast Light/Dark toggle inside dense daily faculty/finance tables. | **PROPOSED** | Design Owner & Pilot Institutions |
| **`UX-05`** | Brand Asset Kit | Keep `new_logo.png` + CSS invert vs. dedicated SVG brand marks | Commission/export clean SVG light & dark marks and favicon set. | **PROPOSED** | Founder / Brand Owner |
| **`UX-06`** | Unimplemented Button & Tab Policy | Hide unwired buttons/mock tabs vs. show explicit "Coming Soon" | Replace fabricated mock numbers/unwired buttons with real data or honest empty/coming-soon states. | **PROPOSED** | Product Owner |

---

## 29. Glossary

| Term | Definition |
|---|---|
| **Design Token** | Named style variable (`--color-primary`, `--spacing-md`, `--radius-lg`) encoding visual decisions consistently in code. |
| **Dual-Shell Architecture** | `AppProviders.jsx` pattern switching between the light student discovery chrome (`Navbar`/`Footer`) and the dark `AcadamixLayout` (`AcadamixNavbar`/`AcadamixFooter`). |
| **`.ax-app`** | Root CSS scope class used by `PathUp Acadamix` to apply Dark Forest Enterprise theme overrides. |
| **Focus-Visible (`:focus-visible`)** | CSS pseudo-class displaying keyboard focus rings without cluttering mouse clicks. |
| **Focus Trap** | Accessibility pattern keeping `Tab` navigation inside an open modal/drawer until dismissed. |
| **Tabular Numerals (`tabular-nums`)** | Fixed-width numeric glyph alignment ensuring fees, ranks, and attendance percentages align vertically in tables. |
| **CLS (Cumulative Layout Shift)** | Core Web Vitals metric measuring unexpected visual jumps during page/font/image loading. |
| **WCAG 2.1 AA** | Web Content Accessibility Guidelines Level AA standard (4.5:1 normal text contrast, keyboard operability, semantic structure). |

---

## 30. References

- **Architecture & Product Docs**: [01_PRODUCT_OVERVIEW.md](01_PRODUCT_OVERVIEW.md), [04_PATHUP_CORE_ARCHITECTURE.md](04_PATHUP_CORE_ARCHITECTURE.md), [08_DATABASE_DESIGN.md](08_DATABASE_DESIGN.md), [02_EXISTING_SYSTEM_AUDIT.md](../refference_docs/02_EXISTING_SYSTEM_AUDIT.md), [03_SYSTEM_ARCHITECTURE.md](../refference_docs/03_SYSTEM_ARCHITECTURE.md), [11_UI_UX_DESIGN_SYSTEM.md](../refference_docs/11_UI_UX_DESIGN_SYSTEM.md).
- **Styles & Tokens**: `next_frontend/src/app/globals.css`, `next_frontend/src/pathup_Acadamix/styles/AcadamixGlobals.css`, `AcadamixNavbar.css`, `AcadamixFooter.css`, `next_frontend/src/components/Navbar.css`, `Footer.css`, `GlobalSearchModal.css`, `CompareBasketBar.css`, `CompareModal.css`, `CourseCompareModal.css`, `ToolShell.css`, `app/colleges/CollegeFinder.css`, `app/campus/CampusPortal.css`, `app/solutions/Solutions.css`, `app/guides/Guides.module.css`, `app/guides/[slug]/Article.module.css`.
- **Components & Pages**: `next_frontend/src/app/layout.js`, `components/AppProviders.jsx`, `Navbar.jsx`, `Footer.jsx`, `GlobalSearchModal.jsx`, `CompareBasketBar.jsx`, `CompareModal.jsx`, `ToolShell.jsx`, `PageTransition.jsx`, `components/college/*`, `pathup_Acadamix/components/*`, `app/guides/*`, `app/colleges/*`, `app/campus/page.jsx`, `app/solutions/page.jsx`.
- **Brand Assets & Config**: `next_frontend/public/new_logo.png`, `Path_Up/pathup_backend/static/img/pathup_logo.png`, `next_frontend/package.json`, `Path_Up/pathup_backend/pathup_backend/settings.py`.
