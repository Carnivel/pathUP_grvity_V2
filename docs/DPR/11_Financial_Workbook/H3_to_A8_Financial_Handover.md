# H3-to-A8 Financial Handover Package

**Date:** `2026-12-10` (IST) · **From:** Hydrogen (Phase H3) · **To:** Astra (Phase A8 — Master DPR Authoring)  
**Workbook:** `docs/DPR/11_Financial_Workbook/PathUp_Five_Year_Financial_Model.xlsx` (`v1.0`)

---

## 1. Validated Financial Figures (Use These Reconciled H3 Outputs)

All four A6 reference scenarios are reproduced in Excel (`max_diff = ₹0.0050` across 240 scenario-months, 20 scenario-years, 21 sensitivity variants, and 300 financing overlay rows; `0` Excel formula errors).

| Metric (INR) | Downside | Base | Upside | Bootstrap |
|---|---:|---:|---:|---:|
| **5-Yr Earned Revenue** | 21,735.00 | 569,088.00 | 7,802,338.42 | 82,472.73 |
| **5-Yr Operating Expense** | 4,000,161.38 | 3,904,117.08 | 8,657,635.57 | 1,226,551.75 |
| **Avg Monthly Opex** | 66,669.36 | 65,068.62 | 144,293.93 | 20,442.53 |
| **5-Yr Operating Profit/(Loss)** | -3,978,426.38 | -3,335,029.08 | -855,297.15 | -1,144,079.02 |
| **5-Yr Economic Profit/(Loss)** | -5,778,426.38 | -5,495,029.08 | -3,735,297.15 | -2,944,079.02 |
| **Month-1 Capital (Incl. Reserve)** | 210,707.51 | 206,736.95 | 402,027.16 | 89,606.95 |
| **Peak Funding Gap (Month 60)** | 4,078,426.38 | 3,435,029.08 | 1,056,707.45 | 1,194,079.02 |
| **Contribution Margin / Start** | 1,031.35 | 2,986.93 | 4,933.82 | 1,827.67 |
| **Break-Even Accounts / Slots** | 60 / 5 | 20 / 12 | 24 / 28 | 11 / 4 |
| **First Profitable Month** | None | None | Month 8 (Y2–Y4 profit, Y5 loss) | None |
| **First Positive OCF / Recovery** | None / None | None / None | Month 6 / Month 31 | None / None |

- **Base Required Price at Capacity (12 slots):** `₹6,632` net / 28 days (`₹7,272` list grossed up for 5% discount and 4% credit) — exceeds both `₹3,000` and `₹6,000` trial prices.

## 2. Datasets & Mapping for A8 Reports (`DEL-01` to `DEL-23`)

- **Scenario Totals:** `docs/DPR/11_Financial_Workbook/Financial_Model_Scenario_Outputs.csv`
- **20 Annual Rollups (FY 2027-28 to FY 2031-32):** `docs/DPR/11_Financial_Workbook/Financial_Model_Annual_Outputs.csv`
- **240 Monthly Rows:** `docs/DPR/11_Financial_Workbook/Financial_Model_Monthly_Outputs.csv`
- **Report Figure Mapping:** `docs/DPR/11_Financial_Workbook/Financial_Figure_and_Report_Mapping.csv`
- **Chart Data Index (`V3`–`V16`):** `docs/DPR/11_Financial_Workbook/Financial_Chart_Data_Index.csv`

## 3. Preserved Limitations & Risks for A8 Disclosure

1. All 4 scenarios are **hypothetical** with **synthetic zero opening balances** (`Founder_Inputs` = `UNKNOWN` per `DEC-0022`).
2. All 4 scenarios produce **cumulative 5-year operating losses** and **unfunded cash deficits**.
3. **Base case** has a **structural capacity shortfall** (20 break-even institutions > 12 delivery slots).
4. **Customer willingness-to-pay**, **human verification labour costs**, and **production capacity** remain unvalidated.
5. **Output GST & Income Tax** are `0` in the benchmark; legal/CA review is mandatory before any commercial commitment.
6. **No grant, loan, or equity** is assumed secured (`Capex_WC_Tax_Funding` overlays are conditional fixtures only).
