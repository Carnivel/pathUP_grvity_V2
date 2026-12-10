# Astra H2 Evidence Package — Read First

**Date:** `2026-12-05` (IST) | **Phase Completed:** `H2` (Acquisition & Extraction) | **Next Gate:** `A2` (Pending Founder Authorization)
**Repository / Workspace Baseline:** Zero edits outside `docs/DPR/`. All `83` primary files hashed (`05_Primary_Sources/`); `15` verified CSVs (`04_External_Research/`); zero candidate PII saved.

## 1. Request Status Summary (`H2_Evidence_Acquisition_Manifest.csv`)

| Request | Workstream | Primary Files | Extracted CSVs | Status | Reading File |
|---|---|---:|---:|---|---|
| `H2-01` | `A2 / Q-A2-01,02` (AISHE) | 7 | `EXT-DAT-0001..0003` | `Acquired - verified` | [01_Sector_and_Feeder](01_H2_01_02_Sector_and_Feeder_Data.md) |
| `H2-02` | `A2 / Q-A2-01` (UDISE+) | 8 | `EXT-DAT-0004..0005` | `Acquired - verified` | [01_Sector_and_Feeder](01_H2_01_02_Sector_and_Feeder_Data.md) |
| `H2-03` | `A2 / Q-A2-01,02` (KEAM/KEA/TNEA) | 33 | `EXT-DAT-0006..0009` | `Acquired - verified` | [02_Admissions_and_Institutions](02_H2_03_04_Regional_Admissions_and_Institutions.md) |
| `H2-04` | `A2 / Q-A2-02` (UGC/DTE/DCE/NIRF) | 17 | `EXT-DAT-0010..0013` | `Acquired - verified` | [02_Admissions_and_Institutions](02_H2_03_04_Regional_Admissions_and_Institutions.md) |
| `H2-05` | `A3 / Q-A3-01` (Competitors) | 12 | `EXT-DAT-0014` | `Acquired - verified` | [03_Competitors_and_Procurement](03_H2_05_06_Competitors_and_Procurement.md) |
| `H2-06` | `A3 / Q-A3-02` (Procurement) | 6 | `EXT-DAT-0015` | `Acquired - verified` | [03_Competitors_and_Procurement](03_H2_05_06_Competitors_and_Procurement.md) |
| `H2-07..10` | `A4 / A5` Staged | 0 | 0 | `Deferred - awaiting A4/A5 gate` | [05_Staged_Status](05_A4_A5_Staged_Evidence_Status.md) |

## 2. Reading Rules for Astra

1. Use CSVs under `04_External_Research/` for programmatic analysis; cite `EXT-SRC-*` (`External_Source_Register.csv`) and `EXT-DAT-*` (`External_Data_Extraction_Register.csv`).
2. Never aggregate `AISHE` multi-year **stock** with annual **intake/outturn**, and never sum overlapping `AISHE` / `UGC` / `DTE` / `DCE` / `NIRF` institutional directories without deduplication (`04_Evidence_Gaps_and_Discrepancies.md`).
3. Do not treat public institutional tender ceilings or un-audited competitor marketing counts as realized market pricing or share.
