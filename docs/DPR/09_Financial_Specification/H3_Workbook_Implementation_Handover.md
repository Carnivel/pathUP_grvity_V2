# H3 intake · pending separate founder authorization

1. Import Financial_Assumptions_Register.csv and Financial_Scenario_Definitions.csv with source units. Keep actual founder fields blank. Read the master specification, schedule files and formula register.
2. Reproduce the reference with `py -B docs/DPR/09_Financial_Specification/a6_reference.py` from repository root. Compare all 240 monthly records, 20 annual records, four scenario rollups and sensitivity grid using unrounded arithmetic and ₹0.02 display tolerance.
3. Build workbook from operating schedules through the three statements, then extend conditional GST, tax, receivable timing, hiring and financing. Pass Financial_Model_Reference_Test_Cases.csv, including nonzero financing/tax fixtures independently of the operating benchmark.
4. Run switch-back, capacity, FY and integrity tests. Reconcile all chart series by period/metric/scenario. Capture version, date, exceptions and unresolved inputs. Obtain founder and CA decisions before enabling actual-entity outputs.

Separate founder authorization is required to start H3. A8 authors the full narratives after workbook reconciliation; H4 handles design and production, H5 mechanical QA and A7 independent substantive audit.
