# 02 — PathUp Existing System Technical Audit

## 1. Document Information

| Attribute | Value |
|---|---|
| **Document Title** | PathUp Existing System Technical Audit |
| **Document ID** | `PATHUP-DOC-02` |
| **Version** | `2.0` (Comprehensive Source-Baseline Audit) |
| **Audit Date** | `2026-11-30` |
| **Audit Scope** | Full-stack read-only technical audit of the PathUp frontend (`next_frontend/`), backend (`Path_Up/pathup_backend/`), root operational scripts, data models/migrations, APIs, search/caching layer, deployment artifacts, and cross-verification against `refference_docs/` |
| **Document Status** | Complete (Read-Only Baseline Established) |
| **Intended Audience** | Senior Software Engineers, Backend/Frontend Developers, Software Architects, DevOps Engineers, Security Engineers, AI Coding Agents |
| **Related Documents** | [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/01_PRODUCT_OVERVIEW.md), [README.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/README.md), [backend_architecture.md](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/backend_architecture.md) |

### Inspected Repositories & Commit Identifiers

| Repository / Directory | Git Remote / Origin | Checked-Out Revision | Working Tree State |
|---|---|---|---|
| **Parent Workspace** (`c:\Users\anandhu\pathupu_test_antigravity`) | No remote configured (`git remote -v` empty) | `3ed1869` (`3ed18690b549f8ea643b61b70eb5fe0e8fa18d98`) | Dirty: `next_frontend/` has extensive unstaged edits; root `pathup_backend/` is deleted in working tree; `Path_Up/` and `refference_docs/` are untracked in parent repo |
| **Nested Backend Repo** (`Path_Up/`) | `git@github.com:AnuragAxivo1765/PathUpServerMain.git` | `10d09e7` | Dirty: `campus/` app and `0009_collegecorrectionreport_examcutoff.py` are untracked; `colleges/{models,serializers,tests,urls,views,admin}.py`, `pathup_backend/{settings,urls,admin_site}.py`, `clear_redis_cache.sh`, `venv/`, and `meili_data/` are modified |

---

## 2. Audit Executive Summary

PathUp is an early-stage, partially implemented **Indian higher-education discovery platform and institutional attendance suite** structured as a decoupled **Next.js App Router frontend** (`next_frontend/`) communicating over REST/JSON with a **Django + Django REST Framework (DRF) modular-monolith backend** (`Path_Up/pathup_backend/`).

- **Frontend Technology**: Next.js `16.1.6` (React `19.2.3`, JavaScript/JSX, no TypeScript), Tailwind CSS v4 (`@tailwindcss/postcss`), custom CSS variables and component CSS stylesheets, `lucide-react`, and `framer-motion`.
- **Backend Technology**: Django `6.0.5` (pinned in `Path_Up/venv` site-packages; project scaffolded with Django `6.0.2`), DRF `3.17.1`, `django-filter`, `django-cors-headers`, `django-jazzmin` (`3.0.4`), `WhiteNoise`, `Pillow`, `Celery` (`5.6.3`), `django-redis`, and `sentry-sdk`.
- **Data, Search & Cache Layer**: MySQL (`mysqlclient` `2.2.8`) as the primary relational store (`17` models in `colleges`, `6` models in `campus`), Redis (`redis://127.0.0.1:6379` DBs `0`, `1`, `2`) for caching, Celery broker/results, daily view counters, trending Sorted Sets (`ZSET`), and precomputed SEO aggregates, plus Meilisearch (`meilisearch` `0.41.0`) for typo-tolerant college search.
- **Infrastructure Overview**: Local Windows development uses `.bat` scripts (`run website.bat`, `run_backend.bat`) that expect Redis/Memurai, Meilisearch, Django `runserver`, Celery Worker (`gevent`), Celery Beat, Next.js dev server, and an `ngrok` tunnel. The nested `Path_Up/venv` (`Python 3.12.3` targeting `/home/anandhusg/Path_Up/venv`), `gunicorn-26.0.0`, `clear_redis_cache.sh`, `SECURE_PROXY_SSL_HEADER`, and `api.pathup.in` host settings indicate an **Ubuntu VPS + Gunicorn + Cloudflare** deployment target, while `layout.js` / `sitemap.js` / `robots.js` also include `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` fallbacks. Live production servers, Nginx/systemd configs, DNS, backups, and CI/CD pipelines are **absent from the workspace and unverified**.
- **Major Implemented Capabilities**:
  - Public college directory with server-rendered filtering, sorting, and client-side "Load More" pagination (`GET /api/colleges/`).
  - College detail pages (`GET /api/colleges/<slug>/`) with courses, galleries (Pillow WebP optimization), embedded YouTube videos, Redis anti-abuse view tracking, and public correction reporting (`POST /api/colleges/<slug>/report-correction/`).
  - Side-by-side comparison of up to 5 colleges (`GET /api/colleges/compare/`) with facility matrices and `localStorage` basket persistence.
  - Meilisearch-backed global search (`GET /api/colleges/search/`) combined with client-side catalog search (`Ctrl+K` modal).
  - India Fee Atlas (`GET /api/insights/fee-atlas/`), Cutoff & Rank Predictor (`GET/POST /api/predictor/`), and 5 pure client-side student calculators under `/tools/*`.
  - Campus Attendance Portal & Institutional Lead Capture (`campus` app + `/solutions` and `/campus` UI under `AcadamixLayout`).
  - Static source-controlled guides (`/guides/*`), courses (`/courses`), exams (`/exams`), careers (`/careers`), and scholarships (`/scholarships`).
- **Major Technical Concerns**:
  1. **Repository & Launcher Divergence**: Root `run website.bat` / `run_backend.bat` reference a deleted root `pathup_backend/` directory, whereas active backend code lives in the nested `Path_Up/pathup_backend/` repo. Furthermore, parent commit `3ed1869` had split `settings.py` into `settings_base.py`/`settings_dev.py`/`settings_prod.py`, while `Path_Up/pathup_backend/` uses a single monolithic `settings.py`.
  2. **Unauthenticated Institutional Write/Export APIs**: `campus` endpoints (`/api/campus/overview/`, `/api/campus/attendance/mark/`, `/api/campus/attendance/export/`) enforce no authentication or tenant authorization (`AllowAny` by default), exposing student rosters and attendance mutation publicly.
  3. **Hardcoded Credentials & Unsafe Dev Defaults**: `Path_Up/pathup_backend/pathup_backend/settings.py` contains a hardcoded Django `SECRET_KEY`, hardcoded MySQL credentials, and `CORS_ALLOW_ALL_ORIGINS = True` alongside `DEBUG = False`. `reset_db_script.py` contains a hardcoded `root` MySQL password and `DROP DATABASE`.
  4. **Frontend–Backend Contract Mismatches & Silent Fallbacks**: `next_frontend/src/lib/courseApi.js` and `api.js` call `/courses/*` and `/seo/top-course-states/` endpoints that do not exist in Django; several college detail tabs (`OverviewTab`, `PlacementsTab`, `CutoffsTab`, `ReviewsTab`) display hardcoded mock metrics/reviews instead of backend data; `SolutionsPage` and `CollegeSidebar` swallow submission errors and display success states; `api.js` falls back to 3 dummy colleges when unreachable.
  5. **Broken Cache Invalidation & Search Sync Edge Cases**: `signals.py` calls `cache.delete_pattern("*colleges*")`, which does not match Django `@cache_page` MD5-hashed keys; `sync_search.py` deletes the Meilisearch index without re-running `initialize_index()`; `sync_meilisearch.py` indexes draft colleges (`College.objects`).
  6. **Unverified Runtime & Test Execution**: No CI/CD workflow exists, no frontend test suite exists, and `SmartRankingLogicTests` in `colleges/tests.py` creates `College` objects without `status='completed'` against views querying `College.published`.
- **Implementation Maturity**: **Early Beta / Partial Implementation**. Core college discovery, fee atlas, cutoff predictor, student calculators, and attendance MVP exist in source code, but institutional multi-tenancy/auth, editorial CMS (`PathUp CMS`), research pipeline (`PathUp Intelligence`), live placement/review/cutoff tabs on college profiles, production IaC, and automated test verification are incomplete or missing.

---

## 3. Repository Overview

### 3.1 Repository Topology & Structural Split

The workspace contains two overlapping Git repositories:
1. **Parent Repository** (`c:\Users\anandhu\pathupu_test_antigravity`, `HEAD` `3ed1869`): Holds `next_frontend/`, `refference_docs/`, `public/`, root Windows scripts (`run website.bat`, `run_backend.bat`, `stop website.bat`, `clear_redis_cache.bat`), Node enrichment scripts (`enrich*.cjs`), and originally tracked `pathup_backend/`. In the current working tree, `pathup_backend/` is deleted (`D`) from the parent repo and replaced on disk by `Path_Up/`.
2. **Nested Backend Repository** (`Path_Up/`, remote `AnuragAxivo1765/PathUpServerMain.git`, `HEAD` `10d09e7`): Holds the active Django project (`pathup_backend/`), a checked-in Linux Python virtual environment (`venv/`), local Meilisearch LMDB data (`meili_data/`), and `backend_architecture.md`.

### 3.2 Simplified Directory Trees

```text
c:\Users\anandhu\pathupu_test_antigravity\
├── GEMINI.md                          # Workspace agent rules (auto-skill mapping)
├── README.md                          # High-level setup guide (references old layout)
├── requirements.txt                   # NOTE: Markdown instructions, NOT a pip requirements file
├── run website.bat                    # Windows launcher for 7 local services (stale pathup_backend path)
├── run_backend.bat                    # Windows Django runserver helper (stale pathup_backend path)
├── stop website.bat                   # Windows taskkill script for local services
├── clear_redis_cache.bat              # Windows Redis/Memurai flushall helper
├── enrich*.cjs                        # 5 Node.js scripts used to enrich static careersData.js
├── original_colleges_page.jsx         # Archived/legacy copy of colleges page
├── college_data_template.csv          # CSV import template
├── refference_docs/                   # 14 markdown specs + README.md (note folder spelling)
├── next_frontend/                     # Next.js 16 App Router frontend application
│   ├── package.json
│   ├── next.config.mjs
│   ├── eslint.config.mjs
│   ├── jsconfig.json
│   ├── .env.local                     # NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SITE_URL
│   ├── public/                        # Static images/icons
│   └── src/
│       ├── app/                       # App Router pages, layouts, robots.js, sitemap.js
│       ├── components/                # Shared UI, Navbar, Footer, CompareModal, college tabs
│       ├── context/                   # CompareContext, SearchContext
│       ├── data/                      # Static JS datasets (courses, careers, exams, filter lists)
│       ├── lib/                       # api.js, courseApi.js, searchCatalog.js, data/guides.js
│       └── pathup_Acadamix/           # Institution-facing shell (AcadamixLayout, config, demo data)
└── Path_Up/                           # Nested Git repo (AnuragAxivo1765/PathUpServerMain)
    ├── README.md
    ├── backend_architecture.md        # Detailed backend design doc with Mermaid diagrams
    ├── clear_redis_cache.sh           # Linux VPS interactive Redis cache clearer (DB 1 vs flushall)
    ├── requirements.txt               # NOTE: Same markdown instructions, NOT a pip freeze
    ├── venv/                          # Linux Python 3.12.3 virtualenv (/home/anandhusg/Path_Up/venv)
    └── pathup_backend/
        ├── manage.py                  # Django CLI entry point
        ├── .env                       # Local env vars (MEILISEARCH_URL, MASTER_KEY, CELERY_BROKER_URL)
        ├── check_err.txt              # Prior Django system check output (admin.E040, later fixed)
        ├── migrate_legacy_data.py     # One-off script migrating legacy SQL tables to Django models
        ├── reset_db_script.py         # Destructive MySQL drop/create script with hardcoded root creds
        ├── test_health.py / test_phase4.py / trigger_seo_task.py
        ├── meili_data/                # Local Meilisearch LMDB files
        ├── static/ & staticfiles/     # Admin logo, custom CSS, collected Jazzmin/DRF static assets
        ├── pathup_backend/            # Django project package
        │   ├── settings.py            # Monolithic Django settings
        │   ├── urls.py                # Root URL routing
        │   ├── celery.py              # Celery app instance & autodiscovery
        │   ├── admin_site.py          # PathUpAdminSite (grouped Jazzmin sidebar)
        │   ├── apps.py                # PathUpAdminConfig
        │   ├── wsgi.py / asgi.py
        ├── colleges/                  # Core discovery, search, SEO, fee atlas, predictor app
        │   ├── models.py / serializers.py / views.py / seo_views.py / seo_schema.py
        │   ├── search_service.py / tasks.py / signals.py / image_utils.py / utils.py
        │   ├── admin.py / urls.py / tests.py
        │   ├── migrations/            # 0001_initial through 0009_collegecorrectionreport_examcutoff
        │   └── management/commands/   # import_colleges, import_excel_data, sync_meilisearch, sync_search
        └── campus/                    # Institutional attendance & demo lead capture app
            ├── models.py / serializers.py / views.py / admin.py / urls.py / tests.py
            └── migrations/            # 0001_initial
```

