# 10 — PathUp Infrastructure and Deployment Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Infrastructure Overview](#2-executive-infrastructure-overview)
- [3. Infrastructure Inventory](#3-infrastructure-inventory)
- [4. Current Deployment Architecture](#4-current-deployment-architecture)
- [5. Server and Hosting Architecture](#5-server-and-hosting-architecture)
- [6. Network and Traffic Architecture](#6-network-and-traffic-architecture)
- [7. DNS, Domain and Traffic Delivery](#7-dns-domain-and-traffic-delivery)
- [8. Reverse Proxy and Application Server Architecture](#8-reverse-proxy-and-application-server-architecture)
- [9. Frontend Deployment Architecture](#9-frontend-deployment-architecture)
- [10. Backend Deployment Architecture](#10-backend-deployment-architecture)
- [11. Database Deployment Architecture](#11-database-deployment-architecture)
- [12. Redis Deployment Architecture](#12-redis-deployment-architecture)
- [13. Meilisearch Deployment Architecture](#13-meilisearch-deployment-architecture)
- [14. Background Processing and Worker Infrastructure](#14-background-processing-and-worker-infrastructure)
- [15. Containerization and Infrastructure as Code](#15-containerization-and-infrastructure-as-code)
- [16. Environment Architecture](#16-environment-architecture)
- [17. Configuration and Secret Management](#17-configuration-and-secret-management)
- [18. CI/CD and Deployment Automation](#18-ci-cd-and-deployment-automation)
- [19. Release and Deployment Procedure](#19-release-and-deployment-procedure)
- [20. Rollback and Release Recovery](#20-rollback-and-release-recovery)
- [21. Monitoring and Observability](#21-monitoring-and-observability)
- [22. Backup and Disaster Recovery](#22-backup-and-disaster-recovery)
- [23. Infrastructure Security](#23-infrastructure-security)
- [24. Performance and Capacity Planning](#24-performance-and-capacity-planning)
- [25. Scalability and Infrastructure Evolution](#25-scalability-and-infrastructure-evolution)
- [26. Infrastructure Cost and Resource Management](#26-infrastructure-cost-and-resource-management)
- [27. Operational Runbooks](#27-operational-runbooks)
- [28. Infrastructure Implementation Status Matrix](#28-infrastructure-implementation-status-matrix)
- [29. Infrastructure Technical Debt and Limitations](#29-infrastructure-technical-debt-and-limitations)
- [30. Infrastructure Evolution Roadmap](#30-infrastructure-evolution-roadmap)
- [31. Architectural Risks and Open Questions](#31-architectural-risks-and-open-questions)
- [32. Infrastructure Glossary](#32-infrastructure-glossary)
- [33. References](#33-references)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp Infrastructure and Deployment Architecture |
| **Document ID** | `PATHUP-DOC-10` |
| **Version** | `2.0` (Grounded in repository configs, scripts, and baseline audit) |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Infrastructure Audit Date** | `2026-11-30` (Read-only workspace & config inspection) |
| **Document Status** | Baseline Draft — Pending Platform & Founder Verification of Live Hosts |
| **Intended Audience** | DevOps Engineers, Cloud & System Architects, Backend/Frontend Engineers, Database & Security Owners, AI Coding Agents |
| **Scope** | Hosting topology, frontend/backend/data/worker deployments, networking, DNS/TLS, CI/CD, secrets, backups, monitoring, runbooks, and infrastructure evolution across the PathUp ecosystem. |
| **Related Documentation** | `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `docs/03_SYSTEM_ARCHITECTURE.md`, `docs/06_PATHUP_INSIGHTS_ARCHITECTURE.md`, `docs/07_PATHUP_INTELLIGENCE_ARCHITECTURE.md`, `refference_docs/08_DATABASE_DESIGN.md`, `refference_docs/09_SECURITY_ARCHITECTURE.md`, `refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md`, `Path_Up/backend_architecture.md`. |

**Inspected Repositories & Configurations**:
- Parent working tree (`next_frontend/`, root `.bat` scripts, `README.md`, `requirements.txt`).
- Nested Git checkout (`Path_Up/pathup_backend/`, `Path_Up/clear_redis_cache.sh`, `Path_Up/backend_architecture.md`, `Path_Up/venv/`).
- No live SSH, cloud-console, DNS-panel, or hosting-account access was available during inspection; all live production runtime details are marked **NEEDS VERIFICATION**.

---

## 2. Executive Infrastructure Overview

### Current Hosting & Operational Model (**PARTIALLY IMPLEMENTED / PROD NEEDS VERIFICATION**)
Repository configuration and documentation establish two distinct operational realities:
1. **Verified Local Development Stack (Windows)**: Managed via root Windows batch scripts (`run website.bat`, `restart website.bat`, `stop website.bat`, `clear_redis_cache.bat`), running 7 local processes—Redis/Memurai, `meilisearch.exe`, Django `runserver`, Celery Worker (`gevent`), Celery Beat, Next.js (`npm run dev`), and an `ngrok` tunnel. *(Note: `run website.bat` still references the deleted root `pathup_backend/` directory rather than `Path_Up/pathup_backend/`.)*
2. **Configured Production Stack (Ubuntu VPS + Next.js Host — NEEDS VERIFICATION)**:
   - **Frontend (`next_frontend/`)**: Next.js `16.1.6` configured with `NEXT_PUBLIC_SITE_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, and `VERCEL_URL` fallbacks (`sitemap.js`, `robots.js`), indicating Vercel deployment intent or compatibility.
   - **Backend (`Path_Up/pathup_backend/`)**: Django `6.0.2` configured for `api.pathup.in` with `Gunicorn` (`Path_Up/venv/bin/gunicorn`), `WhiteNoiseMiddleware`, local `MySQL`, `Redis`, `Meilisearch`, `Celery` Worker, and `Celery Beat` on an **Ubuntu VPS** (`README.md`, `Path_Up/clear_redis_cache.sh`, `Path_Up/backend_architecture.md`).
   - **Missing Repo Artifacts**: Zero Dockerfiles, `docker-compose` manifests, Nginx configs, `systemd` unit files, GitHub Actions workflows, or backup scripts are checked into the repository.

### Major Infrastructure Limitations
- No Infrastructure as Code (IaC), CI/CD pipelines, or automated backup/restore scripts exist in source control.
- Hardcoded secrets (`SECRET_KEY`, MySQL password) and `CORS_ALLOW_ALL_ORIGINS = True` remain in `settings.py`.
- All supporting services (`MySQL`, `Redis`, `Meilisearch`) default to `localhost`/`127.0.0.1` in `settings.py`, indicating single-host co-location today with no verified off-host replication or backup verification.

---

## 3. Infrastructure Inventory

| Component | Purpose | Hosting / Provider | Environment | Responsible App | Dependencies | Status | Configuration Evidence |
|---|---|---|---|---|---|---|---|
| **Next.js App (`next_frontend`)** | Public Core/Insights & Acadamix web UI | Local Dev (`:3000`); Prod Vercel or VPS (**NEEDS VERIFICATION**) | Local / Prod | `next_frontend` | `pathup_backend` API | **IMPLEMENTED** (Local) / **NEEDS VERIFICATION** (Prod) | `next_frontend/package.json`, `next.config.mjs`, `sitemap.js` |
| **Django / DRF (`pathup_backend`)** | Core & Campus REST API + Jazzmin Admin | Local (`:8000`); Ubuntu VPS (`api.pathup.in` **NEEDS VERIFICATION**) | Local / Prod | `colleges`, `campus` | MySQL, Redis, Meilisearch | **IMPLEMENTED** (Local) / **NEEDS VERIFICATION** (Prod) | `settings.py`, `urls.py`, `wsgi.py` |
| **Gunicorn** | WSGI application server | Ubuntu VPS (`Path_Up/venv/bin/gunicorn`) | Prod (**NEEDS VERIFICATION**) | `pathup_backend` | Reverse proxy (Nginx) | **NEEDS VERIFICATION** | `Path_Up/venv/bin/gunicorn`, `backend_architecture.md` |
| **MySQL (`pathup_db`)** | Canonical relational database | `localhost` (Local & VPS configured) | Local / Prod | `colleges`, `campus` | Local disk / InnoDB | **IMPLEMENTED** (Config) / **NEEDS VERIFICATION** (Prod) | `settings.py` lines 91–99 |
| **Redis** | Cache (`DB 1`), Celery Broker (`DB 0`), Results (`DB 2`), Trending/SEO | Memurai/Redis (Windows); `redis-server` (Ubuntu VPS) | Local / Prod | `colleges`, `celery` | Local memory | **IMPLEMENTED** (Config) / **NEEDS VERIFICATION** (Prod) | `settings.py`, `clear_redis_cache.sh` |
| **Meilisearch** | Typo-tolerant college search engine | `meilisearch.exe` (Local `:7700`); Linux binary (VPS) | Local / Prod | `colleges.search_service` | `meili_data/` disk | **IMPLEMENTED** (Local) / **NEEDS VERIFICATION** (Prod) | `settings.py`, `run website.bat` |
| **Celery Worker & Beat** | Async indexing + 6h trending & SEO cron | Local `.bat` (`gevent`); Linux process (VPS) | Local / Prod | `colleges.tasks` | Redis (`DB 0`/`2`), MySQL, Meilisearch | **IMPLEMENTED** (Config) / **NEEDS VERIFICATION** (Prod) | `celery.py`, `settings.py` |
| **Reverse Proxy / CDN / DNS** | TLS termination, routing, static/CDN caching | Cloudflare CDN + Nginx mentioned in docs | Prod (**NEEDS VERIFICATION**) | All public traffic | DNS registrar, TLS certs | **NEEDS VERIFICATION** | `backend_architecture.md`, `README.md` |
| **Ngrok Tunnel** | Public dev tunnel to local `:8000` | `ngrok-free.dev` static domain | Local Dev | Local Django | Local `:8000` | **IMPLEMENTED** (Local) | `run website.bat`, `settings.py` |
| **Sentry SDK** | Error & performance telemetry | Conditional on `SENTRY_DSN` | Prod (**NEEDS VERIFICATION**) | Django + Celery | `SENTRY_DSN` env var | **PARTIALLY IMPLEMENTED** | `settings.py` lines 224–234 |
| **Backups & Infra Monitoring** | DB/media snapshots, CPU/RAM/disk alerts | None found in repo | Prod (**NEEDS VERIFICATION**) | Platform Ops | Storage destination | **NEEDS VERIFICATION** | Absent in inspected codebase |

---

## 4. Current Deployment Architecture

### 4.1 Frontend Deployment
- **Framework**: Next.js `16.1.6`, React `19.2.3`, Tailwind CSS v4 (`package.json`).
- **Build & Runtime Scripts**: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`.
- **Configuration**: `next.config.mjs` sets `trailingSlash: true`, image `remotePatterns` (`127.0.0.1:8000`, `*.ngrok-free.dev`, `api.pathup.in`, `images.unsplash.com`), and security headers.
- **Hosting Platform**: `sitemap.js` and `robots.js` check `NEXT_PUBLIC_SITE_URL`, `VERCEL_PROJECT_PRODUCTION_URL`, and `VERCEL_URL`, indicating Vercel hosting compatibility, while `public/vercel.svg` is default boilerplate. **Actual live platform (Vercel vs. VPS Node/PM2) and Git branch auto-deploy triggers are NEEDS VERIFICATION.**
- **Communication**: Calls `process.env.NEXT_PUBLIC_API_URL` via `src/lib/api.js` (defaulting to ISR `revalidate: 3600`, or `no-store` for dynamic college filters/details).

### 4.2 Backend Deployment
- **Location**: `Path_Up/pathup_backend/` (nested Git repo).
- **Runtime**: Python `3.12` verified in `Path_Up/venv/`, Django `6.0.2`, DRF, `WSGI` (`pathup_backend.wsgi.application`), `WhiteNoiseMiddleware` for static files (`STATIC_ROOT = BASE_DIR / 'staticfiles'`).
- **Process Hosting**: `Path_Up/venv/bin/gunicorn` is present, and `backend_architecture.md` specifies `gunicorn pathup_backend.wsgi`, `celery -A pathup_backend worker`, and `celery -A pathup_backend beat`. Actual `systemd`/Supervisor unit files and Nginx server blocks are **not in the repository** (**NEEDS VERIFICATION**).

### 4.3 Supporting Services
In `settings.py`, MySQL (`HOST: 'localhost'`), Redis (`127.0.0.1:6379`), and Meilisearch (`http://127.0.0.1:7700`) all default to loopback addresses, indicating **single-server co-location** on the configured Ubuntu VPS (unless overridden via production `.env` variables, which are **NEEDS VERIFICATION**).

### 4.4 Current Infrastructure Architecture Diagram

```mermaid
flowchart TB
    User["User / Crawler Browser"] --> CF["Cloudflare / DNS (NEEDS VERIFICATION)"]
    CF --> Next["Next.js 16 Frontend\n(Local :3000 | Prod Vercel/VPS NEEDS VERIFICATION)"]
    CF --> Nginx["Nginx Reverse Proxy\n(api.pathup.in - NEEDS VERIFICATION)"]

    subgraph BackendHost["Backend Host (Local Windows Dev | Ubuntu VPS NEEDS VERIFICATION)"]
        Nginx --> Gunicorn["Gunicorn / Django WSGI\n(pathup_backend)"]
        Gunicorn --> MySQL[("MySQL pathup_db\n(localhost)")]
        Gunicorn --> Redis[("Redis 127.0.0.1:6379\nDB0 Broker | DB1 Cache | DB2 Results")]
        Gunicorn --> Meili[("Meilisearch 127.0.0.1:7700\n(meili_data/)")]
        Gunicorn --> Disk["Local Disk\n(MEDIA_ROOT & STATIC_ROOT)"]
        Beat["Celery Beat\n(6h Schedules)"] --> Redis
        Worker["Celery Worker\n(queue: search_indexing)"] --> Redis
        Worker --> MySQL
        Worker --> Meili
    end

    Next -->|"HTTPS REST (NEXT_PUBLIC_API_URL)"| CF
    Gunicorn -.->|"Conditional SENTRY_DSN"| Sentry["Sentry"]
    Worker -.->|"Conditional SENTRY_DSN"| Sentry
```

---

## 5. Server and Hosting Architecture

- **Verified Server Specifications**: None—no OS/hardware inventory, VPS invoice, or provider metadata is stored in the repository. `README.md` and `Path_Up/clear_redis_cache.sh` identify an **Ubuntu VPS** for production, and `Path_Up/venv/` confirms a Python `3.12` Linux virtual environment. CPU cores, RAM, SSD size, provider name, and region are **NEEDS VERIFICATION**.
- **Self-Hosted vs. Cloud VPS**: Because `README.md` specifies an Ubuntu VPS (rather than a home/office self-hosted server), provider-level power/UPS/cooling apply; if any local machine is ever exposed via `ngrok` (as configured in `run website.bat`), that is strictly for temporary development and unsuitable for production availability.

### 5.1 Resource Allocation & Configured Limits
- **Verified Limits in Code**:
  - `CELERY_WORKER_CONCURRENCY = 4`, `CELERY_WORKER_MAX_TASKS_PER_CHILD = 100` (prevents worker memory leaks).
  - `CELERY_TASK_SOFT_TIME_LIMIT = 120s`, `CELERY_TASK_TIME_LIMIT = 300s`.
  - `django_redis` connection pool `max_connections = 100` with `ZlibCompressor`.
- **Unverified Limits**: Gunicorn worker count/class, MySQL `innodb_buffer_pool_size` / `max_connections`, Redis `maxmemory` policy, and disk quota are **NEEDS VERIFICATION**.

### 5.2 Capacity Constraints
- **Co-located Contention Risk**: Running Gunicorn, MySQL, Redis, Meilisearch, Celery Worker (`concurrency=4`), and Celery Beat on one VPS risks RAM exhaustion during large `sync_meilisearch` or `FeeAtlasAPIView` scans unless swap/memory limits are tuned.
- **Media Disk Growth**: `MEDIA_ROOT` resides on local VPS disk; WebP optimization (`200x200` logos, `1200x800` gallery) limits per-image size, but unbounded uploads still consume root disk.

---

## 6. Network and Traffic Architecture

### 6.1 Frontend-to-Backend Communication
- Browser/Next.js SSR sends HTTPS REST requests to `NEXT_PUBLIC_API_URL` (`https://api.pathup.in` in prod, `http://127.0.0.1:8000` or `ngrok` URL in dev).
- **Current CORS Issue**: `settings.py` sets `CORS_ALLOW_ALL_ORIGINS = True`, overriding `CORS_ALLOWED_ORIGINS` (`pathup.in`, `www.pathup.in`, `localhost:5173`).

### 6.2 Internal Service Communication
- Django and Celery communicate with MySQL, Redis, and Meilisearch over local loopback sockets (`127.0.0.1` / `localhost`) inside the backend host.

### 6.3 Network Boundaries
- **Publicly Accessible**: Next.js web origin (`pathup.in`), backend API (`api.pathup.in/api/*`), and Django Admin (`/admin/` — **should be IP/VPN/MFA restricted**).
- **Must Remain Private (Loopback / Private Subnet Only)**: MySQL (`3306`), Redis (`6379`), Meilisearch (`7700`), and Celery worker processes.

```mermaid
flowchart LR
    B["Public Browser / Bot"] -->|"HTTPS :443"| Edge["DNS / Cloudflare / TLS"]
    Edge -->|"HTTPS"| FE["Next.js Frontend"]
    Edge -->|"HTTPS (/api/, /admin/)"| RP["Nginx Reverse Proxy"]
    FE -->|"SSR/API Calls (HTTPS)"| RP
    subgraph PrivateHost["Private Host Boundary (No Public Port Exposure)"]
        RP -->|"Local Socket / :8000"| DJ["Gunicorn + Django"]
        DJ <-->|"Loopback :3306"| DB[("MySQL")]
        DJ <-->|"Loopback :6379"| RD[("Redis")]
        DJ <-->|"Loopback :7700"| MS[("Meilisearch")]
        CW["Celery Worker / Beat"] <--> RD
        CW <--> DB
        CW --> MS
    end
```

---

## 7. DNS, Domain and Traffic Delivery

- **Configured Domains in Code**: `pathup.in`, `www.pathup.in`, `api.pathup.in`, `dev.pathup.in` (`settings.py`, `README.md`, `seo_schema.py`, `next.config.mjs`).
- **Domain Conflict**: `next_frontend/src/app/guides/page.jsx` hardcodes `https://pathup.com/guides` in Open Graph metadata, conflicting with `pathup.in`.
- **DNS Provider, Cloudflare & TLS**: `Path_Up/backend_architecture.md` depicts **Cloudflare CDN** in front of static assets and Next.js. Actual DNS registrar, Cloudflare proxy mode, SSL/TLS mode (`Full (Strict)` vs. `Flexible`), Let's Encrypt/Certbot renewal, and origin firewall rules are **NEEDS VERIFICATION**.

```mermaid
flowchart LR
    Client["Browser"] -->|"DNS Lookup (pathup.in / api.pathup.in)"| CF["Cloudflare DNS & CDN (NEEDS VERIFICATION)"]
    CF -->|"TLS HTTPS"| FE["Frontend Origin (Vercel / VPS)"]
    CF -->|"TLS HTTPS"| API["Nginx Origin (api.pathup.in)"]
    API -->|"HTTP/Unix Socket"| Gunicorn["Gunicorn"]
```

---

## 8. Reverse Proxy and Application Server Architecture

- **Application Server**: `Path_Up/venv/bin/gunicorn` and `pathup_backend/wsgi.py` confirm Gunicorn WSGI deployment for Django. Worker count, worker class (`sync` vs. `gevent`), timeout, and socket binding are **NEEDS VERIFICATION** (no `gunicorn.conf.py` in repo).
- **Reverse Proxy**: No `nginx.conf` is checked into the repository (**NEEDS VERIFICATION**). In a standard Ubuntu VPS + Gunicorn deployment (`Browser -> Cloudflare/DNS -> Nginx -> Gunicorn -> Django`), Nginx must handle TLS termination, `client_max_body_size` (for college image uploads), `/media/` serving (since `DEBUG = False` disables Django's static media route in `urls.py`), and `X-Forwarded-For` headers (used by `colleges/utils.py:get_client_ip` for view-count IP guarding).

---

## 9. Frontend Deployment Architecture

```mermaid
flowchart LR
    Dev["Git Push (next_frontend/)"] --> Build["npm run build\n(Next.js 16.1.6 App Router)"]
    Build --> Host["Frontend Host\n(Vercel / Node PM2 - NEEDS VERIFICATION)"]
    Host -->|"SSR / ISR (revalidate: 3600) & Client Fetch"| API["NEXT_PUBLIC_API_URL\n(api.pathup.in)"]
```

- **Rendering & Caching**: Mix of Server Components (with `fetchAPI` defaulting to `next: { revalidate: 3600 }`), dynamic uncached fetches (`cache: 'no-store'` on `/colleges` and `/colleges/[slug]`), static generation (`generateStaticParams` on `/guides/[slug]`), and Client Components (`/fee-atlas`, `/predictor`, `/campus`, `/tools`).
- **Environment Variables**: `NEXT_PUBLIC_API_URL` (client-visible API base), `NEXT_PUBLIC_SITE_URL` (canonical base), plus optional `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` fallbacks.
- **Image Optimization**: `next/image` configured in `next.config.mjs` for `api.pathup.in/**`, `127.0.0.1:8000/media/**`, `*.ngrok-free.dev/**`, and `images.unsplash.com/**`.

---

## 10. Backend Deployment Architecture

```mermaid
flowchart LR
    Repo["Git Pull (Path_Up/pathup_backend/)"] --> Venv["Activate venv (Python 3.12)"]
    Venv --> Deps["pip install + migrate + collectstatic"]
    Deps --> Restart["Restart Gunicorn, Celery Worker & Beat\n(Process Manager NEEDS VERIFICATION)"]
    Restart --> Health["Verify GET /api/health/ (200 OK)"]
```

- **Startup & Supervision**: No `systemd` unit files or `supervisord` configs exist in the repository (**NEEDS VERIFICATION**). On Windows local dev, `run website.bat` starts separate `cmd` windows.
- **Static & Media Files**: `WhiteNoiseMiddleware` serves `STATIC_ROOT` (`staticfiles/`, verified present for Jazzmin/Django Admin); `MEDIA_ROOT` (`media/`) requires Nginx alias or object storage in production because `DEBUG = False` in `settings.py`.

---

## 11. Database Deployment Architecture

- **Engine & Connection**: MySQL (`django.db.backends.mysql`), database `pathup_db` on `localhost` (`settings.py`). Engine version (8.0 vs. 5.7), `CONN_MAX_AGE`, slow-query logs, and InnoDB buffer sizing are **NEEDS VERIFICATION**.
- **Topology & Security**: Loopback-only access (`localhost`), no public port `3306` exposure. **Technical Debt**: Database username and password are currently hardcoded in `settings.py` instead of read from `.env`.
- **Topology Diagram**:

```mermaid
flowchart TB
    Gunicorn["Gunicorn (Django)"] -->|"ORM Pool (localhost)"| MySQL[("MySQL (pathup_db)\nCanonical Source of Truth")]
    Worker["Celery Worker"] -->|"Read Aggregates / Published Rows"| MySQL
    Gunicorn -->|"DB 1 Cache / Views"| Redis[("Redis (:6379)")]
    Worker <-->|"DB 0 Broker / DB 2 Results"| Redis
    Gunicorn -->|"Search Queries"| Meili[("Meilisearch (:7700)")]
    Worker -->|"Index Updates"| Meili
```

---

## 12. Redis Deployment Architecture

- **Logical Partitioning (`settings.py`, `Path_Up/clear_redis_cache.sh`)**:
  - **DB `0`**: `CELERY_BROKER_URL` (task queue).
  - **DB `1`**: `django_redis` default cache (`KEY_PREFIX: 'pathup'`, `ZlibCompressor`, `IGNORE_EXCEPTIONS: True`), plus raw `django_redis` connections for daily view hashes (`college:views:daily:*`), 5-min IP guards (`view_guard:*`), trending ZSETs (`rankings:trending:*`), and SEO blobs (`seo:city:*`, `seo:state:*`).
  - **DB `2`**: `CELERY_RESULT_BACKEND`.
- **Disposable vs. Sensitive Data**: `seo:*` and `rankings:trending:*` are rebuildable via Celery Beat; `college:views:daily:*` (7-day window) and queued Celery tasks in DB `0` are lost if `FLUSHALL` is run (note `Path_Up/clear_redis_cache.sh` safely separates Option 1 `redis-cli -n 1 flushdb` from Option 2 `flushall`, whereas Windows `restart website.bat` runs `redis-cli FLUSHALL`).
- **Persistence & Eviction**: RDB/AOF and `maxmemory-policy` on production VPS are **NEEDS VERIFICATION**.

---

## 13. Meilisearch Deployment Architecture

- **Hosting & Storage**: Local `meilisearch.exe` in dev; `meili_data/` directory verified in `Path_Up/pathup_backend/` (indexes, auth, tasks LMDB files). Configured via `MEILISEARCH_URL` (default `http://127.0.0.1:7700`) and `MEILISEARCH_MASTER_KEY`.
- **Index Lifecycle**: Treat Meilisearch strictly as a **rebuildable projection** of `College.published`.
- **Recovery & Full Reindex**: `python manage.py sync_meilisearch` builds a versioned index (`colleges_v_YYYYMMDD_HHMMSS`), streams 1,000-row chunks via `.iterator()`, atomically swaps `['colleges', temp_index_name]`, and deletes older `colleges_v_*` indexes. *(Note: `sync_meilisearch.py` currently queries `College.objects` instead of `College.published`—must be fixed.)*

---

## 14. Background Processing and Worker Infrastructure

```mermaid
flowchart LR
    Django["Django Signals / Admin"] -->|"colleges.tasks.*"| R0[("Redis DB 0 (Broker)")]
    Beat["Celery Beat\n(:00 & :30 every 6h)"] -->|"search_indexing queue"| R0
    R0 --> Worker["Celery Worker\n(concurrency=4, acks_late=True,\nmax_tasks_per_child=100)"]
    Worker -->|"Soft 120s / Hard 300s"| Tasks["Meilisearch Sync, Trending, SEO"]
    Worker --> R2[("Redis DB 2 (Results)")]
```

- **Celery Workers**: Configured with `CELERY_TASK_ACKS_LATE = True`, `CELERY_WORKER_CONCURRENCY = 4`, `CELERY_WORKER_MAX_TASKS_PER_CHILD = 100`, `soft_time_limit = 120s`, `time_limit = 300s`. Dev uses `--pool=gevent`; Linux prod should use `prefork` (or `gevent` if verified).
- **Celery Beat**: Schedules `calculate_trending_scores` (`0 */6 * * *`) and `precompute_seo_aggregates` (`30 */6 * * *`), both routed to `search_indexing`.
- **Supervision & Monitoring**: Production `systemd` supervision and queue-depth alerts are **NEEDS VERIFICATION**; `/api/health/` pings workers with a `1.0s` timeout.

---

## 15. Containerization and Infrastructure as Code

- **Current Status**: **NOT IMPLEMENTED**. Verified zero `Dockerfile`, `docker-compose.yml`, `Kubernetes`, `Terraform`, or `Ansible` files exist in the repository. Infrastructure is provisioned manually on the Ubuntu VPS and local Windows dev machines.
- **Practical Evaluation (**PROPOSED**)**:
  - **Do NOT introduce Kubernetes**—team size and single-VPS/modest scale do not justify orchestration overhead.
  - Adding a clean **`docker-compose.yml` (for reproducible local/staging parity)** and checked-in **`systemd` + `nginx` templates** in an `infra/` folder would eliminate Windows-vs-Linux drift without adding runtime complexity.

---

## 16. Environment Architecture

| Environment | Existence Status | Hosting & Services | Configuration & Data |
|---|---|---|---|
| **Local Development** | **IMPLEMENTED** | Windows `.bat` scripts (needs path update to `Path_Up/pathup_backend/`) + local MySQL, Memurai/Redis, `meilisearch.exe`, `ngrok`. | `next_frontend/.env.local`, `Path_Up/pathup_backend/.env`. |
| **Testing** | **PARTIALLY IMPLEMENTED** | Local `manage.py test` (`colleges/tests.py`, `campus/tests.py`); no frontend tests or CI runner. | Uses default `settings.py` (no dedicated `test` settings). |
| **Staging / Preview** | **NEEDS VERIFICATION** | `dev.pathup.in` listed in `CSRF_TRUSTED_ORIGINS`; Vercel preview URLs supported in `sitemap.js`. | No staging manifest or isolated DB verified. |
| **Production** | **NEEDS VERIFICATION** | Ubuntu VPS (`api.pathup.in`) + Frontend host (`pathup.in` / `www.pathup.in`). | `DEBUG = False`; live server config unverified. |

---

## 17. Configuration and Secret Management

- **Verified Env Keys**:
  - `next_frontend/.env.local`: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`.
  - `Path_Up/pathup_backend/.env`: `MEILISEARCH_URL`, `MEILISEARCH_MASTER_KEY`, `CELERY_BROKER_URL`.
  - Optional in `settings.py`: `CELERY_RESULT_BACKEND`, `SENTRY_DSN`.
- **Critical Secret Gaps**:
  - `SECRET_KEY` and MySQL `USER`/`PASSWORD` are **hardcoded directly in `settings.py`** (which is tracked in Git).
  - `MEILISEARCH_MASTER_KEY` falls back to `'default_key'` if env var is missing.
- **Target Policy (**PROPOSED**)**: Move all secrets strictly to host-managed environment files (`chmod 600`) or platform secret stores, rotate exposed keys, remove defaults for production secrets, and commit `.env.example` templates only.

---

## 18. CI/CD and Deployment Automation

### Current State (**NOT IMPLEMENTED / NEEDS VERIFICATION**)
- **No CI/CD pipelines** (`.github/workflows/`, GitLab CI, etc.) exist in the repository.
- **Repository Split**: Parent repo (`next_frontend/`) at `HEAD 3ed1869` and nested `Path_Up/` repo at `HEAD 10d09e7` are separate Git checkouts with uncommitted working-tree changes (`02_EXISTING_SYSTEM_AUDIT.md`).
- **Backend Deploy**: Presumably manual SSH + `git pull` + restart (**NEEDS VERIFICATION**).
- **Frontend Deploy**: Possibly Vercel Git integration or manual build (**NEEDS VERIFICATION**).

### Recommended CI/CD Workflow (**PROPOSED**)

```mermaid
flowchart LR
    PR["Git PR / Push"] --> LintTest["CI Gate:\nDjango tests + Next.js lint & build"]
    LintTest -->|"Pass"| Stage["Deploy to Staging\n(Synthetic Data + Smoke Check)"]
    Stage -->|"Approve"| Backup["Pre-Deploy MySQL Snapshot"]
    Backup --> Migrate["Backward-Compatible\nmanage.py migrate"]
    Migrate --> Rollout["Deploy Frontend & Backend\n+ Restart Celery Worker/Beat"]
    Rollout --> Verify["GET /api/health/ (200) +\nSynthetic Smoke Tests"]
```

---

## 19. Release and Deployment Procedure (**PROPOSED**)

*(No automated release script exists in repo; below is the safe recommended sequence.)*
1. Pair frontend and backend Git SHAs and verify `npm run lint`, `npm run build`, and `python manage.py test` pass.
2. Verify `git status` and ensure compatible migrations (expand-and-contract for zero-downtime column changes).
3. Take a verified MySQL snapshot before destructive or large schema migrations.
4. Pull target backend revision, install `requirements.txt` in `venv`, run `manage.py migrate --check` then `migrate`, and `collectstatic --noinput`.
5. Gracefully reload Gunicorn, Celery Worker, and Celery Beat together so workers never execute tasks against mismatched code/schemas.
6. Deploy frontend build; verify `/api/health/` returns HTTP `200`, check public `/colleges`, `/fee-atlas`, `/predictor`, and verify `campus` auth gates.

---

## 20. Rollback and Release Recovery (**PROPOSED**)

- **Frontend Rollback**: Instant pointer rollback on Vercel (or previous build artifact on VPS).
- **Backend Code Rollback**: `git checkout <prev_sha>` + `pip install` + reload Gunicorn/Celery.
- **Schema Rollback Rule**: Never run destructive reverse migrations (`migrate app zero/prev`) blindly on production data; enforce **backward-compatible migrations** (new columns nullable/defaulted first, drop old columns in a later release) so code can roll back without reverting schema.
- **Search Index Recovery**: Re-run `python manage.py sync_meilisearch` to swap in a clean rebuild.

---

## 21. Monitoring and Observability

- **Implemented**:
  - `SystemHealthAPIView` (`/api/health/`): Checks MySQL (`College.objects.exists()`), Redis (`__health_ping`), Meilisearch (`client.is_healthy()`), and Celery workers (`inspector.ping(timeout=1.0)`), returning `200` or `503`.
  - Conditional **Sentry SDK** (`DjangoIntegration`, `CeleryIntegration`, `traces_sample_rate=1.0`, `send_default_pii=True` — **recommend disabling PII**).
  - Structured JSON stream logging for `celery.task`.
- **Missing / Proposed (`PROPOSED`)**:
  - External uptime monitor polling `/api/health/` every 1–5 minutes.
  - Host resource alerts (CPU, RAM, disk >80%, MySQL connections).
  - Celery Beat liveness alert (alert if 6h trending/SEO tasks haven't succeeded in >7h) and TLS expiry alerts.

```mermaid
flowchart LR
    Health["GET /api/health/"] --> Check["MySQL + Redis + Meili + Celery Ping"]
    Uptime["External Uptime Monitor\n(PROPOSED)"] -->|"Poll every 1-5m"| Health
    App["Django & Celery Logs\n(JSON stdout)"] --> LogAgg["VPS / Journald Logs"]
    App -.->|"Exceptions & Traces"| Sentry["Sentry (SENTRY_DSN)"]
```

---

## 22. Backup and Disaster Recovery

> [!CAUTION]
> **Backup & Restore Status: NEEDS VERIFICATION**. No backup scripts, cron jobs, off-host storage targets, or restore-test evidence exist in the inspected repository.

### Canonical vs. Derived Recovery Boundary

```mermaid
flowchart LR
    Snap["1. Restore Secrets & Config\n(.env, Nginx, systemd)"] --> DB["2. Restore Canonical MySQL\n& Uploaded Media (MEDIA_ROOT)"]
    DB --> Migrate["3. Verify Migrations\n& App Startup"]
    Migrate --> Rebuild["4. Rebuild Derivatives:\nsync_meilisearch + Celery Beat Tasks"]
    Rebuild --> Verify["5. Smoke Test Core,\nImages & Search"]
```

- **Must Be Backed Up Off-Host**: MySQL (`pathup_db`), uploaded `MEDIA_ROOT` (`colleges/logos/`, `colleges/images/`), and encrypted `.env`/infrastructure configs.
- **Rebuildable (No Backup Needed)**: Meilisearch `meili_data/` (`sync_meilisearch`), Redis DB `1` SEO/trending caches (Celery Beat / view traffic), Next.js `.next` cache.
- **RPO / RTO Objectives**: **Requiring Founder & Platform Approval** (`OPS-03` — do not invent targets).
- **Restore Drills**: A backup is unverified until periodically restored to an isolated target and checked for DB integrity, image URL resolution, and Meilisearch parity.

---

## 23. Infrastructure Security

- **Verified Controls**: Frontend security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`) in `next.config.mjs`; DRF global throttles (`100/day` anon, `1000/day` user, `30/min` search).
- **Critical Infrastructure Weaknesses**:
  1. Hardcoded `SECRET_KEY` and MySQL credentials in `settings.py`.
  2. `CORS_ALLOW_ALL_ORIGINS = True` in `settings.py`.
  3. `send_default_pii=True` in Sentry configuration.
  4. Unauthenticated `/api/campus/*` endpoints exposed at application layer (`09_SECURITY_ARCHITECTURE.md`).
  5. Unverified VPS firewall (`ufw`), SSH key-only access, `/admin/` restriction, and TLS certificate automation.

---

## 24. Performance and Capacity Planning

- **Observed Optimizations**: `CollegeListAPIView` SQL `Count`/`Min` annotations; `@cache_page` (1h–24h) + `django_redis` `ZlibCompressor`; Next.js ISR (`revalidate: 3600`); WebP image resizing; Redis `HINCRBY` view offloading.
- **Observed Bottlenecks**: `FeeAtlasAPIView` loads all `CollegeCourse` rows into Python per request without caching; `signals.py` runs synchronous Meilisearch fallback if Celery broker fails; single-VPS co-location limits vertical headroom.
- **Measured Metrics**: Live RPS, p95 latency, DB CPU, and memory usage are **NEEDS VERIFICATION**.

---

## 25. Scalability and Infrastructure Evolution

Evolve incrementally based on measured bottlenecks—never jump to Kubernetes prematurely:
1. **Stage 1 (Current Target)**: Clean single/dual-node setup—Frontend on Vercel (or dedicated Node), Backend + Workers on right-sized Ubuntu VPS with Nginx, automated off-host MySQL/Media backups, and Redis/Meilisearch tuned.
2. **Stage 2 (Vertical & Managed Data Separation)**: Move MySQL and Redis to managed/separate instances and move `MEDIA_ROOT` to S3-compatible object storage + CDN so application nodes become stateless.
3. **Stage 3 (Horizontal Web & Isolated ETL Workers)**: Scale stateless Gunicorn nodes behind Nginx/load balancer and isolate heavy `PathUp Intelligence` ETL/AI workers onto dedicated worker instances.

```mermaid
flowchart TB
    CF["Cloudflare DNS / WAF / CDN"] --> FE["Next.js Frontend (Vercel / Stateless Node)"]
    CF --> MediaCDN["S3-Compatible Object Storage + CDN\n(PROPOSED)"]
    CF --> LB["Nginx / Load Balancer (TLS)"]

    subgraph Compute["Stateless App & Worker Tier"]
        LB --> API["Gunicorn + Django/DRF"]
        W1["Celery Worker (search_indexing)"]
        W2["Celery Worker (intelligence_etl - PROPOSED)"]
        Beat["Celery Beat"]
    end

    subgraph Data["Managed / Dedicated Data Tier (PROPOSED)"]
        MySQL[("Managed MySQL + Backups")]
        Redis[("Redis (Cache & Broker)")]
        Meili[("Meilisearch")]
    end

    FE -->|"HTTPS"| LB
    API --> MySQL
    API --> Redis
    API --> Meili
    API --> MediaCDN
    Beat --> Redis
    W1 --> Redis
    W1 --> MySQL
    W1 --> Meili
    W2 --> Redis
```

---

## 26. Infrastructure Cost and Resource Management

- **Current Spend**: Hosting bills, VPS tier, domain fees, and Sentry plan costs are **NEEDS VERIFICATION** (zero financial records in repo).
- **Cost Controls**: Keep Core/CMS/Campus in one Django monolith; use WebP compression (`image_utils.py`) to minimize storage/egress; use `ZlibCompressor` in Redis (`settings.py`) to save RAM; avoid idle multi-cluster infrastructure.

---

## 27. Operational Runbooks

### Verified Existing Local Scripts (Windows)
- `run website.bat` — Starts 7 local services *(requires updating `cd pathup_backend` -> `cd Path_Up\pathup_backend`)*.
- `run_backend.bat` — Creates/activates `venv` and runs `manage.py runserver`.
- `restart website.bat` — Kills windows, runs `redis-cli FLUSHALL`, deletes `celerybeat-schedule`, `.next`, `__pycache__`, and restarts services.
- `stop website.bat` — Terminates local service windows.
- `clear_redis_cache.bat` / `Path_Up/clear_redis_cache.sh` — Interactive cache clearing (`DB 1` safe flush vs. `FLUSHALL` on Linux VPS).

### Verified Django Management Commands
- Rebuild search index: `python manage.py sync_meilisearch`
- Import CSV/Excel: `python manage.py import_colleges <path>` / `python manage.py import_excel_data <path>`

### Recommended Production Runbooks (**PROPOSED** — Commands depend on verified `systemd` unit names)
- Standardize systemd runbooks for: Gunicorn graceful reload (`HUP`), Celery Worker warm shutdown/restart, Celery Beat single-instance verification, `/api/health/` verification, Nginx/Gunicorn log inspection, MySQL backup & isolated restore drill, and disk-space cleanup.

---

## 28. Infrastructure Implementation Status Matrix

| Component | Capability | Status | Evidence | Notes |
|---|---|---|---|---|
| **Local Dev Orchestration** | Windows 7-service launcher & restart scripts | **IMPLEMENTED** | `run website.bat`, `restart website.bat`, `stop website.bat` | Path `pathup_backend` in `.bat` is **DEPRECATED** (moved to `Path_Up/`). |
| **Linux Cache Utility** | Safe DB-1 vs full Redis flush script | **IMPLEMENTED** | `Path_Up/clear_redis_cache.sh` | Confirms Ubuntu VPS target environment. |
| **Health Endpoint** | `/api/health/` (MySQL, Redis, Meili, Celery) | **IMPLEMENTED** | `colleges/views.py` | Returns `200` or `503`. |
| **App Server & WSGI** | Django WSGI + `venv/bin/gunicorn` | **PARTIALLY IMPLEMENTED** | `wsgi.py`, `Path_Up/venv/bin/gunicorn` | No `gunicorn.conf.py` or `systemd` units in repo. |
| **Frontend Hosting** | Next.js `16.1.6` build & Vercel env support | **NEEDS VERIFICATION** | `package.json`, `sitemap.js`, `next.config.mjs` | Live hosting platform & deploy triggers unverified. |
| **Reverse Proxy & TLS** | Nginx + Cloudflare + HTTPS cert renewal | **NEEDS VERIFICATION** | `backend_architecture.md`, `README.md` | No Nginx/TLS config in repo. |
| **CI/CD & IaC** | GitHub Actions, Docker, systemd templates | **PROPOSED** | Verified absent in repo | Zero automation or container files exist. |
| **Backups & Alerts** | Automated off-host MySQL/Media backups & uptime alerts | **NEEDS VERIFICATION** | Verified absent in repo | Only conditional Sentry SDK exists (`settings.py`). |

---

## 29. Infrastructure Technical Debt and Limitations

1. **Repo Split & Broken Launcher Path (`High`)**: Parent repo and nested `Path_Up/` checkout are unmerged; `run website.bat` points to deleted root `pathup_backend/`.
2. **Hardcoded Production Secrets & Open CORS (`Critical`)**: `SECRET_KEY`, DB password, and `CORS_ALLOW_ALL_ORIGINS = True` are committed in `settings.py`.
3. **Unverified Production Topology, Nginx, Systemd & Backups (`Critical`)**: No reproducible server configs, backup scripts, or restore drills exist in source control.
4. **Local Disk Media with `DEBUG = False` (`High`)**: `urls.py` serves `MEDIA_URL` only when `DEBUG=True`, yet `settings.py` sets `DEBUG=False` with no Nginx media config or object-storage backend verified.
5. **Windows `restart website.bat` Runs `FLUSHALL` (`Medium`)**: Wipes Celery queues (`DB 0`) and view counters alongside cache (`DB 1`), unlike `clear_redis_cache.sh` which isolates `DB 1`.
6. **Zero CI/CD Automation (`Medium`)**: No automated lint/build/test gate runs before deployment.

---

## 30. Infrastructure Evolution Roadmap

*(No delivery dates are invented.)*

- **Immediate Operational Priorities**:
  - Collect production evidence manifest (live frontend host, VPS specs, Nginx/systemd configs, DNS/Cloudflare mode, current backup proof).
  - Externalize all `settings.py` secrets to `.env`, disable `CORS_ALLOW_ALL_ORIGINS`, disable Sentry `send_default_pii`, and fix `run website.bat` path.
  - Implement and test automated off-host MySQL + `MEDIA_ROOT` backups and verify `/api/health/` external uptime alerting.
- **Near-Term Improvements (`PROPOSED`)**:
  - Reconcile parent and nested `Path_Up` Git repos; add GitHub Actions CI (`npm run lint`, `npm run build`, `manage.py test`).
  - Commit sanitized `infra/` templates (Nginx, systemd, Gunicorn config, `.env.example`) and `docker-compose.yml` for local parity.
- **Medium-Term Infrastructure Changes (`PROPOSED`)**:
  - Split `settings.py` by environment (`local`, `staging`, `production`) and stand up an isolated staging environment (`dev.pathup.in`).
  - Migrate `MEDIA_ROOT` to S3-compatible object storage + CDN.
- **Long-Term Scalability Options (`PROPOSED`)**:
  - Move MySQL and Redis to managed/separate instances and isolate heavy `PathUp Intelligence` ETL/AI workers as load justifies.

---

## 31. Architectural Risks and Open Questions

1. **`OPS-01` Production Hosting Inventory (Platform/Founder Confirmation Required)**: Confirm exact frontend host (Vercel vs. VPS), VPS provider/specs, and process manager (`systemd` vs. manual).
2. **`OPS-02` Domain & TLS Ownership (Founder Confirmation Required)**: Resolve `pathup.in` vs. `pathup.com` (`guides/page.jsx`) and verify Cloudflare/Certbot TLS management.
3. **`OPS-03` Recovery Objectives (Founder Approval Required)**: Define acceptable RPO and RTO for MySQL and media, and authorize a non-destructive restore drill.
4. **`OPS-04` Alerting & On-Call Ownership**: Designate who receives `/api/health/` downtime, disk exhaustion, and Beat-stall alerts.
5. **Single Point of Failure**: Co-located MySQL, Redis, Meilisearch, Django, and local media on one VPS means a single disk/host failure takes down the entire backend.

---

## 32. Infrastructure Glossary

- **VPS (Virtual Private Server)**: Virtualized Linux server (Ubuntu) hosting PathUp's backend processes.
- **Reverse Proxy**: Edge HTTP server (e.g., Nginx) terminating TLS and forwarding requests to Gunicorn/Next.js while serving static/media files.
- **Application Server (WSGI)**: Gunicorn running `pathup_backend.wsgi:application` across worker processes.
- **CDN**: Content Delivery Network (e.g., Cloudflare) caching static assets and shielding origins.
- **RPO / RTO**: Recovery Point Objective (max tolerable data loss window) and Recovery Time Objective (max tolerable recovery duration).
- **IaC**: Infrastructure as Code (reproducible server/container manifests stored in version control).

---

## 33. References

- **Master & Subsystem Docs**: `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `docs/03_SYSTEM_ARCHITECTURE.md`, `docs/06_PATHUP_INSIGHTS_ARCHITECTURE.md`, `docs/07_PATHUP_INTELLIGENCE_ARCHITECTURE.md`, `refference_docs/10_INFRASTRUCTURE_DEPLOYMENT.md`, `Path_Up/backend_architecture.md`.
- **Backend & Scripts**: `Path_Up/pathup_backend/pathup_backend/settings.py`, `urls.py`, `wsgi.py`, `celery.py`, `colleges/views.py` (`SystemHealthAPIView`), `colleges/management/commands/sync_meilisearch.py`, `Path_Up/clear_redis_cache.sh`, `run website.bat`, `run_backend.bat`, `restart website.bat`, `stop website.bat`, `README.md`, `requirements.txt`.
- **Frontend**: `next_frontend/package.json`, `next_frontend/next.config.mjs`, `next_frontend/src/lib/api.js`, `next_frontend/src/app/sitemap.js`, `next_frontend/src/app/robots.js`.
