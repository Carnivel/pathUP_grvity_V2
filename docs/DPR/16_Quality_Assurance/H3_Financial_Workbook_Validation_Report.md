# H3 Financial Workbook Validation Report

**Phase:** H3 — Five-Year Financial Workbook Implementation  
**Date:** `2026-12-10` (IST) · **Validator:** Hydrogen (Antigravity) + Microsoft Excel COM (`Office16`)  
**Target:** `docs/DPR/11_Financial_Workbook/PathUp_Five_Year_Financial_Model.xlsx`

---

## 1. Validation Summary

- **Overall Status:** **PASS** (`Validation_Checks!C4 = PASS`, `0` Excel formula errors across all 23 worksheets).
- **Calculation Engine Used:** Microsoft Excel (`C:\Program Files\Microsoft Office\root\Office16\EXCEL.EXE`) via COM (`CalculateFullRebuild()`), plus Python verification (`validate_workbook.py`).

## 2. Reference Reconciliation Results

| Check Scope | Records Checked | Max Abs Diff (INR) | Tolerance | Failures | Status |
|---|---:|---:|---:|---:|---|
| **240 Scenario-Months** (`A6_Monthly_Reference.csv`) | 2,640 cells (11 metrics × 240) | 0.0050 | 0.025 | 0 | **PASS** |
| **20 Scenario-Years** (`A6_Annual_Reference.csv`) | 140 cells (7 metrics × 20) | 0.0050 | 0.050 | 0 | **PASS** |
| **4 Scenario Summaries** (`Financial_Model_Reference_Results.csv`) | 32 cells (8 metrics × 4) | 0.0050 | 0.025 | 0 | **PASS** |
| **21 Sensitivity Variants** (`A6_Sensitivity_Reference.csv`) | 21 cells (12 single + 9 grid) | 0.0048 | 0.025 | 0 | **PASS** |
| **300 Financing Overlays** (`A6_Financing_Alternatives.csv`) | 540 cells (5 options × 60 mos) | 0.0050 | 0.025 | 0 | **PASS** |

## 3. Accounting & Integrity Validation (`Validation_Checks` Rows 43–49)

| Check ID | Rule | Observed Result | Status |
|---|---|---|---|
| `ACC-01` | Max `|Assets - Liabilities - Equity|` across 60 months | `0.00` INR | **PASS** |
| `ACC-02` | Max `|Direct OCF - Indirect OCF|` across 60 months | `0.00` INR | **PASS** |
| `ACC-03` | Months where `Active Accounts > Delivery Slots` | `0` months | **PASS** |
| `ACC-04` | Opening Balance Sheet Check (`Assets - L - E`) | `0.00` INR | **PASS** |
| `ACC-05` | Min Pool Remaining across 66 cycles | `>= 0.00` | **PASS** |
| `ACC-06` | Min Closing AR across 60 months | `>= 0.00` INR | **PASS** |
| `ACC-07` | Min Closing Deferred Revenue across 60 months | `>= 0.00` INR | **PASS** |

## 4. Dynamic Workbook & Scenario-Switching Tests (Excel COM)

Tested live in Microsoft Excel (`Settings_and_Controls!C5` + `Assumptions!H5`):
- `Upside` -> 5-Yr Rev `₹78,02,338`, Op Profit `₹(8,55,297)`, Peak Gap `₹10,56,707`, `Valid=PASS`
- `Downside` -> 5-Yr Rev `₹21,735`, Op Profit `₹(39,78,426)`, Peak Gap `₹40,78,426`, `Valid=PASS`
- `Bootstrap` -> 5-Yr Rev `₹82,473`, Op Profit `₹(11,44,079)`, Peak Gap `₹11,94,079`, `Valid=PASS`
- `Base` -> 5-Yr Rev `₹5,69,088`, Op Profit `₹(33,35,029)`, Peak Gap `₹34,35,029`, `Valid=PASS`
- `Custom (price = 6000)` -> 5-Yr Rev `₹7,58,784`, Op Profit `₹(31,55,366)`, Peak Gap `₹32,55,366` (matches `A6_Sensitivity_Reference.csv` `32,55,366.48`)
- Restored `Assumptions!H5 = 4500` and `Settings_and_Controls!C5 = Base`, recalculated, and saved.

## 5. Compatibility & Limitations

- Classic Excel formulas only (`INDEX/MATCH`, `SUMIFS`, `SUMPRODUCT`, `CEILING`, `EDATE`, `IFERROR`) — no `_xlfn.` dynamic-array or `XLOOKUP` dependencies, no macros, no external links.
- Known limitations preserved: pre-tax (`output_gst = 0`, `income_tax = 0`), synthetic zero opening balance, unvalidated WTP, unmeasured human verification labour, and non-assumed financing.
