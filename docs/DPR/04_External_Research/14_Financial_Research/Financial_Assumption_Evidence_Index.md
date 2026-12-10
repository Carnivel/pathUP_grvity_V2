# Financial Assumption Evidence Index (A5 & A6 Staging Package)

**Assignment:** H2-10  
**Date:** 2026-12-10  
**Purpose:** Map A4 technical baselines, H2.3 financial comparables, statutory/survey labour benchmarks, operating costs, tax rules, and funding rules into A5/A6 model input buckets without building a premature 5-year forecast or fabricating unverified numbers.

| Model Input Bucket | Verified Primary / Baseline Evidence | Key Values & Units | Status / Source Distinction | Register Reference |
|---|---|---|---|---|
| **One-Time Startup Expenditure** | DPIIT/Udyam fees; A4 tech build; MCA/legal quotes missing | Govt DPIIT/Udyam = INR 0; Pvt Ltd/LLP stamp duty & CA/legal incorporation fees = Pending Quote | Govt portal fee verified; professional/MCA fee gap logged | `Business_Operating_Cost_Benchmark_Register.csv` (`OPEX-01`, `OPEX-09`) |
| **Recurring Fixed Overhead** | Google Workspace / Zoho Workplace; Sentry; Cloud baseline | Zoho Free (<=5 users) or INR 59-399/user/mo; Google Base INR 99-270/user/mo; Cloud A4 baseline INR 4,782-14,209/mo; Vercel Pro USD 20/seat if used | Primary vendor pricing verified + A4 baseline preserved (FX 93.0431) | `OPEX-03..07`; `EXT-DAT-0032` |
| **Variable Operating Costs** | Razorpay PG; A4 OCR/LLM API rates (OpenAI/Gemini) | Razorpay = 2% + 18% GST (`~2.36%`); A4 catalogue cost assumptions remain unvalidated pending live runs | Payment fee verified; AI/human variable unit cost unvalidated | `OPEX-05`; `EXT-DAT-0033` |
| **Data Acquisition & Maintenance** | A4 Catalogue Scale Cost Scenarios (5 sizes x 3 sets) | 10-campus pilot feasible; A4 INR 300/hr verification rate unvalidated; human time unmeasured | A4 planning assumptions ONLY (must NOT be cited as observed actuals) | `EXT-DAT-0033`; `LAB-10` |
| **Staffing & Payroll** | Karnataka 2026-27 Min Wages + MoSPI PLFS 2023-24 + NIDHI-EIR | KA Zone-1 legal floor INR 17,295.81-20,972.20/mo; PLFS Urban Regular Mean: KA INR 28,478, KL INR 25,235, TN INR 23,268/mo | Official statutory floor & broad survey averages; specialized tech/sales CTC gap | `Staffing_and_Labour_Benchmark_Register.csv` |
| **Marketing, Sales & Working Capital** | Info Edge / Shiksha FY23-FY26 & H1FY27 performance | Shiksha FY26 Rev INR 1,698 Mn, Billings 1,637 Mn, Deferred Rev 390 Mn, Op PBT +131 Mn (7.7%); **Q2FY27 Billings -27.2% YoY, Op PBT -8 Mn** | Mature incumbent comparable ONLY; zero PathUp CAC/LTV/WTP validated yet | `Audited_Financial_Comparable_Data.csv` |
| **Taxation & Statutory** | Income-tax Act 2025 startup rules; MSME Udyam; GST | Sec 140/80-IAC 3-yr tax holiday (IMB + Pvt Ltd/LLP); Angel tax abolished 2025-04-01; GST 18% likely + **foreign SaaS RCM risk** | Official DPIIT/GST playbooks verified; CBIC classifications pending A5 | `Business_Formation_and_Tax_Evidence_Register.csv` |
| **Funding & Capital Buffers** | SISFS (closed 31 May 2026), KSUM grants, NIDHI, MeitY, CGSS | KSUM Idea INR 3L / Productisation INR 7-12L / Mkt Accel INR 10L / Seed Loan INR 15L (`Apply Now`); **Zero grant probability assumed** | Official scheme documentation; all eligibility contingent on founder entity/incorporation | `15_Funding/Startup_Funding_Scheme_Evidence_Register.csv` |
