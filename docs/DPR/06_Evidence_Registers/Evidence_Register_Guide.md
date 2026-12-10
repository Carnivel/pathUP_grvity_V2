# Evidence Register Guide

**Purpose:** Governs identifier conventions, evidence classification, cross-referencing, and lifecycle rules for all registers in `docs/DPR/06_Evidence_Registers/`.

---

## 1. Identifier Conventions

| Prefix | Register | Format Example | Scope |
|---|---|---|---|
| `DOC-` | `Internal_Document_Inventory.csv` | `DOC-0037` | Repository documentation & visual assets |
| `INT-EVD-` | `Internal_Evidence_Register.csv` | `INT-EVD-0001` | Traceable internal repository/doc/code evidence records |
| `STMT-` | `Preliminary_Company_Statement_Register.csv` | `STMT-0001` | Extracted preliminary company/system statements (awaiting Astra A1 validation) |
| `CONF-` | `Internal_Contradiction_Register.csv` | `CONF-0001` | Cross-document, intra-document, or code-vs-doc conflicts |
| `GAP-` | `Internal_Information_Gap_Register.csv` | `GAP-0001` | Missing technical, operational, legal, or founder information |
| `FEAT-` | `Preliminary_Product_Capability_Matrix.csv` | `FEAT-DBV2-0001` | Subsystem capabilities (`FE`, `BE`, `DBV2`, `CMS`, `PUI`, `INS`, `CAMP`, `INF`) |
| `CODE-` | `High_Value_Code_References.csv` | `CODE-0031` | Prioritized source file & symbol pointers |
| `EXT-EVD-` | Future External Register (Astra A2–A5) | `EXT-EVD-0001` | *Reserved for future phases; zero fabricated external records in H1* |

## 2. Evidence & Environment Discipline

- Every `INT-EVD-*` record links to an identifiable `Source_Document_ID` (`DOC-*`) and/or verified `Repository_Relative_Path` with line numbers and symbols where applicable.
- `Applicable_Environment` must distinguish:
  1. `Legacy Local DB (pathup_db :3306)`
  2. `Disposable V2 Test/Rehearsal (13306 / :3200)`
  3. `Local V2 Private Serving Pilot (pathup_db_v2 :13306 / :3100)`
  4. `Codebase / Static Source`
  5. `Public Production (https://pathup.in — Unverified)`
- Never merge legacy `pathup_db` counts, synthetic Phase 2B/3A benchmark fixtures, or static frontend JS arrays with verified V2 production coverage.
- Never enter substantive content from excluded sources (`12_DEVELOPMENT_ROADMAP.md`, rejected Gemini DPR files, or secret values).

## 3. Maintenance Rules

- **H1 (Hydrogen):** Populates initial internal registers; marks `Verification_Status` as `Extracted (Pending Astra A1)`.
- **A1–A6 (Astra):** Validates statements, resolves contradictions, appends `EXT-EVD-*` records, and updates status fields.
- **H5 (Hydrogen):** Verifies all cross-referenced IDs and file paths resolve prior to final DPR release.
