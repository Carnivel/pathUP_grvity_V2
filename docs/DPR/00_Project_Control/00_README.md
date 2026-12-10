# PathUp Detailed Project Report (DPR) — Workspace Guide

**Programme:** PathUp Detailed Project Report (DPR) Development Programme  
**Workspace Root:** `docs/DPR/`  
**Current Phase:** H1 — Internal Discovery, Document Authority, Evidence Preparation and Research Workspace Initialization  
**Active Agent:** Antigravity + Hydrogen (Execution and Research Support Agent)  
**Next Authorized Phase:** A1 — Internal Project Assessment and Research Methodology (Codex + Astra, pending founder review)

---

## 1. Programme Purpose

This workspace houses the evidence-backed development programme for PathUp's Detailed Project Report (DPR). PathUp is an early-stage Indian educational technology and educational data intelligence project (`https://pathup.in`, tagline: *"Where Potential Meets Opportunity"*).

All substantive market research, critical evidence verification, feasibility analysis, financial modelling methodology, and strategic conclusions are led by **Codex + Astra** (Lead Research and Strategic Intelligence Agent). All repository discovery, evidence preparation, data organization, workbook implementation, visual production, DPR compilation, and mechanical quality assurance are executed by **Antigravity + Hydrogen**.

## 2. Agent Responsibilities

| Agent | Role | Scope |
|---|---|---|
| **Codex + Astra** | Lead Research & Strategic Intelligence Agent | Independent deep research, critical evidence verification, technical/market/competitor/customer/regulatory assessment, financial methodology, strategic decisions, final substantive audit (Phases A1–A7). |
| **Antigravity + Hydrogen** | Execution & Research Support Agent | Repository discovery, document authority classification, evidence indexing, Astra reading package optimization, research acquisition support, financial workbook build, charts/diagrams, DPR compilation, mechanical QA (Phases H1–H5). |
| **Founder** | Final Decision Authority | Company fact confirmation, commercial product-scope approval, financial inputs, strategy sign-off, primary research authorization, assumption approval, external release approval. |

## 3. Workspace Structure

- `00_Project_Control/` — Programme specifications, state tracking, task/decision/gate registers, standards, changelogs, and agent handovers.
- `01_Internal_Evidence/` — H1 repository inventory, document inventory, document authority registers, product briefs, architecture/implementation evidence, and the compact `Astra_Reading_Package/`.
- `02_Internal_Assessment/` — Reserved for Astra Phase A1 internal validation outputs.
- `03_Research_Methodology/` — Reserved for Astra Phase A1 research methodology.
- `04_External_Research/` — 17 domain folders (`01_Industry/` through `17_Social_Impact/`) for Astra-led external research (Phases A2–A5 / H2).
- `05_Primary_Sources/` — Primary source artifacts and founder/external datasets.
- `06_Evidence_Registers/` — Traceable internal evidence, preliminary company statements, contradictions, and information gaps (`Internal_*` in H1; external registers added in later phases).
- `07_Founder_Inputs/` — Founder responses, confirmations, and commercial scope decisions.
- `08_Business_Feasibility/` — Reserved for Astra Phase A6 feasibility outputs.
- `09_Financial_Specification/` — Reserved for Astra Phase A6 financial methodology.
- `10_Approved_Content/` — Founder/Astra-approved narrative content.
- `11_Financial_Workbook/` — Reserved for Hydrogen Phase H3 XLSX financial model.
- `12_Charts_and_Diagrams/` — Reserved for Hydrogen Phase H4 visual assets.
- `13_DPR_Drafts/` — Reserved for Hydrogen Phase H4 compiled drafts.
- `14_Design_and_Templates/` — Reserved for document styling and templates.
- `15_Final_Deliverables/` — Reserved for final PDF/DOCX/XLSX/deck deliverables.
- `16_Quality_Assurance/` — Mechanical QA validation reports (`H1_Validation_Report.md`, etc.).

## 4. Evidence Management & Policy

1. **Rejected Gemini Research Excluded:** Prior Gemini-generated DPR research was rejected by the founder and deleted. Do not recover, cite, or reuse any prior Gemini DPR conclusions or projections.
2. **Restricted Roadmap Excluded:** Both `docs/12_DEVELOPMENT_ROADMAP.md` (explicit personal-use restriction banner) and `refference_docs/12_DEVELOPMENT_ROADMAP.md` are excluded from substantive DPR inputs; only metadata and restriction status are recorded.
3. **Original Docs Preserved:** Existing technical documentation in `docs/`, `refference_docs/`, `backend_docs/`, and `Path_Up/` remains untouched in place; `docs/DPR/` links to them via repository-relative paths.
4. **Confidentiality:** Zero API keys, passwords, tokens, DB credentials, signing secrets, or student/personal PII appear anywhere in `docs/DPR/`.
5. **Environment & Claim Discipline:** Local disposable/pilot acceptance (`127.0.0.1:13306`, `:3100`, `:3200`) is strictly separated from public production operation; historical database counts (`838` draft/completed legacy rows, `4` published colleges) are never conflated with Database V2 verified coverage (`0` real educational rows in `pathup_db_v2` as of 4 Dec 2026).

## 5. Approval Checkpoints & Resumption Procedure

Phase progression requires explicit gate review recorded in `PHASE_GATE_REGISTER.csv`. To resume from any pause:
1. Read `00_Project_Control/PROJECT_STATE.md`.
2. Read the latest handover (`00_Project_Control/HYDROGEN_HANDOVER.md` or `ASTRA_HANDOVER.md`).
3. Check `00_Project_Control/PHASE_GATE_REGISTER.csv` and `PROGRESS_TRACKER.csv` to verify the next authorized phase.
