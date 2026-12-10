# H2.3 Regulatory Evidence Acquisition Summary

**Assignment:** H2-09 (Regulatory, Privacy, Consumer Protection, Data Licensing, OSS/Vendor Terms, Corporate & Tax, Cybersecurity)  
**Date:** 2026-12-10  
**Author:** Hydrogen (Antigravity Regulatory, Financial and Funding Evidence Acquisition Agent)  
**Scope Notice:** Evidence acquisition and classification only. Neither final legal opinions nor compliance sign-off; Astra evaluates applicability independently in Phase A5.

---

## 1. Executive Evidence Overview

During H2.3, Hydrogen acquired **primary legislation, notified rules, official regulatory compendia, OSS licenses, vendor DPAs/terms, official government tax/MSME/DPIIT playbooks, and CERT-In directions** across all nine statutory and contractual domains required for A5, while inspecting PathUp's application codebase read-only to map actual vs proposed personal-data flows.

| Register / Dataset | Rows | Scope Covered |
|---|---:|---|
| [Regulatory_Instrument_and_Commencement_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Regulatory_Instrument_and_Commencement_Register.csv) | 15 | DPDP Act 2023 & Rules 2025 phased dates, CPA 2019, CCPA 2022/2023/2024, ASCI 2025/2026, CERT-In 70B, Copyright 1957, GODL, Udyam 2025, DPIIT/Tax 2026, GST FAQs |
| [PathUp_Privacy_Data_Flow_Evidence_Inventory.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/PathUp_Privacy_Data_Flow_Evidence_Inventory.csv) | 14 | Code-verified vs proposed PathUp data flows (`/ambassador`, `/predictor`, `CompareContext`, `InstitutionDemoLead`, `CampusStudent`, Studio auth, Sentry, cloud/AI) |
| [Educational_Advertising_and_Consumer_Protection_Evidence.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Educational_Advertising_and_Consumer_Protection_Evidence.csv) | 9 | Binding CCPA Misleading Ads/Dark Patterns/Coaching rules vs voluntary/co-regulated ASCI Education & Influencer rules |
| [Data_Access_and_Copyright_Evidence_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Data_Access_and_Copyright_Evidence_Register.csv) | 13 | Copyright Act Sec 2(o)/52, IT Act Sec 43/70B/79, GODL vs `data.gov.in` `robots.txt`, AISHE, UGC, AICTE, NIRF, NBA, NAAC, State CAPs, Shiksha/CollegeDunia prohibitions |
| [Third_Party_Processor_and_Software_Licensing_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Third_Party_Processor_and_Software_Licensing_Register.csv) | 15 | Django, Next.js, MySQL, Redis/Valkey split, Celery, Meilisearch, PyMuPDF vs pypdf/pdfplumber; OpenAI, GCP/Vertex AI, AWS, DigitalOcean, Cloudflare, Vercel Hobby split, Sentry |
| [Business_Formation_and_Tax_Evidence_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Business_Formation_and_Tax_Evidence_Register.csv) | 9 | Sole Prop vs OPC vs LLP vs Pvt Ltd; DPIIT (200 Cr / Deep Tech 300 Cr); Udyam S.O. 1364(E); Income-tax Act 2025 Sec 140/119/146; GST Entry 44 & RCM risk |
| [Regulatory_Applicability_Question_Register.csv](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/DPR/04_External_Research/13_Regulatory/Regulatory_Applicability_Question_Register.csv) | 9 | Decision-critical legal/compliance questions staged for Astra A5 and Founder checkpoint |

---

## 2. Key Commencement, Child-Data & Privacy Findings

1. **DPDP Phased Commencement (`G.S.R. 846(E)`, `EXT-SRC-0184`, as of 2026-12-10):**
   - **Already in force (13 Nov 2025):** Rules 1, 2, 17-21 & Schedules 5-6 (Data Protection Board establishment & digital-office procedure).
   - **Already in force (13 Nov 2026):** Rule 4 & First Schedule (Consent Managers: Indian company, >= INR 2 Cr net worth, 7-yr log retention).
   - **Commencing 13 May 2027 (18 months post-publication):** Rules 3 (notice), 5-16 (security safeguards & 1-yr log retention, immediate + 72h breach reporting, erasure, DPO contact, **verifiable parental consent under Rule 10**, Fourth Schedule child exemptions, <=90-day grievance redressal, cross-border restrictions), 22-23.
