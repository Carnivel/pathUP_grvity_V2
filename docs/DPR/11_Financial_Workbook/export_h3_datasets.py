"""
Export validated CSV datasets from the Excel-recalculated PathUp_Five_Year_Financial_Model.xlsx
for H3 deliverables (items 4-10 in Section 23).
"""

import csv
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parents[1]
SPEC_DIR = ROOT / "09_Financial_Specification"
OUT_DIR = ROOT / "11_Financial_Workbook"
CONTENT_DIR = ROOT / "10_Approved_Content"
WB_PATH = OUT_DIR / "PathUp_Five_Year_Financial_Model.xlsx"


def read_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def write_csv(path, fieldnames, rows):
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        w.writeheader()
        w.writerows(rows)


def main():
    wb = openpyxl.load_workbook(WB_PATH, data_only=True)
    eng = wb["All_Scenarios_Engine"]
    sc_ws = wb["Scenario_Comparison"]
    scen_m_base = {"Downside": 73, "Base": 168, "Upside": 263, "Bootstrap": 358}

    # 1. Financial_Model_Formula_Mapping.csv
    f_reg = read_csv(SPEC_DIR / "Financial_Model_Formula_Register.csv")
    sheet_map = {
        "F01": ("Market_and_Funnel", "G6:G71"),
        "F02": ("Market_and_Funnel", "J6:K71"),
        "F03": ("Market_and_Funnel", "Q6:Q71"),
        "F04": ("Market_and_Funnel", "R6:R71"),
        "F05": ("Revenue_AR_Deferred", "F6:F71"),
        "F06": ("Revenue_AR_Deferred", "G6:G71"),
        "F07": ("Revenue_AR_Deferred", "B78:BI78"),
        "F08": ("Revenue_AR_Deferred", "B84:BI84"),
        "F09": ("Revenue_AR_Deferred", "B82:BI82"),
        "F10": ("Capex_WC_Tax_Funding", "Tax/GST switches (0 in ref)"),
        "F11": ("Revenue_AR_Deferred", "B79:BI79"),
        "F12": ("Opex_Schedule", "B19:BI19"),
        "F13": ("Capex_WC_Tax_Funding", "B9:BI9"),
        "F14": ("Monthly_PL", "B14:BI14"),
        "F15": ("Monthly_BS", "B12:BI14"),
        "F16": ("Monthly_CF", "B18:BI18"),
        "F17": ("Unit_Economics_BE", "B20"),
        "F18": ("Unit_Economics_BE", "B14"),
        "F19": ("Unit_Economics_BE", "B10"),
        "F20": ("Capex_WC_Tax_Funding", "B20:BI25"),
        "F21": ("Unit_Economics_BE", "B6:B10"),
        "F22": ("Annual_Statements", "B5:H22"),
    }
    f_rows = []
    for r in f_reg:
        fid = r["Formula_ID"]
        sh, rng = sheet_map.get(fid, ("", ""))
        f_rows.append({
            "Formula_ID": fid,
            "Output": r["Output"],
            "Workbook_Sheet": sh,
            "Cell_Range": rng,
            "Equation_Spec": r["Equation or implementation"],
            "Control": r["Control"],
        })
    write_csv(OUT_DIR / "Financial_Model_Formula_Mapping.csv", list(f_rows[0].keys()), f_rows)

    # 2. Financial_Model_Reference_Reconciliation.csv
    vc = wb["Validation_Checks"]
    rec_rows = []
    for r in range(8, 40):
        rec_rows.append({
            "Check_ID": vc.cell(r, 1).value,
            "Scope": vc.cell(r, 2).value,
            "Metric": vc.cell(r, 3).value,
            "Workbook_Value_INR": round(float(vc.cell(r, 4).value), 2),
            "A6_Reference_INR": round(float(vc.cell(r, 5).value), 2),
            "Abs_Diff_INR": round(float(vc.cell(r, 6).value), 4),
            "Status": vc.cell(r, 7).value,
        })
    write_csv(OUT_DIR / "Financial_Model_Reference_Reconciliation.csv", list(rec_rows[0].keys()), rec_rows)

    # 3. Financial_Model_Scenario_Outputs.csv
    sc_rows = []
    for s_i, s_name in enumerate(["Downside", "Base", "Upside", "Bootstrap"]):
        col = 3 + s_i
        sc_rows.append({
            "Scenario": s_name,
            "Five_Year_Revenue_INR": round(float(sc_ws.cell(5, col).value), 2),
            "Five_Year_Opex_INR": round(float(sc_ws.cell(6, col).value), 2),
            "Avg_Monthly_Opex_INR": round(float(sc_ws.cell(7, col).value), 2),
            "Five_Year_Operating_Profit_INR": round(float(sc_ws.cell(8, col).value), 2),
            "Five_Year_Economic_Profit_INR": round(float(sc_ws.cell(9, col).value), 2),
            "Five_Year_OCF_INR": round(float(sc_ws.cell(10, col).value), 2),
            "Five_Year_Capex_INR": round(float(sc_ws.cell(11, col).value), 2),
            "Closing_Cash_M60_INR": round(float(sc_ws.cell(12, col).value), 2),
            "Month_1_Capital_Incl_Reserve_INR": round(float(sc_ws.cell(13, col).value), 2),
            "Peak_Funding_Gap_INR": round(float(sc_ws.cell(14, col).value), 2),
            "Peak_Month": int(sc_ws.cell(15, col).value),
            "Contribution_Margin_INR": round(float(sc_ws.cell(16, col).value), 2),
            "Breakeven_Institutions": int(sc_ws.cell(17, col).value),
            "Delivery_Capacity_Slots": int(sc_ws.cell(18, col).value),
            "First_Profitable_Month": sc_ws.cell(19, col).value,
            "First_OCF_Month": sc_ws.cell(20, col).value,
            "Cash_Recovery_Month": sc_ws.cell(21, col).value,
        })
    write_csv(OUT_DIR / "Financial_Model_Scenario_Outputs.csv", list(sc_rows[0].keys()), sc_rows)

    # 4. Financial_Model_Monthly_Outputs.csv (240 rows)
    m_rows = []
    for s_name, mb in scen_m_base.items():
        for m in range(1, 61):
            col = 1 + m
            dt = eng.cell(mb + 1, col).value
            dt_str = dt.strftime("%Y-%m") if hasattr(dt, "strftime") else str(dt)[:7]
            m_rows.append({
                "Scenario": s_name,
                "Month": m,
                "Period": dt_str,
                "Active_Accounts": round(float(eng.cell(mb + 19, col).value), 2),
                "Billings_INR": round(float(eng.cell(mb + 20, col).value), 2),
                "Earned_Revenue_INR": round(float(eng.cell(mb + 3, col).value), 2),
                "Cash_Receipts_INR": round(float(eng.cell(mb + 4, col).value), 2),
                "Fixed_Opex_INR": round(float(eng.cell(mb + 6, col).value), 2),
                "Variable_Opex_INR": round(float(eng.cell(mb + 7, col).value), 2),
                "Depreciation_INR": round(float(eng.cell(mb + 10, col).value), 2),
                "Writeoff_INR": round(float(eng.cell(mb + 5, col).value), 2),
                "Total_Opex_INR": round(float(eng.cell(mb + 11, col).value), 2),
                "Operating_Profit_INR": round(float(eng.cell(mb + 12, col).value), 2),
                "Economic_Profit_INR": round(float(eng.cell(mb + 13, col).value), 2),
                "OCF_INR": round(float(eng.cell(mb + 14, col).value), 2),
                "Capex_INR": round(float(eng.cell(mb + 8, col).value), 2),
                "Closing_Cash_INR": round(float(eng.cell(mb + 15, col).value), 2),
                "Closing_AR_INR": round(float(eng.cell(mb + 16, col).value), 2),
                "Closing_Deferred_INR": round(float(eng.cell(mb + 17, col).value), 2),
                "Closing_Equipment_INR": round(float(eng.cell(mb + 9, col).value), 2),
                "Closing_Retained_INR": round(float(eng.cell(mb + 18, col).value), 2),
            })
    write_csv(OUT_DIR / "Financial_Model_Monthly_Outputs.csv", list(m_rows[0].keys()), m_rows)

    # 5. Financial_Model_Annual_Outputs.csv (20 rows)
    a_rows = []
    for s_name, mb in scen_m_base.items():
        for yr in range(1, 6):
            c_s = 2 + (yr - 1) * 12
            c_e = 13 + (yr - 1) * 12
            a_rows.append({
                "Scenario": s_name,
                "Year": yr,
                "Indian_FY": f"FY {2026+yr}-{str(27+yr)[-2:]}",
                "Earned_Revenue_INR": round(sum(float(eng.cell(mb + 3, c).value) for c in range(c_s, c_e + 1)), 2),
                "Total_Opex_INR": round(sum(float(eng.cell(mb + 11, c).value) for c in range(c_s, c_e + 1)), 2),
                "Operating_Profit_INR": round(sum(float(eng.cell(mb + 12, c).value) for c in range(c_s, c_e + 1)), 2),
                "Economic_Profit_INR": round(sum(float(eng.cell(mb + 13, c).value) for c in range(c_s, c_e + 1)), 2),
                "Cash_Receipts_INR": round(sum(float(eng.cell(mb + 4, c).value) for c in range(c_s, c_e + 1)), 2),
                "OCF_INR": round(sum(float(eng.cell(mb + 14, c).value) for c in range(c_s, c_e + 1)), 2),
                "Capex_INR": round(sum(float(eng.cell(mb + 8, c).value) for c in range(c_s, c_e + 1)), 2),
                "Closing_Cash_INR": round(float(eng.cell(mb + 15, c_e).value), 2),
            })
    write_csv(OUT_DIR / "Financial_Model_Annual_Outputs.csv", list(a_rows[0].keys()), a_rows)

    # 6. Financial_Figure_and_Report_Mapping.csv
    rmap = read_csv(CONTENT_DIR / "Final_Report_Evidence_and_Content_Mapping.csv")
    fig_rows = []
    for r in rmap:
        fig_rows.append({
            "Deliverable_ID": r["Deliverable"],
            "Subject": r["Subject"],
            "Workbook_Sheet_Reference": "Scenario_Comparison!C5:F21; Annual_Statements!B5:H22; Unit_Economics_BE!B5:B25",
            "Reporting_Unit": "INR / INR Lakh (Hypothetical Scenarios)",
            "Applicable_Limitation": r["Gap"],
            "Workbook_Output_Scope": r["Workbook output"],
        })
    write_csv(OUT_DIR / "Financial_Figure_and_Report_Mapping.csv", list(fig_rows[0].keys()), fig_rows)

    # 7. Financial_Chart_Data_Index.csv
    viz = read_csv(CONTENT_DIR / "Financial_and_Strategic_Visualization_Specification.csv")
    chart_map = {
        "V3": ("Chart_Data", "A5:B10", "Financial_Model_Annual_Outputs.csv"),
        "V4": ("Chart_Data", "A5:C10", "Financial_Model_Annual_Outputs.csv"),
        "V5": ("Chart_Data", "A13:F73", "Financial_Model_Monthly_Outputs.csv"),
        "V6": ("Chart_Data", "A13:H73", "Financial_Model_Monthly_Outputs.csv"),
        "V7": ("Chart_Data", "A5:E10", "Financial_Model_Annual_Outputs.csv"),
        "V8": ("Chart_Data", "A13:J73", "Financial_Model_Monthly_Outputs.csv"),
        "V9": ("Chart_Data", "A5:B10", "Financial_Model_Annual_Outputs.csv"),
        "V10": ("Opex_Schedule", "A5:BJ19", "Financial_Model_Monthly_Outputs.csv"),
        "V13": ("Scenario_Comparison", "C17:F18", "Financial_Model_Scenario_Outputs.csv"),
        "V14": ("Capex_WC_Tax_Funding", "A12:BJ27", "A6_Financing_Alternatives.csv"),
        "V15": ("Chart_Data", "A76:E80", "Financial_Model_Scenario_Outputs.csv"),
        "V16": ("Sensitivity", "A20:D23", "A6_Sensitivity_Reference.csv"),
    }
    ch_rows = []
    for v in viz:
        vid = v["ID"]
        sh, rng, csv_src = chart_map.get(vid, ("Non-financial / A8-H4", "N/A", "External / Qualitative"))
        ch_rows.append({
            "Visual_ID": vid,
            "Visual_Name": v["Visual"],
            "Grain": v["Grain"],
            "Measure": v["Measure"],
            "Workbook_Sheet": sh,
            "Workbook_Range": rng,
            "Export_CSV": csv_src,
            "Acceptance_Rule": v["Acceptance"],
        })
    write_csv(OUT_DIR / "Financial_Chart_Data_Index.csv", list(ch_rows[0].keys()), ch_rows)

    print("Exported all 7 validated H3 CSVs cleanly.")


if __name__ == "__main__":
    main()