### 3.3 Entry Points, Dependency Management & Build Commands

- **Frontend (`next_frontend/package.json`)**:
  - Managed via `npm` (`package-lock.json` present).
  - Scripts: `npm run dev` (`next dev`), `npm run build` (`next build`), `npm run start` (`next start`), `npm run lint` (`eslint`).
  - Note: `next_frontend/build_error.txt` indicates `next build` previously warned about multiple `package-lock.json` files (selecting `C:\Users\anandhu\package-lock.json` as workspace root) and a CSS `@import` ordering warning.
- **Backend (`Path_Up/pathup_backend/`)**:
  - **Critical Gap**: Neither `requirements.txt` (in root or `Path_Up/`) nor `pyproject.toml` lists Python packages; both `requirements.txt` files contain human-readable markdown installation instructions (`pip install celery redis gevent`). Actual installed packages can only be inferred from `Path_Up/venv/lib/python3.12/site-packages/*.dist-info`.
  - Entry points: `manage.py` (CLI / dev server), `pathup_backend/wsgi.py` (Gunicorn WSGI), `pathup_backend/asgi.py` (ASGI, unused by any configured ASGI server), and `pathup_backend/celery.py` (Celery Worker/Beat).
  - Execution commands documented in `run website.bat` and `backend_architecture.md`:
    - `python manage.py runserver` / `gunicorn pathup_backend.wsgi`
    - `python -m celery -A pathup_backend worker --pool=gevent --loglevel=info -Q default,search_indexing`
    - `python -m celery -A pathup_backend beat --loglevel=info`

---

## 4. Technology Stack Audit

### 4.1 Frontend Stack

| Technology | Purpose | Where Used / Config Location | Current Usage Status |
|---|---|---|---|
| **Next.js (`16.1.6`)** | React full-stack framework (App Router, SSR/SSG/ISR, Metadata API) | `next_frontend/package.json`, `next.config.mjs`, `src/app/` | **Active** |
| **React (`19.2.3`) & React DOM** | UI rendering, Client Components, Context state | `next_frontend/package.json`, `src/app/**`, `src/components/**` | **Active** |
| **JavaScript (JSX)** | Primary frontend language (no TypeScript) | `next_frontend/jsconfig.json`, `.js` / `.jsx` files | **Active** |
| **Tailwind CSS v4 (`@tailwindcss/postcss`)** | Utility CSS (used selectively on `/guides` and hero typography) | `next_frontend/postcss.config.mjs`, `src/app/globals.css` (`@import "tailwindcss";`) | **Partially Used** (most pages use custom CSS files and inline styles) |
| **Custom CSS & CSS Modules** | Page/component styling & design tokens | `src/app/globals.css`, `AcadamixGlobals.css`, `*.css`, `*.module.css` | **Active** |
| **Lucide React (`0.575.0`)** | SVG icon library | Imported across pages and components | **Active** |
| **Framer Motion (`12.34.3`)** | Route/page transitions (`PageTransition.jsx`) | `src/components/PageTransition.jsx` | **Active** |
| **Native `fetch` API** | Backend REST communication | `src/lib/api.js`, `src/lib/courseApi.js`, `RelatedColleges.jsx` | **Active** |
| **`classnames`, `tailwind-merge`** | Conditional class composition | Listed in `next_frontend/package.json` | **Needs Verification** (listed in manifest; minimal/unverified usage) |
| **ESLint (`^9`, `eslint-config-next` `16.1.6`)** | Linting | `next_frontend/eslint.config.mjs` | **Configured** |

### 4.2 Backend Stack

| Technology | Purpose | Where Used / Config Location | Current Usage Status |
|---|---|---|---|
| **Python (`3.12.3` in Linux venv)** | Backend runtime | `Path_Up/venv/pyvenv.cfg` | **Active** |
| **Django (`6.0.5` installed; `6.0.2` generated)** | Web framework, ORM, migrations, Admin | `Path_Up/pathup_backend/pathup_backend/settings.py` | **Active** |
| **Django REST Framework (`3.17.1`)** | REST API views, serializers, throttling, pagination | `INSTALLED_APPS`, `REST_FRAMEWORK` in `settings.py`, `colleges/views.py`, `campus/views.py` | **Active** |
| **django-filter (`25.2`)** | Declarative QuerySet filtering (`CollegeFilter`) | `colleges/views.py`, `INSTALLED_APPS` | **Active** |
| **django-cors-headers (`4.9.0`)** | Cross-Origin Resource Sharing headers | `MIDDLEWARE`, `CORS_*` in `settings.py` | **Active** |
| **django-jazzmin (`3.0.4`)** | Bootstrap/Darkly Admin theme & sidebar customization | `INSTALLED_APPS`, `JAZZMIN_SETTINGS` in `settings.py`, `admin_site.py` | **Active** |
| **Celery (`5.6.3`) & Celery Beat** | Async task queue & periodic cron scheduler | `pathup_backend/celery.py`, `settings.py`, `colleges/tasks.py` | **Active in code** (live daemon unverified) |
| **python-dotenv (`1.2.2`)** | `.env` loading | `load_dotenv()` in `settings.py` | **Active** |
| **Pillow (`12.2.0`)** | Image resizing & WebP conversion | `colleges/image_utils.py`, `colleges/models.py` | **Active** |
| **WhiteNoise (`6.12.0`)** | Static file serving in WSGI | `WhiteNoiseMiddleware` in `settings.py` | **Active** |
| **pandas** | Excel ingestion in `import_excel_data.py` | `colleges/management/commands/import_excel_data.py` | **Ad-hoc CLI only** (not present in `Path_Up/venv` site-packages!) |

### 4.3 Data Layer

| Technology | Purpose | Where Used / Config Location | Current Usage Status |
|---|---|---|---|
| **MySQL (`mysqlclient` `2.2.8`)** | Primary relational database | `DATABASES['default']` in `settings.py` (`pathup_db` on `localhost`) | **Active** |
| **Redis (`redis` `7.4.0`, `django-redis` `6.0.0`)** | HTTP/view cache (DB `1`), Celery broker (DB `0`), Celery result backend (DB `2`), daily view hashes, trending ZSETs, SEO JSON blobs | `CACHES`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND` in `settings.py`, `views.py`, `seo_views.py`, `tasks.py` | **Active** (Windows dev uses Memurai fallback in `.bat`) |
| **Meilisearch (`meilisearch` `0.41.0`)** | Full-text, typo-tolerant college search | `MEILISEARCH_URL` in `settings.py`, `colleges/search_service.py`, `colleges/views.py` | **Active** |
| **Local Filesystem (`MEDIA_ROOT`)** | Uploaded college logos and gallery WebPs | `MEDIA_ROOT = BASE_DIR / 'media'` in `settings.py` | **Active** (served by Django only when `DEBUG=True`) |

### 4.4 Infrastructure & Observability

| Technology | Purpose | Where Used / Config Location | Current Usage Status |
|---|---|---|---|
| **Gunicorn (`26.0.0`)** | Production WSGI application server | Installed in `Path_Up/venv`; documented in `backend_architecture.md` | **Installed / Documented** (no systemd/Procfile in repo) |
| **Sentry SDK (`2.60.0`)** | Error & trace monitoring (Django + Celery integrations) | Conditional `sentry_sdk.init(...)` in `settings.py` when `SENTRY_DSN` is set | **Conditionally Configured** (`SENTRY_DSN` not in `.env`) |
| **Cloudflare / Reverse Proxy** | HTTPS termination & CDN proxy header trust | `SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')` in `settings.py`; `api.pathup.in` | **Inferred / Unverified** (no Cloudflare/Nginx config in repo) |
| **Ngrok** | Local-to-public HTTPS tunnel for Windows dev | `run website.bat` (`ngrok http 8000 --domain=...`), `CSRF_TRUSTED_ORIGINS`, `next.config.mjs` | **Dev Scripted** |
| **Vercel (Frontend)** | Optional/referenced frontend hosting | `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` checks in `layout.js`, `sitemap.js`, `robots.js` | **Needs Verification** (no `vercel.json` or deployment logs) |
| **Docker / CI/CD** | Containerization & automated pipelines | Checked workspace roots | **Not Implemented** (no Dockerfile, Compose, or `.github/workflows`) |

---

## 5. Frontend System Audit

### 5.1 Application Structure

- **App Router Root (`next_frontend/src/app/layout.js`)**: Wraps the entire app in `<AppProviders>` (`src/components/AppProviders.jsx`).
- **Dual-Shell Routing (`AppProviders.jsx`)**: Inspects `usePathname()`. If the route starts with `/solutions` or `/campus`, it renders `<AcadamixLayout>` (`AcadamixNavbar`, `AcadamixFooter`, `.ax-app` dark forest theme). Otherwise, it renders the student shell (`Navbar`, `main.main-content`, `Footer`, `GlobalSearchModal`, `CompareBasketBar`). Both shells share `<CompareProvider>` and `<SearchProvider>`.
- **Component & Data Organization**:
  - `src/components/`: Global shell (`Navbar.jsx`, `Footer.jsx`, `GlobalSearchModal.jsx`, `CompareBasketBar.jsx`, `CompareModal.jsx`, `CourseCompareModal.jsx`, `ToolShell.jsx`, `LoanEMICalculator.jsx`) and `src/components/college/` (14 college-detail components).
  - `src/app/components/colleges/`: `FilterSidebar.jsx`, `FinderHeroAndQuickStrips.jsx`, `LoadMoreColleges.jsx`, `PopularSearches.jsx`.
  - `src/app/components/guides/`: `AuthorProfile.jsx`, `FAQSection.jsx`, `FeaturedGuides.jsx`, `ReadingProgress.jsx`, `TableOfContents.jsx`.
  - `src/data/` & `src/lib/data/`: Large static JS files (`careersData.js` 145 KB, `coursesData.js` 166 KB, `examsData.js` 22 KB, `guides.js` 11.8 KB, `collegesData.js` 1.9 KB).

### 5.2 Rendering and Data Fetching Strategies

| Route | Component Type | Rendering Strategy | Data Source |
|---|---|---|---|
| `/` | Client (`"use client"`) | Client-rendered (prerendered shell) | Static arrays & `searchCatalog.js` |
| `/colleges` | Async Server Component | `dynamic = 'force-dynamic'` SSR | `getColleges()` (`cache: 'no-store'`) |
| `/colleges/[slug]` | Async Server Component | `dynamic = 'force-dynamic'` SSR + `generateMetadata` + JSON-LD | `getCollegeBySlug(slug)` (`cache: 'no-store'`) |
| `/compare`, `/fee-atlas`, `/predictor` | Client (`"use client"`) | Client-side fetch in `useEffect` / form submit | Backend APIs with local fallback samples |
| `/campus`, `/solutions` | Client (`"use client"`) | Client-side fetch + interactive demo state | `campus` APIs + `demoBatches.js` fallback |
| `/courses` | Client (`"use client"`) | Client-rendered filtering/accordion | Static `src/data/coursesData.js` |
| `/courses/[slug]` | Async Server Component | SSG (`generateStaticParams`) + ISR (`revalidate = 3600`) | Static `coursesData.js` + broken `courseApi.js` calls |
| `/courses/[slug]/[state]` | Async Server Component | `dynamic = 'force-dynamic'` SSR | Static `coursesData.js` + broken `courseApi.js` calls |
| `/exams`, `/careers` | Client (`"use client"`) | Client-rendered filtering | Static `examsData.js`, `careersData.js` |
| `/exams/[slug]`, `/careers/[slug]` | Async Server Component | SSG (`generateStaticParams`) + ISR (`revalidate = 3600`) | Static `examsData.js`, `careersData.js` |
| `/guides` | Server Component | Static prerender | Static `src/lib/data/guides.js` |
| `/guides/[slug]` | Async Server Component | SSG (`generateStaticParams`) | Static `src/lib/data/guides.js` |
| `/tools`, `/tools/*`, `/scholarships`, `/about`, `/admissions`, `/ambassador` | Mix of Client / Server | Static prerender / client interactivity | Pure client state or static JSX |
| `/sitemap.xml` (`sitemap.js`), `/robots.txt` (`robots.js`) | Dynamic Metadata Route | `force-dynamic` (`sitemap.js`) | `getColleges()` (limit 30 default!) + static arrays |

