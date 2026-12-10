# Repository Inspection Snapshot

**Inspection Timestamp:** `2026-12-05T18:33:07+05:30` (Asia/Kolkata)  
**Workspace Root:** `c:\Users\anandhu\pathupu_test_antigravity`  
**Inspection Mode:** Read-only filesystem, Git metadata, and documentation/source inspection (zero application writes, zero DB connections, zero services started)

---

## 1. Git Repositories Inspected

| Repository | Path | Branch | HEAD Commit | Working Tree State |
|---|---|---|---|---|
| **Parent Repository** | `c:\Users\anandhu\pathupu_test_antigravity` | `feature/pathup-database-v2` | `e63ee60ccffdc1b0de4b34cb2db8f4c633f775ec` (`2026-12-04 15:48:19 +0530`, `"backend v2 implemented"`) | **Dirty (preserved):** modified `Path_Up` submodule pointer, `next_frontend/pilot-server.mjs`, `next_frontend/src/app/api/campus/[...path]/route.js`, Finder/Fee Atlas/Studio files, plus untracked `next_frontend/src/app/studio/catalog-v2/` and `next_frontend/e2e/catalog-v2-rehearsal.spec.mjs`. |
| **Nested Backend Repository** | `c:\Users\anandhu\pathupu_test_antigravity\Path_Up` | `feature/pathup-database-v2` | `d7ea6e435efce0ae7107bd84da0e24a30734eddd` (`2026-12-02 12:29:10 +0530`, `"feat: implement Phase 5 bounded outbox, Meilisearch swap rebuild, and transactional webhooks"`) | **Dirty (preserved):** modified `.gitignore`, `cms/*.py`, `colleges/*.py`, `pathup_backend/settings.py`; untracked `pathup_backend/core_v2/`, `settings_v2.py`, `pilot.py`, `urls_v2.py`, `urls_phase3a*.py`, `v2_*.py`, `requirements-v2-win-py313.txt`, `.env.v2.example`. |

> [!NOTE]
> The parent repository commit (`e63ee60`) does not reflect uncommitted `Path_Up` working-tree files (`core_v2/`, `v2_pilot.py`, `v2_rehearsal_cms.py`) or `next_frontend/src/app/studio/catalog-v2/`. Both repositories must be tracked separately.

## 2. Top-Level Directory Structure

- `next_frontend/` — Next.js `16.1.6` / React `19.2.3` student web app, Studio UI (`/studio/*`, `/studio/catalog-v2/`), BFF routes (`/api/studio/*`, `/api/campus/*`), and `pilot-server.mjs`.
- `Path_Up/` — Nested backend Git repository containing `pathup_backend/` (Django `6.0.2` / DRF `3.16.1` with apps `colleges`, `cms`, `campus`, `core_v2`, plus `v2_*.py` pilot/rehearsal launchers).
- `docs/` — Expanded technical documentation (`01`–`13`, CMS V2 Guide, DB V2 Design, DB Audit), 19 pointer files to `backend_docs/.store/`, visual mockups, and newly initialized `docs/DPR/`.
- `refference_docs/` — Earlier v1.0 14-volume specification set (`2026-11-30`).
- `backend_docs/.store/` — Database V2 Phase 1–3B engineering, parity, security, and readiness reports + PUI handoff contract.
- `DPR Docs/` — Empty directory present at root (`0` files).
- `.pathup-v2-local/` — Git-ignored local V2 runtime directory containing DPAPI-encrypted vaults/checkpoints, Meilisearch binaries, and Phase 2A–3B.0 execution logs (excluded from secret extraction).
- Root operational & enrichment scripts — `run website.bat`, `run_backend.bat`, `restart website.bat`, `stop website.bat`, `clear_redis_cache.bat`, `start-pathup-v2.ps1`, `status-pathup-v2.ps1`, `stop-pathup-v2.ps1`, `enrich*.cjs` (5 scripts), `college_data_template.csv`, `requirements.txt`, `GEMINI.md`, `README.md`, `task.md`, `PathUP_Website_Evaluation.txt`.

## 3. Inspection Limitations

1. Production server infrastructure (Ubuntu VPS, Nginx, systemd, Vercel/CDN, live `https://pathup.in` hosting, backups) is outside the repository and unverified.
2. `.pathup-v2-local/*.dpapi` encrypted vaults/dumps and `.env*` secret files were intentionally not decrypted or opened.
3. No live databases (`pathup_db` on `:3306` or `pathup_db_v2` on `:13306`), Redis, Meilisearch, or test suites were executed during H1 per non-destructive execution rules.
