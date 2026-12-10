"""Run python -B model.py from any directory. Edit scenario inputs to rerun."""
import csv
from pathlib import Path
from math import ceil

OPS = Path(__file__).resolve().parent
TECH = OPS.parent / "11_Technology"
FX = 93.0431  # INR/USD, RBI current rates citing FBIL, 4 Dec 2026 13:00
VM = 48.0  # DigitalOcean Basic Regular 8 GiB, USD/month
BUCKET = 5.0
WEEKLY = 0.20
SQL = 15.15
LOADED_RATE = 300  # hypothetical INR per productive hour across roles
PRODUCTIVE_HOURS = 100  # assumed per person/month, after non-catalogue work
# name, offers/campus, local docs/campus, fields/offer, minutes/doc,
# minutes/field, conflict share, translation share of local docs, updates/year
CASES = [
    ("simple", 3, 2, 6, 8, 1, 0.03, 0.05, 2),
    ("planning", 5, 3, 8, 12, 2, 0.08, 0.20, 4),
    ("complex", 8, 5, 10, 20, 3, 0.15, 0.40, 8),
]

def save(path, rows):
    with path.open("w", newline="", encoding="utf8") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

def main():
    infrastructure = []
    for key, vms, db in [("shared", 1, 0), ("split", 2, 0), ("managed_floor", 1, SQL)]:
        total = vms * VM * (1 + WEEKLY) + BUCKET + db
        infrastructure.append(dict(plan=key, vendor="DigitalOcean", region="BLR1 intended; confirm inventory",
            pricing_date="2026-12-06", billing="USD per full month", vm_count=vms,
            vm_usd=vms*VM, weekly_backup_usd=round(vms*VM*WEEKLY,2),
            spaces_usd=BUCKET, mysql_usd=db, subtotal_usd=round(total,2),
            fx_inr_per_usd=FX, subtotal_inr=round(total*FX,2),
            treatment="Pre-tax list rates; no credit; within included transfer; sizing unqualified"))
    save(TECH/"Infrastructure_Cost_Scenarios.csv", infrastructure)
    catalogue = []
    for name, offers, docs, fields, extract, review, conflicts, translate, updates in CASES:
        for campuses in (10,50,100,400,1000):
            # Shared authority notice assumed reusable across up to 25 campuses.
            batches = ceil(campuses / 25)
            shared_minutes = 45*batches
            local_docs = campuses*docs
            offerings = campuses*offers
            field_count = offerings*fields
            sourcing = 15*campuses
            extraction = local_docs*extract
            verification = field_count*review
            translation = local_docs*translate*12
            conflict_work = offerings*conflicts*20
            qa = offerings*4
            initial = (shared_minutes+sourcing+extraction+verification+translation+conflict_work+qa)/60
            # On each update recheck one quarter of the initial field footprint.
            # Check one local notice per campus, plus shared order checks per batch.
            monthly_review = updates/12 * (verification*.25 + conflict_work + qa*.25)/60
            monthly = monthly_review + updates/12*(shared_minutes + campuses*extract + translation*.25)/60
            # Fixed monthly 4 hours for checking queues, permissions and recovery.
            monthly += 4
            host = infrastructure[0]["subtotal_inr"]
            catalogue.append(dict(case=name,campuses=campuses,offerings=offerings,
                local_docs=local_docs,shared_notices=batches,reviewed_fields=field_count,
                updates_per_year=updates,initial_hours=round(initial,2),
                initial_verification_hours=round(verification/60,2),initial_labour_inr=round(initial*LOADED_RATE,2),
                initial_labour_per_campus_inr=round(initial*LOADED_RATE/campuses,2),
                recurring_hours_month=round(monthly,2),recurring_review_hours_month=round(monthly_review,2),
                recurring_review_fte=round(monthly_review/PRODUCTIVE_HOURS,3),
                recurring_total_fte=round(monthly/PRODUCTIVE_HOURS,3),
                recurring_labour_inr_month=round(monthly*LOADED_RATE,2),
                shared_host_inr_month=host,monthly_modelled_subtotal_inr=round(monthly*LOADED_RATE+host,2)))
    save(OPS/"Catalogue_Scale_Cost_Scenarios.csv",catalogue)

if __name__ == "__main__":
    main()
