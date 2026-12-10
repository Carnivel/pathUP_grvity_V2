# Internal Documentation Index

**Generated:** 2026-12-05 (H1)  
**Total Inventoried Items:** 101 (89 Markdown/text documents + 12 visual assets/mockups)  
**Master CSV:** [Internal_Document_Inventory.csv](Internal_Document_Inventory.csv)

---

## 1. Documentation Corpus Overview

PathUp's internal documentation spans six distinct waves and locations:

1. **Reference Docs v1.0 (`refference_docs/`, 15 files, `DOC-0085`–`DOC-0099`, `2026-11-30`):** Compact 14-volume technical specification plus `README.md` (`2026-11-30`), auditing parent commit `3ed1869` and nested `Path_Up` commit `10d09e7`. (`DOC-0096` `12_DEVELOPMENT_ROADMAP.md` is excluded from substantive use.)
2. **Docs v2.0 Expanded Baseline (`docs/01`–`docs/12`, 12 files, `DOC-0038`–`DOC-0049`, `2026-11-30`, with `DOC-0042` partially updated `2026-12-01`):** Expanded 42–92 KB architectural/product volumes built over the Nov 30 codebase. `DOC-0049` (`docs/12_DEVELOPMENT_ROADMAP.md`) carries an explicit personal-use restriction banner and is excluded.
3. **CMS V2 Implementation & Editor P0 (`docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md` [`DOC-0050`, `2026-12-01`] and `docs/PATHUP_CMS_V2_COMPLETE_GUIDE.md` [`DOC-0061`]):** Documents the custom Django `cms` app + Next.js PathUp Studio (`/studio/*`) + Article Editor V2 across Phases 0–5 (`34` CMS models, `31` blocks, MFA/JWT, outbox, atomic Meilisearch swap, webhooks, SEO).
4. **Database V1 Audit & Database V2 Design (`docs/PATHUP_DATABASE_AUDIT.md` [`DOC-0063`, `2026-12-02`] and `docs/PATHUP_CORE_DATABASE_V2_DESIGN.md` [`DOC-0062`, `2026-12-02`]):** Forensic snapshot of local legacy `pathup_db` (`86` tables, `838` colleges, `4` published) and canonical logical schema for `pathup_db_v2`.
5. **Database V2 & PUI Engineering Reports (`backend_docs/.store/`, 32 Markdown files including `phase-3a/` and `phase-3b/`, `DOC-0006`–`DOC-0037`, `2026-12-02` to `2026-12-04`):** Phase 1, 2A, 2B, 2C, 3A, and 3B.0 execution, testing, security, API parity, crosswalk, performance, and private pilot readiness reports, plus `PATHUP_INTELLIGENCE_HANDOFF_CONTRACT.md` (`DOC-0029`).
6. **Pointer Stubs & Auxiliary Files:** 19 pointer files in `docs/` (`DOC-0051`–`DOC-0060`, `DOC-0064`–`DOC-0083`) and 2 intermediate pointers in `backend_docs/.store/` (`DOC-0008`, `DOC-0024`), all resolved to final targets; plus root/repo READMEs (`DOC-0001`–`DOC-0005`, `DOC-0084`, `DOC-0101`) and 12 visual mockups (`DOC-0051`–`DOC-0060`, `DOC-0083`, `DOC-0100`).

## 2. Reading Priority Summary

- **Level 1 — Mandatory (6 core documents):** `DOC-0038` (`01_PRODUCT_OVERVIEW.md`), `DOC-0061` (`PATHUP_CMS_V2_COMPLETE_GUIDE.md`), `DOC-0062` (`PATHUP_CORE_DATABASE_V2_DESIGN.md`), `DOC-0063` (`PATHUP_DATABASE_AUDIT.md`), `DOC-0029` (`PATHUP_INTELLIGENCE_HANDOFF_CONTRACT.md`), `DOC-0037` (`PATHUP_DATABASE_V2_PRIVATE_PILOT_READINESS_REPORT.md`).
- **Level 2 — Targeted Verification (18 documents):** Security, infrastructure, Insights, PUI, Core, CMS v2.1, Editor V2 P0, API compatibility/parity, Course ID crosswalk, Phase 3A blocker resolution, and Phase 3B pilot plan.
- **Level 3 — Reference Only (63 documents + 12 visual assets):** Historical v1.0 `refference_docs/`, older Phase 2A–2C test/perf reports, legacy `08_DATABASE_DESIGN.md`, pointer stubs, and visual mockups.
- **Excluded (2 documents):** `DOC-0049` (`docs/12_DEVELOPMENT_ROADMAP.md`) and `DOC-0096` (`refference_docs/12_DEVELOPMENT_ROADMAP.md`).
