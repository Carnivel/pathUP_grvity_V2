# 00 — READ FIRST (Astra H1 Briefing)

**Prepared by:** Antigravity + Hydrogen (Phase H1) · **Inspection Date:** `2026-12-05`  
**Audience:** Codex + Astra (Lead Research & Strategic Intelligence Agent) — Phase A1 Entry

---

## 1. H1 Purpose & Package Scope

Phase H1 indexed PathUp's repository, established document authority, resolved pointer stubs, extracted traceable evidence into `docs/DPR/06_Evidence_Registers/`, and compiled this token-optimized reading package so Astra can establish the factual baseline in **Phase A1** without ingesting 100+ raw files. All rejected prior Gemini DPR research (none found; `DPR Docs/` is empty) and personal-use roadmap files (`docs/12_DEVELOPMENT_ROADMAP.md` [`DOC-0049`] and `refference_docs/12_DEVELOPMENT_ROADMAP.md` [`DOC-0096`]) are excluded (`INT-EVD-0038`, `INT-EVD-0039`). Zero external research, strategic conclusions, or code/DB modifications occurred in H1.

## 2. Repository Snapshot

PathUp spans **two separate Git repositories**, both on branch `feature/pathup-database-v2` with active uncommitted working trees (`Repository_Inspection_Snapshot.md`):
- **Parent Repo** (`c:\Users\anandhu\pathupu_test_antigravity`): HEAD `e63ee60` (`2026-12-04`, `"backend v2 implemented"`), containing `next_frontend/` (Next.js `16.1.6` / React `19.2.3`), `docs/`, `refference_docs/`, `backend_docs/`, and uncommitted `/studio/catalog-v2/` UI + `pilot-server.mjs` edits.
- **Nested Backend Repo** (`Path_Up/`): HEAD `d7ea6e4` (`2026-12-02`, CMS Phase 5), with uncommitted `core_v2/` (87 tables post-`0007`), `settings_v2.py`, `urls_phase3a.py`, `v2_pilot.py`, and `v2_rehearsal_cms.py` (`:3200`).

## 3. Main Project Components Discovered

1. **PathUp Core (Student Platform):** Next.js App Router discovery UI (`/colleges`, `/compare`, `/fee-atlas`, `/predictor`, `/courses`, `/exams`, `/careers`, `/guides`, `/explore/[slug]`, 5 `/tools/*` calculators) + Django `colleges` & `core_v2/catalog_api.py`. `/admissions` is a 15-line stub; `/ambassador` logs only to `console.log`; student accounts and mobile app have zero code (`INT-EVD-0005`–`INT-EVD-0009`).
2. **PathUp CMS & Studio:** **Implemented** custom Django `cms` app (`34` models, `8` migrations, `31` blocks, JWT+TOTP MFA, 8 RBAC roles, `DataProposal`, lease outbox, `MultiFernet` webhooks) + Next.js `/studio/*` + Tiptap Article Editor V2 (`DOC-0061`, `DOC-0050`).
3. **Database V2 (`core_v2`):** Normalized canonical catalog & evidence lineage (`87` tables post-`0007`). Local serving `127.0.0.1:13306/pathup_db_v2` + gateway `:3100` passed Phase 3B.0 private-infra acceptance on `2026-12-04`, **with 0 real educational rows** and an empty position-0 release (`DOC-0037`).
4. **PathUp Intelligence (PUI):** **Only** CLI CSV/Excel importers, 5 static JS `enrich*.cjs` scripts, and an HMAC-signed draft-only Python adapter (`core_v2/handoff.py`, `DOC-0029`). Zero AI/LLM SDKs or web/PDF crawlers exist (`INT-EVD-0005`, `INT-EVD-0006`, `INT-EVD-0028`).
5. **PathUp Insights:** Ambiguous (`INS-01`, `DOC-0043`) between implemented `/api/insights/fee-atlas/` + SEO aggregates and `/guides` ("Guides & Insights"). Conversion analytics are unbuilt.
6. **PathUp Institutional (`Acadamix` / `Campus`):** `/solutions` markets 9 ERP modules, but backend implements only attendance/batches/CSV/demo-leads (`campus/views.py` unauthenticated in V1; `core_v2/campus_access.py` tenant-scoped in V2) with zero billing code (`INT-EVD-0010`, `INT-EVD-0030`, `INT-EVD-0031`).

## 4. Document Authority Warnings & Top Contradictions

- **Stale Nov 30 CMS Claims:** `docs/01_PRODUCT_OVERVIEW.md` (`DOC-0038`) Sec 11 and `refference_docs/` (`DOC-0085`–`0099`) predate CMS V2 & DB V2. Worse, `docs/05_PATHUP_CMS_ARCHITECTURE.md` (`DOC-0042`, v2.1) was only partially updated on Dec 1 and contradicts itself internally (`CONF-0002`).
- **Legacy Counts vs Verified Coverage:** `DOC-0063` measured `838` legacy `pathup_db` colleges (`4` published, `544` ratings `> 5`, `411` `legacy-unverifie` fee rows, `0` cutoffs), and `DOC-0002` notes `"10,00+ Colleges"` UI copy. **None** of these represent verified Database V2 coverage (`0` real rows in `pathup_db_v2`).
- **Local Loopback vs Public Production:** Dec 4 Phase 3B.0 (`DOC-0037`) proves local loopback infrastructure only (`127.0.0.1:3100`); public `https://pathup.in` hosting, traffic, backups, and revenue (`0` verified) remain completely unverified (`GAP-0001`–`GAP-0005`).
- **Two-Person Governance vs Working Tree:** `DOC-0037` leaves Reviewer/Publisher humans unassigned and forbids single-owner publish, yet the uncommitted working tree adds `is_authorized_owner_direct_publisher` for `:3200` rehearsal (`CONF-0004`).

## 5. Recommended Astra Reading Sequence

1. `00_Project_Control/HYDROGEN_HANDOVER.md`
2. `00_Project_Control/MASTER_SPECIFICATION.md` & `PROJECT_STATE.md`
3. This file (`00_READ_FIRST.md`)
4. `01_PathUp_Consolidated_Internal_Brief.md`
5. `02_Critical_Evidence_Index.md` & `03_Astra_Reading_Priority.md`
6. `04_Critical_Questions_for_Astra.md` & `05_Founder_Information_Gaps.md`
