# PathUp Five-Year Financial Model — Assumption Dictionary

**Source Specification:** `docs/DPR/09_Financial_Specification/Financial_Assumptions_Register.csv` (`A6-001` through `A6-046`)  
**Workbook Location:** `Assumptions` worksheet (Rows 5–50)

---

## 1. Assumption Governance Rules

1. **Protected Reference Scenarios:** Columns D–G (`Downside`, `Base`, `Upside`, `Bootstrap`) reproduce Astra's approved A6 values verbatim without rounding or modification.
2. **Editable Custom Column:** Column H (`Custom`) initializes to `Base` values and is unlocked for founder exploration.
3. **Evidence Classification:** All operating assumptions in A6 are classified as `Unvalidated planning assumption` except `host` (`A6-015`, Derived calculation from A4) and `fx` (`A6-016`, External benchmark `93.0431 INR/USD`).
4. **Unknown Actuals:** Actual founder cash, capital, liabilities, legal entity, and working hours remain `UNKNOWN` on `Founder_Inputs` (`DEC-0022`).

## 2. Driver Summary by Functional Group

| Driver Range | Functional Group | Key Notes |
|---|---|---|
| `A6-001` to `A6-013` | Commercial, Funnel, Pricing & Collections | 28-day package (`₹3,000`–`₹6,000`), finite prospect pool (`300`–`1,800`), capacity ceiling (`4`–`28` slots), 28-day/56-day/14-day collection lag, discount, immediate credit, bad debt write-off. |
| `A6-014` to `A6-022` | Operating Costs & Founder Effort | Variable contractor delivery (`₹750`–`₹1,200`/pkg), USD hosting × FX (`93.0431`), common salaried payroll (`₹0`–`₹65,000`/mo) + 15% burden, external verification (`₹3,000`–`₹6,000`/mo), marketing, admin, unpaid founder effort (`₹30,000`–`₹48,000`/mo, non-cash economic bridge). |
| `A6-023` to `A6-031` | Capex, Liquidity, Timing & Buffer | Month-1 equipment capex (`₹20,000`–`₹80,000`, 36-mo straight-line), illustrative cash reserve floor (`₹50,000`–`₹200,000`), synthetic `0` opening balance, 2.36% gateway fee, 25% seasonal amplitude, 3-cycle pilot delay, `2027-04-01` start, 10% fixed-cost contingency buffer. |
| `A6-032` to `A6-040` | Conditional Financing & Hiring Overlays | Hypothetical Base overlays only: `₹500,000` grant (M12), `₹500,000` equity (M1), `₹300,000` debt (M4, 12% p.a., 24-mo principal from M5), `+₹16,000`/mo extra hire. |
| `A6-041` to `A6-046` | Entity Tax, Draw & AI Switches | `output_gst = 0`, `income_tax = 0`, `founder_draw = 0`, `other_opening = 0`, `paid_ai = 0`, `receivable_tax_fixture = 0.18` (test fixture only). |

*Full 14-column metadata (ID, driver, unit, all 4 scenario values, basis, classification, as-of date, limitation, owner, and validation requirement) is embedded directly on the `Assumptions` worksheet.*