### 5.3 UI Implementation

- **Design System**: Warm Sand Beige (`#f6f1e5`, `#fcf9f2`) and Forest Green (`#1f3d2b`, `#14291c`, `#2e5940`) with Warm Sand Ochre (`#a67c52`) accents, defined via CSS custom properties in `src/app/globals.css`. Institution routes override typography gradients, heroes, and module cards via `.ax-app` selectors in `AcadamixGlobals.css`. Fonts (`Inter` and `Outfit`) are loaded via `@import url(...)` in `globals.css`.
- **Form Handling & Filtering**:
  - `/colleges` uses standard HTML `<form action="/colleges" method="GET">` submissions inside `FilterSidebar.jsx` and `colleges/page.jsx`, triggering full page navigations rather than client router updates.
  - `/predictor`, `/campus`, `/solutions`, `/ambassador`, and `CollegeSidebar` use controlled React state (`useState`).
- **Error & Loading States**: `colleges/loading.jsx` provides a route loading state; `fee-atlas`, `predictor`, `compare`, and `GlobalSearchModal` use `Loader2` spinners. However, network/API errors are frequently hidden by silent fallbacks.

### 5.4 API Integration (`src/lib/api.js` & `src/lib/courseApi.js`)

- **Base URL**: `process.env.NEXT_PUBLIC_API_URL` (set to `https://api.pathup.in/api` in `next_frontend/.env.local`).
- **Authentication Headers**: None sent (`Content-Type: application/json` only). No JWT, session cookie credentials, or API keys are attached.
- **`fetchAPI` Behavior**: Returns `null` on HTTP `404`, `{ results: [], count: 0, _error: true }` on other non-OK statuses, and **hardcoded dummy data** (`IIT Bombay`, `AIIMS`, `IIM Ahmedabad` for `colleges`, or `coursesData` slice for `courses`) inside the `catch` block if the backend is unreachable.
- **Direct Fetch Bypass**: `RelatedColleges.jsx` bypasses `fetchAPI` and calls `fetch(`${process.env.NEXT_PUBLIC_API_URL}/colleges/?state=...`)` directly.

### 5.5 Frontend Features: Working vs Incomplete / Mock

- **Working (Backend-Backed)**:
  - College Finder (`/colleges`), pagination (`LoadMoreColleges.jsx`), and basic detail view (`/colleges/[slug]` core profile, courses, gallery, videos, correction report submission).
  - Global Search (`GlobalSearchModal.jsx`, `Ctrl+K`) querying `/api/colleges/search/` + local catalog.
  - College Comparison (`/compare` + `CompareBasketBar` + `CompareModal`) backed by `/api/colleges/compare/` and `localStorage` (`pathup_compare_basket_v1`).
  - India Fee Atlas (`/fee-atlas`) backed by `/api/insights/fee-atlas/` (with sample fallback if offline/empty).
  - Cutoff Predictor (`/predictor`) backed by `/api/predictor/` (with sample fallback if offline/empty).
  - Campus Attendance Portal (`/campus`) & Demo Lead form (`/solutions#request-demo`) backed by `/api/campus/*` (with demo fallback).
- **Working (Pure Client-Side / Static Data)**:
  - All 5 calculators under `/tools/*` (Attendance 75%, CGPA-to-Percentage, Percentile-to-Rank, Education Loan EMI, Study Timetable).
  - Static directories: `/courses`, `/exams`, `/exams/[slug]`, `/careers`, `/careers/[slug]`, `/scholarships`, `/guides`, `/guides/[slug]`, `/about`.
- **Incomplete / Mock / Broken**:
  - **College Detail Tabs**: `OverviewTab.jsx` hardcodes `"120 Acres"`, `"Competitive"`, `"#45 NIRF Ranking Engineering 2023"`, and shows `"A++ NAAC Grade"` whenever `aicte_id` is present; `PlacementsTab.jsx` hardcodes `"₹ 15 LPA*"`, `"₹ 4.5 LPA*"`, `"85%+"`, and 8 IT recruiters; `CutoffsTab.jsx` shows static 2023 mock tables; `ReviewsTab.jsx` shows 3 mock reviews (`Rahul Sharma`, `Sneha Patel`, `Aman Singh`) and `"124 reviews"` with non-functional buttons.
  - **College Action Strip & Lead Form**: `CollegeActionStrip.jsx` hardcodes `"₹ 15 LPA*"`, `"Aug 15"`, and has non-functional `Brochure` and `Apply Now` buttons. `CollegeSidebar.jsx` lead form only runs `alert(...)` and its map is a static Unsplash image.
  - **Ambassador Form (`ambassador/page.jsx`)**: `handleSubmit` only logs to `console.log` and sets `formSubmitted = true`.
  - **Admissions Page (`admissions/page.jsx`)**: 15-line placeholder stub (`"Get personalized guidance for your college admissions."`).
  - **Guides Search & Category Pills (`guides/page.jsx`)**: Unwired HTML input and buttons marked `{/* Quick Filter & Search UI Placeholder */}`.
  - **Course-State SEO Pages (`courses/[slug]/page.jsx`, `courses/[slug]/[state]/page.jsx`)**: Call non-existent backend routes via `courseApi.js`.

### 5.6 Frontend Limitations

1. **Silent Error Swallowing**: `SolutionsPage` (`solutions/page.jsx:52-54`) and `CollegeSidebar` (`CollegeSidebar.jsx:35-37`) set `'sent'` / `'done'` inside `catch {}` blocks even when the POST request fails.
2. **Broken Field Mapping in `RelatedColleges.jsx`**: Line 62 checks `col.overall_rating` and line 75 checks `col.courses`, whereas `CollegeListSerializer` returns `rating` and `course_count`.
3. **Inline Styles vs CSS Architecture Mixing**: `CollegeDetailClient.jsx` and all `src/components/college/*Tab.jsx` files rely heavily on inline `style={{ ... }}` and `<style jsx global>` instead of the CSS system in `globals.css`.
4. **Static Sitemap Truncation**: `sitemap.js` calls `getColleges()` without pagination/limit overrides, capping dynamic college URLs in `/sitemap.xml` at Django's `default_limit = 30`.
5. **Hardcoded Brand/Domain Mismatch**: `guides/page.jsx:13` sets `openGraph.url` to `https://pathup.com/guides` instead of `pathup.in`.
6. **Legacy/Dead Artifacts**: `original_colleges_page.jsx`, `fix.js`, `verify.js`, and multiple `build_*.txt` logs remain tracked/present in `next_frontend/`.

---

## 6. Backend System Audit

### 6.1 Project Structure (`Path_Up/pathup_backend/`)

- **Django Settings (`pathup_backend/settings.py`)**: Monolithic settings file (`363` lines) loading `.env` via `load_dotenv()`.
  - `INSTALLED_APPS`: `jazzmin`, `pathup_backend.apps.PathUpAdminConfig` (replaces `django.contrib.admin`), `auth`, `contenttypes`, `sessions`, `messages`, `staticfiles`, `rest_framework`, `django_filters`, `corsheaders`, `colleges`, `campus`.
  - `MIDDLEWARE`: `CorsMiddleware`, `SecurityMiddleware`, `WhiteNoiseMiddleware`, `SessionMiddleware`, `CommonMiddleware`, `CsrfViewMiddleware`, `AuthenticationMiddleware`, `MessageMiddleware`, `XFrameOptionsMiddleware`.
  - `ROOT_URLCONF`: `pathup_backend.urls` mounts `admin/`, `colleges.urls` at root `""`, `campus.urls` at root `""`, and `api-auth/` (`rest_framework.urls`).
  - **Settings Divergence**: The parent repo's `HEAD` (`3ed1869`) refactored `settings.py` into `settings_base.py`, `settings_dev.py`, and `settings_prod.py`, but those split files are absent in `Path_Up/pathup_backend/`.

### 6.2 Application Modules

1. **`pathup_backend` (Project Core)**
   - **Files**: `settings.py`, `urls.py`, `celery.py`, `admin_site.py`, `apps.py`, `wsgi.py`, `asgi.py`.
   - **Responsibility**: Global configuration, Celery bootstrap (`app = Celery('pathup_backend')`), and `PathUpAdminSite` which regroups `colleges` models into 5 Jazzmin sidebar categories (`College Core Data`, `Academic Structure`, `Admissions & Career`, `Campus & Facilities`, `Media & Reviews`). Note: `campus` models fall under `other_apps` and display above `colleges`.
