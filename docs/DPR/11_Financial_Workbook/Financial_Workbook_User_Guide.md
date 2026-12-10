# PathUp Five-Year Financial Workbook — User Guide

**Workbook:** `docs/DPR/11_Financial_Workbook/PathUp_Five_Year_Financial_Model.xlsx`  
**Version:** `v1.0` (`2026-12-10`) · **Scope:** Phase H3 Implementation of Approved A6 Specification

---

## 1. Purpose and Scope

This workbook implements Astra's approved A6 five-year (60-month) financial model specification for PathUp across April 2027 – March 2032 (Indian FY 2027-28 to FY 2031-32).

> **CRITICAL DISCLAIMER:** All scenarios (`Downside`, `Base`, `Upside`, `Bootstrap`, and `Custom`) are **hypothetical planning projections**. They are **not** audited accounts, confirmed traction, guaranteed forecasts, or evidence of customer willingness to pay. Legal, tax (GST/income tax), and entity-specific accounting treatments require professional CA/legal review against actual founder circumstances.

## 2. How to Use the Workbook

1. **Inspecting the Executive Summary:** Start on `Dashboard` to view 5-year KPIs, dynamic feasibility warnings, and linked charts for the active scenario.
2. **Switching Scenarios:** On `Settings_and_Controls!C5` (dropdown), select `Downside`, `Base`, `Upside`, `Bootstrap`, or `Custom`. All statement sheets (`Monthly_PL`, `Monthly_CF`, `Monthly_BS`, `Annual_Statements`, `Unit_Economics_BE`, `Dashboard`) update dynamically.
3. **Testing Custom Assumptions:**
   - Select `Custom` in `Settings_and_Controls!C5`.
   - Edit only the **blue-shaded `Custom` column (Column H)** on `Assumptions`.
   - The four A6 reference columns (`Downside`, `Base`, `Upside`, `Bootstrap` in Columns D–G) are lightly protected against accidental edits.
4. **Exploring Sensitivity:** On `Sensitivity`, edit the blue stressed values in Column C (rows 6–17) or inspect the 3×3 Price × Renewal grid (rows 20–23).
5. **Checking Validation:** Open `Validation_Checks` to confirm `C4 = PASS` (reconciling all 4 reference scenarios, 20 annual rollups, and 7 accounting/integrity rules).

## 3. Color & Formatting Legend

| Cell Style | Meaning |
|---|---|
| **Soft Blue Fill (Blue Bold Text)** | Editable `Custom` input or `Selected_Scenario` control |
| **Soft Slate Fill** | Protected A6 reference scenario input (locked) |
| **Soft Amber Fill (Amber Bold Text)** | Unknown actual founder input (`DEC-0022`) — pending confirmation |
| **White / Alternating Light Fill** | Formula-driven calculation |
| **Soft Rose Fill (Red Bold Text)** | Operating loss, cash shortfall, reserve breach, capacity deficit, or `FAIL` check |
| **Soft Green Fill (Green Bold Text)** | `PASS` validation status |

## 4. Key Modelling Conventions

- **28-Day Package vs Calendar Month:** Contracts run for 28 days. Revenue is recognized daily (`net_price / 28`) across exact calendar-month overlaps.
- **Unfunded Pro Forma Cash:** Negative closing cash in unfunded scenarios measures the cumulative unmet funding need; it does **not** assume automatic overdrafts or financing.
- **Economic vs Accounting Profit:** Unpaid founder effort (`A6-022`) is excluded from cash P&L and deducted in the Economic Profit bridge.
- **Tax & GST Switches:** `output_gst` (`A6-041`) and `income_tax` (`A6-042`) default to `0` in the A6 reference benchmark.
