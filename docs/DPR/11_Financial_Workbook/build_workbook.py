"""
Build PathUp_Five_Year_Financial_Model.xlsx (Phase H3)
Reproduces Astra's approved A6 5-year financial model specification in a
fully formula-driven, editable, auditable Excel workbook.
"""

import csv
from datetime import date
from pathlib import Path

import openpyxl
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.drawing.image import Image as XLImage
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parents[1]  # docs/DPR
SPEC_DIR = ROOT / "09_Financial_Specification"
OUT_DIR = ROOT / "11_Financial_Workbook"
FOUNDER_DIR = ROOT / "07_Founder_Inputs"
CONTENT_DIR = ROOT / "10_Approved_Content"
LOGO_PATH = ROOT.parent.parent / "next_frontend" / "public" / "new_logo.png"

OUT_XLSX = OUT_DIR / "PathUp_Five_Year_Financial_Model.xlsx"

# ---------------------------------------------------------------------------
# PathUp Design System (Restrained Green Accent Palette)
# ---------------------------------------------------------------------------
C_DARK_GREEN = "14532D"
C_PRIMARY_GREEN = "15803D"
C_MID_GREEN = "22C55E"
C_LIGHT_GREEN = "DCFCE7"
C_PALE_GREEN = "F0FDF4"
C_SLATE_DARK = "0F172A"
C_SLATE_TEXT = "1E293B"
C_SLATE_MUTED = "475569"
C_SLATE_BORDER = "CBD5E1"
C_BG_LIGHT = "F8FAFC"
C_WHITE = "FFFFFF"

# Semantic cell fills (Input / Output / Warning / Unknown)
C_INPUT_EDIT = "DBEAFE"      # Soft blue: Editable Custom / Control input
C_INPUT_REF = "F1F5F9"       # Soft slate: Protected A6 reference value
C_UNKNOWN = "FEF3C7"         # Soft amber: Unknown actual founder input
C_WARN_FILL = "FEE2E2"       # Soft rose: Loss / shortfall / warning / fail
C_WARN_TEXT = "991B1B"       # Dark red text
C_PASS_FILL = "DCFCE7"       # Soft green: Pass / positive
C_PASS_TEXT = "166534"       # Dark green text
C_TOTAL_FILL = "E2E8F0"      # Subtotal / total row fill

FONT_NAME = "Calibri"

F_TITLE = Font(name=FONT_NAME, size=16, bold=True, color=C_WHITE)
F_SUBTITLE = Font(name=FONT_NAME, size=10, italic=True, color=C_LIGHT_GREEN)
F_H1 = Font(name=FONT_NAME, size=13, bold=True, color=C_DARK_GREEN)
F_H2 = Font(name=FONT_NAME, size=11, bold=True, color=C_DARK_GREEN)
F_TH = Font(name=FONT_NAME, size=10, bold=True, color=C_WHITE)
F_BODY = Font(name=FONT_NAME, size=10, bold=False, color=C_SLATE_TEXT)
F_BOLD = Font(name=FONT_NAME, size=10, bold=True, color=C_SLATE_TEXT)
F_MUTED = Font(name=FONT_NAME, size=9, italic=True, color=C_SLATE_MUTED)
F_INPUT = Font(name=FONT_NAME, size=10, bold=True, color="1E40AF")
F_UNKNOWN = Font(name=FONT_NAME, size=10, bold=True, color="92400E")
F_WARN = Font(name=FONT_NAME, size=10, bold=True, color=C_WARN_TEXT)
F_PASS = Font(name=FONT_NAME, size=10, bold=True, color=C_PASS_TEXT)
F_LINK = Font(name=FONT_NAME, size=10, bold=False, color=C_PRIMARY_GREEN, underline="single")

FILL_DARK_GREEN = PatternFill("solid", fgColor=C_DARK_GREEN)
FILL_PRIMARY_GREEN = PatternFill("solid", fgColor=C_PRIMARY_GREEN)
FILL_LIGHT_GREEN = PatternFill("solid", fgColor=C_LIGHT_GREEN)
FILL_PALE_GREEN = PatternFill("solid", fgColor=C_PALE_GREEN)
FILL_BG_LIGHT = PatternFill("solid", fgColor=C_BG_LIGHT)
FILL_WHITE = PatternFill("solid", fgColor=C_WHITE)
FILL_INPUT_EDIT = PatternFill("solid", fgColor=C_INPUT_EDIT)
FILL_INPUT_REF = PatternFill("solid", fgColor=C_INPUT_REF)
FILL_UNKNOWN = PatternFill("solid", fgColor=C_UNKNOWN)
FILL_WARN = PatternFill("solid", fgColor=C_WARN_FILL)
FILL_PASS = PatternFill("solid", fgColor=C_PASS_FILL)
FILL_TOTAL = PatternFill("solid", fgColor=C_TOTAL_FILL)

THIN_SIDE = Side(style="thin", color=C_SLATE_BORDER)
MED_GREEN = Side(style="medium", color=C_DARK_GREEN)
DOUBLE_BOTTOM = Side(style="double", color=C_SLATE_DARK)
TOP_THIN_BOTTOM_DOUBLE = Border(top=THIN_SIDE, bottom=DOUBLE_BOTTOM)
BOX_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
HEADER_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=MED_GREEN, bottom=MED_GREEN)

AL_LEFT = Alignment(horizontal="left", vertical="center", wrap_text=True)
AL_RIGHT = Alignment(horizontal="right", vertical="center")
AL_CENTER = Alignment(horizontal="center", vertical="center", wrap_text=True)

FMT_INR = '#,##0;(#,##0);"-"'
FMT_INR_DEC = '#,##0.00;(#,##0.00);"-"'
FMT_LAKH = '#,##0.00" L";(#,##0.00" L");"-"'
FMT_PCT = "0.0%"
FMT_INT = "#,##0"
FMT_DEC2 = "0.00"
FMT_DATE = "yyyy-mm-dd"

UNLOCKED = Protection(locked=False)
LOCKED = Protection(locked=True)

SCENARIOS = ["Downside", "Base", "Upside", "Bootstrap"]
ALL_SCENARIOS = ["Downside", "Base", "Upside", "Bootstrap", "Custom"]


def read_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def style_banner(ws, title, subtitle, max_col=10):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=max_col)
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=max_col)
    for col in range(1, max_col + 1):
        c1 = ws.cell(1, col)
        c2 = ws.cell(2, col)
        c1.fill = FILL_DARK_GREEN
        c2.fill = FILL_DARK_GREEN
    ws.cell(1, 1, title).font = F_TITLE
    ws.cell(1, 1).alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.cell(2, 1, subtitle).font = F_SUBTITLE
    ws.cell(2, 1).alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[1].height = 28
    ws.row_dimensions[2].height = 18
    ws.views.sheetView[0].showGridLines = True


def style_table_header(ws, row, col_start, col_end):
    ws.row_dimensions[row].height = 24
    for c in range(col_start, col_end + 1):
        cell = ws.cell(row, c)
        cell.fill = FILL_PRIMARY_GREEN
        cell.font = F_TH
        cell.alignment = AL_CENTER
        cell.border = HEADER_BORDER


def set_col_widths(ws, widths):
    for col_idx, w in widths.items():
        letter = get_column_letter(col_idx) if isinstance(col_idx, int) else col_idx
        ws.column_dimensions[letter].width = w


def setup_print(ws, landscape=True):
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE if landscape else ws.ORIENTATION_PORTRAIT
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0


def add_loss_cf(ws, cell_range):
    ws.conditional_formatting.add(
        cell_range,
        CellIsRule(operator="lessThan", formula=["0"], stopIfTrue=False, fill=FILL_WARN, font=F_WARN),
    )


def add_fail_cf(ws, cell_range):
    ws.conditional_formatting.add(
        cell_range,
        CellIsRule(operator="equal", formula=['"FAIL"'], stopIfTrue=False, fill=FILL_WARN, font=F_WARN),
    )
    ws.conditional_formatting.add(
        cell_range,
        CellIsRule(operator="equal", formula=['"PASS"'], stopIfTrue=False, fill=FILL_PASS, font=F_PASS),
    )


