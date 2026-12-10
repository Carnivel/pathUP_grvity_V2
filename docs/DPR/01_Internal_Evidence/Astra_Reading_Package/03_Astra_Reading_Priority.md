# 03 — Astra Reading Priority

To minimize Codex token consumption, do **not** read the full repository or every generated CSV. Follow this 3-tier priority:

## Level 1 — Mandatory (Minimum Baseline Set)
Read first to establish company baseline, technical maturity, and A1 methodology:
1. `docs/DPR/00_Project_Control/HYDROGEN_HANDOVER.md`
2. `docs/DPR/01_Internal_Evidence/Astra_Reading_Package/00_READ_FIRST.md`
3. `docs/DPR/01_Internal_Evidence/Astra_Reading_Package/01_PathUp_Consolidated_Internal_Brief.md`
4. `docs/DPR/01_Internal_Evidence/Astra_Reading_Package/04_Critical_Questions_for_Astra.md`
5. `docs/DPR/01_Internal_Evidence/Astra_Reading_Package/05_Founder_Information_Gaps.md`
6. Original sources (targeted sections via `02_Critical_Evidence_Index.md`):
   - `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PRIVATE_PILOT_READINESS_REPORT.md` (`DOC-0037`, `L1-160`, `L250-283`)
   - `docs/PATHUP_DATABASE_AUDIT.md` (`DOC-0063`, `L1-150`)
   - `docs/PATHUP_CMS_V2_COMPLETE_GUIDE.md` (`DOC-0061`, `L1-405`)
   - `docs/01_PRODUCT_OVERVIEW.md` (`DOC-0038`, `L553-630` — ignoring outdated Sec 11 CMS status)
   - `backend_docs/.store/PATHUP_INTELLIGENCE_HANDOFF_CONTRACT.md` (`DOC-0029`, `L1-23`)

## Level 2 — Targeted Verification (Open Only for Specific Claims/Contradictions)
- **Capacity & Scaling:** `DOC-0032` (`PATHUP_DATABASE_V2_PHASE_3A_BLOCKER_RESOLUTION_REPORT.md`), `DOC-0036` (`PHASE_3B_PILOT_PLAN.md`)
- **Course Crosswalk & API Parity:** `DOC-0031` (`COURSE_ID_CROSSWALK.md`), `DOC-0006` (`API_COMPATIBILITY_REPORT.md`), `DOC-0030` (`API_PARITY_MATRIX.md`)
- **Security & Infra:** `DOC-0046` (`09_SECURITY_ARCHITECTURE.md` Sec 25–29), `DOC-0047` (`10_INFRASTRUCTURE_AND_DEPLOYMENT.md` Sec 28–31), `DOC-0026`, `DOC-0027`
- **Subsystem Scope:** `DOC-0043` (`06_PATHUP_INSIGHTS_ARCHITECTURE.md`), `DOC-0044` (`07_PATHUP_INTELLIGENCE_ARCHITECTURE.md`), `DOC-0050` (`13_ARTICLE_EDITOR_V2_ARCHITECTURE.md`), `DOC-0042` (`05_PATHUP_CMS_ARCHITECTURE.md` — beware internal conflict)
- **Code Spot-Checks:** Specific lines listed in `High_Value_Code_References.csv` (`CODE-0025`, `0027`, `0030`, `0031`, `0032`, `0033`)

## Level 3 — Reference Only (Do Not Open Unless Specifically Needed)
- All 15 files in `refference_docs/` (`DOC-0085`–`0099`, historical Nov 30 v1.0)
- `docs/08_DATABASE_DESIGN.md` (`DOC-0045`, superseded legacy V1 DB)
- `docs/11_UI_UX_DESIGN_SYSTEM.md` (`DOC-0048`)
- Earlier Phase 2A–2C test/performance logs (`DOC-0013`–`0023`, `DOC-0025`, `DOC-0028`, `DOC-0033`–`0035`)
- All 21 pointer stubs (`DOC-0008`, `DOC-0024`, `DOC-0051`–`0083` pointer files) and 12 PNG/SVG visual assets
- **Excluded Permanently:** `docs/12_DEVELOPMENT_ROADMAP.md` (`DOC-0049`) and `refference_docs/12_DEVELOPMENT_ROADMAP.md` (`DOC-0096`)
