"""Run offline with pypdf 6.21.4. Inputs are archive files relative to docs/DPR."""
import csv
import hashlib
import re
import time
from pathlib import Path
from pypdf import PdfReader

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]

def read(name):
    with (HERE / name).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))

def save(name, columns, values):
    with (HERE / name).open("w", encoding="utf8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(columns)
        writer.writerows(values)

def capture(pattern, text, group=1):
    match = re.search(pattern, text, re.I)
    return match.group(group).strip() if match else ""

def candidates(sample, text):
    if sample in ("SMP-01", "SMP-06"):
        return {"institute_id": capture(r"Institute Name:[^\n]*\[(IR-[\w-]+)\]", text),
                "ug_intake": capture(r"UG\s*\[\s*[34]\s*Years?\s*Program\(s\)\]\s+([\d,]+)", text)}
    if sample == "SMP-11":
        row = capture(r"\bUVCE\b([^\n]+)", text)
        cells = re.findall(r"([\d,]+)/[-–]", row)
        return {"uvce_gm": cells[0] if len(cells)==3 else "",
                "uvce_cat1": cells[-1] if len(cells)==3 else ""}
    if sample == "SMP-14":
        match = re.search(r"\bKKE\b[^\n]*?\bG\s+(\d+)\s+(\d+)", text)
        return dict(zip(("kke_sm","kke_ez"), match.groups())) if match else {}
    if sample == "SMP-12":
        return {"vtu_ncc": capture(r"ELECTRICAL & ELECTRONICS ENGINEERING\s+\d+\s+(\d+)",text)}
    if sample == "SMP-13":
        return {"prospectus_year": capture(r"PROSPECTUS\s+(20\d\d[-–]\d\d)", text)}
    row = capture(r"<tbody[^>]*>\s*<tr[^>]*>([\s\S]*?)</tr>", text)
    cells = re.findall(r"<td[^>]*>([\s\S]*?)</td>", row, re.I)
    if len(cells) != 5:
        return {}
    dates = re.findall(r"\d\d-\d\d-\d{4}", cells[4])
    return {"programme": cells[1].strip(), "valid_through": dates[-1] if dates else ""}

def matched_context(sample, field, text):
    """Return source text surrounding the matching row or heading."""
    if sample == "SMP-09":
        return capture(r"<tbody[^>]*>\s*<tr[^>]*>([\s\S]*?)</tr>", text).strip()
    if field == "institute_id":
        pattern = r"(Institute Name:[^\n]+)"
    elif field == "ug_intake":
        pattern = r"(UG\s*\[\s*[34]\s*Years?\s*Program\(s\)\]\s+[\d,]+)"
    elif sample == "SMP-11":
        pattern = r"(\bUVCE\b[^\n]+)"
    elif sample == "SMP-14":
        pattern = r"(\bKKE\b[^\n]*?\bG\s+\d+\s+\d+)"
    elif sample == "SMP-12":
        pattern = r"(ELECTRICAL & ELECTRONICS ENGINEERING\s+\d+\s+\d+)"
    else:
        pattern = r"(PROSPECTUS\s+20\d\d[-–]\d\d)"
    return capture(pattern, text)

def main():
    refs = read("A4_Extraction_Reference_Data.csv")
    ocr = {r["sample"]: r for r in read("A4_OCR_Observations.csv")}
    results, measurements = [], []
    for doc in read("A4_Experiment_Sample_Register.csv"):
        sample = doc["sample"]
        source = ROOT / doc["path"]
        assert hashlib.sha256(source.read_bytes()).hexdigest() == doc["sha256"]
        modes = ["html"] if source.suffix == ".html" else ["plain","layout","windows_ocr"]
        for mode in modes:
            start = time.perf_counter()
            failure = ""
            text = ""
            try:
                if mode == "html":
                    text = source.read_text(encoding="utf8")
                elif mode == "windows_ocr":
                    text = ocr[sample]["lines"]
                else:
                    page = 370 if sample == "SMP-12" else 0
                    text = PdfReader(source).pages[page].extract_text(extraction_mode=mode)
                values = candidates(sample,text)
                if not text.strip():
                    failure = "method returned empty text"
            except Exception as error:
                values = {}
                failure = type(error).__name__
            seconds = time.perf_counter() - start
            if mode == "windows_ocr":
                seconds += float(ocr[sample]["seconds"])
            correct = missing = wrong = 0
            for ref in [r for r in refs if r["sample"]==sample]:
                raw = values.get(ref["field"],"")
                normalized = raw.replace(",","") if ref["reference"].isdigit() else raw
                status = "missing" if not raw else "exact" if normalized==ref["reference"] else "wrong"
                correct += status=="exact"
                wrong += status=="wrong"
                missing += status=="missing"
                results.append([sample,mode,ref["field"],ref["risk"],raw,normalized,ref["reference"],status,ref["locator"] if raw else "",matched_context(sample,ref["field"],text) if raw else "",failure])
            measurements.append([sample,mode,correct+missing+wrong,correct,wrong,missing,round(seconds,6),failure])
    save("A4_Extraction_Results.csv","sample method field risk raw normalized reference disposition prespecified_locator source_context failure".split(),results)
    save("A4_Measurement_Results.csv","sample method attempted correct incorrect missing extraction_wall_seconds processing_failure".split(),measurements)

if __name__ == "__main__":
    main()
