# H2 Mechanical Quality Assurance, SHA-256 Audit & Repository Safety Report

**Validation Date:** `2026-12-05` (Asia/Kolkata)  
**Validator:** Antigravity + Hydrogen  
**H2 Readiness Classification:** **COMPLETE WITH DOCUMENTED LIMITATIONS** *(Prioritized `H2-01`..`H2-06` acquired & verified; Staged `H2-07`..`H2-10` preserved as `Deferred - awaiting A4/A5 gate`; Mechanical QA & Repository Safety: PASS)*

---

## 1. Validation Scope & Methods

Automated Python verification executed against all `docs/DPR/05_Primary_Sources/` binaries, `04_External_Research/` structured extracts & packets, `06_Evidence_Registers/` external registers, `03_Research_Methodology/H2_Evidence_Acquisition_Manifest.csv`, `04_External_Research/Astra_Evidence_Package/`, and Git repository state across parent (`c:\Users\anandhu\pathupu_test_antigravity`) and nested (`Path_Up/`) repositories:

1. Full SHA-256 re-hash and byte-size equality check for every file in `05_Primary_Sources/` against `External_Source_Register.csv`.
2. CSV RFC-4180 integrity, ID uniqueness, row count verification, and `EXT-SRC-*` cross-reference resolution across all `15` extracted datasets and `4` new external registers + updated manifest.
3. Arithmetic and PDF cross-footing checks on extracted tabular CSVs (`UDISE+`, `TNEA 2026`, `AISHE` programme/discipline outturn, `KEA`, `AISHE` multi-year tables).
4. Token-budget word-count check (`2,000–4,000` words target) and relative Markdown link resolution across `Astra_Evidence_Package/`.
5. Privacy & exclusion check verifying zero candidate personal allotment/rank lists or PII columns were retained.
6. Non-destructive Git baseline check ensuring zero edits outside `docs/DPR/` and intact parent/nested commit HEADs.

---

## 2. Checks Executed & Corrective Actions

| Check Category | Initial Observation | Corrective Action | Final Verified Result |
|---|---|---|---|
| Primary Source SHA-256 & Byte Integrity (`05_Primary_Sources/`) | `83` non-empty files across `6` request folders | Registered all `83` files (`EXT-SRC-0001`..`0083`) with exact verified URLs | **PASS (`83/83` SHA-256 & byte-size exact match)** |
| Extracted Statistical CSVs (`04_External_Research/`) | `15` CSVs (`EXT-DAT-0001`..`0015`); TNEA R3 Gen Acad PDF swapped `BCM/BC` & `SCA/SC` headers (`TNEA_2026_Gen_Acad_Vacancy_After_R3.pdf`) | Corrected Round 3 Gen Acad community column values in `TNEA_2026_Vacancy_Progression_By_Round.csv` and logged PDF quirk as `EXT-DISC-0007` | **PASS (`15/15` CSVs parsed, row counts verified)** |
| UDISE+ `16`-row Arithmetic Check | `Boys + Girls == Total == Govt + Aided + Pvt + Others` | Verified across `2022-23`..`2025-26` | **PASS (`16/16` rows exact)** |
| TNEA 2026 `10`-row Community Sum Check | Sum of 7 community columns == `Total_Vacant_Seats` | Verified R1..Supp Gen Acad & 7.5% Govt | **PASS (`10/10` rows exact)** |
| AISHE Programme/Discipline Sum Check (`EXT-DAT-0003`) | `829` rows (`164` rows contain AISHE `'Not reported'` suppressed cells) | Verified `Male + Female == Total` on all `665` numeric rows; left `'Not reported'` explicit | **PASS (`665/665` numeric rows exact; `164` suppressed cells preserved)** |
| External Evidence Registers & Manifest | `External_Source_Register` (`83`), `External_Data_Extraction_Register` (`15`), `External_Source_Discrepancy_Register` (`11`), `H2_Acquisition_Gap_Register` (`13`), Manifest (`10`) | Verified unique IDs, clean CSV quoting, and preserved all 14 original Manifest columns | **PASS (`0` broken refs or duplicate IDs)** |
| Per-Request Evidence Packets & `Astra_Evidence_Package/` | `6` Evidence Packets (`H2_01`..`H2_06`) + `6` AEP concise Markdown files | Verified `2,299` total words in `Astra_Evidence_Package/` (target `2,000–4,000`) and all relative links resolve | **PASS (`2,299` words; `6/6` packets & `6/6` AEP files verified)** |
| Privacy & Candidate PII Exclusion | Checked CSV headers and `83` primary filenames | Confirmed zero candidate allotment/rank lists downloaded (`KEAM`, `KEA`, `TNEA` aggregate/college summaries only) | **PASS (`0` PII columns or candidate lists)** |
| Repository Safety (`parent` & `Path_Up`) | Checked `git rev-parse HEAD` & `git status --short` | Parent HEAD `e63ee60ccffdc1b0de4b34cb2db8f4c633f775ec`, Path_Up HEAD `d7ea6e435efce0ae7107bd84da0e24a30734eddd` | **PASS (`50` non-DPR parent items & `41` `Path_Up` items untouched)** |

---

## 3. Documented Scope Boundaries & Acquisition Limitations

1. **Public Statistical Constraints:** AISHE omits first-year UG intake (`EXT-GAP-0001`); UDISE+ booklets aggregate Grades `11-12` and omit standalone Class 12 & board completions (`EXT-GAP-0003`); AISHE latest final report is `2023-24` (`EXT-GAP-0002`).
2. **State/Regulatory Portal Gaps:** `www.aicte-india.org` refused TCP (`WinError 10061`) and `facilities.aicte-india.org` angular dashboard endpoint returned `404` (`EXT-GAP-0006`); TNEA `2025` historic static PDFs returned `403` and KEA June `2026` seat matrix used non-Unicode legacy Kannada font encoding (`EXT-GAP-0004`); centralized general Arts/Science UG counselling vacancy PDFs are absent (`EXT-GAP-0005`); DCE Karnataka excludes unaided degree colleges (`EXT-GAP-0007`).
3. **Market & Pricing Opacity:** Private aggregator rate cards and audited private financials are undisclosed publicly (`EXT-GAP-0008`), and NISM/MDI public EOIs omit winning L1/QCBS unit prices (`EXT-GAP-0009`).
4. **Deferred P2 Manifest Items:** Requests `H2-07` through `H2-10` remain preserved as `Deferred - awaiting A4/A5 gate` (`EXT-GAP-0010`..`EXT-GAP-0013`) per A1 methodology dependencies.
