# H3 workbook interface

|Sheet group|Grain, keys and downstream use|
|---|---|
|Readme, Control, Actuals, Assumptions|Scenario, driver ID, effective date, unit, source, audit status; one selected value per ID and scenario. Actual opening records require a balanced trial balance and signed date.|
|Calendar, FX, Reach, Cohorts|Date × scenario × independent mandate/cohort × cycle. Join by actual month and service-day overlap. Build 60 active months plus collection/delivery tail for reconciliation only.|
|Contracts, AR, Deferred, GST|Invoice/credit/payment/service dates; compute receivables, taxes, deferred balances and explicit cash settlement.|
|Catalogue, Staffing, Opex|Campus tier, accepted outputs, productive hours, gross pay, cash versus imputed effort, cost centre and cost ID. Reject duplicate labour allocations.|
|Assets, WC, Funding, Tax|Asset register, deposits/prepaids, maturity buckets, tranches, debt amortization and entity tax switches.|
|PL, BS, CF|Monthly flow and closing stocks by scenario; direct and indirect cash reconciliation and FY bridges.|
|Unit economics, Break-even, Sensitivity|Cohort net contribution, fully loaded CAC, cash trough, runway and capacity-constrained required customers.|
|Dashboard data, Tests|Long-form period/scenario/metric/unit/value/source exported for approved visualizations. Compare unrounded values and show tolerance. Flag missing required actuals.|

Separate editable inputs, calculated cells and unresolved actuals. Make dates, switches, sources, errors and failed gates visible. Protect formulas without obscuring them. Reject negative time, rates outside [0,1], invalid due dates, unbalanced openings and slot increases without approved personnel hours. Finance-only scenarios inherit all operating parameters unless their changed assumptions are displayed.
