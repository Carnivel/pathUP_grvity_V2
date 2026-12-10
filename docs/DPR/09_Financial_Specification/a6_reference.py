"""A6 deterministic expected-volume reference, INR. Run with Python 3.13 -B."""
import calendar
import csv
from collections import defaultdict
from datetime import date, timedelta
from math import ceil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCENARIOS = ("Downside", "Base", "Upside", "Bootstrap")


def write(name, rows):
    with (ROOT / name).open("w", encoding="utf8", newline="") as out:
        writer = csv.DictWriter(out, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def inputs(name):
    with (ROOT / "Financial_Assumptions_Register.csv").open(encoding="utf-8-sig") as f:
        return {r["driver"]: date.fromisoformat(r[name]) if r["driver"] == "start"
                else float(r[name]) for r in csv.DictReader(f)}


def model(p):
    start = p["start"]
    assert start.day == 1
    monthly = []
    collections = defaultdict(float)
    pipeline = defaultdict(float)
    active = used = ar = deferred = retained = equipment = 0.
    cash = p["opening"]
    price = p["price"] * (1-p["discount"]) * (1-p["credit"])
    fixed = (p["host"]*p["fx"] + p["payroll"]*(1+p["load"]) + p["catalogue"]
             + p["marketing"] + p["admin"]) * (1+p["buffer"])
    day = 0
    for m in range(60):
        period = defaultdict(float)
        month = (start.month-1+m)%12+1
        year = start.year+(start.month-1+m)//12
        for _ in range(calendar.monthrange(year, month)[1]):
            cycle, offset = divmod(day, 28)
            if offset == 0:
                amplitude = 1 if month in (4,5,6,7) else -1 if month in (11,12,1,2) else 0
                contacts = min(p["pool"]-used, p["contacts"]*(1+amplitude*p["season"]))
                contacts = contacts if cycle >= p["pilot"] else 0
                used += contacts
                qualified = contacts*p["qual"]
                proposals = qualified*p["proposal"]
                pipeline[cycle+int(p["delay"])] += proposals*p["win"]
                repeat = active*p["renew"]
                new = min(pipeline[cycle], p["slots"]-repeat)
                period["expired"] += active
                period["renewals"] += repeat
                period["new"] += new
                period["contacts"] += contacts
                period["qualified"] += qualified
                period["proposals"] += proposals
                active = new+repeat
                bill = active*price
                period["billings"] += bill
                period["signed"] += active*p["price"]*(1-p["discount"])
                ar += bill
                deferred += bill
                collections[day+int(p["lag"])] += bill
            revenue = active*price/28
            period["revenue"] += revenue
            deferred -= revenue
            due = collections[day]
            ar -= due
            period["receipts"] += due*(1-p["loss"])
            period["writeoff"] += due*p["loss"]
            day += 1
        capex = p["capex"] if m == 0 else 0
        equipment += capex
        dep = min(equipment,p["capex"]/p["life"])
        equipment -= dep
        variable = ((period["new"]+period["renewals"])*p["delivery"]
                    +period["receipts"]*p["fee"])
        opex = fixed+variable+dep+period["writeoff"]
        profit = period["revenue"]-opex
        retained += profit
        ocf = period["receipts"]-fixed-variable
        cash += ocf-capex
        assert abs(cash+ar+equipment-deferred-retained-p["opening"]) < 0.00001
        assert active <= p["slots"] and used <= p["pool"]+1e-8
        monthly.append(dict(month=m+1, date=f"{year}-{month:02d}", **period, active=active,
                            fixed=fixed, opex=opex, profit=profit, economic=profit-p["founder"],
                            ocf=ocf, capex=capex, cash=cash, ar=ar, deferred=deferred,
                            equipment=equipment, retained=retained))
    return monthly


def summary(name,p,rows):
    net = p["price"]*(1-p["discount"])*(1-p["credit"])
    cm = net*(1-p["loss"])*(1-p["fee"])-p["delivery"]
    first = rows[0]
    def earliest(key):
        return next((r["month"] for r in rows if r[key]>0), "none")
    return dict(scenario=name, revenue=sum(r["revenue"] for r in rows),
                opex_avg=sum(r["opex"] for r in rows)/60, initial=p["reserve"]-first["cash"],
                peak=max(0,p["reserve"]-min(r["cash"] for r in rows)),
                peak_month=min(rows,key=lambda r:r["cash"])["month"],
                contribution=cm, breakeven=ceil((first["fixed"]+p["capex"]/p["life"])*28/(365.25/12)/cm) if cm>0 else "unreachable",
                slots=p["slots"], first_profit=earliest("profit"), first_ocf=earliest("ocf"),
                recovery=earliest("cash"), profit=rows[-1]["retained"],
                economic=sum(r["economic"] for r in rows))


def rounded(row):
    return {k:round(v,2) if isinstance(v,float) else v for k,v in row.items()}


if __name__ == "__main__":
    months, annual, totals, stresses = [], [], [], []
    for name in SCENARIOS:
        p = inputs(name)
        rows = model(p)
        months.extend(rounded(dict(scenario=name, **r)) for r in rows)
        for year in range(5):
            block = rows[12*year:12*year+12]
            annual.append(rounded(dict(scenario=name,year=year+1,closing_cash=block[-1]["cash"],
                                       **{k:sum(r[k] for r in block) for k in ("revenue","opex","profit","economic","receipts","ocf","capex")})))
        totals.append(rounded(summary(name,p,rows)))
    p = inputs("Base")
    for driver,value in dict(price=6000,win=.45,delay=3,renew=.75,lag=56,credit=.10,catalogue=9000,
                             payroll=48000,host=120.2,marketing=10000,season=.5,contacts=12).items():
        changed = dict(p, **{driver:value})
        stresses.append(rounded(dict(driver=driver,value=value,peak=summary("Base",changed,model(changed))["peak"])))
    for price in (3000,4500,6000):
        for renew in (.25,.55,.82):
            changed = dict(p,price=price,renew=renew)
            stresses.append(rounded(dict(driver=f"price {price} x renewal",value=renew,peak=summary("Base",changed,model(changed))["peak"])))
    write("A6_Monthly_Reference.csv",months)
    write("A6_Annual_Reference.csv",annual)
    write("Financial_Model_Reference_Results.csv",totals)
    write("A6_Sensitivity_Reference.csv",stresses)
    overlays = []
    for option in ("Unfunded", "Grant", "Equity", "Debt", "Extra hire"):
        case = dict(p, payroll=p["payroll"]+p["hire_alt"]) if option == "Extra hire" else p
        operations = model(case)
        financing = debt = 0.
        for r in operations:
            month = r["month"]
            grant = p["grant_alt"] if option == "Grant" and month == p["grant_month"] else 0
            equity = p["equity_alt"] if option == "Equity" and month == p["equity_month"] else 0
            loan = p["debt_alt"] if option == "Debt" and month == p["debt_month"] else 0
            principal = min(p["debt_alt"]/p["term_alt"], debt) if month > p["debt_month"] else 0
            interest = debt*p["rate_alt"]/12
            debt += loan-principal
            financing += grant+equity+loan-principal-interest
            cash = r["cash"]+financing
            overlays.append(rounded(dict(option=option,month=month,operating_revenue=r["revenue"],
                                         grant=grant,equity=equity,loan=loan,principal=principal,
                                         interest=interest,debt=debt,closing_cash=cash,
                                         remaining_gap=max(0,p["reserve"]-cash))))
    write("A6_Financing_Alternatives.csv",overlays)
