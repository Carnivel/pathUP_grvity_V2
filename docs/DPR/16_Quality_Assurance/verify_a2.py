"""Reconcile A2's source cells, board arithmetic, derived rows and counselling totals.

Run with Python, openpyxl and PyMuPDF. Paths resolve relative to this file.
"""
import csv
from collections import defaultdict
from pathlib import Path

import openpyxl
import pymupdf

ROOT = Path(__file__).resolve().parents[1]
MARKET = ROOT / "04_External_Research" / "04_Market_Sizing"


def records(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def vacancies(path):
    """Accept only complete seven-cell rows aligned with the community headers."""
    with pymupdf.open(path) as document:
        headers = [w for w in document[0].get_text("words")
                   if w[0] > 550 and w[4] in {"OC", "BC", "BCM", "MBC", "SC", "SCA", "ST"}]
        centers = [(w[0] + w[2]) / 2 for w in headers[:7]]
        assert len(centers) == 7, path.name
        count = total = 0
        for page in document:
            lines = defaultdict(dict)
            for x, y, right, _, value, *_ in page.get_text("words"):
                if not value.isdecimal():
                    continue
                mid = (x + right) / 2
                column = min(range(7), key=lambda i: abs(centers[i] - mid))
                if abs(centers[column] - mid) < 12:
                    lines[round(y, 1)][column] = int(value)
            for cells in lines.values():
                if len(cells) == 7:
                    count += 1
                    total += sum(cells.values())
        return count, total


def main():
    ledger = records(MARKET / "Market_Sizing_Calculations.csv")
    by_id = {row["Metric_ID"]: row for row in ledger}
    assert len(ledger) == len(by_id)
    sources = records(ROOT / "06_Evidence_Registers" / "External_Source_Register.csv")
    source = {r["Source_ID"]: r for r in sources}
    book = openpyxl.load_workbook(ROOT / source["EXT-SRC-0006"]["Local_Relative_Path"],
                                  read_only=True, data_only=True)
    for row in ledger:
        key = row["Metric_ID"]
        if not row["Value"]:
            assert row["Transformation"] == "Unresolved", key
            continue
        assert row["Source_ID"] in source, key
        if row["Formula"]:
            components = row["Formula"].split(" + ")
            assert sum(int(by_id[i]["Value"]) for i in components) == int(row["Value"]), key
        elif row["Source_ID"] == "EXT-SRC-0006":
            sheet, cell = row["Exact_Source_Locator"].split("!")
            digits = 1 if row["Metric_Name"] == "GER" else 0
            assert round(book[sheet][cell].value, digits) == float(row["Value"]), key
    book.close()
    for scope in ["IN", "KA", "KL", "TN", "S3"]:
        def amount(name):
            return int(by_id[scope + "-" + name]["Value"])
        assert amount("Private colleges") == amount("Unaided colleges") + amount("Aided colleges")
        assert amount("Colleges responding") == amount("Private colleges") + amount("Government colleges")
    for view in [MARKET / "Student_Audience_Sizing.csv", MARKET / "Institutional_Buyer_Universe.csv",
                 ROOT / "04_External_Research/01_Industry/National_Education_Statistics.csv",
                 ROOT / "04_External_Research/02_Regional_Markets/Regional_Market_Indicators.csv"]:
        for row in records(view):
            assert row == by_id[row["Metric_ID"]], row["Metric_ID"]
    expected = [156762, 106583, 53668, 44450, 44845, 12464, 2481, 31, 6, 10]
    for number, value in enumerate(expected, 34):
        path = ROOT / source[f"EXT-SRC-{number:04}"]["Local_Relative_Path"]
        count, total = vacancies(path)
        assert (count, total) == (3468, value), (path.name, count, total)
    print(f"{len(ledger)} metric rows reconciled. All ten TNEA round totals reproduced.")


if __name__ == "__main__":
    main()