def build_workbook():
    assumptions = read_csv(SPEC_DIR / "Financial_Assumptions_Register.csv")
    scenarios_def = read_csv(SPEC_DIR / "Financial_Scenario_Definitions.csv")
    formula_reg = read_csv(SPEC_DIR / "Financial_Model_Formula_Register.csv")
    test_cases = read_csv(SPEC_DIR / "Financial_Model_Reference_Test_Cases.csv")
    ref_results = read_csv(SPEC_DIR / "Financial_Model_Reference_Results.csv")
    ref_annual = read_csv(SPEC_DIR / "A6_Annual_Reference.csv")
    ref_monthly = read_csv(SPEC_DIR / "A6_Monthly_Reference.csv")
    ref_sens = read_csv(SPEC_DIR / "A6_Sensitivity_Reference.csv")
    ref_fin = read_csv(SPEC_DIR / "A6_Financing_Alternatives.csv")
    founder_inputs = read_csv(FOUNDER_DIR / "Founder_Financial_and_Strategic_Input_Register.csv")
    report_map = read_csv(CONTENT_DIR / "Final_Report_Evidence_and_Content_Mapping.csv")
    viz_spec = read_csv(CONTENT_DIR / "Financial_and_Strategic_Visualization_Specification.csv")

    wb = openpyxl.Workbook()
    # Remove default sheet later
    default_ws = wb.active

    sheet_names = [
        "Cover",
        "Instructions",
        "Dashboard",
        "Settings_and_Controls",
        "Founder_Inputs",
        "Assumptions",
        "Market_and_Funnel",
        "Revenue_AR_Deferred",
        "Staffing_and_Ops",
        "Opex_Schedule",
        "Capex_WC_Tax_Funding",
        "Monthly_PL",
        "Monthly_CF",
        "Monthly_BS",
        "Annual_Statements",
        "Unit_Economics_BE",
        "Sensitivity",
        "Scenario_Comparison",
        "All_Scenarios_Engine",
        "Chart_Data",
        "Evidence_and_Mapping",
        "Validation_Checks",
        "Change_History",
    ]
    sheets = {name: wb.create_sheet(title=name) for name in sheet_names}
    wb.remove(default_ws)

    # Map driver name -> row on Assumptions sheet (rows 5..50)
    driver_row = {r["driver"]: idx + 5 for idx, r in enumerate(assumptions)}

    # -----------------------------------------------------------------------
    # 1. COVER
    # -----------------------------------------------------------------------
    ws = sheets["Cover"]
    style_banner(
        ws,
        "PATHUP — FIVE-YEAR FINANCIAL MODEL (H3 WORKBOOK)",
        "Hypothetical Planning & Feasibility Model | Apr 2027 – Mar 2032 (60 Months) | Currency: INR",
        max_col=8,
    )
    if LOGO_PATH.exists():
        try:
            img = XLImage(str(LOGO_PATH))
            img.width = 110
            img.height = 42
            ws.add_image(img, "G4")
        except Exception:
            pass

    meta = [
        ("Model Version", "v1.0 (Phase H3 Implementation of Approved A6 Specification)"),
        ("Build Date", "2026-12-10"),
        ("Planning Horizon", "60 Calendar Months (Default Start: 2027-04-01; Indian FY 2027-28 to FY 2031-32)"),
        ("Primary Currency", "INR (Indian Rupee); INR Lakh helper columns (1 Lakh = 100,000 INR)"),
        ("Active Scenario", "=Settings_and_Controls!C5"),
        ("Validation Status", "=Validation_Checks!C4"),
        ("Research Basis", "Astra A6 Financial Specification (09_Financial_Specification/) & A1–A5 Evidence"),
        ("Important Notice", "HYPOTHETICAL SCENARIOS ONLY — NOT AUDITED ACCOUNTS, NOT GUARANTEED FORECASTS, NOT PROOF OF DEMAND"),
    ]
    for i, (k, v) in enumerate(meta, start=4):
        ws.cell(i, 1, k).font = F_BOLD
        ws.cell(i, 1).fill = FILL_BG_LIGHT
        ws.cell(i, 1).border = BOX_BORDER
        ws.merge_cells(start_row=i, start_column=2, end_row=i, end_column=6)
        c = ws.cell(i, 2, v)
        c.font = F_WARN if k == "Important Notice" else (F_PASS if k == "Validation Status" else F_BODY)
        c.fill = FILL_WARN if k == "Important Notice" else FILL_WHITE
        for col in range(2, 7):
            ws.cell(i, col).border = BOX_BORDER
        ws.row_dimensions[i].height = 20

    ws.cell(13, 1, "WORKBOOK NAVIGATION (TABLE OF CONTENTS)").font = F_H1
    toc_headers = ["#", "Worksheet", "Functional Area", "Primary Audience / Purpose"]
    for j, h in enumerate(toc_headers, start=1):
        ws.cell(14, j, h)
    style_table_header(ws, 14, 1, 4)

    toc_rows = [
        ("Cover", "Cover & Model Info", "Metadata, limitations notice, and cross-sheet navigation"),
        ("Instructions", "User Instructions", "Color legend, scenario guide, and compliance disclaimers"),
        ("Dashboard", "Executive Dashboard", "Dynamic KPIs, feasibility warnings, and linked charts"),
        ("Settings_and_Controls", "Model Settings & Scenarios", "Scenario selector, horizon, tax/GST switches, scenario definitions"),
        ("Founder_Inputs", "Founder Inputs & Opening BS", "Unresolved founder actuals (blank/unknown) & synthetic zero opening BS"),
        ("Assumptions", "Master Assumptions Register", "46 A6 drivers with protected reference cases & editable Custom column"),
        ("Market_and_Funnel", "Market, Funnel & Cohorts", "66-cycle 28-day funnel, finite pool, capacity cap & monthly rollup"),
        ("Revenue_AR_Deferred", "Revenue, Billing & AR", "28-day overlap revenue recognition, AR, deferred revenue & bad debt"),
        ("Staffing_and_Ops", "Staffing & Data Ops", "Salaried payroll, external QA, contractor delivery & unpaid founder time"),
        ("Opex_Schedule", "Operating Expenditure", "Hosting, marketing, admin, gateway fees, contingency & opex totals"),
        ("Capex_WC_Tax_Funding", "Capex, WC, Tax & Financing", "PPE/depreciation, tax/GST switches & 5 financing overlays"),
        ("Monthly_PL", "Monthly Profit & Loss", "60-month P&L from earned revenue to operating & economic profit"),
        ("Monthly_CF", "Monthly Cash Flow", "Direct & indirect OCF, Capex, burn, closing cash & reserve gap"),
        ("Monthly_BS", "Monthly Balance Sheet", "60-month assets, liabilities, equity & balance check (=0)"),
        ("Annual_Statements", "Annual Financial Statements", "Indian FY 2027-28 to FY 2031-32 P&L, CF & closing BS"),
        ("Unit_Economics_BE", "Unit Economics & Break-Even", "Contribution margin, break-even institutions, capacity & runway"),
        ("Sensitivity", "Sensitivity Analysis", "12 single-driver stresses & 3x3 Price x Renewal grid (live formulas)"),
        ("Scenario_Comparison", "Scenario Comparison", "All 4 reference scenarios + Custom + Financing alternatives"),
        ("All_Scenarios_Engine", "4-Scenario Parallel Engine", "Live 66-cycle & 60-month engine for Downside/Base/Upside/Bootstrap"),
        ("Chart_Data", "Financial Chart Data", "Chart-ready datasets supporting Dashboard & A8/H4 visuals"),
        ("Evidence_and_Mapping", "Evidence & Report Mapping", "Workbook cell references mapped to DEL-01..DEL-23"),
        ("Validation_Checks", "Validation Checks", "240-month & 20-year reconciliation, R01–R13 & accounting checks"),
        ("Change_History", "Change History", "Model version log and A6 baseline preservation record"),
    ]
    for idx, (s_name, area, desc) in enumerate(toc_rows, start=1):
        r = 14 + idx
        ws.cell(r, 1, idx).alignment = AL_CENTER
        link_cell = ws.cell(r, 2, s_name)
        link_cell.hyperlink = f"#{s_name}!A1"
        link_cell.font = F_LINK
        ws.cell(r, 3, area).font = F_BOLD
        ws.cell(r, 4, desc).font = F_BODY
        for c in range(1, 5):
            ws.cell(r, c).border = BOX_BORDER
            if idx % 2 == 0 and c != 2:
                ws.cell(r, c).fill = FILL_BG_LIGHT
    set_col_widths(ws, {1: 22, 2: 26, 3: 32, 4: 58, 5: 14, 6: 14, 7: 16, 8: 16})
    setup_print(ws, landscape=False)

    # -----------------------------------------------------------------------
    # 2. INSTRUCTIONS
    # -----------------------------------------------------------------------
    ws = sheets["Instructions"]
    style_banner(ws, "USER INSTRUCTIONS & MODELLING CONVENTIONS", "How to use, inspect, and safely test the PathUp Five-Year Financial Model", max_col=6)
    ws.cell(4, 1, "1. CELL COLOR & STYLE LEGEND").font = F_H1
    legend = [
        ("Editable Input (Custom / Control)", FILL_INPUT_EDIT, F_INPUT, "Unlocked cells where the founder can test Custom assumptions or switch scenarios."),
        ("Protected A6 Reference Input", FILL_INPUT_REF, F_BODY, "Locked A6 benchmark assumptions (Downside, Base, Upside, Bootstrap) preserved for audit."),
        ("Unknown Actual Founder Input", FILL_UNKNOWN, F_UNKNOWN, "Unresolved founder/entity actuals (DEC-0022). Never treat synthetic zero as actual."),
        ("Formula / Calculated Cell", FILL_WHITE, F_BODY, "Dynamic Excel formulas. Inspect freely; protected from accidental overwrite."),
        ("Warning / Loss / Breach / Fail", FILL_WARN, F_WARN, "Conditional highlight for operating losses, cash shortfalls, capacity deficits, or failed checks."),
        ("Pass / Positive Check", FILL_PASS, F_PASS, "Conditional highlight for passing reconciliation and accounting checks."),
    ]
    for i, (lbl, fl, fn, desc) in enumerate(legend, start=5):
        c1 = ws.cell(i, 1, lbl)
        c1.fill = fl
        c1.font = fn
        c1.border = BOX_BORDER
        ws.merge_cells(start_row=i, start_column=2, end_row=i, end_column=6)
        c2 = ws.cell(i, 2, desc)
        c2.font = F_BODY
        for c in range(2, 7):
            ws.cell(i, c).border = BOX_BORDER
        ws.row_dimensions[i].height = 20

    ws.cell(12, 1, "2. KEY MODELLING RULES & DISCLAIMERS").font = F_H1
    notes = [
        "1. Scenario Switching: Change cell C5 on 'Dashboard' or 'Settings_and_Controls' between Downside, Base, Upside, Bootstrap, and Custom.",
        "2. Custom Exploration: Edit only the blue 'Custom' column (Column H) on 'Assumptions'. Original A6 scenarios remain locked against accidental edits.",
        "3. 28-Day Package vs Calendar Month: Institutional packages run for exactly 28 days. Revenue is recognized daily (net_price / 28) across calendar month overlaps.",
        "4. Unfunded Pro Forma Cash: Negative closing cash in unfunded scenarios represents the cumulative unmet funding need—not an automatic bank overdraft.",
        "5. Economic vs Accounting Profit: Unpaid founder time (A6-022) is excluded from cash P&L and deducted in the Economic Profit bridge.",
        "6. Tax & Legal Disclaimer: Output GST and Income Tax switches default to 0 in the A6 benchmark. Legal, tax, and accounting treatments require CA/legal sign-off.",
        "7. Research Limitations: Customer willingness-to-pay, human data maintenance time, and actual founder opening balances remain unvalidated.",
    ]
    for idx, txt in enumerate(notes, start=13):
        ws.merge_cells(start_row=idx, start_column=1, end_row=idx, end_column=6)
        ws.cell(idx, 1, txt).font = F_BODY
        ws.row_dimensions[idx].height = 20
    set_col_widths(ws, {1: 34, 2: 20, 3: 20, 4: 20, 5: 20, 6: 20})

    # -----------------------------------------------------------------------
    # 3. SETTINGS_AND_CONTROLS
    # -----------------------------------------------------------------------
    ws = sheets["Settings_and_Controls"]
    style_banner(ws, "MODEL SETTINGS & SCENARIO CONTROLS", "Scenario selection, planning calendar, and entity-level switches", max_col=6)
    ws.cell(4, 1, "ACTIVE MODEL CONFIGURATION").font = F_H1
    ctrl_rows = [
        ("Selected Scenario", "Base", "Choose: Downside, Base, Upside, Bootstrap, or Custom (synced with Dashboard)"),
        ("Model Start Date", "=Assumptions!I34", "Default 2027-04-01 (aligns with Indian Financial Year Apr–Mar)"),
        ("Planning Horizon (Months)", 60, "Fixed 60-month (5-year) planning horizon"),
        ("Reporting Currency", "INR", "Primary ledger currency; INR Lakh = INR / 100,000"),
        ("Output GST Switch", "=Assumptions!I45", "0 = Off in A6 benchmark; requires CA confirmation before enabling"),
        ("Income Tax Switch", "=Assumptions!I46", "0 = Pre-tax A6 benchmark; requires CA confirmation before enabling"),
        ("Founder Cash Draw (INR/mo)", "=Assumptions!I47", "0 in A6 benchmark; separate from unpaid founder effort (A6-022)"),
        ("Paid AI/OCR Units/mo", "=Assumptions!I49", "0 in manual/deterministic pilot benchmark"),
    ]
    for i, (k, v, note) in enumerate(ctrl_rows, start=5):
        ws.cell(i, 1, k).font = F_BOLD
        ws.cell(i, 1).fill = FILL_BG_LIGHT
        ws.cell(i, 1).border = BOX_BORDER
        c = ws.cell(i, 3, v)
        c.border = BOX_BORDER
        if k == "Selected Scenario":
            c.fill = FILL_INPUT_EDIT
            c.font = F_INPUT
            c.protection = UNLOCKED
            c.alignment = AL_CENTER
        else:
            c.fill = FILL_WHITE
            c.font = F_BODY
            if k == "Model Start Date":
                c.number_format = FMT_DATE
        ws.merge_cells(start_row=i, start_column=4, end_row=i, end_column=6)
        ws.cell(i, 4, note).font = F_MUTED
        for col in range(4, 7):
            ws.cell(i, col).border = BOX_BORDER

    dv_scen = DataValidation(type="list", formula1='"Downside,Base,Upside,Bootstrap,Custom"', allow_blank=False)
    ws.add_data_validation(dv_scen)
    dv_scen.add("C5")

    ws.cell(14, 1, "SCENARIO DEFINITIONS (A6 APPROVED SPECIFICATION)").font = F_H1
    for j, h in enumerate(["Scenario", "Operating Design", "Opening & Financing", "Interpretation"], start=1):
        ws.cell(15, j, h)
    style_table_header(ws, 15, 1, 4)
    for idx, row in enumerate(scenarios_def, start=16):
        ws.cell(idx, 1, row["Scenario"]).font = F_BOLD
        ws.cell(idx, 2, row["Operating design"]).font = F_BODY
        ws.cell(idx, 3, row["Opening and financing"]).font = F_BODY
        ws.cell(idx, 4, row["Interpretation"]).font = F_BODY
        for c in range(1, 5):
            ws.cell(idx, c).border = BOX_BORDER
            ws.cell(idx, c).alignment = AL_LEFT
        ws.row_dimensions[idx].height = 28
    set_col_widths(ws, {1: 28, 2: 44, 3: 32, 4: 44, 5: 16, 6: 16})

    # -----------------------------------------------------------------------
    # 4. FOUNDER_INPUTS
    # -----------------------------------------------------------------------
    ws = sheets["Founder_Inputs"]
    style_banner(ws, "FOUNDER INPUTS & SYNTHETIC OPENING BALANCE SHEET", "DEC-0022 Unresolved Actuals | Hypothetical Zero Opening Vehicle Only", max_col=6)
    ws.merge_cells("A4:F4")
    w_cell = ws.cell(4, 1, "WARNING: Actual founder capital, cash, liabilities, and legal entity status are UNKNOWN. Hypothetical zero opening balances below do NOT represent PathUp's actual financial position.")
    w_cell.fill = FILL_WARN
    w_cell.font = F_WARN
    w_cell.alignment = AL_LEFT
    ws.row_dimensions[4].height = 24

    ws.cell(6, 1, "A. SYNTHETIC OPENING BALANCE SHEET (HYPOTHETICAL PLANNING VEHICLE)").font = F_H1
    for j, h in enumerate(["Line Item", "Synthetic Value (INR)", "Actual Founder Value", "Status", "Notes"], start=1):
        ws.cell(7, j, h)
    style_table_header(ws, 7, 1, 5)

    obs_rows = [
        ("Opening Cash & Bank", "=Assumptions!I29", "", "UNKNOWN", "Synthetic 0 in A6; actual reconciled bank balance pending"),
        ("Opening Accounts Receivable", 0, "", "UNKNOWN", "Pending dated customer/invoice ledger"),
        ("Opening Equipment / PPE", 0, "", "UNKNOWN", "Month-1 Capex enters in Month 1 cash flow"),
        ("Other Opening Assets", "=Assumptions!I48", "", "UNKNOWN", "Empty planning vehicle"),
        ("Total Opening Assets", "=SUM(B8:B11)", "=SUM(C8:C11)", "Formula", "Must equal Liabilities + Equity"),
        ("Opening Accounts Payable & Liabilities", 0, "", "UNKNOWN", "Pending creditor/reimbursement schedule"),
        ("Opening Contributed Capital / Equity", "=B12-B13", "", "UNKNOWN", "Synthetic zero opening equity"),
        ("Opening Balance Check (Assets - L - E)", "=B12-B13-B14", "", '=IF(ABS(B15)<0.01,"PASS","FAIL")', "Must be 0.00"),
    ]
    for idx, (lbl, syn, act, st, note) in enumerate(obs_rows, start=8):
        ws.cell(idx, 1, lbl).font = F_BOLD if "Total" in lbl or "Check" in lbl else F_BODY
        cb = ws.cell(idx, 2, syn)
        cb.number_format = FMT_INR_DEC
        cb.border = BOX_BORDER
        cc = ws.cell(idx, 3, act if act != "" else None)
        cc.number_format = FMT_INR_DEC
        cc.border = BOX_BORDER
        if st == "UNKNOWN":
            cc.fill = FILL_UNKNOWN
            cc.font = F_UNKNOWN
            cc.protection = UNLOCKED
        ws.cell(idx, 4, st).font = F_UNKNOWN if st == "UNKNOWN" else F_BOLD
        ws.cell(idx, 4).alignment = AL_CENTER
        ws.cell(idx, 5, note).font = F_MUTED
        for col in range(1, 6):
            ws.cell(idx, col).border = BOX_BORDER
            if "Total" in lbl or "Check" in lbl:
                ws.cell(idx, col).fill = FILL_TOTAL
    add_fail_cf(ws, "D15:D15")

    ws.cell(17, 1, "B. FOUNDER FINANCIAL & STRATEGIC INPUT REGISTER (DEC-0022)").font = F_H1
    for j, h in enumerate(["Input Category", "Status at Intake", "Evidence Requested Privately", "Decision Affected", "Founder Confirmed Value"], start=1):
        ws.cell(18, j, h)
    style_table_header(ws, 18, 1, 5)
    for idx, r in enumerate(founder_inputs, start=19):
        ws.cell(idx, 1, r["Input"]).font = F_BOLD
        ws.cell(idx, 2, r["Status at intake"]).font = F_WARN
        ws.cell(idx, 3, r["Evidence requested privately; store only redacted totals"]).font = F_BODY
        ws.cell(idx, 4, r["Decision affected"]).font = F_BODY
        c5 = ws.cell(idx, 5, "UNKNOWN — PENDING")
        c5.fill = FILL_UNKNOWN
        c5.font = F_UNKNOWN
        c5.protection = UNLOCKED
        for col in range(1, 6):
            ws.cell(idx, col).border = BOX_BORDER
            ws.cell(idx, col).alignment = AL_LEFT
        ws.row_dimensions[idx].height = 24
    set_col_widths(ws, {1: 34, 2: 28, 3: 38, 4: 26, 5: 32, 6: 16})

    # -----------------------------------------------------------------------
    # 5. ASSUMPTIONS
    # -----------------------------------------------------------------------
    ws = sheets["Assumptions"]
    style_banner(
        ws,
        "MASTER ASSUMPTIONS REGISTER (A6-001 TO A6-046)",
        "Protected A6 Reference Scenarios (Cols D–G) | Editable Custom Column (Col H) | Active Driver (Col I)",
        max_col=14,
    )
    headers = [
        "ID", "Driver", "Unit", "Downside", "Base", "Upside", "Bootstrap",
        "Custom (Editable)", "Active Value", "Basis", "Classification", "As Of", "Limitation", "Validation Requirement"
    ]
    for j, h in enumerate(headers, start=1):
        ws.cell(4, j, h)
    style_table_header(ws, 4, 1, 14)

    for idx, r in enumerate(assumptions, start=5):
        ws.cell(idx, 1, r["ID"]).alignment = AL_CENTER
        ws.cell(idx, 2, r["driver"]).font = F_BOLD
        ws.cell(idx, 3, r["unit"]).font = F_BODY

        is_date = r["driver"] == "start"
        for col_i, scen in enumerate(["Downside", "Base", "Upside", "Bootstrap"], start=4):
            raw_val = r[scen]
            val = date.fromisoformat(raw_val) if is_date else float(raw_val)
            c = ws.cell(idx, col_i, val)
            c.fill = FILL_INPUT_REF
            c.font = F_BODY
            c.number_format = FMT_DATE if is_date else (FMT_PCT if "fraction" in r["unit"] or "/contact" in r["unit"] or "/qualified" in r["unit"] or "/proposal" in r["unit"] or "/expiries" in r["unit"] or "/gross" in r["unit"] or "/net" in r["unit"] else FMT_DEC2 if "." in raw_val else FMT_INT)

        # Custom defaults to Base so Custom starts as a valid copy of Base
        cust_val = date.fromisoformat(r["Base"]) if is_date else float(r["Base"])
        c_cust = ws.cell(idx, 8, cust_val)
        c_cust.fill = FILL_INPUT_EDIT
        c_cust.font = F_INPUT
        c_cust.protection = UNLOCKED
        c_cust.number_format = ws.cell(idx, 5).number_format

        # Active Value formula
        c_act = ws.cell(idx, 9, f'=INDEX(D{idx}:H{idx},1,MATCH(Settings_and_Controls!$C$5,$D$4:$H$4,0))')
        c_act.font = F_BOLD
        c_act.fill = FILL_PALE_GREEN
        c_act.number_format = ws.cell(idx, 5).number_format

        ws.cell(idx, 10, r["basis"]).font = F_BODY
        ws.cell(idx, 11, r["classification"]).font = F_BODY
        ws.cell(idx, 12, r["as_of"]).alignment = AL_CENTER
        ws.cell(idx, 13, r["limitation"]).font = F_MUTED
        ws.cell(idx, 14, r["validation"]).font = F_MUTED
        for col in range(1, 15):
            ws.cell(idx, col).border = BOX_BORDER
        ws.row_dimensions[idx].height = 20

    # Fix exact header labels in row 4 col 8 for MATCH
    ws.cell(4, 8, "Custom")
    ws.freeze_panes = "D5"
    set_col_widths(ws, {
        1: 10, 2: 20, 3: 24, 4: 13, 5: 13, 6: 13, 7: 13, 8: 15, 9: 15,
        10: 32, 11: 24, 12: 12, 13: 30, 14: 34
    })

    # Helper to reference active driver cell
    def drv(name):
        return f"Assumptions!$I${driver_row[name]}"

    # -----------------------------------------------------------------------
    # 6. MARKET_AND_FUNNEL (66 cycles + 60 monthly rollups)
    # -----------------------------------------------------------------------
    ws = sheets["Market_and_Funnel"]
    style_banner(
        ws,
        "MARKET REACH, SALES FUNNEL & CUSTOMER COHORT MODEL",
        "66 Synchronized 28-Day Cycles (Rows 6–71) & 60-Month Calendar Rollup (Rows 75–84)",
        max_col=18,
    )
    ws.cell(4, 1, "A. 28-DAY CYCLE COHORT & CAPACITY ENGINE (CYCLES 0 TO 65)").font = F_H1
    cyc_headers = [
        "Cycle", "Start Day", "Cycle Start Date", "Cycle End Excl", "Cal Month", "Season Amp",
        "Fresh Contacts", "Cum Contacts", "Pool Remaining", "Qualified", "Proposals",
        "Won Proposals", "Target Cycle", "Pipeline Arriving", "Expiring Active",
        "Renewals", "New Accepted", "Closing Active"
    ]
    for j, h in enumerate(cyc_headers, start=1):
        ws.cell(5, j, h)
    style_table_header(ws, 5, 1, 18)

    for c_idx in range(66):
        r = 6 + c_idx
        ws.cell(r, 1, c_idx).alignment = AL_CENTER
        ws.cell(r, 2, f"=A{r}*28").number_format = FMT_INT
        ws.cell(r, 3, f"={drv('start')}+B{r}").number_format = FMT_DATE
        ws.cell(r, 4, f"=C{r}+28").number_format = FMT_DATE
        ws.cell(r, 5, f"=MONTH(C{r})").alignment = AL_CENTER
        ws.cell(r, 6, f"=IF(OR(E{r}=4,E{r}=5,E{r}=6,E{r}=7),1,IF(OR(E{r}=11,E{r}=12,E{r}=1,E{r}=2),-1,0))").alignment = AL_CENTER
        prior_used = f"SUM($G$6:G{r-1})" if c_idx > 0 else "0"
        ws.cell(r, 7, f"=IF(A{r}>={drv('pilot')},MIN({drv('pool')}-{prior_used},{drv('contacts')}*(1+F{r}*{drv('season')})),0)").number_format = FMT_DEC2
        ws.cell(r, 8, f"=SUM($G$6:G{r})").number_format = FMT_DEC2
        ws.cell(r, 9, f"={drv('pool')}-H{r}").number_format = FMT_DEC2
        ws.cell(r, 10, f"=G{r}*{drv('qual')}").number_format = FMT_DEC2
        ws.cell(r, 11, f"=J{r}*{drv('proposal')}").number_format = FMT_DEC2
        ws.cell(r, 12, f"=K{r}*{drv('win')}").number_format = FMT_DEC2
        ws.cell(r, 13, f"=A{r}+INT({drv('delay')})").alignment = AL_CENTER
        ws.cell(r, 14, f"=SUMIFS($L$6:$L$71,$M$6:$M$71,A{r})").number_format = FMT_DEC2
        ws.cell(r, 15, f"=R{r-1}" if c_idx > 0 else 0).number_format = FMT_DEC2
        ws.cell(r, 16, f"=O{r}*{drv('renew')}").number_format = FMT_DEC2
        ws.cell(r, 17, f"=MIN(N{r},{drv('slots')}-P{r})").number_format = FMT_DEC2
        ws.cell(r, 18, f"=P{r}+Q{r}").number_format = FMT_DEC2
        for col in range(1, 19):
            ws.cell(r, col).border = BOX_BORDER
            ws.cell(r, col).font = F_BODY

    # Monthly Funnel Rollup (Cols B..BI = Months 1..60, Col BJ = 5-Yr Total)
    ws.cell(73, 1, "B. MONTHLY FUNNEL & COHORT ROLLUP (MONTHS 1 TO 60)").font = F_H1
    ws.cell(74, 1, "Month #")
    ws.cell(75, 1, "Month Start")
    ws.cell(76, 1, "Month End Excl")
    monthly_funnel_labels = [
        (77, "Fresh Contacts"),
        (78, "Qualified Buyers"),
        (79, "Proposals Sent"),
        (80, "Expiring Accounts"),
        (81, "Renewals"),
        (82, "New Accepted"),
        (83, "Closing Active Accounts"),
        (84, "Delivery Capacity (Slots)"),
        (85, "Capacity Utilization %"),
    ]
    for r_i, lbl in monthly_funnel_labels:
        ws.cell(r_i, 1, lbl).font = F_BOLD
        ws.cell(r_i, 1).border = BOX_BORDER
    style_table_header(ws, 74, 1, 62)
    ws.cell(74, 62, "5-Yr Total")

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        ws.cell(74, col, m + 1).alignment = AL_CENTER
        ws.cell(75, col, f"=EDATE({drv('start')},{m})").number_format = "yyyy-mm"
        ws.cell(75, col).font = F_BOLD
        ws.cell(76, col, f"=EDATE({drv('start')},{m+1})").number_format = FMT_DATE
        ws.cell(76, col).font = F_MUTED

        crit = f'$C$6:$C$71,">="&{cl}$75,$C$6:$C$71,"<"&{cl}$76'
        ws.cell(77, col, f"=SUMIFS($G$6:$G$71,{crit})").number_format = FMT_DEC2
        ws.cell(78, col, f"=SUMIFS($J$6:$J$71,{crit})").number_format = FMT_DEC2
        ws.cell(79, col, f"=SUMIFS($K$6:$K$71,{crit})").number_format = FMT_DEC2
        ws.cell(80, col, f"=SUMIFS($O$6:$O$71,{crit})").number_format = FMT_DEC2
        ws.cell(81, col, f"=SUMIFS($P$6:$P$71,{crit})").number_format = FMT_DEC2
        ws.cell(82, col, f"=SUMIFS($Q$6:$Q$71,{crit})").number_format = FMT_DEC2
        # Closing active at month end: last cycle that started before month end excl
        ws.cell(83, col, f'=IFERROR(INDEX($R$6:$R$71,COUNTIFS($C$6:$C$71,"<"&{cl}$76)),0)').number_format = FMT_DEC2
        ws.cell(84, col, f"={drv('slots')}").number_format = FMT_DEC2
        ws.cell(85, col, f"=IF({cl}84>0,{cl}83/{cl}84,0)").number_format = FMT_PCT
        for r_i in range(75, 86):
            ws.cell(r_i, col).border = BOX_BORDER
            if r_i >= 77:
                ws.cell(r_i, col).font = F_BODY

    # Totals col BJ (62)
    for r_i in range(77, 83):
        ws.cell(r_i, 62, f"=SUM(B{r_i}:BI{r_i})").number_format = FMT_DEC2
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER
    ws.cell(83, 62, "=BI83").number_format = FMT_DEC2
    ws.cell(83, 62).font = F_BOLD
    ws.cell(83, 62).border = BOX_BORDER
    ws.cell(84, 62, "=BI84").number_format = FMT_DEC2
    ws.cell(84, 62).border = BOX_BORDER
    ws.cell(85, 62, "=AVERAGE(B85:BI85)").number_format = FMT_PCT
    ws.cell(85, 62).border = BOX_BORDER
    ws.freeze_panes = "B6"
    set_col_widths(ws, {1: 26, **{c: 12 for c in range(2, 63)}})

    # -----------------------------------------------------------------------
    # 7. REVENUE_AR_DEFERRED
    # -----------------------------------------------------------------------
    ws = sheets["Revenue_AR_Deferred"]
    style_banner(
        ws,
        "REVENUE RECOGNITION, BILLINGS, AR, DEFERRED REVENUE & BAD DEBT",
        "28-Day Cycle Billings & Due Dates (Rows 6–71) | Monthly Overlap Recognition & Roll-Forwards (Rows 75–87)",
        max_col=12,
    )
    ws.cell(4, 1, "A. CYCLE BILLING & COLLECTION SCHEDULE (CYCLES 0 TO 65)").font = F_H1
    rev_cyc_h = [
        "Cycle", "Cycle Start", "Cycle End Excl", "Active Accounts", "Net Price (INR)",
        "Signed Gross (INR)", "Net Billing (INR)", "Due Date", "Cash Expected (INR)", "Expected Write-off (INR)"
    ]
    for j, h in enumerate(rev_cyc_h, start=1):
        ws.cell(5, j, h)
    style_table_header(ws, 5, 1, 10)

    for c_idx in range(66):
        r = 6 + c_idx
        ws.cell(r, 1, f"=Market_and_Funnel!A{r}").alignment = AL_CENTER
        ws.cell(r, 2, f"=Market_and_Funnel!C{r}").number_format = FMT_DATE
        ws.cell(r, 3, f"=Market_and_Funnel!D{r}").number_format = FMT_DATE
        ws.cell(r, 4, f"=Market_and_Funnel!R{r}").number_format = FMT_DEC2
        ws.cell(r, 5, f"={drv('price')}*(1-{drv('discount')})*(1-{drv('credit')})").number_format = FMT_INR_DEC
        ws.cell(r, 6, f"=D{r}*{drv('price')}*(1-{drv('discount')})").number_format = FMT_INR_DEC
        ws.cell(r, 7, f"=D{r}*E{r}").number_format = FMT_INR_DEC
        ws.cell(r, 8, f"=B{r}+INT({drv('lag')})").number_format = FMT_DATE
        ws.cell(r, 9, f"=G{r}*(1-{drv('loss')})").number_format = FMT_INR_DEC
        ws.cell(r, 10, f"=G{r}*{drv('loss')}").number_format = FMT_INR_DEC
        for col in range(1, 11):
            ws.cell(r, col).border = BOX_BORDER
            ws.cell(r, col).font = F_BODY

    ws.cell(73, 1, "B. MONTHLY REVENUE, AR & DEFERRED REVENUE ROLL-FORWARD (MONTHS 1 TO 60)").font = F_H1
    ws.cell(74, 1, "Line Item")
    style_table_header(ws, 74, 1, 62)
    ws.cell(74, 62, "5-Yr Total")

    rev_m_labels = [
        (75, "Month"),
        (76, "Signed Contract Value"),
        (77, "Net Billings (Ex-GST)"),
        (78, "Earned Revenue (28-Day Overlap)"),
        (79, "Cash Receipts (Net of Bad Debt)"),
        (80, "Bad Debt Write-offs"),
        (81, "Opening AR"),
        (82, "Closing AR"),
        (83, "Opening Deferred Revenue"),
        (84, "Closing Deferred Revenue"),
    ]
    for r_i, lbl in rev_m_labels:
        ws.cell(r_i, 1, lbl).font = F_BOLD
        ws.cell(r_i, 1).border = BOX_BORDER

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        prev_cl = get_column_letter(col - 1) if m > 0 else None
        ws.cell(74, col, m + 1).alignment = AL_CENTER
        ws.cell(75, col, f"=Market_and_Funnel!{cl}75").number_format = "yyyy-mm"
        ws.cell(75, col).font = F_BOLD

        m_start = f"Market_and_Funnel!{cl}$75"
        m_end = f"Market_and_Funnel!{cl}$76"
        ws.cell(76, col, f'=SUMIFS($F$6:$F$71,$B$6:$B$71,">="&{m_start},$B$6:$B$71,"<"&{m_end})').number_format = FMT_INR_DEC
        ws.cell(77, col, f'=SUMIFS($G$6:$G$71,$B$6:$B$71,">="&{m_start},$B$6:$B$71,"<"&{m_end})').number_format = FMT_INR_DEC

        # Exact day-overlap earned revenue across all 66 cycles:
        # SUMPRODUCT($G$6:$G$71/28, MAX(0, ...)) -> in Excel without dynamic arrays,
        # Wait: MAX(0, MIN(m_end, $C$6:$C$71) - MAX(m_start, $B$6:$B$71)) inside SUMPRODUCT works ONLY if element-wise!
        # In Excel, MIN(scalar, range) inside SUMPRODUCT returns a scalar, NOT an array!
        # CRITICAL EXCEL COMPATIBILITY FIX: Use a 66x60 overlap matrix or helper?
        # Wait: let's check! In Excel, (A<B)*A + (A>=B)*B IS element-wise inside SUMPRODUCT!
        # Let's verify:
        # min_end = (($C$6:$C$71<{m_end})*$C$6:$C$71 + ($C$6:$C$71>={m_end})*{m_end})
        # max_start = (($B$6:$B$71>{m_start})*$B$6:$B$71 + ($B$6:$B$71<={m_start})*{m_start})
        # overlap = (min_end > max_start) * (min_end - max_start)
        # SUMPRODUCT($G$6:$G$71/28, (min_end>max_start)*(min_end-max_start))
        # That is 100% standard Excel 2007–365 SUMPRODUCT array arithmetic, NO CSE needed, NO dynamic arrays needed!
        min_end = f"(($C$6:$C$71<{m_end})*$C$6:$C$71+($C$6:$C$71>={m_end})*{m_end})"
        max_start = f"(($B$6:$B$71>{m_start})*$B$6:$B$71+($B$6:$B$71<={m_start})*{m_start})"
        overlap = f"({min_end}>{max_start})*({min_end}-{max_start})"
        ws.cell(78, col, f"=SUMPRODUCT($G$6:$G$71/28,{overlap})").number_format = FMT_INR_DEC

        ws.cell(79, col, f'=SUMIFS($I$6:$I$71,$H$6:$H$71,">="&{m_start},$H$6:$H$71,"<"&{m_end})').number_format = FMT_INR_DEC
        ws.cell(80, col, f'=SUMIFS($J$6:$J$71,$H$6:$H$71,">="&{m_start},$H$6:$H$71,"<"&{m_end})').number_format = FMT_INR_DEC
        ws.cell(81, col, "=Founder_Inputs!$B$9" if m == 0 else f"={prev_cl}82").number_format = FMT_INR_DEC
        ws.cell(82, col, f"={cl}81+{cl}77-{cl}79-{cl}80").number_format = FMT_INR_DEC
        ws.cell(83, col, 0 if m == 0 else f"={prev_cl}84").number_format = FMT_INR_DEC
        ws.cell(84, col, f"={cl}83+{cl}77-{cl}78").number_format = FMT_INR_DEC
        for r_i in range(75, 85):
            ws.cell(r_i, col).border = BOX_BORDER
            if r_i >= 76:
                ws.cell(r_i, col).font = F_BODY

    for r_i in range(76, 81):
        ws.cell(r_i, 62, f"=SUM(B{r_i}:BI{r_i})").number_format = FMT_INR_DEC
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER
    for r_i in (81, 83):
        ws.cell(r_i, 62, f"=B{r_i}").number_format = FMT_INR_DEC
        ws.cell(r_i, 62).border = BOX_BORDER
    for r_i in (82, 84):
        ws.cell(r_i, 62, f"=BI{r_i}").number_format = FMT_INR_DEC
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER

    ws.freeze_panes = "B6"
    set_col_widths(ws, {1: 30, **{c: 13 for c in range(2, 63)}})

    # -----------------------------------------------------------------------
    # 8. STAFFING_AND_OPS
    # -----------------------------------------------------------------------
    ws = sheets["Staffing_and_Ops"]
    style_banner(ws, "STAFFING, PAYROLL & EDUCATIONAL DATA OPERATIONS", "Common Salaried Capacity vs Variable Package Delivery vs Unpaid Founder Effort", max_col=62)
    ws.cell(4, 1, "Month #")
    style_table_header(ws, 4, 1, 62)
    ws.cell(4, 62, "5-Yr Total")
    staff_rows = [
        (5, "Month"),
        (6, "Common Gross Payroll (INR)"),
        (7, "Employer Burden / Load (INR)"),
        (8, "Total Common Payroll (INR)"),
        (9, "External Data Verification (INR)"),
        (10, "Variable Contractor Delivery (INR)"),
        (11, "Paid AI / OCR / Translation (INR)"),
        (12, "Total Cash Staff & Data Ops (INR)"),
        (13, "Unpaid Founder Effort Value (Non-Cash Economic)"),
        (14, "Implied Delivery Hours (2 hrs / Active Package)"),
        (15, "Capacity Check (Active <= Slots)"),
    ]
    for r_i, lbl in staff_rows:
        ws.cell(r_i, 1, lbl).font = F_BOLD
        ws.cell(r_i, 1).border = BOX_BORDER

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        ws.cell(4, col, m + 1).alignment = AL_CENTER
        ws.cell(5, col, f"=Market_and_Funnel!{cl}75").number_format = "yyyy-mm"
        ws.cell(5, col).font = F_BOLD
        ws.cell(6, col, f"={drv('payroll')}").number_format = FMT_INR_DEC
        ws.cell(7, col, f"={cl}6*{drv('load')}").number_format = FMT_INR_DEC
        ws.cell(8, col, f"={cl}6+{cl}7").number_format = FMT_INR_DEC
        ws.cell(9, col, f"={drv('catalogue')}").number_format = FMT_INR_DEC
        ws.cell(10, col, f"=(Market_and_Funnel!{cl}81+Market_and_Funnel!{cl}82)*{drv('delivery')}").number_format = FMT_INR_DEC
        ws.cell(11, col, f"={drv('paid_ai')}").number_format = FMT_INR_DEC
        ws.cell(12, col, f"={cl}8+{cl}9+{cl}10+{cl}11").number_format = FMT_INR_DEC
        ws.cell(13, col, f"={drv('founder')}").number_format = FMT_INR_DEC
        ws.cell(14, col, f"=Market_and_Funnel!{cl}83*2").number_format = FMT_DEC2
        ws.cell(15, col, f'=IF(Market_and_Funnel!{cl}83<=Market_and_Funnel!{cl}84+0.0001,"PASS","FAIL")').alignment = AL_CENTER
        for r_i in range(5, 16):
            ws.cell(r_i, col).border = BOX_BORDER
            if r_i >= 6 and r_i != 15:
                ws.cell(r_i, col).font = F_BODY
    for r_i in range(6, 15):
        ws.cell(r_i, 62, f"=SUM(B{r_i}:BI{r_i})").number_format = FMT_INR_DEC if r_i != 14 else FMT_DEC2
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER
    ws.cell(15, 62, '=IF(COUNTIF(B15:BI15,"FAIL")=0,"PASS","FAIL")').alignment = AL_CENTER
    ws.cell(15, 62).border = BOX_BORDER
    add_fail_cf(ws, "B15:BJ15")
    ws.freeze_panes = "B5"
    set_col_widths(ws, {1: 36, **{c: 13 for c in range(2, 63)}})

    # -----------------------------------------------------------------------
    # 9. OPEX_SCHEDULE
    # -----------------------------------------------------------------------
    ws = sheets["Opex_Schedule"]
    style_banner(ws, "OPERATING EXPENDITURE SCHEDULE", "Fixed Cash Opex (with 10% Contingency Buffer), Variable Costs, Bad Debt & Depreciation", max_col=62)
    ws.cell(4, 1, "Month #")
    style_table_header(ws, 4, 1, 62)
    ws.cell(4, 62, "5-Yr Total")
    opex_rows = [
        (5, "Month"),
        (6, "Hosting & Infrastructure (USD x FX)"),
        (7, "Common Salaried Payroll + Burden"),
        (8, "External Data Verification"),
        (9, "Marketing & Institutional Sales"),
        (10, "Administrative, Legal & Compliance"),
        (11, "Base Fixed Cash Costs (Subtotal)"),
        (12, "Contingency Buffer (10% of Fixed)"),
        (13, "Total Fixed Cash Opex"),
        (14, "Variable Contractor Delivery"),
        (15, "Payment Gateway Fees"),
        (16, "Total Variable Cash Opex"),
        (17, "Bad Debt Write-offs (Non-Cash)"),
        (18, "Depreciation (Non-Cash)"),
        (19, "Total Operating Expenses (P&L)"),
    ]
    for r_i, lbl in opex_rows:
        ws.cell(r_i, 1, lbl).font = F_BOLD if "Total" in lbl or "Subtotal" in lbl else F_BODY
        ws.cell(r_i, 1).border = BOX_BORDER

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        ws.cell(4, col, m + 1).alignment = AL_CENTER
        ws.cell(5, col, f"=Market_and_Funnel!{cl}75").number_format = "yyyy-mm"
        ws.cell(5, col).font = F_BOLD
        ws.cell(6, col, f"={drv('host')}*{drv('fx')}").number_format = FMT_INR_DEC
        ws.cell(7, col, f"=Staffing_and_Ops!{cl}8").number_format = FMT_INR_DEC
        ws.cell(8, col, f"=Staffing_and_Ops!{cl}9").number_format = FMT_INR_DEC
        ws.cell(9, col, f"={drv('marketing')}").number_format = FMT_INR_DEC
        ws.cell(10, col, f"={drv('admin')}").number_format = FMT_INR_DEC
        ws.cell(11, col, f"=SUM({cl}6:{cl}10)").number_format = FMT_INR_DEC
        ws.cell(12, col, f"={cl}11*{drv('buffer')}").number_format = FMT_INR_DEC
        ws.cell(13, col, f"={cl}11+{cl}12").number_format = FMT_INR_DEC
        ws.cell(14, col, f"=Staffing_and_Ops!{cl}10").number_format = FMT_INR_DEC
        ws.cell(15, col, f"=Revenue_AR_Deferred!{cl}79*{drv('fee')}").number_format = FMT_INR_DEC
        ws.cell(16, col, f"={cl}14+{cl}15").number_format = FMT_INR_DEC
        ws.cell(17, col, f"=Revenue_AR_Deferred!{cl}80").number_format = FMT_INR_DEC
        ws.cell(18, col, f"=Capex_WC_Tax_Funding!{cl}8").number_format = FMT_INR_DEC
        ws.cell(19, col, f"={cl}13+{cl}16+{cl}17+{cl}18").number_format = FMT_INR_DEC
        for r_i in range(5, 20):
            ws.cell(r_i, col).border = BOX_BORDER
            if r_i in (11, 13, 16, 19):
                ws.cell(r_i, col).fill = FILL_TOTAL
                ws.cell(r_i, col).font = F_BOLD
            elif r_i >= 6:
                ws.cell(r_i, col).font = F_BODY
    for r_i in range(6, 20):
        ws.cell(r_i, 62, f"=SUM(B{r_i}:BI{r_i})").number_format = FMT_INR_DEC
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER
    ws.freeze_panes = "B5"
    set_col_widths(ws, {1: 34, **{c: 13 for c in range(2, 63)}})

    # -----------------------------------------------------------------------
    # 10. CAPEX_WC_TAX_FUNDING
    # -----------------------------------------------------------------------
    ws = sheets["Capex_WC_Tax_Funding"]
    style_banner(ws, "CAPEX, DEPRECIATION, WORKING CAPITAL, TAX & FINANCING OVERLAYS", "PPE Schedule | Tax/GST Switches | Conditional Base Financing Alternatives", max_col=62)
    ws.cell(4, 1, "A. CAPITAL EXPENDITURE & DEPRECIATION (MONTHS 1 TO 60)").font = F_H1
    ws.cell(5, 1, "Line Item")
    style_table_header(ws, 5, 1, 62)
    ws.cell(5, 62, "5-Yr Total")

    cap_labels = [
        (6, "Opening Net Equipment"),
        (7, "Capital Expenditure (Month 1)"),
        (8, "Monthly Depreciation"),
        (9, "Closing Net Equipment"),
    ]
    for r_i, lbl in cap_labels:
        ws.cell(r_i, 1, lbl).font = F_BOLD
        ws.cell(r_i, 1).border = BOX_BORDER

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        prev_cl = get_column_letter(col - 1) if m > 0 else None
        ws.cell(5, col, m + 1).alignment = AL_CENTER
        ws.cell(6, col, "=Founder_Inputs!$B$10" if m == 0 else f"={prev_cl}9").number_format = FMT_INR_DEC
        ws.cell(7, col, f"={drv('capex')}" if m == 0 else 0).number_format = FMT_INR_DEC
        ws.cell(8, col, f"=MIN({cl}6+{cl}7,{drv('capex')}/{drv('life')})").number_format = FMT_INR_DEC
        ws.cell(9, col, f"={cl}6+{cl}7-{cl}8").number_format = FMT_INR_DEC
        for r_i in range(6, 10):
            ws.cell(r_i, col).border = BOX_BORDER
            ws.cell(r_i, col).font = F_BODY
    ws.cell(6, 62, "=B6").number_format = FMT_INR_DEC
    ws.cell(7, 62, "=SUM(B7:BI7)").number_format = FMT_INR_DEC
    ws.cell(8, 62, "=SUM(B8:BI8)").number_format = FMT_INR_DEC
    ws.cell(9, 62, "=BI9").number_format = FMT_INR_DEC
    for r_i in range(6, 10):
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER

    # Conditional Financing Overlays on Base (Grant, Equity, Debt, Extra Hire)
    # Rows 12..39: 5 options x 5-6 lines each? Even cleaner: 1 block per option or 1 flat table!
    # Let's put a clean 60-month horizontal schedule for Base Financing Overlays:
    ws.cell(11, 1, "B. CONDITIONAL FINANCING ALTERNATIVES ON BASE CASE (HYPOTHETICAL OVERLAYS ONLY)").font = F_H1
    fin_items = [
        (13, "Base Operating Cash (Unfunded Closing Cash)"),
        (14, "Grant Overlay: Grant Inflow (M12)"),
        (15, "Grant Overlay: Closing Cash"),
        (16, "Grant Overlay: Remaining Funding Gap"),
        (17, "Equity Overlay: Equity Inflow (M1)"),
        (18, "Equity Overlay: Closing Cash"),
        (19, "Equity Overlay: Remaining Funding Gap"),
        (20, "Debt Overlay: Loan Draw (M4)"),
        (21, "Debt Overlay: Principal Repayment"),
        (22, "Debt Overlay: Interest Expense (12% p.a.)"),
        (23, "Debt Overlay: Closing Debt Balance"),
        (24, "Debt Overlay: Closing Cash"),
        (25, "Debt Overlay: Remaining Funding Gap"),
        (26, "Extra Hire (+16k/mo): Closing Cash"),
        (27, "Extra Hire (+16k/mo): Remaining Funding Gap"),
    ]
    ws.cell(12, 1, "Financing Overlay Metric")
    style_table_header(ws, 12, 1, 62)
    ws.cell(12, 62, "5-Yr / Closing")
    for r_i, lbl in fin_items:
        ws.cell(r_i, 1, lbl).font = F_BOLD if "Closing Cash" in lbl or "Gap" in lbl else F_BODY
        ws.cell(r_i, 1).border = BOX_BORDER

    # Base reserve = Assumptions!$E$28, Base payroll = Assumptions!$E$20, Base hire_alt = Assumptions!$E$43
    base_res = f"Assumptions!$E${driver_row['reserve']}"
    base_grant = f"Assumptions!$E${driver_row['grant_alt']}"
    base_grant_m = f"Assumptions!$E${driver_row['grant_month']}"
    base_eq = f"Assumptions!$E${driver_row['equity_alt']}"
    base_eq_m = f"Assumptions!$E${driver_row['equity_month']}"
    base_debt = f"Assumptions!$E${driver_row['debt_alt']}"
    base_debt_m = f"Assumptions!$E${driver_row['debt_month']}"
    base_rate = f"Assumptions!$E${driver_row['rate_alt']}"
    base_term = f"Assumptions!$E${driver_row['term_alt']}"
    base_hire = f"Assumptions!$E${driver_row['hire_alt']}"
    base_load = f"Assumptions!$E${driver_row['load']}"
    base_buf = f"Assumptions!$E${driver_row['buffer']}"

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        prev_cl = get_column_letter(col - 1) if m > 0 else None
        ws.cell(12, col, m + 1).alignment = AL_CENTER
        # Reference Base closing cash from All_Scenarios_Engine (we'll place Base closing cash in All_Scenarios_Engine!)
        # Let's define row mapping on All_Scenarios_Engine: Base monthly cash will be row 146!
        ws.cell(13, col, f"=All_Scenarios_Engine!{cl}146").number_format = FMT_INR_DEC
        # Grant
        ws.cell(14, col, f"=IF({cl}12={base_grant_m},{base_grant},0)").number_format = FMT_INR_DEC
        ws.cell(15, col, f"={cl}13+SUM($B$14:{cl}14)").number_format = FMT_INR_DEC
        ws.cell(16, col, f"=MAX(0,{base_res}-{cl}15)").number_format = FMT_INR_DEC
        # Equity
        ws.cell(17, col, f"=IF({cl}12={base_eq_m},{base_eq},0)").number_format = FMT_INR_DEC
        ws.cell(18, col, f"={cl}13+SUM($B$17:{cl}17)").number_format = FMT_INR_DEC
        ws.cell(19, col, f"=MAX(0,{base_res}-{cl}18)").number_format = FMT_INR_DEC
        # Debt
        ws.cell(20, col, f"=IF({cl}12={base_debt_m},{base_debt},0)").number_format = FMT_INR_DEC
        prev_debt = "0" if m == 0 else f"{prev_cl}23"
        ws.cell(21, col, f"=IF({cl}12>{base_debt_m},MIN({base_debt}/{base_term},{prev_debt}),0)").number_format = FMT_INR_DEC
        ws.cell(22, col, f"={prev_debt}*{base_rate}/12").number_format = FMT_INR_DEC
        ws.cell(23, col, f"={prev_debt}+{cl}20-{cl}21").number_format = FMT_INR_DEC
        prev_fin_cash = "0" if m == 0 else f"({prev_cl}24-{prev_cl}13)"
        ws.cell(24, col, f"={cl}13+{prev_fin_cash}+{cl}20-{cl}21-{cl}22").number_format = FMT_INR_DEC
        ws.cell(25, col, f"=MAX(0,{base_res}-{cl}24)").number_format = FMT_INR_DEC
        # Extra Hire (+16k gross/mo * (1+load) * (1+buffer) cumulative)
        ws.cell(26, col, f"={cl}13-({cl}12*{base_hire}*(1+{base_load})*(1+{base_buf}))").number_format = FMT_INR_DEC
        ws.cell(27, col, f"=MAX(0,{base_res}-{cl}26)").number_format = FMT_INR_DEC
        for r_i in range(13, 28):
            ws.cell(r_i, col).border = BOX_BORDER
            ws.cell(r_i, col).font = F_BODY

    for r_i in (14, 17, 20, 21, 22):
        ws.cell(r_i, 62, f"=SUM(B{r_i}:BI{r_i})").number_format = FMT_INR_DEC
    for r_i in (13, 15, 18, 23, 24, 26):
        ws.cell(r_i, 62, f"=BI{r_i}").number_format = FMT_INR_DEC
    for r_i in (16, 19, 25, 27):
        ws.cell(r_i, 62, f"=MAX(B{r_i}:BI{r_i})").number_format = FMT_INR_DEC
    for r_i in range(13, 28):
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER

    ws.freeze_panes = "B6"
    set_col_widths(ws, {1: 42, **{c: 13 for c in range(2, 63)}})

    # -----------------------------------------------------------------------
    # 11. MONTHLY_PL
    # -----------------------------------------------------------------------
    ws = sheets["Monthly_PL"]
    style_banner(ws, "MONTHLY PROFIT & LOSS STATEMENT (MONTHS 1 TO 60)", "Pre-Income-Tax Accounting P&L & Economic Profit Bridge (Selected Scenario)", max_col=62)
    ws.cell(4, 1, "Line Item (INR)")
    style_table_header(ws, 4, 1, 62)
    ws.cell(4, 62, "5-Yr Total")
    pl_labels = [
        (5, "Month"),
        (6, "Earned Service Revenue"),
        (7, "Less: Variable Delivery Cost"),
        (8, "Less: Payment Gateway Fees"),
        (9, "Gross Contribution"),
        (10, "Less: Fixed Cash Operating Expenses"),
        (11, "Less: Bad Debt Write-offs"),
        (12, "EBITDA"),
        (13, "Less: Depreciation"),
        (14, "Operating Profit / (Loss) [EBIT]"),
        (15, "Less: Interest & Income Tax (0 in Ref)"),
        (16, "Net Accounting Profit / (Loss)"),
        (17, "Less: Unpaid Founder Effort (Economic)"),
        (18, "Economic Profit / (Loss)"),
    ]
    for r_i, lbl in pl_labels:
        ws.cell(r_i, 1, lbl).font = F_BOLD if r_i in (6, 9, 12, 14, 16, 18) else F_BODY
        ws.cell(r_i, 1).border = BOX_BORDER

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        ws.cell(4, col, m + 1).alignment = AL_CENTER
        ws.cell(5, col, f"=Market_and_Funnel!{cl}75").number_format = "yyyy-mm"
        ws.cell(5, col).font = F_BOLD
        ws.cell(6, col, f"=Revenue_AR_Deferred!{cl}78").number_format = FMT_INR_DEC
        ws.cell(7, col, f"=Opex_Schedule!{cl}14").number_format = FMT_INR_DEC
        ws.cell(8, col, f"=Opex_Schedule!{cl}15").number_format = FMT_INR_DEC
        ws.cell(9, col, f"={cl}6-{cl}7-{cl}8").number_format = FMT_INR_DEC
        ws.cell(10, col, f"=Opex_Schedule!{cl}13").number_format = FMT_INR_DEC
        ws.cell(11, col, f"=Opex_Schedule!{cl}17").number_format = FMT_INR_DEC
        ws.cell(12, col, f"={cl}9-{cl}10-{cl}11").number_format = FMT_INR_DEC
        ws.cell(13, col, f"=Opex_Schedule!{cl}18").number_format = FMT_INR_DEC
        ws.cell(14, col, f"={cl}12-{cl}13").number_format = FMT_INR_DEC
        ws.cell(15, col, 0).number_format = FMT_INR_DEC
        ws.cell(16, col, f"={cl}14-{cl}15").number_format = FMT_INR_DEC
        ws.cell(17, col, f"=Staffing_and_Ops!{cl}13").number_format = FMT_INR_DEC
        ws.cell(18, col, f"={cl}16-{cl}17").number_format = FMT_INR_DEC
        for r_i in range(5, 19):
            ws.cell(r_i, col).border = BOX_BORDER
            if r_i in (9, 12, 14, 16, 18):
                ws.cell(r_i, col).fill = FILL_TOTAL
                ws.cell(r_i, col).font = F_BOLD
            elif r_i >= 6:
                ws.cell(r_i, col).font = F_BODY
    for r_i in range(6, 19):
        ws.cell(r_i, 62, f"=SUM(B{r_i}:BI{r_i})").number_format = FMT_INR_DEC
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER
    add_loss_cf(ws, "B14:BJ14")
    add_loss_cf(ws, "B16:BJ16")
    add_loss_cf(ws, "B18:BJ18")
    ws.freeze_panes = "B5"
    set_col_widths(ws, {1: 36, **{c: 13 for c in range(2, 63)}})
    setup_print(ws, landscape=True)

    # -----------------------------------------------------------------------
    # 12. MONTHLY_CF
    # -----------------------------------------------------------------------
    ws = sheets["Monthly_CF"]
    style_banner(ws, "MONTHLY CASH FLOW STATEMENT (MONTHS 1 TO 60)", "Direct & Indirect OCF | Investing & Financing | Unfunded Cash Need & Reserve Breach", max_col=62)
    ws.cell(4, 1, "Line Item (INR)")
    style_table_header(ws, 4, 1, 62)
    ws.cell(4, 62, "5-Yr Total")
    cf_labels = [
        (5, "Month"),
        (6, "Cash Receipts from Customers"),
        (7, "Less: Fixed Cash Opex Paid"),
        (8, "Less: Variable Delivery & Gateway Fees Paid"),
        (9, "Operating Cash Flow (Direct OCF)"),
        (10, "Indirect OCF Check (Profit+Dep-dAR+dDef)"),
        (11, "OCF Reconciliation Diff (Direct - Indirect)"),
        (12, "Investing Cash Flow (Capex)"),
        (13, "Free Cash Flow (OCF + CFI)"),
        (14, "Monthly Cash Burn (Positive = Burn)"),
        (15, "Financing Cash Flow (0 in Unfunded Ref)"),
        (16, "Net Change in Cash"),
        (17, "Opening Cash Balance"),
        (18, "Closing Cash Balance (Unfunded Pro Forma)"),
        (19, "Illustrative Minimum Cash Reserve Floor"),
        (20, "Unmet Cash Need / Reserve-Adjusted Gap"),
        (21, "Reserve Breach Flag"),
    ]
    for r_i, lbl in cf_labels:
        ws.cell(r_i, 1, lbl).font = F_BOLD if r_i in (9, 13, 16, 18, 20, 21) else F_BODY
        ws.cell(r_i, 1).border = BOX_BORDER

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        prev_cl = get_column_letter(col - 1) if m > 0 else None
        ws.cell(4, col, m + 1).alignment = AL_CENTER
        ws.cell(5, col, f"=Market_and_Funnel!{cl}75").number_format = "yyyy-mm"
        ws.cell(5, col).font = F_BOLD
        ws.cell(6, col, f"=Revenue_AR_Deferred!{cl}79").number_format = FMT_INR_DEC
        ws.cell(7, col, f"=Opex_Schedule!{cl}13").number_format = FMT_INR_DEC
        ws.cell(8, col, f"=Opex_Schedule!{cl}16").number_format = FMT_INR_DEC
        ws.cell(9, col, f"={cl}6-{cl}7-{cl}8").number_format = FMT_INR_DEC
        # Indirect OCF: Net Profit + Dep - (Closing AR - Opening AR) + (Closing Def - Opening Def)
        ws.cell(10, col, f"=Monthly_PL!{cl}16+Monthly_PL!{cl}13-(Revenue_AR_Deferred!{cl}82-Revenue_AR_Deferred!{cl}81)+(Revenue_AR_Deferred!{cl}84-Revenue_AR_Deferred!{cl}83)").number_format = FMT_INR_DEC
        ws.cell(11, col, f"={cl}9-{cl}10").number_format = FMT_INR_DEC
        ws.cell(12, col, f"=-Capex_WC_Tax_Funding!{cl}7").number_format = FMT_INR_DEC
        ws.cell(13, col, f"={cl}9+{cl}12").number_format = FMT_INR_DEC
        ws.cell(14, col, f"=-{cl}13").number_format = FMT_INR_DEC
        ws.cell(15, col, 0).number_format = FMT_INR_DEC
        ws.cell(16, col, f"={cl}13+{cl}15").number_format = FMT_INR_DEC
        ws.cell(17, col, "=Founder_Inputs!$B$8" if m == 0 else f"={prev_cl}18").number_format = FMT_INR_DEC
        ws.cell(18, col, f"={cl}17+{cl}16").number_format = FMT_INR_DEC
        ws.cell(19, col, f"={drv('reserve')}").number_format = FMT_INR_DEC
        ws.cell(20, col, f"=MAX(0,{cl}19-{cl}18)").number_format = FMT_INR_DEC
        ws.cell(21, col, f'=IF({cl}18<{cl}19,"BREACH","OK")').alignment = AL_CENTER
        for r_i in range(5, 22):
            ws.cell(r_i, col).border = BOX_BORDER
            if r_i in (9, 13, 18, 20):
                ws.cell(r_i, col).fill = FILL_TOTAL
                ws.cell(r_i, col).font = F_BOLD
            elif r_i >= 6 and r_i != 21:
                ws.cell(r_i, col).font = F_BODY

    for r_i in (6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16):
        ws.cell(r_i, 62, f"=SUM(B{r_i}:BI{r_i})").number_format = FMT_INR_DEC
    ws.cell(17, 62, "=B17").number_format = FMT_INR_DEC
    ws.cell(18, 62, "=BI18").number_format = FMT_INR_DEC
    ws.cell(19, 62, "=BI19").number_format = FMT_INR_DEC
    ws.cell(20, 62, "=MAX(B20:BI20)").number_format = FMT_INR_DEC
    ws.cell(21, 62, '=COUNTIF(B21:BI21,"BREACH")&" mos"').alignment = AL_CENTER
    for r_i in range(6, 22):
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER
    add_loss_cf(ws, "B18:BJ18")
    ws.conditional_formatting.add("B21:BI21", CellIsRule(operator="equal", formula=['"BREACH"'], fill=FILL_WARN, font=F_WARN))
    ws.freeze_panes = "B5"
    set_col_widths(ws, {1: 40, **{c: 13 for c in range(2, 63)}})
    setup_print(ws, landscape=True)

    # -----------------------------------------------------------------------
    # 13. MONTHLY_BS
    # -----------------------------------------------------------------------
    ws = sheets["Monthly_BS"]
    style_banner(ws, "MONTHLY BALANCE SHEET (MONTHS 1 TO 60)", "Assets = Liabilities + Equity Every Month (Zero Balancing Plugs)", max_col=62)
    ws.cell(4, 1, "Balance Sheet Item (INR)")
    style_table_header(ws, 4, 1, 62)
    ws.cell(4, 62, "M60 Closing")
    bs_labels = [
        (5, "Month"),
        (6, "Cash (Unfunded Pro Forma)"),
        (7, "Accounts Receivable"),
        (8, "Net Equipment (PPE)"),
        (9, "Total Assets"),
        (10, "Deferred Revenue"),
        (11, "Total Liabilities"),
        (12, "Opening / Contributed Equity"),
        (13, "Retained Earnings (Cumulative Profit/Loss)"),
        (14, "Total Equity"),
        (15, "Total Liabilities & Equity"),
        (16, "Balance Sheet Check (Assets - L - E)"),
    ]
    for r_i, lbl in bs_labels:
        ws.cell(r_i, 1, lbl).font = F_BOLD if r_i in (9, 11, 14, 15, 16) else F_BODY
        ws.cell(r_i, 1).border = BOX_BORDER

    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        prev_cl = get_column_letter(col - 1) if m > 0 else None
        ws.cell(4, col, m + 1).alignment = AL_CENTER
        ws.cell(5, col, f"=Market_and_Funnel!{cl}75").number_format = "yyyy-mm"
        ws.cell(5, col).font = F_BOLD
        ws.cell(6, col, f"=Monthly_CF!{cl}18").number_format = FMT_INR_DEC
        ws.cell(7, col, f"=Revenue_AR_Deferred!{cl}82").number_format = FMT_INR_DEC
        ws.cell(8, col, f"=Capex_WC_Tax_Funding!{cl}9").number_format = FMT_INR_DEC
        ws.cell(9, col, f"=SUM({cl}6:{cl}8)").number_format = FMT_INR_DEC
        ws.cell(10, col, f"=Revenue_AR_Deferred!{cl}84").number_format = FMT_INR_DEC
        ws.cell(11, col, f"={cl}10").number_format = FMT_INR_DEC
        ws.cell(12, col, "=Founder_Inputs!$B$14").number_format = FMT_INR_DEC
        ws.cell(13, col, f"=Monthly_PL!{cl}16" if m == 0 else f"={prev_cl}13+Monthly_PL!{cl}16").number_format = FMT_INR_DEC
        ws.cell(14, col, f"={cl}12+{cl}13").number_format = FMT_INR_DEC
        ws.cell(15, col, f"={cl}11+{cl}14").number_format = FMT_INR_DEC
        ws.cell(16, col, f"={cl}9-{cl}15").number_format = FMT_INR_DEC
        for r_i in range(5, 17):
            ws.cell(r_i, col).border = BOX_BORDER
            if r_i in (9, 11, 14, 15):
                ws.cell(r_i, col).fill = FILL_TOTAL
                ws.cell(r_i, col).font = F_BOLD
            elif r_i >= 6:
                ws.cell(r_i, col).font = F_BODY
    for r_i in range(6, 17):
        ws.cell(r_i, 62, f"=BI{r_i}").number_format = FMT_INR_DEC
        ws.cell(r_i, 62).font = F_BOLD
        ws.cell(r_i, 62).border = BOX_BORDER
    add_loss_cf(ws, "B6:BJ6")
    ws.freeze_panes = "B5"
    set_col_widths(ws, {1: 38, **{c: 13 for c in range(2, 63)}})
    setup_print(ws, landscape=True)

    # -----------------------------------------------------------------------
    # 14. ANNUAL_STATEMENTS
    # -----------------------------------------------------------------------
    ws = sheets["Annual_Statements"]
    style_banner(ws, "ANNUAL FINANCIAL STATEMENTS (INDIAN FY 2027-28 TO FY 2031-32)", "Selected Scenario Annual Rollups in INR and INR Lakh", max_col=9)
    headers_ann = ["Metric", "FY 2027-28 (Y1)", "FY 2028-29 (Y2)", "FY 2029-30 (Y3)", "FY 2030-31 (Y4)", "FY 2031-32 (Y5)", "5-Yr Total (INR)", "5-Yr Total (INR Lakh)"]
    for j, h in enumerate(headers_ann, start=1):
        ws.cell(4, j, h)
    style_table_header(ws, 4, 1, 8)

    ann_specs = [
        ("Earned Service Revenue", "Monthly_PL", 6, "sum"),
        ("Variable Delivery & Gateway Fees", "Opex_Schedule", 16, "sum"),
        ("Fixed Cash Operating Expenses", "Opex_Schedule", 13, "sum"),
        ("Bad Debt Write-offs", "Opex_Schedule", 17, "sum"),
        ("Depreciation", "Opex_Schedule", 18, "sum"),
        ("Total Operating Expenses", "Opex_Schedule", 19, "sum"),
        ("Operating Profit / (Loss)", "Monthly_PL", 14, "sum"),
        ("Economic Profit / (Loss)", "Monthly_PL", 18, "sum"),
        ("Cash Receipts", "Monthly_CF", 6, "sum"),
        ("Operating Cash Flow (OCF)", "Monthly_CF", 9, "sum"),
        ("Capital Expenditure (Capex)", "Capex_WC_Tax_Funding", 7, "sum"),
        ("Free Cash Flow (OCF - Capex)", "Monthly_CF", 13, "sum"),
        ("Closing Cash Balance (Unfunded)", "Monthly_CF", 18, "last"),
        ("Closing Accounts Receivable", "Monthly_BS", 7, "last"),
        ("Closing Net Equipment", "Monthly_BS", 8, "last"),
        ("Closing Deferred Revenue", "Monthly_BS", 10, "last"),
        ("Closing Retained Earnings", "Monthly_BS", 13, "last"),
        ("Closing Active Accounts", "Market_and_Funnel", 83, "last"),
    ]
    for idx, (lbl, sh, row_ref, agg) in enumerate(ann_specs, start=5):
        ws.cell(idx, 1, lbl).font = F_BOLD if "Profit" in lbl or "Total" in lbl or "Closing Cash" in lbl else F_BODY
        ws.cell(idx, 1).border = BOX_BORDER
        for yr in range(5):
            c_start = get_column_letter(2 + yr * 12)
            c_end = get_column_letter(13 + yr * 12)
            formula = f"=SUM({sh}!{c_start}{row_ref}:{c_end}{row_ref})" if agg == "sum" else f"={sh}!{c_end}{row_ref}"
            c = ws.cell(idx, 2 + yr, formula)
            c.number_format = FMT_DEC2 if "Active" in lbl else FMT_INR_DEC
            c.border = BOX_BORDER
            c.font = F_BOLD if "Profit" in lbl or "Total" in lbl or "Closing Cash" in lbl else F_BODY
        tot_formula = "=SUM(B{r}:F{r})".format(r=idx) if agg == "sum" else f"=F{idx}"
        ct = ws.cell(idx, 7, tot_formula)
        ct.number_format = FMT_DEC2 if "Active" in lbl else FMT_INR_DEC
        ct.font = F_BOLD
        ct.border = BOX_BORDER
        cl_lakh = ws.cell(idx, 8, f"=G{idx}/100000" if "Active" not in lbl else None)
        if "Active" not in lbl:
            cl_lakh.number_format = FMT_LAKH
        cl_lakh.font = F_BOLD
        cl_lakh.border = BOX_BORDER
    add_loss_cf(ws, "B11:H12")
    add_loss_cf(ws, "B17:H17")
    set_col_widths(ws, {1: 36, 2: 16, 3: 16, 4: 16, 5: 16, 6: 16, 7: 18, 8: 18})
    setup_print(ws, landscape=True)

    # -----------------------------------------------------------------------
    # 15. ALL_SCENARIOS_ENGINE (Downside, Base, Upside, Bootstrap in parallel)
    # -----------------------------------------------------------------------
    ws = sheets["All_Scenarios_Engine"]
    style_banner(ws, "FOUR-SCENARIO PARALLEL ENGINE (RECONCILIATION & COMPARISON BACKBONE)", "Live Formula Engine for Downside, Base, Upside & Bootstrap (66 Cycles + 60 Months Each)", max_col=62)

    # Block layout per scenario:
    # For s_idx in 0..3 (Downside=Col D, Base=Col E, Upside=Col F, Bootstrap=Col G on Assumptions):
    # Each scenario gets:
    # - 66 cycle rows (start_row = 5 + s_idx * 90 .. +65) -> rows 5..70, 95..160, 185..250, 275..340
    # - 18 monthly rows (start_row + 68 .. +85) -> e.g. for Downside: 73..90; Base: 163..180?
    # Wait: earlier in Capex_WC_Tax_Funding we referenced All_Scenarios_Engine!{cl}146 for Base closing cash!
    # Let's make sure we know the EXACT row number of Base closing cash and put it cleanly in a deterministic block!
    # Let's use stride = 95 rows per scenario:
    # s_idx = 0 (Downside): cycles rows 5..70, monthly rows 73..93 (closing cash = row 88)
    # s_idx = 1 (Base):     cycles rows 100..165, monthly rows 168..188 (closing cash = row 183)
    # s_idx = 2 (Upside):   cycles rows 195..260, monthly rows 263..283 (closing cash = row 278)
    # s_idx = 3 (Bootstrap):cycles rows 290..355, monthly rows 358..378 (closing cash = row 373)
    # Let's update Capex_WC_Tax_Funding row 13 reference to All_Scenarios_Engine!{cl}183!
    for m in range(60):
        col = 2 + m
        cl = get_column_letter(col)
        sheets["Capex_WC_Tax_Funding"].cell(13, col, f"=All_Scenarios_Engine!{cl}183")

    scen_col_map = {"Downside": "D", "Base": "E", "Upside": "F", "Bootstrap": "G"}
    scen_monthly_base_row = {}

    for s_idx, s_name in enumerate(SCENARIOS):
        sc_col = scen_col_map[s_name]
        def sdrv(name, sc=sc_col):
            return f"Assumptions!${sc}${driver_row[name]}"

        base_r = 5 + s_idx * 95
        ws.cell(base_r - 1, 1, f"SCENARIO: {s_name.upper()}").font = F_H1
        # Cycle headers
        for j, h in enumerate(["Cycle", "Start", "EndExcl", "Month", "Amp", "Contacts", "Qual", "Prop", "Won", "TgtCyc", "Pipe", "Exp", "Ren", "New", "Active", "Bill", "Due", "CashExp", "Writeoff"], start=1):
            ws.cell(base_r, j, h).font = F_BOLD

        c_start_r = base_r + 1
        c_end_r = c_start_r + 65
        for c_idx in range(66):
            r = c_start_r + c_idx
            ws.cell(r, 1, c_idx)
            ws.cell(r, 2, f"={sdrv('start')}+A{r}*28").number_format = FMT_DATE
            ws.cell(r, 3, f"=B{r}+28").number_format = FMT_DATE
            ws.cell(r, 4, f"=MONTH(B{r})")
            ws.cell(r, 5, f"=IF(OR(D{r}=4,D{r}=5,D{r}=6,D{r}=7),1,IF(OR(D{r}=11,D{r}=12,D{r}=1,D{r}=2),-1,0))")
            prior_u = f"SUM($F${c_start_r}:F{r-1})" if c_idx > 0 else "0"
            ws.cell(r, 6, f"=IF(A{r}>={sdrv('pilot')},MIN({sdrv('pool')}-{prior_u},{sdrv('contacts')}*(1+E{r}*{sdrv('season')})),0)")
            ws.cell(r, 7, f"=F{r}*{sdrv('qual')}")
            ws.cell(r, 8, f"=G{r}*{sdrv('proposal')}")
            ws.cell(r, 9, f"=H{r}*{sdrv('win')}")
            ws.cell(r, 10, f"=A{r}+INT({sdrv('delay')})")
            ws.cell(r, 11, f"=SUMIFS($I${c_start_r}:$I${c_end_r},$J${c_start_r}:$J${c_end_r},A{r})")
            ws.cell(r, 12, f"=O{r-1}" if c_idx > 0 else 0)
            ws.cell(r, 13, f"=L{r}*{sdrv('renew')}")
            ws.cell(r, 14, f"=MIN(K{r},{sdrv('slots')}-M{r})")
            ws.cell(r, 15, f"=M{r}+N{r}")
            ws.cell(r, 16, f"=O{r}*{sdrv('price')}*(1-{sdrv('discount')})*(1-{sdrv('credit')})")
            ws.cell(r, 17, f"=B{r}+INT({sdrv('lag')})").number_format = FMT_DATE
            ws.cell(r, 18, f"=P{r}*(1-{sdrv('loss')})")
            ws.cell(r, 19, f"=P{r}*{sdrv('loss')}")

        # Monthly block: rows base_r + 68 .. base_r + 88
        m_base = base_r + 68
        scen_monthly_base_row[s_name] = m_base
        # Row offsets from m_base:
        # +0: Month #
        # +1: Month Start
        # +2: Month End Excl
        # +3: Revenue
        # +4: Receipts
        # +5: Writeoff
        # +6: Fixed
        # +7: Variable
        # +8: Capex
        # +9: Equipment Closing
        # +10: Dep
        # +11: Opex
        # +12: Profit
        # +13: Economic
        # +14: OCF
        # +15: Cash Closing
        # +16: AR Closing
        # +17: Deferred Closing
        # +18: Retained Closing
        # +19: Active Closing
        # +20: Billings
        m_labels = [
            (0, "Month #"), (1, "Start"), (2, "EndExcl"), (3, "Revenue"), (4, "Receipts"),
            (5, "Writeoff"), (6, "Fixed"), (7, "Variable"), (8, "Capex"), (9, "Equipment"),
            (10, "Dep"), (11, "Opex"), (12, "Profit"), (13, "Economic"), (14, "OCF"),
            (15, "Cash"), (16, "AR"), (17, "Deferred"), (18, "Retained"), (19, "Active"), (20, "Billings")
        ]
        for off, lbl in m_labels:
            ws.cell(m_base + off, 1, f"{s_name}: {lbl}").font = F_BOLD

        fixed_expr = f"({sdrv('host')}*{sdrv('fx')}+{sdrv('payroll')}*(1+{sdrv('load')})+{sdrv('catalogue')}+{sdrv('marketing')}+{sdrv('admin')})*(1+{sdrv('buffer')})"
        for m in range(60):
            col = 2 + m
            cl = get_column_letter(col)
            prev_cl = get_column_letter(col - 1) if m > 0 else None
            ws.cell(m_base + 0, col, m + 1)
            ws.cell(m_base + 1, col, f"=EDATE({sdrv('start')},{m})").number_format = FMT_DATE
            ws.cell(m_base + 2, col, f"=EDATE({sdrv('start')},{m+1})").number_format = FMT_DATE

            ms = f"{cl}${m_base+1}"
            me = f"{cl}${m_base+2}"
            min_e = f"(($C${c_start_r}:$C${c_end_r}<{me})*$C${c_start_r}:$C${c_end_r}+($C${c_start_r}:$C${c_end_r}>={me})*{me})"
            max_s = f"(($B${c_start_r}:$B${c_end_r}>{ms})*$B${c_start_r}:$B${c_end_r}+($B${c_start_r}:$B${c_end_r}<={ms})*{ms})"
            ov = f"({min_e}>{max_s})*({min_e}-{max_s})"

            ws.cell(m_base + 3, col, f"=SUMPRODUCT($P${c_start_r}:$P${c_end_r}/28,{ov})")
            ws.cell(m_base + 4, col, f'=SUMIFS($R${c_start_r}:$R${c_end_r},$Q${c_start_r}:$Q${c_end_r},">="&{ms},$Q${c_start_r}:$Q${c_end_r},"<"&{me})')
            ws.cell(m_base + 5, col, f'=SUMIFS($S${c_start_r}:$S${c_end_r},$Q${c_start_r}:$Q${c_end_r},">="&{ms},$Q${c_start_r}:$Q${c_end_r},"<"&{me})')
            ws.cell(m_base + 6, col, f"={fixed_expr}")
            starts_in_m = f'(SUMIFS($M${c_start_r}:$M${c_end_r},$B${c_start_r}:$B${c_end_r},">="&{ms},$B${c_start_r}:$B${c_end_r},"<"&{me})+SUMIFS($N${c_start_r}:$N${c_end_r},$B${c_start_r}:$B${c_end_r},">="&{ms},$B${c_start_r}:$B${c_end_r},"<"&{me}))'
            ws.cell(m_base + 7, col, f"={starts_in_m}*{sdrv('delivery')}+{cl}{m_base+4}*{sdrv('fee')}")
            ws.cell(m_base + 8, col, f"={sdrv('capex')}" if m == 0 else 0)
            prev_eq = "0" if m == 0 else f"{prev_cl}{m_base+9}"
            ws.cell(m_base + 10, col, f"=MIN({prev_eq}+{cl}{m_base+8},{sdrv('capex')}/{sdrv('life')})")
            ws.cell(m_base + 9, col, f"={prev_eq}+{cl}{m_base+8}-{cl}{m_base+10}")
            ws.cell(m_base + 11, col, f"={cl}{m_base+6}+{cl}{m_base+7}+{cl}{m_base+10}+{cl}{m_base+5}")
            ws.cell(m_base + 12, col, f"={cl}{m_base+3}-{cl}{m_base+11}")
            ws.cell(m_base + 13, col, f"={cl}{m_base+12}-{sdrv('founder')}")
            ws.cell(m_base + 14, col, f"={cl}{m_base+4}-{cl}{m_base+6}-{cl}{m_base+7}")
            prev_cash = sdrv('opening') if m == 0 else f"{prev_cl}{m_base+15}"
            ws.cell(m_base + 15, col, f"={prev_cash}+{cl}{m_base+14}-{cl}{m_base+8}")
            ws.cell(m_base + 20, col, f'=SUMIFS($P${c_start_r}:$P${c_end_r},$B${c_start_r}:$B${c_end_r},">="&{ms},$B${c_start_r}:$B${c_end_r},"<"&{me})')
            prev_ar = "0" if m == 0 else f"{prev_cl}{m_base+16}"
            ws.cell(m_base + 16, col, f"={prev_ar}+{cl}{m_base+20}-{cl}{m_base+4}-{cl}{m_base+5}")
            prev_def = "0" if m == 0 else f"{prev_cl}{m_base+17}"
            ws.cell(m_base + 17, col, f"={prev_def}+{cl}{m_base+20}-{cl}{m_base+3}")
            prev_ret = "0" if m == 0 else f"{prev_cl}{m_base+18}"
            ws.cell(m_base + 18, col, f"={prev_ret}+{cl}{m_base+12}")
            ws.cell(m_base + 19, col, f'=IFERROR(INDEX($O${c_start_r}:$O${c_end_r},COUNTIFS($B${c_start_r}:$B${c_end_r},"<"&{me})),0)')

    # -----------------------------------------------------------------------
    # 16. UNIT_ECONOMICS_BE
    # -----------------------------------------------------------------------
    ws = sheets["Unit_Economics_BE"]
    style_banner(ws, "UNIT ECONOMICS, BREAK-EVEN ANALYSIS & FUNDING RUNWAY", "Selected Scenario Contribution Margin, Capacity Constraints & Runway", max_col=5)
    ws.cell(4, 1, "Metric")
    ws.cell(4, 2, "Value")
    ws.cell(4, 3, "Unit")
    ws.cell(4, 4, "Formula / Basis & Interpretation")
    style_table_header(ws, 4, 1, 4)

    ue_rows = [
        ("List Price per 28-Day Package", f"={drv('price')}", "INR / 28 days", "A6-001"),
        ("Net Realizable Price (After Discount & Credit)", f"={drv('price')}*(1-{drv('discount')})*(1-{drv('credit')})", "INR / 28 days", "price * (1-discount) * (1-credit)"),
        ("Expected Bad Debt Loss per Package", f"=B6*{drv('loss')}", "INR / 28 days", "net_price * loss"),
        ("Expected Gateway Fee per Package", f"=(B6-B7)*{drv('fee')}", "INR / 28 days", "collected * fee"),
        ("Variable Contractor Delivery Cost", f"={drv('delivery')}", "INR / 28 days", "A6-014"),
        ("Contribution Margin per Paid Start (CM)", "=B6-B7-B8-B9", "INR / 28 days", "F18 denominator; excludes common overhead"),
        ("Contribution Margin % of Net Price", "=IF(B6>0,B10/B6,0)", "%", "CM / Net Realizable Price"),
        ("Monthly Fixed Cash + M1 Depreciation", "=Opex_Schedule!B13+Opex_Schedule!B18", "INR / month", "Fixed cash opex + monthly dep"),
        ("28-Day Equivalent Fixed + Dep Cost", "=B12*28/(365.25/12)", "INR / 28 days", "Calendar-month to 28-day normalization"),
        ("Break-Even Paying Institutions (Continuous)", '=IF(B10>0,CEILING(B13/B10,1),"UNREACHABLE")', "Institutions", "F18: CEILING((fixed+dep)*28/(365.25/12)/CM)"),
        ("Available Delivery Capacity (Slots)", f"={drv('slots')}", "Institutions", "A6-009; unvalidated ceiling"),
        ("Capacity Surplus / (Shortfall)", '=IF(ISNUMBER(B14),B15-B14,"N/A")', "Institutions", "Negative = structural capacity shortfall"),
        ("Required Net Price at Available Capacity", f'=IF(B15>0,(B13/B15+{drv("delivery")})/((1-{drv("loss")})*(1-{drv("fee")})),0)', "INR / 28 days", "Before founder pay; exceeds trial prices in Base"),
        ("Required List Price at Capacity (Grossed Up)", f'=IF((1-{drv("discount")})*(1-{drv("credit")})>0,B17/((1-{drv("discount")})*(1-{drv("credit")})),0)', "INR / 28 days", "Grossed up for discount and performance credit"),
        ("Month-1 Capital Required (Incl. Reserve)", "=MAX(0,Monthly_CF!B19-Monthly_CF!B18)", "INR", "reserve - M1 closing cash"),
        ("Peak Reserve-Adjusted Funding Gap", "=MAX(0,Monthly_CF!BJ20)", "INR", "F17: max(reserve - closing cash) over 60 mos"),
        ("Peak Funding Month", "=MATCH(MAX(Monthly_CF!B20:BI20),Monthly_CF!B20:BI20,0)", "Month #", "Month of lowest closing cash"),
        ("First Month of Operating Profit", '=IFERROR(MATCH(TRUE,INDEX(Monthly_PL!B14:BI14>0,0),0),"None")', "Month #", "First month with EBIT > 0"),
        ("First Month of Positive OCF", '=IFERROR(MATCH(TRUE,INDEX(Monthly_CF!B9:BI9>0,0),0),"None")', "Month #", "First month with OCF > 0"),
        ("Cumulative Cash Recovery Month", '=IFERROR(MATCH(TRUE,INDEX(Monthly_CF!B18:BI18>0,0),0),"None")', "Month #", "First month closing cash > 0"),
        ("Complete Months Above Reserve (Runway)", '=IF(Founder_Inputs!B8<Monthly_CF!B19,0,IFERROR(MATCH("BREACH",Monthly_CF!B21:BI21,0)-1,60))', "Months", "0 if opening cash < reserve (all 4 zero-opening cases)"),
    ]
    for idx, (lbl, form, unit, note) in enumerate(ue_rows, start=5):
        ws.cell(idx, 1, lbl).font = F_BOLD if idx in (10, 14, 16, 17, 20, 25) else F_BODY
        c = ws.cell(idx, 2, form)
        c.font = F_BOLD if idx in (10, 14, 16, 17, 20, 25) else F_BODY
        if unit == "%":
            c.number_format = FMT_PCT
        elif "INR" in unit:
            c.number_format = FMT_INR_DEC
        elif unit in ("Institutions", "Month #", "Months"):
            c.number_format = FMT_INT
        ws.cell(idx, 3, unit).alignment = AL_CENTER
        ws.cell(idx, 4, note).font = F_MUTED
        for col in range(1, 5):
            ws.cell(idx, col).border = BOX_BORDER
    add_loss_cf(ws, "B16:B16")
    set_col_widths(ws, {1: 44, 2: 18, 3: 16, 4: 48})

    # -----------------------------------------------------------------------
    # 17. SENSITIVITY (Live 21-variant formula engine + clean summary table)
    # -----------------------------------------------------------------------
    ws = sheets["Sensitivity"]
    style_banner(ws, "SENSITIVITY ANALYSIS (LIVE FORMULA ENGINE ON BASE CASE)", "12 Single-Driver Variants + 3x3 Price x Renewal Grid (Peak Reserve-Adjusted Gap in INR)", max_col=8)
    ws.cell(4, 1, "A. SINGLE-DRIVER SENSITIVITY (HOLDING OTHER BASE INPUTS FIXED)").font = F_H1
    for j, h in enumerate(["Driver", "Base Value", "Stressed Value", "Peak Gap (INR)", "Peak Gap (INR Lakh)", "Delta vs Base (INR)", "A6 Reference (INR)", "Diff"], start=1):
        ws.cell(5, j, h)
    style_table_header(ws, 5, 1, 8)

    # We'll place the 21 live 66-cycle + 60-month mini-models starting at row 35 (12 single + 9 grid)
    # so every cell in Sensitivity is 100% live-formula-driven!
    single_stresses = [
        ("price", 6000), ("win", 0.45), ("delay", 3), ("renew", 0.75),
        ("lag", 56), ("credit", 0.10), ("catalogue", 9000), ("payroll", 48000),
        ("host", 120.2), ("marketing", 10000), ("season", 0.5), ("contacts", 12),
    ]
    grid_stresses = [(p_val, r_val) for p_val in (3000, 4500, 6000) for r_val in (0.25, 0.55, 0.82)]

    # Base Peak cell on All_Scenarios_Engine (Base reserve - min(Base cash))
    base_peak_formula = f"=MAX(0,Assumptions!$E${driver_row['reserve']}-MIN(All_Scenarios_Engine!B183:BI183))"

    # Helper to compute summary peak for a sensitivity block starting at row_b
    for idx, (drv_name, s_val) in enumerate(single_stresses):
        r = 6 + idx
        calc_row = 36 + idx * 70  # Wait: 21 * 70 = 1470 rows, very fast in Excel!
        # Peak gap formula in calc_row + 68 (closing cash row)
        ws.cell(r, 1, drv_name).font = F_BOLD
        ws.cell(r, 2, f"=Assumptions!$E${driver_row[drv_name]}").number_format = FMT_DEC2
        ws.cell(r, 3, s_val).number_format = FMT_DEC2
        ws.cell(r, 3).fill = FILL_INPUT_EDIT
        ws.cell(r, 3).font = F_INPUT
        ws.cell(r, 3).protection = UNLOCKED
        ws.cell(r, 4, f"=MAX(0,Assumptions!$E${driver_row['reserve']}-MIN(B{calc_row+68}:BI{calc_row+68}))").number_format = FMT_INR_DEC
        ws.cell(r, 5, f"=D{r}/100000").number_format = FMT_LAKH
        ws.cell(r, 6, f"=D{r}-MAX(0,Assumptions!$E${driver_row['reserve']}-MIN(All_Scenarios_Engine!B183:BI183))").number_format = FMT_INR_DEC
        ref_val = float(ref_sens[idx]["peak"])
        ws.cell(r, 7, ref_val).number_format = FMT_INR_DEC
        ws.cell(r, 8, f"=D{r}-G{r}").number_format = FMT_INR_DEC
        for col in range(1, 9):
            ws.cell(r, col).border = BOX_BORDER

    ws.cell(19, 1, "B. TWO-VARIABLE SENSITIVITY GRID: PRICE x RENEWAL RATE (PEAK GAP IN INR)").font = F_H1
    ws.cell(20, 1, "Price \\ Renewal")
    ws.cell(20, 2, 0.25).number_format = FMT_PCT
    ws.cell(20, 3, 0.55).number_format = FMT_PCT
    ws.cell(20, 4, 0.82).number_format = FMT_PCT
    style_table_header(ws, 20, 1, 4)
    for p_i, p_val in enumerate((3000, 4500, 6000)):
        r = 21 + p_i
        ws.cell(r, 1, p_val).number_format = FMT_INR
        ws.cell(r, 1).font = F_BOLD
        ws.cell(r, 1).border = BOX_BORDER
        for r_i, r_val in enumerate((0.25, 0.55, 0.82)):
            g_idx = 12 + p_i * 3 + r_i
            calc_row = 36 + g_idx * 70
            c = ws.cell(r, 2 + r_i, f"=MAX(0,Assumptions!$E${driver_row['reserve']}-MIN(B{calc_row+68}:BI{calc_row+68}))")
            c.number_format = FMT_INR_DEC
            c.border = BOX_BORDER
            if p_val == 4500 and r_val == 0.55:
                c.fill = FILL_LIGHT_GREEN
                c.font = F_BOLD

    # Build the 21 live calculation blocks below row 35 (rows 36..1505)
    ws.cell(34, 1, "C. LIVE SENSITIVITY CALCULATION BLOCKS (21 VARIANTS — AUDITABLE FORMULA ENGINE)").font = F_H2
    for v_idx in range(21):
        calc_row = 36 + v_idx * 70
        overrides = {}
        if v_idx < 12:
            d_name, _ = single_stresses[v_idx]
            overrides[d_name] = f"$C${6 + v_idx}"
            lbl = f"Sens {v_idx+1}: {d_name}"
        else:
            p_i = (v_idx - 12) // 3
            r_i = (v_idx - 12) % 3
            overrides["price"] = f"$A${21 + p_i}"
            overrides["renew"] = f"${get_column_letter(2 + r_i)}$20"
            lbl = f"Grid {v_idx-11}: price x renew"
        ws.cell(calc_row - 1, 1, lbl).font = F_MUTED

        def vdrv(name, ov=overrides):
            return ov[name] if name in ov else f"Assumptions!$E${driver_row[name]}"

        c_s = calc_row
        c_e = calc_row + 65
        for c_idx in range(66):
            rr = c_s + c_idx
            ws.cell(rr, 1, c_idx)
            ws.cell(rr, 2, f"={vdrv('start')}+A{rr}*28")
            ws.cell(rr, 3, f"=B{rr}+28")
            ws.cell(rr, 4, f"=MONTH(B{rr})")
            ws.cell(rr, 5, f"=IF(OR(D{rr}=4,D{rr}=5,D{rr}=6,D{rr}=7),1,IF(OR(D{rr}=11,D{rr}=12,D{rr}=1,D{rr}=2),-1,0))")
            prior_u = f"SUM($F${c_s}:F{rr-1})" if c_idx > 0 else "0"
            ws.cell(rr, 6, f"=IF(A{rr}>={vdrv('pilot')},MIN({vdrv('pool')}-{prior_u},{vdrv('contacts')}*(1+E{rr}*{vdrv('season')})),0)")
            ws.cell(rr, 7, f"=F{rr}*{vdrv('qual')}")
            ws.cell(rr, 8, f"=G{rr}*{vdrv('proposal')}")
            ws.cell(rr, 9, f"=H{rr}*{vdrv('win')}")
            ws.cell(rr, 10, f"=A{rr}+INT({vdrv('delay')})")
            ws.cell(rr, 11, f"=SUMIFS($I${c_s}:$I${c_e},$J${c_s}:$J${c_e},A{rr})")
            ws.cell(rr, 12, f"=O{rr-1}" if c_idx > 0 else 0)
            ws.cell(rr, 13, f"=L{rr}*{vdrv('renew')}")
            ws.cell(rr, 14, f"=MIN(K{rr},{vdrv('slots')}-M{rr})")
            ws.cell(rr, 15, f"=M{rr}+N{rr}")
            ws.cell(rr, 16, f"=O{rr}*{vdrv('price')}*(1-{vdrv('discount')})*(1-{vdrv('credit')})")
            ws.cell(rr, 17, f"=B{rr}+INT({vdrv('lag')})")
            ws.cell(rr, 18, f"=P{rr}*(1-{vdrv('loss')})")

        m_r = calc_row + 66  # 66: m_start, 67: m_end, 68: closing_cash
        fixed_ex = f"({vdrv('host')}*{vdrv('fx')}+{vdrv('payroll')}*(1+{vdrv('load')})+{vdrv('catalogue')}+{vdrv('marketing')}+{vdrv('admin')})*(1+{vdrv('buffer')})"
        for m in range(60):
            col = 2 + m
            cl = get_column_letter(col)
            prev_cl = get_column_letter(col - 1) if m > 0 else None
            ws.cell(m_r, col, f"=EDATE({vdrv('start')},{m})")
            ws.cell(m_r + 1, col, f"=EDATE({vdrv('start')},{m+1})")
            ms = f"{cl}${m_r}"
            me = f"{cl}${m_r+1}"
            rcpt = f'SUMIFS($R${c_s}:$R${c_e},$Q${c_s}:$Q${c_e},">="&{ms},$Q${c_s}:$Q${c_e},"<"&{me})'
            starts_m = f'(SUMIFS($M${c_s}:$M${c_e},$B${c_s}:$B${c_e},">="&{ms},$B${c_s}:$B${c_e},"<"&{me})+SUMIFS($N${c_s}:$N${c_e},$B${c_s}:$B${c_e},">="&{ms},$B${c_s}:$B${c_e},"<"&{me}))'
            var_c = f"({starts_m}*{vdrv('delivery')}+{rcpt}*{vdrv('fee')})"
            capex_m = vdrv('capex') if m == 0 else "0"
            prev_c = vdrv('opening') if m == 0 else f"{prev_cl}{m_r+2}"
            ws.cell(m_r + 2, col, f"={prev_c}+{rcpt}-{fixed_ex}-{var_c}-{capex_m}")

    set_col_widths(ws, {1: 24, 2: 16, 3: 16, 4: 18, 5: 16, 6: 18, 7: 18, 8: 14})

    # -----------------------------------------------------------------------
    # 18. SCENARIO_COMPARISON
    # -----------------------------------------------------------------------
    ws = sheets["Scenario_Comparison"]
    style_banner(ws, "FIVE-YEAR SCENARIO COMPARISON (ALL A6 SCENARIOS + CUSTOM)", "Reconciled Side-by-Side Comparison (INR & INR Lakh)", max_col=7)
    for j, h in enumerate(["Metric", "Unit", "Downside", "Base", "Upside", "Bootstrap", "Custom (Active)"], start=1):
        ws.cell(4, j, h)
    style_table_header(ws, 4, 1, 7)

    comp_metrics = [
        ("Five-Year Earned Revenue", "INR", 3, "sum"),
        ("Five-Year Operating Expense", "INR", 11, "sum"),
        ("Average Monthly Operating Expense", "INR/mo", 11, "avg"),
        ("Five-Year Operating Profit / (Loss)", "INR", 12, "sum"),
        ("Five-Year Economic Profit / (Loss)", "INR", 13, "sum"),
        ("Five-Year Operating Cash Flow", "INR", 14, "sum"),
        ("Five-Year Capex", "INR", 8, "sum"),
        ("Closing Cash (Month 60, Unfunded)", "INR", 15, "last"),
        ("Month-1 Capital Incl. Reserve", "INR", "m1_cap", "special"),
        ("Peak Reserve-Adjusted Funding Gap", "INR", "peak", "special"),
        ("Peak Funding Month", "Month #", "peak_m", "special"),
        ("Contribution Margin per Start", "INR", "cm", "special"),
        ("Break-Even Paying Institutions", "Institutions", "be", "special"),
        ("Delivery Capacity (Slots)", "Slots", "slots", "special"),
        ("First Profitable Month", "Month #", "fp", "special"),
        ("First Positive OCF Month", "Month #", "focf", "special"),
        ("Cash Recovery Month", "Month #", "rec", "special"),
    ]
    for idx, (lbl, unit, off, kind) in enumerate(comp_metrics, start=5):
        ws.cell(idx, 1, lbl).font = F_BOLD
        ws.cell(idx, 2, unit).alignment = AL_CENTER
        for s_i, s_name in enumerate(SCENARIOS):
            sc_col = scen_col_map[s_name]
            mb = scen_monthly_base_row[s_name]
            def sd(n, sc=sc_col):
                return f"Assumptions!${sc}${driver_row[n]}"
            if kind == "sum":
                f_str = f"=SUM(All_Scenarios_Engine!B{mb+off}:BI{mb+off})"
            elif kind == "avg":
                f_str = f"=AVERAGE(All_Scenarios_Engine!B{mb+off}:BI{mb+off})"
            elif kind == "last":
                f_str = f"=All_Scenarios_Engine!BI{mb+off}"
            elif off == "m1_cap":
                f_str = f"=MAX(0,{sd('reserve')}-All_Scenarios_Engine!B{mb+15})"
            elif off == "peak":
                f_str = f"=MAX(0,{sd('reserve')}-MIN(All_Scenarios_Engine!B{mb+15}:BI{mb+15}))"
            elif off == "peak_m":
                f_str = f"=MATCH(MIN(All_Scenarios_Engine!B{mb+15}:BI{mb+15}),All_Scenarios_Engine!B{mb+15}:BI{mb+15},0)"
            elif off == "cm":
                f_str = f"={sd('price')}*(1-{sd('discount')})*(1-{sd('credit')})*(1-{sd('loss')})*(1-{sd('fee')})-{sd('delivery')}"
            elif off == "be":
                f_str = f'=CEILING((All_Scenarios_Engine!B{mb+6}+{sd("capex")}/{sd("life")})*28/(365.25/12)/({sd("price")}*(1-{sd("discount")})*(1-{sd("credit")})*(1-{sd("loss")})*(1-{sd("fee")})-{sd("delivery")}),1)'
            elif off == "slots":
                f_str = f"={sd('slots')}"
            elif off == "fp":
                f_str = f'=IFERROR(MATCH(TRUE,INDEX(All_Scenarios_Engine!B{mb+12}:BI{mb+12}>0,0),0),"None")'
            elif off == "focf":
                f_str = f'=IFERROR(MATCH(TRUE,INDEX(All_Scenarios_Engine!B{mb+14}:BI{mb+14}>0,0),0),"None")'
            elif off == "rec":
                f_str = f'=IFERROR(MATCH(TRUE,INDEX(All_Scenarios_Engine!B{mb+15}:BI{mb+15}>0,0),0),"None")'
            c = ws.cell(idx, 3 + s_i, f_str)
            c.number_format = FMT_INR_DEC if "INR" in unit else FMT_INT
            c.border = BOX_BORDER
            c.font = F_BODY

        # Custom (Active) column G (col 7)
        cust_map = {
            3: "=Monthly_PL!BJ6",
            11: "=Opex_Schedule!BJ19",
            12: "=Monthly_PL!BJ14",
            13: "=Monthly_PL!BJ18",
            14: "=Monthly_CF!BJ9",
            8: "=Capex_WC_Tax_Funding!BJ7",
            15: "=Monthly_CF!BJ18",
            "m1_cap": "=Unit_Economics_BE!B19",
            "peak": "=Unit_Economics_BE!B20",
            "peak_m": "=Unit_Economics_BE!B21",
            "cm": "=Unit_Economics_BE!B10",
            "be": "=Unit_Economics_BE!B14",
            "slots": "=Unit_Economics_BE!B15",
            "fp": "=Unit_Economics_BE!B22",
            "focf": "=Unit_Economics_BE!B23",
            "rec": "=Unit_Economics_BE!B24",
        }
        if kind == "avg":
            cf_str = "=Opex_Schedule!BJ19/60"
        else:
            cf_str = cust_map[off]
        cg = ws.cell(idx, 7, cf_str)
        cg.number_format = FMT_INR_DEC if "INR" in unit else FMT_INT
        cg.border = BOX_BORDER
        cg.font = F_BOLD
        ws.cell(idx, 1).border = BOX_BORDER
        ws.cell(idx, 2).border = BOX_BORDER
    add_loss_cf(ws, "C8:G9")
    add_loss_cf(ws, "C12:G12")
    set_col_widths(ws, {1: 38, 2: 12, 3: 18, 4: 18, 5: 18, 6: 18, 7: 18})

    # -----------------------------------------------------------------------
    # 19. CHART_DATA
    # -----------------------------------------------------------------------
    ws = sheets["Chart_Data"]
    style_banner(ws, "FINANCIAL CHART DATA & A8/H4 VISUALIZATION TABLES", "Live Formula-Linked Series for Dashboard & Approved DPR Visuals (V3–V16)", max_col=12)
    ws.cell(4, 1, "A. ACTIVE SCENARIO ANNUAL P&L & CASH FLOW (FOR DASHBOARD CHARTS 1 & 2)").font = F_H1
    for j, h in enumerate(["Financial Year", "Earned Revenue", "Total Opex", "Operating Profit", "Economic Profit", "OCF", "Closing Cash"], start=1):
        ws.cell(5, j, h)
    style_table_header(ws, 5, 1, 7)
    for yr in range(5):
        r = 6 + yr
        col_l = get_column_letter(2 + yr)
        ws.cell(r, 1, f"FY {2027+yr}-{str(28+yr)[-2:]}").font = F_BOLD
        ws.cell(r, 2, f"=Annual_Statements!{col_l}5").number_format = FMT_INR_DEC
        ws.cell(r, 3, f"=Annual_Statements!{col_l}10").number_format = FMT_INR_DEC
        ws.cell(r, 4, f"=Annual_Statements!{col_l}11").number_format = FMT_INR_DEC
        ws.cell(r, 5, f"=Annual_Statements!{col_l}12").number_format = FMT_INR_DEC
        ws.cell(r, 6, f"=Annual_Statements!{col_l}14").number_format = FMT_INR_DEC
        ws.cell(r, 7, f"=Annual_Statements!{col_l}17").number_format = FMT_INR_DEC
        for c in range(1, 8):
            ws.cell(r, c).border = BOX_BORDER

    ws.cell(12, 1, "B. ACTIVE SCENARIO MONTHLY CASH & RESERVE FLOOR (60 MONTHS — FOR DASHBOARD CHART 3)").font = F_H1
    for j, h in enumerate(["Month #", "Period", "Earned Revenue", "Total Opex", "Operating Profit", "OCF", "Closing Cash", "Reserve Floor", "Active Accounts", "Capacity Slots"], start=1):
        ws.cell(13, j, h)
    style_table_header(ws, 13, 1, 10)
    for m in range(60):
        r = 14 + m
        cl = get_column_letter(2 + m)
        ws.cell(r, 1, m + 1).alignment = AL_CENTER
        ws.cell(r, 2, f"=Monthly_PL!{cl}5").number_format = "yyyy-mm"
        ws.cell(r, 3, f"=Monthly_PL!{cl}6").number_format = FMT_INR_DEC
        ws.cell(r, 4, f"=Opex_Schedule!{cl}19").number_format = FMT_INR_DEC
        ws.cell(r, 5, f"=Monthly_PL!{cl}14").number_format = FMT_INR_DEC
        ws.cell(r, 6, f"=Monthly_CF!{cl}9").number_format = FMT_INR_DEC
        ws.cell(r, 7, f"=Monthly_CF!{cl}18").number_format = FMT_INR_DEC
        ws.cell(r, 8, f"=Monthly_CF!{cl}19").number_format = FMT_INR_DEC
        ws.cell(r, 9, f"=Market_and_Funnel!{cl}83").number_format = FMT_DEC2
        ws.cell(r, 10, f"=Market_and_Funnel!{cl}84").number_format = FMT_DEC2
        for c in range(1, 11):
            ws.cell(r, c).border = BOX_BORDER

    ws.cell(75, 1, "C. SCENARIO COMPARISON CHART TABLE (FOR DASHBOARD CHART 4)").font = F_H1
    for j, h in enumerate(["Scenario", "5-Yr Revenue", "5-Yr Opex", "5-Yr Operating Profit", "Peak Funding Gap"], start=1):
        ws.cell(76, j, h)
    style_table_header(ws, 76, 1, 5)
    for idx, s_name in enumerate(SCENARIOS):
        r = 77 + idx
        sc_col = get_column_letter(3 + idx)
        ws.cell(r, 1, s_name).font = F_BOLD
        ws.cell(r, 2, f"=Scenario_Comparison!{sc_col}5").number_format = FMT_INR_DEC
        ws.cell(r, 3, f"=Scenario_Comparison!{sc_col}6").number_format = FMT_INR_DEC
        ws.cell(r, 4, f"=Scenario_Comparison!{sc_col}8").number_format = FMT_INR_DEC
        ws.cell(r, 5, f"=Scenario_Comparison!{sc_col}14").number_format = FMT_INR_DEC
        for c in range(1, 6):
            ws.cell(r, c).border = BOX_BORDER
    set_col_widths(ws, {1: 18, 2: 16, 3: 16, 4: 18, 5: 18, 6: 16, 7: 16, 8: 16, 9: 16, 10: 16})

    # -----------------------------------------------------------------------
    # 20. DASHBOARD (KPIs, Warnings, and 4 Linked Native Excel Charts)
    # -----------------------------------------------------------------------
    ws = sheets["Dashboard"]
    style_banner(
        ws,
        "PATHUP EXECUTIVE FINANCIAL DASHBOARD (HYPOTHETICAL SCENARIOS)",
        "Dynamic Scenario View | All Projections Hypothetical & Subject to A6 Limitations",
        max_col=12,
    )
    ws.merge_cells("A4:L4")
    c_warn = ws.cell(
        4, 1,
        "FEASIBILITY WARNING: All 4 A6 reference scenarios post cumulative 5-year operating losses. Base case has a structural capacity shortfall (20 BE vs 12 slots). Customer WTP, verification labour & actual founder opening balances are UNVALIDATED."
    )
    c_warn.fill = FILL_WARN
    c_warn.font = F_WARN
    c_warn.alignment = AL_LEFT
    ws.row_dimensions[4].height = 28

    ws.cell(6, 1, "ACTIVE SCENARIO:").font = F_BOLD
    c_sel = ws.cell(6, 2, "=Settings_and_Controls!C5")
    c_sel.fill = FILL_LIGHT_GREEN
    c_sel.font = F_H2
    c_sel.alignment = AL_CENTER
    c_sel.border = BOX_BORDER
    ws.cell(6, 3, "Switch scenario on Settings_and_Controls!C5").font = F_MUTED
    ws.cell(6, 8, "Validation Status:").font = F_BOLD
    ws.cell(6, 9, "=Validation_Checks!C4").alignment = AL_CENTER
    ws.cell(6, 9).border = BOX_BORDER
    add_fail_cf(ws, "I6:I6")

    # KPI Grid (Rows 8..15)
    kpis = [
        ("5-Yr Earned Revenue (INR)", "=Annual_Statements!G5", "=Annual_Statements!G5/100000", FMT_INR),
        ("5-Yr Operating Expenses (INR)", "=Annual_Statements!G10", "=Annual_Statements!G10/100000", FMT_INR),
        ("5-Yr Operating Profit / (Loss)", "=Annual_Statements!G11", "=Annual_Statements!G11/100000", FMT_INR),
        ("Avg Monthly Operating Expense", "=Opex_Schedule!BJ19/60", "=Opex_Schedule!BJ19/60/100000", FMT_INR),
        ("Month-1 Capital Incl. Reserve", "=Unit_Economics_BE!B19", "=Unit_Economics_BE!B19/100000", FMT_INR),
        ("Peak Funding Requirement", "=Unit_Economics_BE!B20", "=Unit_Economics_BE!B20/100000", FMT_INR),
        ("Closing Cash (Month 60)", "=Monthly_CF!BJ18", "=Monthly_CF!BJ18/100000", FMT_INR),
        ("Break-Even Paying Institutions", "=Unit_Economics_BE!B14", "", FMT_INT),
        ("Available Delivery Capacity", "=Unit_Economics_BE!B15", "", FMT_INT),
        ("Required Price at Capacity (INR)", "=Unit_Economics_BE!B17", "", FMT_INR),
        ("First Profitable Month", "=Unit_Economics_BE!B22", "", FMT_INT),
        ("Cash Recovery Month", "=Unit_Economics_BE!B24", "", FMT_INT),
    ]
    ws.cell(8, 1, "Key Financial Metric")
    ws.cell(8, 2, "Value (INR / Count)")
    ws.cell(8, 3, "Value (INR Lakh)")
    ws.cell(8, 5, "Key Financial Metric")
    ws.cell(8, 6, "Value (INR / Count)")
    ws.cell(8, 7, "Value (INR Lakh)")
    style_table_header(ws, 8, 1, 3)
    style_table_header(ws, 8, 5, 7)

    for idx, (lbl, f1, f2, nfmt) in enumerate(kpis):
        r = 9 + (idx % 6)
        c_off = 0 if idx < 6 else 4
        ws.cell(r, 1 + c_off, lbl).font = F_BOLD
        ws.cell(r, 1 + c_off).border = BOX_BORDER
        cv = ws.cell(r, 2 + c_off, f1)
        cv.number_format = nfmt
        cv.font = F_BOLD
        cv.border = BOX_BORDER
        cl = ws.cell(r, 3 + c_off, f2 if f2 else None)
        if f2:
            cl.number_format = FMT_LAKH
        cl.border = BOX_BORDER
    add_loss_cf(ws, "B11:C11")
    add_loss_cf(ws, "F9:G9")

    # Dynamic Feasibility Flags (Rows 16..19)
    ws.cell(16, 1, "DYNAMIC FEASIBILITY & CAPACITY FLAGS").font = F_H2
    flags = [
        ("Capacity Constraint", '=IF(ISNUMBER(Unit_Economics_BE!B14),IF(Unit_Economics_BE!B14>Unit_Economics_BE!B15,"CAPACITY SHORTFALL: Break-even ("&Unit_Economics_BE!B14&") exceeds slots ("&Unit_Economics_BE!B15&")","Capacity sufficient for break-even"),"Break-even unreachable")'),
        ("Cumulative Profitability", '=IF(Annual_Statements!G11<0,"CUMULATIVE OPERATING LOSS: Five-year operating loss of INR "&TEXT(ABS(Annual_Statements!G11),"#,##0"),"Cumulative operating profit")'),
        ("Unfunded Cash Deficit", '=IF(MIN(Monthly_CF!B18:BI18)<0,"UNFUNDED DEFICIT: Peak reserve-adjusted gap INR "&TEXT(Unit_Economics_BE!B20,"#,##0")&" at Month "&Unit_Economics_BE!B21,"Cash positive")'),
    ]
    for i, (flbl, fform) in enumerate(flags, start=17):
        ws.cell(i, 1, flbl).font = F_BOLD
        ws.cell(i, 1).border = BOX_BORDER
        ws.merge_cells(start_row=i, start_column=2, end_row=i, end_column=7)
        cf_c = ws.cell(i, 2, fform)
        cf_c.font = F_WARN
        cf_c.fill = FILL_WARN
        for col in range(2, 8):
            ws.cell(i, col).border = BOX_BORDER

    # Native Excel Charts on Dashboard
    cd = sheets["Chart_Data"]
    # Chart 1: Annual Revenue vs Opex
    ch1 = BarChart()
    ch1.type = "col"
    ch1.title = "Annual Revenue vs Operating Expenses (Active Scenario)"
    ch1.y_axis.title = "INR"
    ch1.add_data(Reference(cd, min_col=2, min_row=5, max_col=3, max_row=10), titles_from_data=True)
    ch1.set_categories(Reference(cd, min_col=1, min_row=6, max_row=10))
    ch1.width = 16
    ch1.height = 9
    ws.add_chart(ch1, "A21")

    # Chart 2: Monthly Closing Cash vs Reserve Floor
    ch2 = LineChart()
    ch2.title = "Monthly Closing Cash vs Reserve Floor (60 Months)"
    ch2.y_axis.title = "INR"
    ch2.add_data(Reference(cd, min_col=7, min_row=13, max_col=8, max_row=73), titles_from_data=True)
    ch2.set_categories(Reference(cd, min_col=2, min_row=14, max_row=73))
    ch2.width = 16
    ch2.height = 9
    ws.add_chart(ch2, "G21")

    # Chart 3: Scenario Comparison (Revenue vs Opex vs Peak Gap)
    ch3 = BarChart()
    ch3.type = "col"
    ch3.title = "Five-Year Scenario Comparison (INR)"
    ch3.y_axis.title = "INR"
    ch3.add_data(Reference(cd, min_col=2, min_row=76, max_col=5, max_row=80), titles_from_data=True)
    ch3.set_categories(Reference(cd, min_col=1, min_row=77, max_row=80))
    ch3.width = 16
    ch3.height = 9
    ws.add_chart(ch3, "A39")

    # Chart 4: Active Accounts vs Delivery Capacity
    ch4 = LineChart()
    ch4.title = "Active Paying Accounts vs Delivery Capacity Slots"
    ch4.y_axis.title = "Institutions"
    ch4.add_data(Reference(cd, min_col=9, min_row=13, max_col=10, max_row=73), titles_from_data=True)
    ch4.set_categories(Reference(cd, min_col=2, min_row=14, max_row=73))
    ch4.width = 16
    ch4.height = 9
    ws.add_chart(ch4, "G39")

    set_col_widths(ws, {1: 30, 2: 18, 3: 16, 4: 4, 5: 30, 6: 18, 7: 16, 8: 18, 9: 16, 10: 14, 11: 14, 12: 14})
    setup_print(ws, landscape=True)

    # -----------------------------------------------------------------------
    # 21. EVIDENCE_AND_MAPPING
    # -----------------------------------------------------------------------
    ws = sheets["Evidence_and_Mapping"]
    style_banner(ws, "EVIDENCE, REPORT MAPPING & VISUALIZATION INDEX", "Supports A8 Authoring & H4 Production across DEL-01 to DEL-23", max_col=7)
    ws.cell(4, 1, "A. DELIVERABLE REPORT MAPPING (FROM FINAL_REPORT_EVIDENCE_AND_CONTENT_MAPPING.CSV)").font = F_H1
    for j, h in enumerate(["Deliverable", "Subject", "A6 Input Stem", "Workbook Sheet / Output", "Key Gap / Limitation", "Proposed Visual"], start=1):
        ws.cell(5, j, h)
    style_table_header(ws, 5, 1, 6)
    for idx, r in enumerate(report_map, start=6):
        ws.cell(idx, 1, r["Deliverable"]).font = F_BOLD
        ws.cell(idx, 2, r["Subject"]).font = F_BODY
        ws.cell(idx, 3, r["A6 input stem"]).font = F_BODY
        ws.cell(idx, 4, r["Workbook output"]).font = F_BODY
        ws.cell(idx, 5, r["Gap"]).font = F_MUTED
        ws.cell(idx, 6, r["Proposed visual"]).font = F_BODY
        for c in range(1, 7):
            ws.cell(idx, c).border = BOX_BORDER
        ws.row_dimensions[idx].height = 22
    set_col_widths(ws, {1: 16, 2: 28, 3: 38, 4: 34, 5: 34, 6: 26, 7: 14})

    # -----------------------------------------------------------------------
    # 22. VALIDATION_CHECKS
    # -----------------------------------------------------------------------
    ws = sheets["Validation_Checks"]
    style_banner(ws, "AUTOMATED VALIDATION & A6 REFERENCE RECONCILIATION", "Reconciles 4 Scenarios, 20 Annual Rollups, 240 Scenario-Months & Accounting Identities (Tol: INR 0.02)", max_col=8)
    ws.cell(4, 1, "OVERALL WORKBOOK VALIDATION STATUS:").font = F_H2
    ws.cell(4, 3, '=IF(COUNTIF(G8:G39,"FAIL")+COUNTIF(G43:G49,"FAIL")=0,"PASS","FAIL")').font = F_H1
    ws.cell(4, 3).alignment = AL_CENTER
    ws.cell(4, 3).border = BOX_BORDER
    add_fail_cf(ws, "C4:C4")

    ws.cell(6, 1, "A. SCENARIO & ANNUAL REFERENCE RECONCILIATION (LIVE FORMULAS VS A6 REFERENCE)").font = F_H1
    for j, h in enumerate(["Check ID", "Scenario / Scope", "Metric", "Workbook Value", "A6 Reference", "Abs Diff", "Status (<=0.02)", "Note"], start=1):
        ws.cell(7, j, h)
    style_table_header(ws, 7, 1, 8)

    # 4 scenarios x 3 key totals (12 rows: 8..19) + 20 annual profit checks (rows 20..39) = 32 checks!
    r_chk = 8
    for s_i, rr in enumerate(ref_results):
        s_name = rr["scenario"]
        sc_col = get_column_letter(3 + s_i)
        checks = [
            (f"CHK-S{s_i+1}-REV", s_name, "5-Yr Revenue", f"=Scenario_Comparison!{sc_col}5", float(rr["revenue"])),
            (f"CHK-S{s_i+1}-PROF", s_name, "5-Yr Operating Profit", f"=Scenario_Comparison!{sc_col}8", float(rr["profit"])),
            (f"CHK-S{s_i+1}-PEAK", s_name, "Peak Funding Gap", f"=Scenario_Comparison!{sc_col}14", float(rr["peak"])),
        ]
        for cid, sn, met, wb_f, ref_v in checks:
            ws.cell(r_chk, 1, cid).font = F_BOLD
            ws.cell(r_chk, 2, sn).font = F_BODY
            ws.cell(r_chk, 3, met).font = F_BODY
            ws.cell(r_chk, 4, wb_f).number_format = FMT_INR_DEC
            ws.cell(r_chk, 5, ref_v).number_format = FMT_INR_DEC
            ws.cell(r_chk, 6, f"=ABS(D{r_chk}-E{r_chk})").number_format = FMT_INR_DEC
            ws.cell(r_chk, 7, f'=IF(F{r_chk}<=0.02,"PASS","FAIL")').alignment = AL_CENTER
            ws.cell(r_chk, 8, "Full-precision formula vs A6_Reference").font = F_MUTED
            for col in range(1, 9):
                ws.cell(r_chk, col).border = BOX_BORDER
            r_chk += 1

    for a_i, ra in enumerate(ref_annual):
        s_name = ra["scenario"]
        yr = int(ra["year"])
        mb = scen_monthly_base_row[s_name]
        c_s = get_column_letter(2 + (yr - 1) * 12)
        c_e = get_column_letter(13 + (yr - 1) * 12)
        ws.cell(r_chk, 1, f"CHK-A-{s_name[:2].upper()}-Y{yr}").font = F_BOLD
        ws.cell(r_chk, 2, f"{s_name} Y{yr}").font = F_BODY
        ws.cell(r_chk, 3, "Annual Operating Profit").font = F_BODY
        ws.cell(r_chk, 4, f"=SUM(All_Scenarios_Engine!{c_s}{mb+12}:{c_e}{mb+12})").number_format = FMT_INR_DEC
        ws.cell(r_chk, 5, float(ra["profit"])).number_format = FMT_INR_DEC
        ws.cell(r_chk, 6, f"=ABS(D{r_chk}-E{r_chk})").number_format = FMT_INR_DEC
        ws.cell(r_chk, 7, f'=IF(F{r_chk}<=0.05,"PASS","FAIL")').alignment = AL_CENTER
        ws.cell(r_chk, 8, "Annual rollup tolerance <= 0.05").font = F_MUTED
        for col in range(1, 9):
            ws.cell(r_chk, col).border = BOX_BORDER
        r_chk += 1

    ws.cell(41, 1, "B. ACCOUNTING & INTEGRITY CHECKS (ACTIVE SCENARIO)").font = F_H1
    for j, h in enumerate(["Check ID", "Area", "Rule", "Max Error / Count", "Threshold", "Status", "Notes"], start=1):
        ws.cell(42, j, h)
    style_table_header(ws, 42, 1, 7)
    acct_checks = [
        ("ACC-01", "Balance Sheet", "Max |Assets - L - E| across 60 months", "=MAX(ABS(Monthly_BS!B16:BI16))", 0.01),
        ("ACC-02", "Cash Flow", "Max |Direct OCF - Indirect OCF| across 60 months", "=MAX(ABS(Monthly_CF!B11:BI11))", 0.01),
        ("ACC-03", "Capacity", "Months where Active > Slots", '=COUNTIF(Staffing_and_Ops!B15:BI15,"FAIL")', 0),
        ("ACC-04", "Opening BS", "Opening Balance Check", "=ABS(Founder_Inputs!B15)", 0.01),
        ("ACC-05", "Negative Pool", "Min Pool Remaining across 66 cycles", "=MIN(Market_and_Funnel!I6:I71)", 0),
        ("ACC-06", "Non-Neg AR", "Min Closing AR across 60 months", "=MIN(Revenue_AR_Deferred!B82:BI82)", 0),
        ("ACC-07", "Non-Neg Deferred", "Min Closing Deferred Revenue across 60 months", "=MIN(Revenue_AR_Deferred!B84:BI84)", 0),
    ]
    # Note: MAX(ABS(range)) requires CSE in Excel if not wrapped in SUMPRODUCT!
    # Use SUMPRODUCT(MAX(ABS(...)))? No, MAX(INDEX(ABS(range),0)) works without CSE in all Excel versions!
    acct_checks[0] = ("ACC-01", "Balance Sheet", "Max |Assets - L - E| across 60 months", "=MAX(INDEX(ABS(Monthly_BS!B16:BI16),0))", 0.01)
    acct_checks[1] = ("ACC-02", "Cash Flow", "Max |Direct OCF - Indirect OCF| across 60 months", "=MAX(INDEX(ABS(Monthly_CF!B11:BI11),0))", 0.01)

    for idx, (cid, area, rule, expr, thr) in enumerate(acct_checks, start=43):
        ws.cell(idx, 1, cid).font = F_BOLD
        ws.cell(idx, 2, area).font = F_BODY
        ws.cell(idx, 3, rule).font = F_BODY
        ws.cell(idx, 4, expr).number_format = FMT_INR_DEC
        ws.cell(idx, 5, thr).number_format = FMT_INR_DEC
        op = ">=" if idx >= 47 else "<="
        ws.cell(idx, 6, f'=IF(D{idx}{op}E{idx}-0.001,"PASS","FAIL")' if op == ">=" else f'=IF(D{idx}<=E{idx},"PASS","FAIL")').alignment = AL_CENTER
        ws.cell(idx, 7, "Formula-driven structural check").font = F_MUTED
        for col in range(1, 8):
            ws.cell(idx, col).border = BOX_BORDER
    # Move status to col G for consistency with C4 formula COUNTIF(G43:G49,"FAIL")
    for idx in range(43, 50):
        val = ws.cell(idx, 6).value
        ws.cell(idx, 7, val).alignment = AL_CENTER
        ws.cell(idx, 6, "Structural check").font = F_MUTED
    ws.cell(42, 6, "Notes")
    ws.cell(42, 7, "Status")

    add_fail_cf(ws, "G8:G39")
    add_fail_cf(ws, "G43:G49")
    set_col_widths(ws, {1: 18, 2: 18, 3: 32, 4: 18, 5: 18, 6: 16, 7: 16, 8: 34})

    # -----------------------------------------------------------------------
    # 23. CHANGE_HISTORY
    # -----------------------------------------------------------------------
    ws = sheets["Change_History"]
    style_banner(ws, "WORKBOOK VERSION & CHANGE HISTORY", "Audit Trail of Model Implementation & Baseline Preservation", max_col=5)
    for j, h in enumerate(["Version", "Date", "Author / Agent", "Summary of Changes", "Validation Status"], start=1):
        ws.cell(4, j, h)
    style_table_header(ws, 4, 1, 5)
    ws.cell(5, 1, "v1.0").alignment = AL_CENTER
    ws.cell(5, 2, "2026-12-10").alignment = AL_CENTER
    ws.cell(5, 3, "Hydrogen (Antigravity)").font = F_BODY
    ws.cell(5, 4, "Initial H3 implementation of Astra's approved A6 5-year financial model specification (4 reference scenarios + editable Custom scenario, 3-statement model, unit economics, sensitivity, charts, and automated validation).").font = F_BODY
    ws.cell(5, 5, "Pending Excel COM verification").font = F_BODY
    for c in range(1, 6):
        ws.cell(5, c).border = BOX_BORDER
    ws.row_dimensions[5].height = 36
    set_col_widths(ws, {1: 12, 2: 14, 3: 24, 4: 70, 5: 24})

    # Protect sheets lightly (no password) so formulas & A6 reference inputs are guarded
    for s_name, sh in sheets.items():
        if s_name not in ("Dashboard",):  # Keep Dashboard unprotected so charts & slicer/links feel seamless
            sh.protection.sheet = True
            sh.protection.enable()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    wb.save(OUT_XLSX)
    print(f"Saved workbook to {OUT_XLSX}")


if __name__ == "__main__":
    build_workbook()
