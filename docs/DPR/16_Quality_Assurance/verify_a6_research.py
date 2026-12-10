"""Read-only comparison of A4 generator outputs. Use bundled pypdf 6.21.4."""
import csv
import runpy
from pathlib import Path
import pypdf

root = Path(__file__).resolve().parents[1] / "04_External_Research"
assert pypdf.__version__ == "6.21.4", pypdf.__version__

def read(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.reader(f))

def economics(path, rows):
    expected = read(path)
    actual = [list(rows[0])] + [[str(x) for x in row.values()] for row in rows]
    assert expected == actual, path
    print(path.name, len(rows))

folder = root / "10_PathUp_Intelligence/A4_Offline_Experiment"
def extraction(name, columns, rows):
    expected = read(folder/name)
    actual = [columns] + [list(map(str,row)) for row in rows]
    skip = columns.index("extraction_wall_seconds") if "extraction_wall_seconds" in columns else -1
    assert len(actual) == len(expected)
    for a,b in zip(actual,expected):
        assert [x for i,x in enumerate(a) if i!=skip] == [x for i,x in enumerate(b) if i!=skip], name
    print(name,len(rows))

for path, check in [(root/"12_Operations/model.py",economics),(folder/"benchmark.py",extraction)]:
    main = runpy.run_path(str(path))["main"]
    main.__globals__["save"] = check
    main()