2. **High-Impact Child Data & Monetization Constraints (`EXT-SRC-0183` Sec 2(f), Sec 9, Sec 17(3)):**
   - Anyone under **18 years** is a child; PathUp's target Class 11-12 users fall squarely inside Sec 9.
   - Fourth Schedule Part A Item 3 exempts *educational institutions* solely for enrolled-student educational/safety tasks — **not third-party portals**. Likewise, Sec 17(3) startup exemption authority lists Sec 5, 8(3), 8(7), 10, 11, **omitting Sec 9**.
   - **Codebase Reality Check:** No student accounts or payment flows exist in code yet; `/admissions` is a 15-line stub; `/ambassador` (`next_frontend/src/app/ambassador/page.jsx`) collects `Class 11` / `Class 12` PII into `console.log` only; `/predictor` is ungated; `CompareContext` stores only in client `localStorage`. Crucially, legacy `Path_Up/pathup_backend/pathup_backend/settings.py:261` retains `send_default_pii=True` for Sentry.

---

## 3. Consumer Protection, Licensing & Corporate/Tax Highlights

- **Educational Advertising (`EXT-SRC-0189`, `EXT-SRC-0191`):** Paid institutional listings, rankings, placement stats, and Campus Ambassadors intersect binding **CPA 2019 / CCPA Misleading Ads 2022 / Dark Patterns 2023 ("Disguised Advertisement", "Drip Pricing", "False Urgency") / Coaching Guidelines 2024** (`consumerhelpline.gov.in` returned `403`; substantive rules verified in ASCI-Khaitan 2026 AdLaw Compendium) and co-regulated **ASCI Education Guidelines** (`past record is no guarantee of future prospects`, `>=50%` affiliating university font ratio, `"Ad"`/`"Sponsored"` disclosures).
- **OSS & Cloud Vendor Traps (`EXT-SRC-0193..0219`, `EXT-SRC-0171`):**
  - **PyMuPDF** = `GNU AGPL-3.0 / Artifex Commercial` (A4 retained `pypdf`/`pdfplumber`).
  - **Redis Server Version Split:** `redis<=7.2` & **Valkey** = `BSD-3-Clause`; `Redis 7.4` = `RSALv2/SSPLv1`; `Redis 8` = tri-licensed `RSALv2/SSPLv1/AGPLv3` (repo uses `redis==7.3.0` PyPI client).
  - **Vercel Hobby** = strictly non-commercial/personal and permits AI training on Hobby/trial content; commercial deployment requires Pro + DPA or BLR1 self-hosted VPS.
  - **OpenAI API** excludes API data from training by default but keeps 30-day abuse logs in US unless ZDR approved; **Google Vertex AI** (`asia-south1`) and **AWS India (AISPL `ap-south-1`)** provide Indian residency & formal DPAs.
- **Corporate, Startup & Tax (`EXT-SRC-0223..0230`):** Sole Proprietorship is excluded from DPIIT Startup Recognition (`EXT-SRC-0225`). `May 2026 Startup India Tax Playbook` documents **Income-tax Act 2025** mappings (`Sec 140 / 80-IAC` 3-yr tax holiday until 31 Mar 2030, `Sec 119 / 79` loss carry-forward, `Sec 146 / 80JJAA` 30% deduction on new hires <= INR 25k/mo, Angel tax abolished w.e.f. 1 Apr 2025) and DPIIT thresholds (`INR 200 Cr` turnover; `INR 300 Cr` / 20 yrs Deep Tech). `MSME Udyam S.O. 1364(E)` (eff. 1 Apr 2025) sets Micro `<=2.5 Cr / 10 Cr`, Small `<=25 Cr / 100 Cr`. **GST Reverse Charge (RCM)** on foreign SaaS imports (`OpenAI/Vercel/Sentry`) and non-exemption of institutional advertising from educational GST exemptions require explicit A5 review.

---

## 4. Acquisition Blockers Preserved (Non-Bypassed)

- `indiacode.nic.in` (IT Act 2000 consolidated text, Copyright Act, CPA 2019): HTTPS read timed out; IT Act operational rules covered via `CERT-In` (`EXT-SRC-0181`), CPA via `PRS` + `ASCI Compendium` (`EXT-SRC-0186`, `EXT-SRC-0189`), Copyright Act via `WIPO Lex` (`EXT-SRC-0188`).
- `consumerhelpline.gov.in` (CCPA Coaching Guidelines 2024 PDF): HTTP `403 Forbidden`; provisions verified via `EXT-SRC-0189` Ch. 12.
- `copyright.gov.in`: `SSL: CERTIFICATE_VERIFY_FAILED`; archived WIPO Act text + preserved gap.
- `naac.gov.in`, `afrc.kerala.gov.in`, `cbic-gst.gov.in` verbatim Rate Notification (`12/2017-CT(R)` / `10/2017-IT`): preserved as open gaps for `A5` (`H2_Acquisition_Gap_Register.csv`).
