# A5 Regulatory Evidence Index (Astra Intake)

**Prepared by:** Hydrogen (H2.3) | **Target Phase:** A5 (Regulatory, Compliance & Legal Risk Assessment) | **Date:** 2026-12-10  
**Do Not Pre-Judge:** Evidence map and extracted dates/provisions only; Astra conducts independent compliance evaluation.

---

## 1. Core Structured Registers in [13_Regulatory/](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Regulatory_Evidence_Acquisition_Summary.md)

| File | Rows | Key Decision-Critical Scope |
|---|---:|---|
| [Regulatory_Instrument_and_Commencement_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Regulatory_Instrument_and_Commencement_Register.csv) | 15 | Exact enactment/notification/effective dates across DPDP, CPA 2019, CCPA 2022/2023/2024, ASCI, CERT-In, Copyright, GODL, Udyam, DPIIT/Tax 2026, GST |
| [PathUp_Privacy_Data_Flow_Evidence_Inventory.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/PathUp_Privacy_Data_Flow_Evidence_Inventory.csv) | 14 | Code-verified (`next_frontend/src`, `Path_Up/pathup_backend`) vs proposed flows, <18 risk, cross-border routing |
| [Educational_Advertising_and_Consumer_Protection_Evidence.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Educational_Advertising_and_Consumer_Protection_Evidence.csv) | 9 | Paid listings (INR 3k/6k), rankings, placement/fee/accreditation claims, predictor disclaimers, FOMO, publisher defence |
| [Data_Access_and_Copyright_Evidence_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Data_Access_and_Copyright_Evidence_Register.csv) | 13 | Copyright Sec 2(o)/52, IT Act Sec 43/70B/79, GODL vs `robots.txt`, AISHE/UGC/AICTE/NIRF/NBA/NAAC/State CAPs, Shiksha/CollegeDunia bans |
| [Third_Party_Processor_and_Software_Licensing_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Third_Party_Processor_and_Software_Licensing_Register.csv) | 15 | Django/Next.js/Celery/Meilisearch/MySQL/Redis-Valkey split/PyMuPDF AGPL vs pypdf/pdfplumber; OpenAI/GCP/AWS/DO/Cloudflare/Vercel/Sentry DPAs |
| [Business_Formation_and_Tax_Evidence_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Business_Formation_and_Tax_Evidence_Register.csv) | 9 | Sole Prop vs OPC vs LLP vs Pvt Ltd; DPIIT (200 Cr / DeepTech 300 Cr); Udyam (S.O. 1364(E)); IT Act 2025 Sec 140/119/146; GST Entry 44 & RCM |
| [Regulatory_Applicability_Question_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Regulatory_Applicability_Question_Register.csv) | 9 | Prioritized legal/compliance decision questions (`AQ-01`..`AQ-09`) |

---

## 2. Decision-Critical Dates & Statutory Provisions

- **DPDP Act 2023 (`EXT-SRC-0183`) & DPDP Rules 2025 `G.S.R. 846(E)` (`EXT-SRC-0184`, `0185`):**
  - **2025-11-13 (Active):** Rules 1, 2, 17-21 & 5th-6th Schedules (Data Protection Board establishment & digital-office procedure).
  - **2026-11-13 (Active):** Rule 4 & 1st Schedule (Consent Managers: Indian company, >=INR 2 Cr net worth, 7-yr retention).
  - **2027-05-13 (Future Commencement — 18 months):** Rules 3 (notice), 5-16 (Rule 6 safeguards + 1-yr log retention; Rule 7 breach immediate notice + 72h detail; Rule 8 erasure/48h alert + 3-yr inactivity rule; Rule 9 DPO contact; **Rule 10 verifiable parental consent** via ID/age or DigiLocker virtual token; Rule 12 & 4th Schedule narrow child exemptions; Rule 14 <=90d grievance; Rule 15 cross-border powers), 22-23.
  - **Child Protections (<18 yrs, Sec 2(f) & Sec 9):** Verifiable parental consent (Sec 9(1)) and ban on tracking, behavioural monitoring, and targeted ads directed at children (Sec 9(3)). **Critical constraints:** 4th Schedule Item 3 exempts *educational institutions* only; **Sec 17(3) startup exemption authority omits Sec 9.** Penalty up to INR 200 Cr (Sec 9/8(6)) or INR 250 Cr (Sec 8(5)).
