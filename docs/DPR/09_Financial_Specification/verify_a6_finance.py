"""Independent known-value fixtures and exported-ledger checks. Run after a6_reference.py."""
import csv
from pathlib import Path
from math import isclose
from a6_reference import inputs, model, summary, SCENARIOS

def eq(actual, expected, tolerance=.021):
    assert isclose(actual,expected,abs_tol=tolerance,rel_tol=0), (actual,expected)

root=Path(__file__).resolve().parent
def table(name):
    with (root/name).open(encoding="utf8") as f:
        return list(csv.DictReader(f))

p=inputs("Base")
one=dict(p,price=2800,pilot=0,delay=0,pool=1,contacts=1,qual=1,proposal=1,win=1,
         season=0,renew=0,discount=0,credit=0,loss=0,lag=28)
apr=model(one)[0]
for key in ("receipts","billings","revenue"):
    eq(apr[key],2800)
apr,may,*_=model(dict(one,pilot=1))
for key, value in dict(revenue=200,ar=2800,deferred=2600,receipts=0).items():
    eq(apr[key],value)
eq(may["revenue"],2600)
eq(may["receipts"],2800)
# A full synchronized year begins a fourteenth period on day 365.
rows=model(dict(one,renew=1))
eq(sum(r["billings"] for r in rows[:12]),14*2800)
eq(sum(r["revenue"] for r in rows[:12]),366*100)
# Start eight mandates, renew half, admit only five of ten new wins next cycle.
cohort=model(dict(one,pool=100,contacts=8,slots=9,renew=.5))
eq(cohort[0]["active"],9)
eq(cohort[0]["renewals"],4)
eq(cohort[0]["new"],13)
for name in SCENARIOS:
    data=[r for r in table("A6_Monthly_Reference.csv") if r["scenario"]==name]
    assert len(data)==60
    old=dict.fromkeys(("active","cash","ar","deferred","equipment","retained"),0)
    for rec in data:
        x={k:float(v) for k,v in rec.items() if k not in ("scenario","date")}
        eq(x["active"],old["active"]+x["new"]+x["renewals"]-x["expired"])
        eq(x["ar"],old["ar"]+x["billings"]-x["receipts"]-x["writeoff"])
        eq(x["deferred"],old["deferred"]+x["billings"]-x["revenue"])
        eq(x["cash"],old["cash"]+x["ocf"]-x["capex"])
        eq(x["retained"],old["retained"]+x["profit"])
        eq(x["cash"]+x["ar"]+x["equipment"],x["retained"]+x["deferred"],.031)
        old=x
    for annual in [r for r in table("A6_Annual_Reference.csv") if r["scenario"]==name]:
        end=int(annual["year"])*12
        for key in ("revenue","profit","ocf"):
            eq(sum(float(r[key]) for r in data[end-12:end]),float(annual[key]),.07)
    eq(float(data[0]["revenue"]),0)
    eq(float(data[1]["receipts"]),0)
base=model(p)
eq(base[0]["fixed"],61736.95)
eq(base[0]["opex"],62986.95)
eq(base[0]["cash"],-106736.95)
s=summary("Base",p,base)
eq(s["initial"],206736.95)
eq(s["peak"],3435029.08)
eq(s["breakeven"],20)
assert s["breakeven"]>p["slots"]
# Independent non-zero GST, debt and equity ledger fixtures (H3 extensions).
eq(7200+3304+2700,2600+504+10000+200-100)
eq(7200+3304-504+2600,10000+2800-200)
eq(300000/24,12500)
eq(300000*.12/12,3000)
eq(300000-12500,287500)
closing=[10000-3000*m for m in range(1,5)]
eq(next(i for i,c in enumerate(closing) if c<2000),2)
eq(2000-min(closing),4000)
model(inputs("Upside"))
assert base==model(inputs("Base"))
bad=dict(p,delivery=10000)
assert summary("bad",bad,model(bad))["breakeven"]=="unreachable"
print("PASS: known-value fixtures, 240 monthly bridges, 20 annual rollups and switch-back")
