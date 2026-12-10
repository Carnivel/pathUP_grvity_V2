# 07 — Infrastructure and Deployment Brief

## 1. Purpose and Scope
Summarizes observed local infrastructure, deployment scripts, and unverified production gaps at a control level (excluding secret values).

## 2. Relevant Original Documents
- `docs/10_INFRASTRUCTURE_AND_DEPLOYMENT.md` (`DOC-0047`, 2026-11-30, Restricted Reference)
- `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PRIVATE_PILOT_READINESS_REPORT.md` (`DOC-0037`, 2026-12-04)
- `backend_docs/.store/PATHUP_DATABASE_V2_FOUNDATION_REPORT.md` (`DOC-0009`, 2026-12-02)
- `backend_docs/.store/phase-3a/PATHUP_DATABASE_V2_PUBLICATION_CAPACITY_REPORT.md` (`DOC-0034`, 2026-12-03)

## 3. Documented Product Intent
Docs describe a monolith Django + Next.js deployment targeting Ubuntu VPS (Gunicorn, Nginx, MySQL 8+/9.6, Redis, Celery/Beat, Meilisearch) and/or Vercel for Next.js, behind Cloudflare DNS/TLS, plus a local Windows V2 private pilot topology.

## 4. Directly Observed Repository Evidence
- **Local V2 Orchestration (`start-pathup-v2.ps1`, `v2_local.py`, `v2_pilot.py`, `v2_rehearsal_cms.py`, `pilot-server.mjs`):** Manages isolated local MySQL 9.6.0 (`127.0.0.1:13306`), Memurai/Redis (`16379` DB 8–10 serving; `16380` DB 11–13 rehearsal), Meilisearch v1.58.0 (`17700` serving; `17701` rehearsal), 7 loopback Django listeners (`18100–18106` serving; `18200+` rehearsal), and Next.js gateway (`:3100` serving; `:3200` rehearsal).
- **Legacy Root Scripts:** `run website.bat`, `restart website.bat` (contains `cd pathup_backend` stale path and `FLUSHALL` hazard), `Path_Up/clear_redis_cache.sh` (Ubuntu VPS shell script).
- **Missing Production IaC:** Zero Nginx configs, systemd unit files, Gunicorn configs, Dockerfiles, CI/CD workflows, or automated backup scripts exist in the repo.

## 5. Existing Reported Test Evidence
- `DOC-0037` reports local loopback gateway (`:3100`) and 8 process bindings passed authenticated health, noindex, direct-backend denial, and empty position-0 release parity on 2026-12-04.
- `DOC-0032` reports 400-campus synthetic tail latency (`639 ms` Finder p95) missed the `150 ms` provisional target on shared local MySQL.

## 6. Existing Reported Deployment Evidence
Local Windows private serving pilot (`127.0.0.1:3100` / `:13306`) is accepted for private infrastructure only (`DOC-0037`). **Zero** evidence verifies public `https://pathup.in` hosting, VPS specs, backups, restore drills, or Celery worker uptime in production.

## 7. Applicable Environment
Windows 11 local development & private loopback pilot vs unverified Ubuntu VPS / Vercel public production.

## 8. Contradictions and Superseded Descriptions
- `DOC-0047` references `run website.bat` as working, whereas `pathup_backend` moved to `Path_Up/pathup_backend/`.
- Local private pilot acceptance (`DOC-0037`) must not be conflated with public production deployment readiness.

## 9. Known Limitations
- Production hosting, cloud/VPS bills, RPO/RTO, backups, and CI/CD pipelines cannot be verified from source control.
- Shared MySQL CPU/I/O contention affects read tail latency during large release preparation (`DOC-0032`).

## 10. Questions Requiring Astra or Founder Review
1. What actual hosting, domain, VPS/Vercel, and backup setup currently serves `https://pathup.in` (if live)?
2. What monthly infrastructure burn and scaling architecture should be assumed in the financial model?
3. Who owns production operations, monitoring, and backup restoration?