- **Codebase Reality (`next_frontend/src`, `Path_Up/pathup_backend`):** No student login, payment gateway, or GA4 analytics live. `/admissions` is a 15-line stub; `/ambassador` collects Class 11-12 PII (`console.log` only); `CompareContext` uses `localStorage`; `InstitutionDemoLead` captures unauthenticated B2B demo requests; **legacy `settings.py:261` sets `send_default_pii=True` on Sentry.**
- **Educational Ads & Dark Patterns (`EXT-SRC-0189`, `0191`):** Binding CPA 2019 (INR 10L/50L fines), CCPA Misleading Ads 2022 (<18 child threshold), Dark Patterns 2023 (bans *Disguised Ads*, *Drip Pricing*, *False Urgency* + June 2025 self-audit advisory), Coaching Sector Guidelines 2024 (`pp.79-84` of `EXT-SRC-0189`), and self-regulatory ASCI Education Guidelines (`>=50%` affiliating-body font rule, `"Ad"`/`"Sponsored"`, no `"100% placement"` guarantees).
- **Cybersecurity (`CERT-In` `EXT-SRC-0181`, eff. 2022-06-27):** **6-hour** cyber incident reporting, **180-day rolling logs retained in India**, NTP/NPL clock sync.
- **OSS & Processor Traps (`EXT-SRC-0171`, `0180`, `0204`, `0210..0219`):**
  - `PyMuPDF` = `AGPL-3.0 / Artifex Commercial` (A4 kept `pypdf` BSD-3 / `pdfplumber` MIT).
  - `Redis` server split: `<=7.2` / `Valkey` = `BSD-3-Clause`; `7.4` = `RSALv2/SSPLv1`; `Redis 8` = `RSALv2/SSPLv1/AGPLv3` (repo uses Python client `redis==7.3.0`).
  - `Vercel Hobby` (`EXT-SRC-0180`, `0219`) strictly **prohibits commercial usage** and permits Hobby/trial AI model training -> must use Vercel Pro ($20/seat/mo + DPA) or self-host Next.js on Indian VPS.
  - `OpenAI API` excludes training by default but stores 30-day abuse logs in US unless ZDR approved (`EXT-SRC-0210`); `Google Vertex AI` offers `asia-south1` Mumbai residency + CDPA (`EXT-SRC-0204`); `AWS India (AISPL)` provides INR billing & `ap-south-1` (`EXT-SRC-0193`, `0194`).
- **Entity, MSME & Tax (`EXT-SRC-0223..0230`):** Sole Proprietorship **excluded** from DPIIT Startup Recognition (`EXT-SRC-0225`). Income-tax Act 2025 maps startup benefits (`Sec 140/80-IAC` 3-yr profit holiday until 31 Mar 2030 w/ IMB cert; Angel Tax abolished w.e.f. 2025-04-01; `Sec 119/79` loss carry-forward; `Sec 146/80JJAA` 30% deduction on new hires <=INR 25k/mo). `MSME Udyam S.O. 1364(E)` (eff. 2025-04-01): Micro <=2.5 Cr inv / 10 Cr turnover (`INR 0` fee). **GST:** Entry 44 exempts incubatee services <=INR 50L/yr for 3 yrs in recognized TBIs ONLY; B2B ads/leads do not qualify as education tuition exemptions, and **foreign SaaS (OpenAI/Vercel/Sentry) creates 18% IGST Reverse Charge (RCM) exposure u/s 24 compulsory registration.**