2. **`colleges` (Core Discovery, Search, Insights & SEO)**
   - **Models (`17`)**: `University`, `Facility`, `Accreditation`, `EntranceExam`, `Stream`, `Specialization`, `Degree`, `Course`, `College`, `CollegeImage`, `CollegeVideo`, `CollegeCourse`, `Skill`, `Career`, `Job`, `Placement`, `StudentReview`, `ExamCutoff`, `CollegeCorrectionReport` (actually `19` model classes total — `17` core/media/cutoff/review + `Skill`, `Career`? Let's count precisely from `colleges/models.py`: `University`, `Facility`, `Accreditation`, `EntranceExam`, `Stream`, `Specialization`, `Degree`, `Course`, `College`, `CollegeImage`, `CollegeVideo`, `CollegeCourse`, `Skill`, `Career`, `Job`, `Placement`, `StudentReview`, `ExamCutoff`, `CollegeCorrectionReport` = **19 models**).
   - **Serializers**: `CollegeListSerializer`, `CollegeSerializer`, `CollegeCourseSerializer`, `CollegeImageSerializer`, `CollegeVideoSerializer`, `CollegeComparisonSerializer`, `ExamCutoffSerializer`, `CollegeCorrectionReportSerializer`, plus unused serializers (`StreamSerializer`, `SpecializationSerializer`, `DegreeSerializer`, `CourseSerializer`, `SkillSerializer`, `CareerSerializer`, `JobSerializer`, `PlacementSerializer`, `StudentReviewSerializer`).
   - **Views**: `views.py` (9 API views + `CollegeFilter` + `CollegePagination`) and `seo_views.py` (10 SEO/sitemap/robots API views).
   - **Services & Utilities**: `search_service.py` (Meilisearch client & document formatter), `seo_schema.py` (Schema.org JSON-LD builders), `image_utils.py` (Pillow WebP optimizer), `utils.py` (`get_client_ip`), `signals.py`, `tasks.py`.
3. **`campus` (Institutional Attendance & Leads)**
   - **Models (`6`)**: `Institution`, `AcademicBatch`, `CampusStudent`, `AttendanceSession`, `AttendanceRecord`, `InstitutionDemoLead`.
   - **Views**: `CampusOverviewAPIView`, `MarkAttendanceAPIView`, `AttendanceExportCSVAPIView`, `InstitutionDemoLeadAPIView`.
   - **Dependencies**: Standalone app with no foreign keys to `colleges` or `django.contrib.auth.models.User`.

### 6.3 Business Logic & Validation

- **Service-Layer Organization**: Most business logic resides directly inside DRF `APIView` classes (`FeeAtlasAPIView`, `CutoffPredictorAPIView`, `CollegeComparisonAPIView`, `CollegeSearchAPIView`) and Celery tasks (`calculate_trending_scores`, `precompute_seo_aggregates`), rather than dedicated service modules. Only Meilisearch formatting (`search_service.py`), JSON-LD generation (`seo_schema.py`), image optimization (`image_utils.py`), and `_compute_batch_roster_summary` (`campus/views.py`) are extracted into helper functions.
- **Model-Level Logic**:
  - Auto-slugification with sequential `-1`, `-2` collision checks in `save()` on `EntranceExam`, `Stream`, `Specialization`, `Degree`, `Course`, `College`, `Career`, and `Institution`.
  - Auto-image optimization in `College.save()` and `CollegeImage.save()`.
  - Custom `PublishedCollegeManager` (`College.published`) filtering `status='completed'`.
- **Transactions**: `MarkAttendanceAPIView` wraps `AttendanceSession` + `AttendanceRecord` `update_or_create` calls in `transaction.atomic()`. `import_colleges.py` and `import_excel_data.py` also use `transaction.atomic()`.

### 6.4 Authentication and Authorization

- **API Authentication**: **None configured**. `REST_FRAMEWORK` in `settings.py` defines only `DEFAULT_THROTTLE_CLASSES` and `DEFAULT_THROTTLE_RATES`; it does not set `DEFAULT_AUTHENTICATION_CLASSES` or `DEFAULT_PERMISSION_CLASSES` (DRF defaults to `SessionAuthentication`, `BasicAuthentication`, and `AllowAny`).
- **User Model & Roles**: Uses Django's default `auth.User` and `auth.Group` exclusively for `/admin/` and `/api-auth/`. There are no student accounts, institution user accounts, JWT/token auth, or role-based API permissions.
- **Campus Exposure**: `CampusOverviewAPIView`, `MarkAttendanceAPIView`, and `AttendanceExportCSVAPIView` have no permission classes, allowing any anonymous client to view student rosters, alter attendance records, and download CSV exports.

### 6.5 Background Processing (Celery & Celery Beat)

- **Configuration (`pathup_backend/celery.py` & `settings.py`)**:
  - Broker: `CELERY_BROKER_URL` (default `redis://127.0.0.1:6379/0`).
  - Result Backend: `CELERY_RESULT_BACKEND` (default `redis://127.0.0.1:6379/2`).
  - Safety limits: `CELERY_TASK_SOFT_TIME_LIMIT = 120`, `CELERY_TASK_TIME_LIMIT = 300`, `CELERY_WORKER_MAX_TASKS_PER_CHILD = 100`, `CELERY_WORKER_CONCURRENCY = 4`, `CELERY_TASK_ACKS_LATE = True`.
  - Routing: `colleges.tasks.*` routed to `search_indexing` queue.
- **Tasks (`colleges/tasks.py`)**:
  - `bulk_update_colleges_in_meilisearch(college_ids_list)`: `autoretry_for=(Exception,)`, `max_retries=5`, exponential backoff `countdown=2 ** retries`.
  - `remove_college_from_meilisearch(college_id)`: Best-effort delete, swallows exceptions.
  - `calculate_trending_scores()`: Scheduled every 6 hours (`minute=0, hour='*/6'`). Reads 7 days of `college:views:daily:*` hashes, deletes day >= 7 keys, computes `(rating * 50) + (view_score * 30) + (log(reviews + 1) * 20)`, and rebuilds `rankings:trending:*` ZSETs.
  - `precompute_seo_aggregates()`: Scheduled every 6 hours (`minute=30, hour='*/6'`). Computes state and city counts, average ratings, ownership breakdowns, and top 5 cities per state, storing JSON blobs in Redis (`seo:state:*`, `seo:city:*`).
- **Signal Fallback**: `colleges/signals.py` attempts `.delay()` first and falls back to synchronous Meilisearch HTTP calls if the broker is unreachable.

### 6.6 Backend Limitations

1. **In-Memory Aggregation on Every Request (`FeeAtlasAPIView` & `CutoffPredictorAPIView`)**: `FeeAtlasAPIView` loads *all* `CollegeCourse` rows (`college__status='completed'`, `tuition_fee__gt=0`) into Python memory on every HTTP GET to compute `degree_summary` and `state_stats`, then filters in Python rather than SQL. Similarly, `CutoffPredictorAPIView` iterates matching `ExamCutoff` rows in Python.
2. **N+1 Queries**:
   - `AttendanceSessionSerializer` (`campus/serializers.py:40-47`) runs 3 separate `.count()` queries (`Present`, `Absent`, `Late`) per session (`30` extra SQL queries for 10 sessions).
   - `format_college_for_search()` calls `college.reviews.count()` per college during indexing.
   - `precompute_seo_aggregates()` executes `2 * len(states) + len(cities)` additional queries inside loops.
3. **Unfiltered Reverse-FK Joins in `CollegeFilter`**: Filtering on `min_tuition_fee` / `stream` / `course__degree` joins `offered_courses` without `.distinct()` on `CollegeListAPIView.get_queryset()`, which can interact unexpectedly with `LimitOffsetPagination` counts or duplicate rows depending on filter combinations.
4. **Unused Models & Code**: `Skill`, `Career`, `Job`, `Placement`, `StudentReview` have no API endpoints exposed in `colleges/urls.py`, and `seo_views.py` `SEOCourseSummaryListAPIView` contains a `# TODO` because `precompute_seo_aggregates()` never populates `seo:course:*`.
5. **Unsafe Query Construction**: `CutoffPredictorAPIView:579` uses ORM `|` (`qs.filter(...) | qs.filter(...)`) instead of `Q(...)`; `CollegeSearchAPIView:155` interpolates query parameters directly into a Meilisearch filter string (`f"{search_key} = '{val}'"`) without escaping quotes.
6. **Hardcoded URLs & Secrets**: `MAIN_WEBSITE_URL = "https://pathup.in"` is hardcoded in `seo_schema.py`; `SECRET_KEY` and MySQL password are hardcoded in `settings.py`.

---

## 7. Database Audit

### 7.1 Database Overview

- **Engine**: MySQL (`django.db.backends.mysql`, `mysqlclient` `2.2.8`).
- **Configuration**: `NAME='pathup_db'`, `USER='pathup_user'`, `HOST='localhost'`, hardcoded in `settings.py` (not read from `.env`). No `CONN_MAX_AGE` or read-replica routing is configured.
- **ORM Usage**: Standard Django ORM with `BigAutoField` default PKs (`AutoField` not overridden), `select_related`, `prefetch_related`, `Count`/`Min`/`Avg` annotations, and `transaction.atomic()` in attendance marking and bulk imports.

### 7.2 Application Data Models

#### `colleges` App (`19` Models)

| Model | Purpose | Key Fields & Types | Relationships & Constraints |
|---|---|---|---|
| `University` | Affiliating university | `name` (`CharField(255)`, indexed), `location`, `established_year` | Reverse `colleges` from `College` |
| `Facility` | Campus amenity lookup | `name` (`CharField(100)`, `unique=True`) | M2M with `College` |
| `Accreditation` | Quality/accreditation grade | `body_name` (`CharField(100)`), `grade` (`CharField(50)`) | M2M with `College` |
| `EntranceExam` | Admission test entity | `name` (`unique=True`, indexed), `description`, `slug` (`unique=True`, indexed) | Reverse `required_for_courses`, `cutoffs` |
| `Stream` | Broad academic stream | `name` (`unique=True`, indexed), `slug` (`unique=True`, indexed) | Reverse `specializations` |
| `Specialization` | Sub-discipline under a stream | `name` (indexed), `slug` (`unique=True`, indexed) | FK `stream -> Stream` (`CASCADE`, nullable) |
| `Degree` | Degree level (`B.Tech`, `MBA`) | `name` (`CharField(50)`, `unique=True`, indexed), `slug` (`unique=True`, indexed) | Reverse `courses` |
| `Course` | `Degree` + `Specialization` pair | `duration_years` (`Decimal(4,1)`, default `4.0`), `slug` (`unique=True`, indexed) | FK `degree`, FK `specialization` (`CASCADE`); `unique_together=('degree','specialization')` |
| `College` | Core institution record | `name`, `aicte_id` (`unique`, nullable), `city`, `district`, `state`, `country`, `established_year`, `ownership_type` (`Government`/`Private`/`Aided`), `website_url`, `email`, `phone_number`, `rating` (`Decimal(3,1)`), `slug` (`unique`), `logo` (`ImageField`), `status` (`draft`/`completed`, default `draft`) | FK `university -> University` (`SET_NULL`); M2M `accreditations`, `facilities`; Indexes on `name`, `state`, `status` (plus `db_index` on `aicte_id`, `city`, `district`, `ownership_type`, `rating`, `slug`) |
| `CollegeImage` | Gallery photos | `image` (`ImageField`), `caption`, `is_primary` (`BooleanField`) | FK `college -> College` (`CASCADE`, `related_name='images'`) |
| `CollegeVideo` | YouTube videos | `video_url` (`URLField(500)`), `title` | FK `college -> College` (`CASCADE`, `related_name='videos'`) |
| `CollegeCourse` | Pivot: college-specific offering | `aicte_id`, `seat_intake`, `entrance_exam_requirements`, `cutoff_rank` (`CharField(100)`), `course_duration`, `tuition_fee` (`Decimal(10,2)`, indexed), `hostel_fee`, `placement_rate`, `average_salary`, `highest_salary` | FK `college -> College` (`CASCADE`), FK `course -> Course` (`CASCADE`), FK `entrance_exam -> EntranceExam` (`SET_NULL`); `unique_together=('college','course')`; Index on `tuition_fee` |
| `Skill` | Career skill tag | `skill_name` (indexed), `description`, timestamps | M2M with `Career` |
| `Career` | Career path record | `career_name` (indexed), `slug` (`unique`), `description`, `industry_sector`, `average_salary_range`, `demand_growth_rate`, `future_outlook`, timestamps | M2M `courses -> Course`, `skills -> Skill` |
| `Job` | Job role under a career | `job_title` (indexed), `average_salary_range`, `industry_demand_level`, timestamps | FK `associated_career -> Career` (`CASCADE`) |
| `Placement` | Detailed placement record | `average_salary`, `highest_salary`, `placement_percentage`, `major_recruiters` (`TextField`), timestamps | FK `college_course -> CollegeCourse` (`CASCADE`) |
| `StudentReview` | Student/alumni review | `rating_score`, `rating_faculty`, `rating_placement`, `rating_infrastructure`, `rating_campus_life`, `review_text`, `reviewer_role` (`Student`/`Alumni`), `year_of_study_or_graduation`, timestamps | FK `college_reference -> College` (`CASCADE`), FK `course_reference -> Course` (`SET_NULL`) |
| `ExamCutoff` | Structured cutoff rank row | `year` (indexed), `round_name`, `category` (`OPEN`, `EWS`, `OBC-NCL`, `SC`, `ST`, `*-PwD`), `gender` (`Gender-Neutral`/`Female-only`), `quota` (`AI`/`HS`/`OS`), `opening_rank`, `closing_rank` (indexed) | FK `college_course -> CollegeCourse` (`CASCADE`), FK `entrance_exam -> EntranceExam` (`CASCADE`); Composite indexes on `(entrance_exam, category, gender, closing_rank)` and `(college_course, year)` |
| `CollegeCorrectionReport` | Crowdsourced data fix flag | `field_name`, `current_value`, `suggested_value`, `source_url`, `notes`, `reporter_email`, `status` (`pending`/`reviewed`/`resolved`, indexed), `created_at` | FK `college -> College` (`CASCADE`) |

#### `campus` App (`6` Models)

| Model | Purpose | Key Fields & Types | Relationships & Constraints |
|---|---|---|---|
| `Institution` | Tenant institution profile | `name`, `slug` (`unique`), `code` (`unique`), `city`, `state`, `institution_type` (`College`/`School`/`Coaching`), `min_attendance_pct` (`Decimal(5,2)`, default `75.00`), `created_at` | Reverse `batches` |
| `AcademicBatch` | Class / semester cohort | `name`, `department`, `academic_year` (default `'2026-27'`) | FK `institution -> Institution` (`CASCADE`); `unique_together=('institution','name','academic_year')` |
| `CampusStudent` | Student enrolled in batch | `roll_number`, `full_name`, `email`, `phone`, `is_active` | FK `batch -> AcademicBatch` (`CASCADE`); `unique_together=('batch','roll_number')` |
| `AttendanceSession` | Single class period roll call | `date` (indexed), `subject_name`, `period_label`, `marked_by`, `created_at` | FK `batch -> AcademicBatch` (`CASCADE`); `unique_together=('batch','date','subject_name','period_label')` |
| `AttendanceRecord` | Per-student attendance mark | `status` (`Present`/`Absent`/`Late`, indexed), `remarks` | FK `session -> AttendanceSession` (`CASCADE`), FK `student -> CampusStudent` (`CASCADE`); `unique_together=('session','student')` |
| `InstitutionDemoLead` | Onboarding sales inquiry | `institution_name`, `contact_name`, `email`, `phone`, `institution_type`, `student_count`, `notes`, `created_at` | Standalone |

### 7.3 Core Entity Relationships

```mermaid
erDiagram
    University ||--o{ College : "affiliates"
    College }o--o{ Accreditation : "holds"
    College }o--o{ Facility : "offers"
    College ||--o{ CollegeImage : "has gallery"
    College ||--o{ CollegeVideo : "has videos"
    College ||--o{ CollegeCourse : "offers"
    College ||--o{ StudentReview : "receives"
    College ||--o{ CollegeCorrectionReport : "flagged by"
    Stream ||--o{ Specialization : "contains"
    Degree ||--o{ Course : "defines"
    Specialization ||--o{ Course : "specializes"
    Course ||--o{ CollegeCourse : "offered as"
    EntranceExam ||--o{ CollegeCourse : "required for"
    CollegeCourse ||--o{ Placement : "tracks"
    CollegeCourse ||--o{ ExamCutoff : "has cutoffs"
    EntranceExam ||--o{ ExamCutoff : "governs"
    Career }o--o{ Course : "maps to"
    Career }o--o{ Skill : "requires"
    Career ||--o{ Job : "leads to"

    Institution ||--o{ AcademicBatch : "owns"
    AcademicBatch ||--o{ CampusStudent : "enrolls"
    AcademicBatch ||--o{ AttendanceSession : "holds"
    AttendanceSession ||--o{ AttendanceRecord : "records"
    CampusStudent ||--o{ AttendanceRecord : "marked in"
```

### 7.4 Migrations & Schema Evolution

- **`colleges/migrations/` (`0001`–`0009`)**:
  - `0001_initial` (`2026-03-01`): Initial simple `College`, `Course`, `CollegeCourse`, `StudentReview` schema.
  - `0002_college_slug` (`2026-03-01`): Added nullable unique `College.slug`.
  - `0003` (`2026-03-04`): Major normalization adding `University`, `Facility`, `Accreditation`, `EntranceExam`, `Stream`, `Specialization`, `Degree`, `Skill`, `Career`, `Job`, `Placement`, and refactoring `College`/`Course`/`CollegeCourse`.
  - `0004` (`2026-03-04`): Added `aicte_id` to `College` and `CollegeCourse`.
  - `0005` & `0006` (`2026-03-15`): Added `College.status` (`draft`/`completed`) and data migration marking existing rows `'completed'`.
  - `0007` & `0008` (`2026-03-17`): Added `College.logo` and `CollegeVideo`.
  - `0009` (`2026-11-27`): Added `CollegeCorrectionReport` and `ExamCutoff` (currently **untracked** in `Path_Up` Git working tree).
- **`campus/migrations/` (`0001_initial`, `2026-11-27`)**: Creates all 6 `campus` models (also **untracked** in `Path_Up` Git working tree).

### 7.5 Data Integrity & Limitations

1. **Duplicate College Risk**: `College` has no uniqueness constraint on `(name, city, state)` — `aicte_id` and `slug` are unique, so two imports of the same college without `aicte_id` create `"college-name"` and `"college-name-1"`.
2. **Redundant Placement & Cutoff Fields**: `CollegeCourse` carries `placement_rate`, `average_salary`, `highest_salary`, and `cutoff_rank` directly on the pivot model, duplicating the dedicated `Placement` and `ExamCutoff` models.
3. **Nullable Foreign Keys on Pivots**: `CollegeCourse.college` and `CollegeCourse.course`, `Course.degree` and `Course.specialization`, and `StudentReview.college_reference` are all `null=True, blank=True`, yet `__str__()` methods (e.g., `Course.__str__`, `CollegeCourse.__str__`, `StudentReview.__str__`) dereference them without null checks (would raise `AttributeError` if null).
4. **No Soft Deletion & Missing `updated_at` on `College`**: `College` uses hard `CASCADE` deletes and lacks `created_at`/`updated_at` timestamps (explicitly noted in `seo_views.py:213` as missing `lastmod`).
5. **Check-in Risk**: `0009` and `campus/0001_initial` are uncommitted in `Path_Up`, creating schema drift risk across environments.

---

## 8. API Audit

All endpoints are served without URL versioning (no `/api/v1/`). All endpoints currently allow unauthenticated access (`AllowAny` default) and share global DRF throttling (`anon: 100/day`, `user: 1000/day` — note how low `100/day` is for SSR/bot traffic!) unless overridden on the view.

### 8.1 `colleges` Core, Search, Insights & Predictor Endpoints

| Endpoint | Methods | Purpose | Auth / Throttle | Pagination / Filtering |
|---|---|---|---|---|
| `/api/colleges/` | `GET` | List published colleges | None / Global (`100/day` anon) | `LimitOffsetPagination` (`default=30`, `max=100`); `CollegeFilter` (`name`, `city`, `state`, `district`, `ownership_type`, `university`, `accreditation`, `entrance_exam`, `min_rating`, `stream`, `course__specialization`, `course__degree`, `min_tuition_fee`, `max_tuition_fee`, `offered_courses__tuition_fee__gt`); `OrderingFilter` (`rating`, `name`, `established_year`, `min_fee`, `offered_courses__tuition_fee`) |
| `/api/colleges/<slug>/` | `GET` | Full college detail + Redis view counter (`HINCRBY`, 5-min IP guard) | None / Global | Lookup by `slug`; `College.published` |
| `/api/colleges/search/` | `GET` | Typo-tolerant Meilisearch search + MySQL hydration | None / `30/minute` (`SearchRateThrottle`) | `q`, `limit` (default 10), `offset` (default 0), `city`, `state`, `course` |
| `/api/colleges/trending/` | `GET` | Top colleges from Redis `ZREVRANGE` | None / Global | `limit` (default 10), `city`, `state` |
| `/api/colleges/compare/` | `GET` | Compare up to 5 colleges + facilities matrix | None / Global | `ids` (comma-separated) or `slugs` (comma-separated); max 5 |
| `/api/colleges/<slug>/report-correction/` | `POST` | Submit crowdsourced data correction | None / `AnonRateThrottle` | Body: `field_name`, `suggested_value`, optional `current_value`, `source_url`, `notes`, `reporter_email` |
| `/api/insights/fee-atlas/` | `GET` | Fee exploration & state medians by degree | None / Global | `degree` (default `B.Tech`), `mode` (`total`/`annual`), `max_budget`, `state`, `ownership_type`, `accreditation`, `sort`, `limit`, `offset` |
| `/api/predictor/` | `GET`, `POST` | Safe / Moderate / Ambitious college bands by rank | None / Global | `exam`, `rank` (required for results), `category`, `gender`, `home_state`, `ownership_type`, `limit` |
| `/api/health/` | `GET` | Probes MySQL, Redis, Meilisearch, Celery worker ping | None / `throttle_classes = []` | Returns `200` if all OK, `503` if any dependency fails |

### 8.2 `colleges` SEO & Crawler Endpoints (`colleges/seo_views.py`)

| Endpoint | Methods | Purpose | Backing Store |
|---|---|---|---|
| `/api/seo/cities/` | `GET` | List all city SEO summaries | Redis `seo:city:all` |
| `/api/seo/cities/<str:city>/` | `GET` | City SEO stats + JSON-LD `ItemList` | Redis `seo:city:{city}` + `rankings:trending:city:{city}` |
| `/api/seo/states/` | `GET` | List all state SEO summaries | Redis `seo:state:all` |
| `/api/seo/states/<str:state>/` | `GET` | State SEO stats | Redis `seo:state:{state}` |
| `/api/seo/courses/` | `GET` | Placeholder (reads unpopulated `seo:course:all`) | Redis `seo:course:all` (always empty) |
| `/api/seo/courses/<slug:slug>/` | `GET` | Placeholder (reads unpopulated `seo:course:{slug}`) | Redis `seo:course:{slug}` (always 404) |
| `/api/seo/top-colleges/` & `/api/seo/top-colleges/<str:location>/` | `GET` | Top 20 India or Top 10 city/state colleges + JSON-LD | Redis `rankings:trending:*` + MySQL |
| `/api/sitemap/index/` | `GET` | Chunked sitemap index JSON (`1000` colleges/page) | MySQL count |
| `/api/sitemap/` | `GET` | Sitemap URLs (`?type=colleges&page=1`, `cities`, `states`) | MySQL / Redis |
| `/api/robots/` | `GET` | JSON crawl directives | Static response |

### 8.3 `campus` Institutional Endpoints (`campus/urls.py`)

| Endpoint | Methods | Purpose | Auth / Permissions |
|---|---|---|---|
| `/api/campus/overview/` | `GET` | Institutions, batches, computed attendance roster, recent 10 sessions | None / `AnonRateThrottle` |
| `/api/campus/attendance/mark/` | `POST` | Atomically create/update `AttendanceSession` & `AttendanceRecord` rows | None / `AnonRateThrottle` |
| `/api/campus/attendance/export/` | `GET` | Download CSV attendance summary (`_csv_safe` formula-injection escaped) | None / `AnonRateThrottle` |
| `/api/campus/leads/` | `POST` | Save `InstitutionDemoLead` | None / `AnonRateThrottle` |

### 8.4 Representative Verified Response Examples

**`GET /api/colleges/compare/?ids=1,2`** (from `colleges/views.py:365-372`):
```json
{
  "count": 2,
  "colleges": [
    {
      "id": 1,
      "name": "NIT Trichy",
      "slug": "nit-trichy",
      "city": "Tiruchirappalli",
      "state": "Tamil Nadu",
      "ownership_type": "Government",
      "rating": "4.8",
      "min_fee": 125000.0,
      "max_fee": 125000.0,
      "course_count": 1,
      "degrees": ["B.Tech"],
      "accreditations": [{"body_name": "NAAC", "grade": "A++"}],
      "facilities": ["Hostel", "Library"]
    }
  ],
  "facilities_matrix": {
    "all_facilities": ["Hostel", "Library"],
    "common_facilities": ["Library"]
  }
}
```

### 8.5 Missing / Inconsistent API Contracts

- **Frontend Calls to Non-Existent Backend Routes**: `next_frontend/src/lib/api.js` defines `getCourses()` (`/courses/`) and `getCourseBySlug()` (`/courses/<slug>/`), and `courseApi.js` calls `/courses/<slug>/states/`, `/courses/<slug>/states/<state>/colleges/`, and `/seo/top-course-states/`. None of these routes exist in `colleges/urls.py`.
- **Inconsistent Response Shapes**: `CollegeListAPIView` returns DRF paginated `{ count, next, previous, results }`; `CollegeSearchAPIView` and `TrendingCollegesAPIView` return `{ results, count, ... }` without `next`/`previous`; `CollegeComparisonAPIView` returns `{ count, colleges, facilities_matrix }`; `FeeAtlasAPIView` returns `{ results, total_count, matching_count, ... }`.
- **No OpenAPI / Swagger Schema**: Neither `drf-spectacular` nor `drf-yasg` is installed or configured.
- **Unprotected Low Global Anon Throttle**: `AnonRateThrottle` is `100/day` globally. Next.js SSR (`force-dynamic` on `/colleges` and `/colleges/[slug]`) calling Django from the frontend server IP can hit `429 Too Many Requests` after 100 SSR requests/day if `X-Forwarded-For` is not forwarded or if browser clients share NAT/IPs.

---

## 9. Search and Caching Audit

### 9.1 Meilisearch Implementation (`colleges/search_service.py`)

- **Index**: `colleges` (primary key `id`).
- **Settings (on `initialize_index`)**:
  - `searchableAttributes`: `['name', 'university_name', 'city', 'state', 'course_names']`
  - `filterableAttributes`: `['city', 'state', 'course_names', 'ownership_type']`
  - `sortableAttributes`: `['ranking_score']`
  - `rankingRules`: `['words', 'typo', 'proximity', 'attribute', 'sort', 'exactness']`
- **Document Shape (`format_college_for_search`)**: `id`, `name`, `city`, `state`, `ownership_type`, `university_name`, `course_names` (unique set of degree & specialization names), `ranking_score` (`int(rating * 10 + (10 if reviews > 50 else 0))`).
- **Update & Sync Mechanisms**:
  1. **Real-Time Signals (`colleges/signals.py`)**: `post_save`/`post_delete` on `College`, `CollegeCourse`, `StudentReview` enqueue Celery tasks (`bulk_update_colleges_in_meilisearch`, `remove_college_from_meilisearch`), with synchronous fallback if Celery/Redis broker fails.
  2. **`sync_meilisearch` Command**: Zero-downtime versioned index swap (`colleges_v_<timestamp>` -> `swap_indexes` -> delete old `colleges_v_*`). **Bug**: Queries `College.objects.all()`, indexing unpublished `draft` colleges into search!
  3. **`sync_search` Command**: Deletes `'colleges'` index and queues `College.published` IDs in chunks of 50 via Celery. **Bug**: Never calls `initialize_index('colleges')` after `delete_index('colleges')`, so `bulk_update_colleges_in_meilisearch` fails with `index_not_found`!
- **Query Lifecycle & Failure Mode**: `CollegeSearchAPIView` searches Meilisearch, extracts `hit_ids`, hydrates from `College.published` via `id__in`, and re-orders in Python. If Meilisearch fails or raises an exception, the view returns `200 OK` with `{"results": [], "count": 0}`—indistinguishable to callers from zero matching colleges.

### 9.2 Redis Caching & Analytics Implementation

- **Redis Databases**:
  - DB `0`: Celery broker (`CELERY_BROKER_URL`).
  - DB `1`: Django default cache (`CACHES['default']`, `KEY_PREFIX='pathup'`, `ZlibCompressor`, `IGNORE_EXCEPTIONS=True`, `CACHE_TTL=3600`). Also accessed directly via `get_redis_connection("default")` for counters, ZSETs, and SEO blobs!
  - DB `2`: Celery result backend (`CELERY_RESULT_BACKEND`).
- **Key Conventions**:
  - View anti-abuse guard (via `django.core.cache`): `view_guard:{college_id}:{ip}` (TTL `300s`).
  - Daily view hash (raw Redis): `college:views:daily:{YYYY-MM-DD}` (cleaned up after 7 days by `calculate_trending_scores`).
  - Trending ZSETs: `rankings:trending:global`, `rankings:trending:city:{city_lower}`, `rankings:trending:state:{state_lower}`.
  - SEO JSON blobs: `seo:state:all`, `seo:state:{state_lower}`, `seo:city:all`, `seo:city:{city_lower}` (no TTL; overwritten every 6h by Beat).
- **Cached Endpoints & Invalidation Flaw**:
  - `@cache_page(CACHE_TTL)` (1h): `CollegeListAPIView`, `CollegeSearchAPIView`, `TrendingCollegesAPIView`, `TopCollegesAPIView`.
  - `@cache_page(CACHE_TTL * 24)` (24h): `CollegeDetailAPIView`, `SEOCity*`, `SEOState*`, `SEOCourse*`.
  - **Critical Invalidation Bug**: `signals.py:invalidate_cache(slug)` runs `cache.delete_pattern(f"*{slug}*")` and `cache.delete_pattern("*colleges*")`. Because Django's `@cache_page` stores responses under MD5-hashed cache keys (`views.decorators.cache.cache_page.<prefix>.GET.<md5_hash>`), neither pattern matches `@cache_page` keys. Edits in Django Admin therefore remain stale in Redis for up to 1–24 hours unless DB 1 is manually flushed.
  - Additionally, `CollegeDetailAPIView` caches the HTTP response for 24h via `@cache_page`, **skipping `retrieve()` view-counter increments on cache hits**!

---

## 10. Media and File Management Audit

- **Storage Backend**: Local filesystem (`MEDIA_URL = '/media/'`, `MEDIA_ROOT = BASE_DIR / 'media'`). No S3/R2/Spaces object storage library (`django-storages`, `boto3`) is installed or configured.
- **Image Optimization (`colleges/image_utils.py`)**:
  - `College.logo`: Resized to `(200, 200)`, padded onto a transparent RGBA square canvas, converted to `WEBP` (quality `85`), saved as `{slug}-logo.webp`.
  - `CollegeImage.image`: Converted to RGB, resized to max `(1200, 800)` (`Image.LANCZOS`), converted to `WEBP` (quality `80`), saved as `{college.slug}-{existing_count + 1}.webp`.
- **Bugs & Production Risks**:
  1. **Media Not Served When `DEBUG = False`**: `pathup_backend/urls.py:29-30` only mounts `static(settings.MEDIA_URL, ...)` when `settings.DEBUG` is `True`. Because `settings.py` has `DEBUG = False`, Django will return `404` for `/media/*` unless Nginx or an external web server explicitly serves `MEDIA_ROOT` (unverified in repo).
  2. **Filename Collision**: `CollegeImage.save()` computes `img_number = existing_count + 1`. Deleting an earlier image and adding a new one produces a duplicate filename, risking file overwrite or suffix accumulation.
  3. **Re-Optimization on Every `College.save()`**: `College.save()` checks `if self.logo and hasattr(self.logo, 'file'):` without tracking whether `logo` changed, re-encoding the existing WebP image on every save (including `toggle_status_view`).
  4. **Upload Validation**: No file size limit or MIME/extension validation beyond Pillow's `Image.open()` try/except (which silently returns `None` and leaves the unoptimized original file).
- **Static Assets**: Django admin/Jazzmin assets are collected into `Path_Up/pathup_backend/staticfiles/` and served via `WhiteNoiseMiddleware`. Frontend static assets live in `next_frontend/public/` (logo `/new_logo.png`, etc.). External images (`images.unsplash.com`) are whitelisted in `next.config.mjs`.

---

## 11. Infrastructure and Deployment Audit

### 11.1 Verified vs Unverified Deployment Topology

```mermaid
flowchart LR
    User["Student / Institution Browser"]
    CF["Cloudflare CDN / SSL (Inferred, Unverified)"]
    Next["Next.js 16 Frontend (Vercel / VPS, Unverified)"]
    Proxy["Nginx Reverse Proxy (Assumed, Not in Repo)"]
    Gunicorn["Gunicorn WSGI (api.pathup.in)"]
    Django["Django 6 + DRF"]
    MySQL[("MySQL: pathup_db")]
    Redis[("Redis DB 0/1/2")]
    Meili[("Meilisearch :7700")]
    Worker["Celery Worker (search_indexing)"]
    Beat["Celery Beat (6h cron)"]
    Sentry["Sentry (Conditional SENTRY_DSN)"]

    User --> CF
    CF --> Next
    CF --> Proxy
    Next -->|"HTTPS REST (NEXT_PUBLIC_API_URL)"| CF
    Proxy --> Gunicorn --> Django
    Django --> MySQL
    Django --> Redis
    Django --> Meili
    Django -.->|"Queue tasks"| Redis
    Beat -.->|"Schedule every 6h"| Redis
    Worker <-->|"Consume DB 0 / Results DB 2"| Redis
    Worker --> MySQL
    Worker --> Meili
    Django -.->|"If SENTRY_DSN set"| Sentry
    Worker -.->|"If SENTRY_DSN set"| Sentry
```

### 11.2 Component Deployment Audit

- **Frontend Deployment**:
  - Built with `next build` (`next_frontend/package.json`).
  - `.env.local` points `NEXT_PUBLIC_API_URL` to `https://api.pathup.in/api` and `NEXT_PUBLIC_SITE_URL` to `http://localhost:3000`.
  - `layout.js`, `sitemap.js`, `robots.js` contain `VERCEL_PROJECT_PRODUCTION_URL` and `VERCEL_URL` checks, indicating Vercel support alongside self-hosted options. Actual hosting provider and DNS records are **NOT VERIFIED**.
- **Backend Deployment**:
  - `Path_Up/venv` was created on Ubuntu (`Python 3.12.3`, `/home/anandhusg/Path_Up/venv`), with `gunicorn-26.0.0` installed and `Path_Up/clear_redis_cache.sh` written for Ubuntu VPS.
  - `settings.py` sets `ALLOWED_HOSTS = ['api.pathup.in', 'localhost', '127.0.0.1']` and `SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')` (comment: `"Trust Cloudflare's HTTPS"`).
  - Missing from repo: Nginx site configs, systemd unit files for Gunicorn/Celery/Beat/Meilisearch, SSL/TLS config, backup cron scripts, and firewall rules.
- **Local Development Topology (`run website.bat`)**: Launches 7 Windows terminal windows (`Memurai/Redis`, `Meilisearch --master-key=masterKey`, `Django runserver`, `Celery Worker --pool=gevent`, `Celery Beat`, `Next.js dev`, and `ngrok http 8000` with a static ngrok-free.dev domain). However, `run website.bat` `cd`s into the now-deleted root `pathup_backend` directory.

---

## 12. External Integrations

| Service | Purpose | Integration Location | Auth Method | Status | Failure Implication |
|---|---|---|---|---|---|
| **Meilisearch** | Full-text typo-tolerant college search | `colleges/search_service.py`, `views.py`, `tasks.py`, `signals.py` | Master key (`MEILISEARCH_MASTER_KEY` env var) | **Active** | Search returns empty `results: []`; `signals.py` logs error if sync fails |
| **Redis / Memurai** | Caching, Celery broker/results, counters, ZSETs, SEO cache | `settings.py`, `views.py`, `seo_views.py`, `tasks.py` | Localhost connection (no password in URL) | **Active** | Cache disabled gracefully (`IGNORE_EXCEPTIONS=True`), but trending/SEO/Celery fail |
| **Sentry** | Error & performance monitoring | `settings.py:224-234` (`DjangoIntegration`, `CeleryIntegration`) | `SENTRY_DSN` env var | **Conditional / Inactive locally** (`SENTRY_DSN` absent from `.env`) | No error telemetry if unset |
| **Ngrok** | Dev tunneling for backend port `8000` | `run website.bat`, `settings.py`, `next.config.mjs` | Static domain flag | **Dev Only** | External testers cannot reach local backend |
| **YouTube** | Embedded college campus videos | `CollegeVideo` model, `CollegeVideoSection.jsx` | Public URL | **Active (Data-driven)** | Video section omitted/broken if URL invalid |
| **Unsplash / Google Fonts** | Static placeholder imagery & web fonts (`Inter`, `Outfit`) | `next.config.mjs`, `globals.css`, `CollegeSidebar.jsx`, `Home` | Public HTTPS | **Active** | Broken placeholder images / fallback system fonts if blocked |

---

## 13. Testing and Code Quality Audit

- **Backend Automated Tests**:
  - `Path_Up/pathup_backend/colleges/tests.py`: 2 `TestCase` classes (`SmartRankingLogicTests` with 3 tests mocking `get_redis_connection`; `Phase2PlatformAPITests` with 4 tests covering `/compare/`, `/fee-atlas/`, `/predictor/`, and `/report-correction/`).
  - `Path_Up/pathup_backend/campus/tests.py`: 1 `TestCase` class (`CampusAttendanceAPITests` with 3 tests covering attendance marking/shortage, cross-batch student rejection, CSV export, and demo lead creation).
  - **Observed Defect in Tests**: `SmartRankingLogicTests` creates `College` instances with default `status='draft'`, whereas `CollegeDetailAPIView`, `TrendingCollegesAPIView`, and `calculate_trending_scores()` query `College.published` (`status='completed'`). No test run was executed during this read-only audit; actual pass/fail status and code coverage are **unverified** (and `Path_Up/venv` is a Linux venv unusable on Windows).
- **Ad-Hoc Verification Scripts**:
  - Backend: `test_health.py`, `test_phase4.py`, `trigger_seo_task.py`.
  - Frontend: `next_frontend/verify.js` (scrapes `http://localhost:3000/colleges/c` for canonical, meta, OG, JSON-LD).
- **Frontend Testing**: **None**. Zero Jest, Vitest, React Testing Library, or Playwright/Cypress tests exist; `package.json` has no `test` script.
- **Linting, Formatting & CI/CD**:
  - ESLint 9 (`eslint-config-next/core-web-vitals`) is configured in `next_frontend/eslint.config.mjs`.
  - No Python linter (`ruff`, `flake8`), formatter (`black`), or type checker (`mypy`, TypeScript) is configured.
  - **Zero CI/CD pipelines** exist in either repository.

---

## 14. Security Audit Overview

| Area | Current Implementation | Observed Vulnerability / Concern |
|---|---|---|
| **Authentication & Authorization** | Django session auth for `/admin/` only; DRF API endpoints have no `permission_classes` or `authentication_classes` | **High**: All `campus` endpoints (`/api/campus/overview/`, `/api/campus/attendance/mark/`, `/api/campus/attendance/export/`) allow anonymous read, write, and CSV PII export (`full_name`, `roll_number`) |
| **Secret Management** | `.env` loaded in `settings.py` for `MEILISEARCH_*` and `CELERY_BROKER_URL` | **Critical**: `settings.py` hardcodes production `SECRET_KEY` (`django-insecure-...`) and MySQL password (`DATABASES['default']['PASSWORD']`); `reset_db_script.py` hardcodes MySQL `root` password; `.env` and `meili_data` exist inside `Path_Up/` |
| **CORS & CSRF** | `CORS_ALLOW_ALL_ORIGINS = True` overrides `CORS_ALLOWED_ORIGINS`; `CSRF_TRUSTED_ORIGINS` includes `*.ngrok-free.*`, `*.ngrok.io`, `*.pathup.in` | **Medium**: Wildcard `CORS_ALLOW_ALL_ORIGINS = True` is active in the same `settings.py` that sets `DEBUG = False` |
| **Injection & Input Validation** | ORM queries parameterized; CSV export uses `_csv_safe` (`=`, `+`, `-`, `@` prefix escaping) | **Medium**: `CollegeSearchAPIView` interpolates `city`, `state`, `course` directly into Meilisearch filter strings (`f"{search_key} = '{val}'"`); `limit`/`offset` cast via `int(...)` without `try/except ValueError` in `CollegeSearchAPIView` & `TrendingCollegesAPIView` |
| **Rate Limiting & Abuse** | Global DRF `AnonRateThrottle` (`100/day`), `SearchRateThrottle` (`30/min`), Redis `view_guard` (`300s`/IP) | **Low/Medium**: `SEOSummaryBaseAPIView`, `TopCollegesAPIView`, `Sitemap*`, `SystemHealthAPIView` disable throttling (`[]`); public POSTs (`report-correction`, `campus/leads`) rely only on `100/day` anon IP throttle |
| **Security Headers & HTTPS** | `SECURE_CONTENT_TYPE_NOSNIFF = True`, `X_FRAME_OPTIONS = 'DENY'`, `SECURE_REFERRER_POLICY = 'strict-origin-when-cross-origin'`, `SECURE_PROXY_SSL_HEADER` in Django and `next.config.mjs` | **Low**: `SECURE_SSL_REDIRECT`, `HSTS`, `SESSION_COOKIE_SECURE`, and `CSRF_COOKIE_SECURE` are not configured |
| **XSS / JSON-LD** | React JSX escaping; `JSON.stringify(jsonLd)` inside `dangerouslySetInnerHTML` in `colleges/[slug]`, `courses/[slug]`, `exams/[slug]`, `guides/[slug]` | **Low**: Standard pattern, though raw JSON strings containing `</script>` are not escaped (e.g. `.replace(/</g, '\\u003c')`) |
| **File Uploads** | Pillow opens and re-encodes uploads as WebP | **Low**: No max upload file size (`DATA_UPLOAD_MAX_MEMORY_SIZE` default only) or explicit content-type verification |

---

## 15. Implementation Status Matrix

| Component | Feature | Status | Evidence | Notes |
|---|---|---|---|---|
| **Core Discovery** | College Finder (filter, sort, pagination) | IMPLEMENTED | `next_frontend/src/app/colleges/page.jsx`, `LoadMoreColleges.jsx`, `colleges/views.py:CollegeListAPIView` | Uses `College.published`; filters via `CollegeFilter` |
| **Core Discovery** | College Detail Page & Gallery/Videos | PARTIALLY IMPLEMENTED | `colleges/[slug]/page.jsx`, `CollegeDetailClient.jsx`, `CollegeSerializer` | Core profile, courses, gallery, videos work; Overview/Placements/Cutoffs/Reviews tabs and ActionStrip show hardcoded mocks |
| **Core Discovery** | College Comparison (up to 5 + matrix) | IMPLEMENTED | `next_frontend/src/app/compare/page.jsx`, `CompareContext.jsx`, `CollegeComparisonAPIView` | Backed by `localStorage` + `/api/colleges/compare/` |
| **Core Discovery** | Correction Reporting | PARTIALLY IMPLEMENTED | `CollegeSidebar.jsx`, `CollegeCorrectionReportAPIView`, `CollegeCorrectionReport` | Backend persists report; frontend `catch` silently shows success on failure |
| **Search** | Meilisearch College Search & Global Modal | IMPLEMENTED | `colleges/search_service.py`, `CollegeSearchAPIView`, `GlobalSearchModal.jsx` | Typo-tolerant search; outages return empty `results: []` |
| **Search** | Zero-Downtime & Celery Search Sync | PARTIALLY IMPLEMENTED | `signals.py`, `tasks.py`, `sync_meilisearch.py`, `sync_search.py` | `sync_meilisearch` indexes drafts; `sync_search` breaks index settings |
| **Insights Tools** | India Fee Atlas | IMPLEMENTED | `next_frontend/src/app/fee-atlas/page.jsx`, `FeeAtlasAPIView` | Computes state medians in Python; falls back to sample items if API offline |
| **Insights Tools** | Cutoff & Rank Predictor | IMPLEMENTED | `next_frontend/src/app/predictor/page.jsx`, `CutoffPredictorAPIView`, `ExamCutoff` | Safe/Moderate/Ambitious bands; falls back to sample cutoffs if DB empty/offline |
| **Student Tools** | 5 Client-Side Calculators | IMPLEMENTED | `next_frontend/src/app/tools/**/page.jsx`, `LoanEMICalculator.jsx` | Pure client-side; zero backend dependency |
| **Editorial / Content** | Guides (`/guides`, `/guides/[slug]`) | PARTIALLY IMPLEMENTED | `next_frontend/src/app/guides/**`, `src/lib/data/guides.js` | Static TS/JS file articles work; search/category UI on landing page is non-functional placeholder; no CMS |
| **Editorial / Content** | Courses, Exams, Careers, Scholarships | PARTIALLY IMPLEMENTED | `src/app/{courses,exams,careers,scholarships}/**`, `src/data/*.js` | Static JS data works; `/courses/[slug]` & `/courses/[slug]/[state]` call non-existent `/api/courses/*` routes |
| **PathUp CMS & Intelligence** | Editorial CMS, Fact Verification, Data Pipeline | NOT IMPLEMENTED | `refference_docs/01_PRODUCT_OVERVIEW.md`, workspace check | No Wagtail/CMS, no editorial workflow, no intelligence review models exist |
| **Campus / Acadamix** | Attendance Portal & CSV Export | PARTIALLY IMPLEMENTED | `Path_Up/pathup_backend/campus/**`, `src/app/campus/page.jsx` | Core attendance marking & CSV export implemented, but zero auth/tenant isolation |
| **Campus / Acadamix** | Institution Solutions & Lead Capture | PARTIALLY IMPLEMENTED | `src/app/solutions/page.jsx`, `InstitutionDemoLeadAPIView` | Lead form persists to DB; `catch` masks errors; ERP modules beyond attendance are marketing cards |
| **SEO & Caching** | Trending Rankings & Precomputed SEO APIs | PARTIALLY IMPLEMENTED | `tasks.py`, `seo_views.py`, `seo_schema.py` | Code implemented; Beat execution unverified; `seo:course:*` unpopulated; `@cache_page` invalidation broken |
| **Marketing / Stubs** | Ambassador Program & Admissions Page | NOT IMPLEMENTED | `src/app/ambassador/page.jsx`, `src/app/admissions/page.jsx` | Ambassador submits to `console.log`; Admissions is a 15-line stub |
| **Operations** | CI/CD, Containerization, Prod Configs | NOT IMPLEMENTED | Workspace inspection | No GitHub Actions, Dockerfiles, Nginx, or systemd files in repo |
| **Verification** | Automated Test Execution & Coverage | NEEDS VERIFICATION | `colleges/tests.py`, `campus/tests.py` | Test suites exist but were not executed; `SmartRankingLogicTests` has `status='draft'` mismatch |

---

## 16. Technical Debt and Known Limitations

| Category | Description | Evidence | Potential Impact | Severity | Investigation / Remediation Direction |
|---|---|---|---|---|---|
| **Security** | `campus` endpoints have no auth or tenant scoping | `campus/views.py:68-206` | Publicly exposes student PII and allows anyone to alter attendance | **Critical** | Add DRF authentication + institution-scoped permissions before any pilot |
| **Security** | Hardcoded `SECRET_KEY`, MySQL creds, and `root` DB password in repo | `settings.py:31,91-99`, `reset_db_script.py:5` | Credential compromise if repo shared; `reset_db_script.py` risks accidental wipe | **Critical** | Move all secrets to env vars, rotate credentials, delete `reset_db_script.py` |
| **Security** | `CORS_ALLOW_ALL_ORIGINS = True` with `DEBUG = False` | `settings.py:34,123` | Permits arbitrary origins to issue cross-origin API requests | **High** | Enforce `CORS_ALLOWED_ORIGINS` strictly in production settings |
| **Maintainability** | Parent repo (`pathup_backend/` deleted) vs nested `Path_Up/` repo split; broken `.bat` launchers; non-pip `requirements.txt` | `git status -s`, `run website.bat`, `requirements.txt` | Developers/CI cannot reliably install deps or launch the active codebase | **High** | Unify repo structure, generate pinned `requirements.txt`, update launch scripts |
| **Caching** | `cache.delete_pattern("*colleges*")` fails to invalidate MD5-hashed `@cache_page` keys | `colleges/signals.py:16-21`, `colleges/views.py:63,85` | Updated/unpublished colleges stay cached up to 24h; view counter skipped on cache hit | **High** | Replace `@cache_page` with explicit versioned cache keys or decouple view-counting from cached response |
| **API / Frontend** | Frontend calls missing `/courses/*` endpoints; detail tabs render hardcoded fake data | `courseApi.js`, `OverviewTab.jsx`, `PlacementsTab.jsx`, `CutoffsTab.jsx`, `ReviewsTab.jsx` | Students see identical fake placements/NIRF/reviews on every college profile; course-state SEO pages show empty lists | **High** | Expose real serializers/endpoints for courses, placements, cutoffs, and reviews, or remove fake placeholders |
| **Search** | `sync_search` deletes index without re-creating settings; `sync_meilisearch` indexes drafts; Meili filter injection | `sync_search.py`, `sync_meilisearch.py`, `views.py:155` | Search breaks after `sync_search`, returns draft stubs, or fails on quotes in query params | **Medium** | Call `initialize_index` in `sync_search`, filter `College.published` in `sync_meilisearch`, sanitize/escape Meili filter values |
| **Performance** | Python-level full-table iteration in `FeeAtlasAPIView` & `CutoffPredictorAPIView`; N+1 in `AttendanceSessionSerializer` | `colleges/views.py:396-462,585`, `campus/serializers.py:40-47` | Memory/latency degradation as catalog and cutoff rows grow | **Medium** | Move aggregations to SQL/cached aggregates; use `Count('records', filter=Q(...))` annotations |
| **API** | `AnonRateThrottle = '100/day'` applied globally; `sitemap.js` fetches default 30 colleges | `settings.py:218`, `next_frontend/src/app/sitemap.js:15` | Next.js SSR or shared IPs hit 429 errors; Google only discovers 30 colleges via Next sitemap | **Medium** | Whitelist/tune throttles for SSR; paginate all published slugs in `sitemap.js` |
| **Media** | `MEDIA_URL` only served when `DEBUG=True`; `CollegeImage` filename collision; logo re-compressed on every save | `urls.py:29`, `models.py:215,246` | Broken logos/gallery in production unless reverse proxy serves `media/`; image overwrites | **Medium** | Verify Nginx `/media/` serving or migrate to object storage; guard `optimize_image` with dirty-field check and UUID/PK filenames |
| **Testing** | Zero frontend tests; no CI; `SmartRankingLogicTests` uses `status='draft'` against `College.published` | `colleges/tests.py:20-21`, `next_frontend/package.json` | Regressions undetected; existing test suite fails without fixture fix | **Medium** | Fix test fixtures, run test suites in isolated CI, add frontend smoke/E2E checks |

---

## 17. Current Architecture Summary

```mermaid
flowchart TB
    subgraph ClientTier ["Client Browser"]
        StudentUI["Student Discovery UI (Next.js App Router)"]
        AcadamixUI["Institution Portal UI (/solutions, /campus)"]
    end

    subgraph FrontendTier ["Frontend Tier (next_frontend/)"]
        NextSSR["Next.js 16 SSR / SSG / ISR"]
        StaticData["Static Data (coursesData, careersData, examsData, guides.js)"]
    end

    subgraph EdgeTier ["Edge / Proxy (Unverified in Repo)"]
        Edge["Cloudflare / Nginx / Ngrok"]
    end

    subgraph BackendTier ["Backend Tier (Path_Up/pathup_backend/)"]
        DjangoAPI["Django 6 + DRF (colleges, campus)"]
        DjangoAdmin["Django Jazzmin Admin (/admin/)"]
        CeleryW["Celery Worker (search_indexing)"]
        CeleryB["Celery Beat (6h Cron)"]
    end

    subgraph DataTier ["Data & Search Tier"]
        MySQL[("MySQL (pathup_db)")]
        Redis[("Redis (DB 0 Broker, DB 1 Cache/ZSET/SEO, DB 2 Results)")]
        Meili[("Meilisearch (:7700)")]
        Media[("Local Disk MEDIA_ROOT")]
    end

    StudentUI --> NextSSR
    AcadamixUI --> NextSSR
    NextSSR --> StaticData
    NextSSR -->|"REST JSON (No Auth)"| Edge
    StudentUI -->|"Client Fetches"| Edge
    AcadamixUI -->|"Client Fetches"| Edge
    Edge --> DjangoAPI
    Edge --> DjangoAdmin

    DjangoAPI --> MySQL
    DjangoAPI --> Redis
    DjangoAPI --> Meili
    DjangoAdmin --> MySQL
    DjangoAdmin --> Media
    DjangoAdmin -.->|"post_save / post_delete"| CeleryW

    CeleryB -.->|"6h Schedule"| Redis
    CeleryW <--> Redis
    CeleryW --> MySQL
    CeleryW --> Meili
```

- **Verified**: Next.js 16 frontend (SSR for `/colleges*`, SSG/ISR for static entity slugs, client components for tools/predictor/fee-atlas/campus), Django 6 + DRF API (`colleges` & `campus`), MySQL schema (`25` models total across both apps), Redis cache/counters/ZSET/SEO structures, Meilisearch indexing/search, Celery Worker & Beat definitions, Pillow WebP media pipeline.
- **Uncertain / Unverified**: Live production topology (Ubuntu VPS specs, Nginx/Gunicorn/systemd configs, Cloudflare DNS/WAF, Vercel vs VPS placement of Next.js, whether Celery Beat/Worker and Redis are actively running in production, and database/media backup custody).

---

## 18. Audit Findings and Recommendations

### Verified Findings
1. **Working Discovery Core**: College listing/filtering, detail pages, 5-college comparison, Meilisearch search, India Fee Atlas, Cutoff Predictor, and crowdsourced correction reporting are implemented end-to-end in source code.
2. **Working Institutional MVP**: `campus` models and APIs support batch rosters, atomic period attendance marking, threshold shortage calculation, CSV export, and demo lead capture.
3. **Standalone Student Utilities**: 5 calculators under `/tools/*` and static reference catalogs (`/guides`, `/courses`, `/exams`, `/careers`, `/scholarships`) operate without backend dependencies.
4. **Structured SEO Layer**: `seo_views.py`, `seo_schema.py`, `precompute_seo_aggregates`, and `sitemap.js` provide pre-aggregated stats and Schema.org JSON-LD.

### Technical Concerns
1. **Critical Security & Governance Gaps**: Unauthenticated `campus` APIs exposing student rosters; hardcoded `SECRET_KEY` and MySQL passwords in `settings.py` and `reset_db_script.py`; `CORS_ALLOW_ALL_ORIGINS = True`.
2. **Misleading Frontend Placeholders**: College detail tabs (`OverviewTab`, `PlacementsTab`, `CutoffsTab`, `ReviewsTab`) and `CollegeActionStrip` render hardcoded mock numbers (e.g., `"₹ 15 LPA*"`, `"#45 NIRF Ranking"`, fake reviews) regardless of database contents; `SolutionsPage` and `CollegeSidebar` mask API failures as successes.
3. **Broken Operational & Sync Mechanics**: Stale `.bat` launchers pointing to deleted `pathup_backend/`; missing pip `requirements.txt`; `@cache_page` keys not invalidated by `signals.py`; `sync_search.py` wiping index settings; `sync_meilisearch.py` indexing draft colleges.
4. **Disconnected Routes & Unverified Tests**: `courseApi.js` calls unimplemented `/courses/*` endpoints; zero frontend tests or CI pipelines; `SmartRankingLogicTests` fixtures conflict with `College.published`.

### Recommendations (For Architectural Consideration)
1. **Consolidate Repositories & Packaging**: Establish a single authoritative backend checkout, remove checked-in `venv/` and `meili_data/`, generate a pinned `requirements.txt`, and restore environment-split settings (`settings_base` / `dev` / `prod`) with all secrets sourced strictly from environment variables.
2. **Lock Down `campus` & Secret Hygiene Immediately**: Add authentication, institution-level authorization, and strict CORS before any real student data is stored; rotate all hardcoded credentials.
3. **Eliminate Misleading Hardcoded UI Data**: Either wire `CollegeSerializer` and detail tabs to real `Placement`, `ExamCutoff`, `Accreditation`, and `StudentReview` records, or hide/mark unavailable sections honestly.
4. **Fix Cache Invalidation, Search Sync & Throttling**: Align cache keys with signal invalidation, fix `sync_search`/`sync_meilisearch`, sanitize Meilisearch filter strings, and adjust `AnonRateThrottle` for SSR traffic.
5. **Document & Automate Deployment**: Capture Nginx, systemd, Gunicorn, media-serving, and backup configurations in version-controlled IaC, and wire automated test/lint gates in CI.

### Unresolved Questions
1. Which Git repository and branch (`Path_Up` `10d09e7` vs parent `3ed1869` split-settings refactor) is currently deployed to `api.pathup.in`?
2. Where is `next_frontend` hosted in production (Vercel vs Ubuntu VPS), and how are `/media/*` files served when `DEBUG = False`?
3. Are Celery Worker, Celery Beat, Redis, and Meilisearch actively running in production, and how much real college/cutoff data is currently populated in `pathup_db`?
4. What is the status of the `check_err.txt` / `build_error.txt` runs, and when did the Django `TestCase` suites last execute?

---

## 19. References

- **Repositories Inspected**:
  - Parent workspace: [c:\Users\anandhu\pathupu_test_antigravity](file:///c:/Users/anandhu/pathupu_test_antigravity) (`HEAD` `3ed1869`)
  - Backend nested repo: [Path_Up](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up) (`HEAD` `10d09e7`)
- **Backend Files Inspected**:
  - Settings & routing: [settings.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/settings.py), [urls.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/urls.py), [celery.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/celery.py), [admin_site.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/admin_site.py), [apps.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/apps.py), [wsgi.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/pathup_backend/wsgi.py)
  - `colleges` app: [models.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/models.py), [serializers.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/serializers.py), [views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/views.py), [seo_views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/seo_views.py), [seo_schema.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/seo_schema.py), [search_service.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/search_service.py), [tasks.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/tasks.py), [signals.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/signals.py), [image_utils.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/image_utils.py), [utils.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/utils.py), [admin.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/admin.py), [urls.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/urls.py), [tests.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/tests.py)
  - `colleges` commands & migrations: [sync_meilisearch.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/management/commands/sync_meilisearch.py), [sync_search.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/management/commands/sync_search.py), [import_colleges.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/management/commands/import_colleges.py), [import_excel_data.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/management/commands/import_excel_data.py), [0001_initial.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/migrations/0001_initial.py) through [0009_collegecorrectionreport_examcutoff.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/colleges/migrations/0009_collegecorrectionreport_examcutoff.py)
  - `campus` app: [models.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/models.py), [serializers.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/serializers.py), [views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/views.py), [urls.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/urls.py), [admin.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/admin.py), [tests.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/tests.py), [0001_initial.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/campus/migrations/0001_initial.py)
  - Scripts & logs: [run website.bat](file:///c:/Users/anandhu/pathupu_test_antigravity/run%20website.bat), [run_backend.bat](file:///c:/Users/anandhu/pathupu_test_antigravity/run_backend.bat), [stop website.bat](file:///c:/Users/anandhu/pathupu_test_antigravity/stop%20website.bat), [clear_redis_cache.sh](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/clear_redis_cache.sh), [check_err.txt](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/check_err.txt), [reset_db_script.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/reset_db_script.py), [migrate_legacy_data.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/migrate_legacy_data.py)
- **Frontend Files Inspected**:
  - Config & libs: [package.json](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/package.json), [next.config.mjs](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/next.config.mjs), [eslint.config.mjs](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/eslint.config.mjs), [jsconfig.json](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/jsconfig.json), [api.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/api.js), [courseApi.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/courseApi.js), [searchCatalog.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/lib/searchCatalog.js)
  - App routes & components: [layout.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/layout.js), [AppProviders.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/components/AppProviders.jsx), [Navbar.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/components/Navbar.jsx), [GlobalSearchModal.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/components/GlobalSearchModal.jsx), [CompareContext.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/context/CompareContext.jsx), [page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/page.jsx), [colleges/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/colleges/page.jsx), [colleges/[slug]/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/colleges/%5Bslug%5D/page.jsx), [CollegeDetailClient.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/colleges/%5Bslug%5D/CollegeDetailClient.jsx), [compare/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/compare/page.jsx), [fee-atlas/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/fee-atlas/page.jsx), [predictor/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/predictor/page.jsx), [campus/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/campus/page.jsx), [solutions/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/solutions/page.jsx), [guides/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/guides/page.jsx), [guides/[slug]/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/guides/%5Bslug%5D/page.jsx), [courses/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/courses/page.jsx), [courses/[slug]/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/courses/%5Bslug%5D/page.jsx), [courses/[slug]/[state]/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/courses/%5Bslug%5D/%5Bstate%5D/page.jsx), [ambassador/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/ambassador/page.jsx), [admissions/page.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/admissions/page.jsx), [sitemap.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/sitemap.js), [robots.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/robots.js)
- **Existing Documentation Referenced**:
  - [01_PRODUCT_OVERVIEW.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/01_PRODUCT_OVERVIEW.md), [02_EXISTING_SYSTEM_AUDIT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/02_EXISTING_SYSTEM_AUDIT.md), [10_INFRASTRUCTURE_DEPLOYMENT.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md), [14_QA_TESTING.md](file:///c:/Users/anandhu/pathupu_test_antigravity/refference_docs/14_QA_TESTING.md), [backend_architecture.md](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/backend_architecture.md)
