# A5 Critical Evidence Gaps and Decision Questions (Astra Intake)

**Prepared by:** Hydrogen (H2.3) | **Date:** 2026-12-10  
**Purpose:** Concise register of unresolved gaps, A4 inherited dependencies, and founder inputs required before or during A5 / A6.

---

## 1. Critical Unresolved Founder Inputs (Blocking Final Legal & Financial Determinations)

1. **Legal Entity & Incorporation Status (Unknown in Repo):** Is PathUp operating informally, as a Sole Proprietorship (ineligible for DPIIT/SISFS/KSUM/Sec 80-IAC), LLP, or Pvt Ltd? Multi-founder equity/ESOP plans?
2. **Off-Repository Financial Baseline (`GAP-0001..0018` preserved):** Promoter capital commitment, current bank balance, target monthly burn cap, and prior expenses remain missing from `01_Internal_Evidence/`.
3. **Commercial Launch Geography vs Pilot Geography:** Karnataka recommended strictly for *technical* 10-campus pilot (A4); commercial launch state (`Kerala`, `Karnataka`, `Tamil Nadu`) remains undecided, directly determining eligibility for **KSUM** vs **ELEVATE** vs **TANSEED** vs **MeitY GENESIS (Tier-II/III)**.
4. **Under-18 User & Enquiry Policy:** Confirm whether PathUp launches **accountless/no-student-PII discovery first** or collects `/ambassador` / enquiry data from <18 Class 11-12 students (triggering DPDP Sec 9 verifiable parental consent & anti-tracking/ad rules before 2027-05-13).
5. **Outstanding A4 Dependencies (`DEC-0020` / `GATE-A4`):**
   - Approve/reject PUI target architecture (`Recommended_PUI_Target_Architecture.md`).
   - Confirm owner-direct institutional publication & claim warranty policy.
   - Authorize hands-on human verification timing trial (`A4-HF05`) to validate `INR 300/hr` assumption.
   - Conduct primary institutional WTP fieldwork (`A3` gap) on experimental `INR 3,000` / `INR 6,000` (4-week) pricing.

---

## 2. Preserved External Acquisition Gaps (`H2_Acquisition_Gap_Register.csv`: `EXT-GAP-0026..0035`)

| Gap ID | Missing Evidence | Cause / Blocker | Interim Workaround / A5 Requirement |
|---|---|---|---|
| `EXT-GAP-0026` | Official `indiacode.nic.in` consolidated IT Act 2000 & CPA/Copyright full bare PDFs | Repeated HTTPS read timeouts on `indiacode.nic.in`; SSL cert fail on `copyright.gov.in` | Use `EXT-SRC-0181` (CERT-In 70B), `EXT-SRC-0186` (PRS CPA), `EXT-SRC-0188` (WIPO Copyright 1957); verify consolidated IT Act text via Gazette/MeitY in A5 |
| `EXT-GAP-0027` | Direct CCPA Guidelines on Coaching Sector 2024 PDF from `consumerhelpline.gov.in` | HTTP `403 Forbidden` automated response | Provisions & dates verified via `EXT-SRC-0189` (ASCI-Khaitan 2026 AdLaw Compendium Ch.12); fetch PDF manually via browser if verbatim clause numbering required |
| `EXT-GAP-0028` | Redis actual staging/dev server version & `mysqlclient` vs `PyMySQL` audit | Repo declares client `redis==7.3.0`; actual server OS/container version varies per env | Enforce BSD-3-Clause **Valkey** or pinned Redis `<=7.2` in production recommendation to eliminate SSPL/AGPLv3 exposure |
| `EXT-GAP-0029` | OpenAI approved ZDR eligibility & AWS EC2 Mumbai full JSON SKU sheet | Requires enterprise sales approval / 314.9 MB unarchived EC2 JSON (`EXT-GAP-0024` preserved) | Enforce strict zero-PII inputs to LLM APIs or pin Vertex AI `asia-south1` under CDPA (`EXT-SRC-0204`) |
| `EXT-GAP-0030` | Verbatim CBIC GST Rate/RCM Notification texts (`12/2017-CT(R)` / `10/2017-IT`) & MCA statutory fee schedule PDF | Direct regulatory lookup deferred pending entity/service scope | Treat institutional ads/SaaS as non-exempt 18% GST + evaluate foreign SaaS RCM exposure u/s 24 compulsory registration |
| `EXT-GAP-0031` | Kerala Shops & Commercial Establishments sector Minimum Wage PDF (`lc.kerala.gov.in`) | `SSL: CERTIFICATE_VERIFY_FAILED` self-signed chain | Use MoSPI PLFS Urban Kerala `INR 25,235/mo` (`EXT-SRC-0260`) + KA Zone 1 floor (`INR 17,295.81/mo`) until state Labour PDF retrieved |
| `EXT-GAP-0032` | Audited FY25/FY26 AR PDFs for PhysicsWallah, Veranda, Just Dial, CL Educate, IndiaMART, Collegedunia | JS/SPA investor portals (`PW`, `Veranda`, `JustDial`), `403` (`CL`), `404` (`IndiaMART`), unlisted (`Collegedunia`) | Anchor on audited Info Edge / Shiksha (`EXT-SRC-0074`, `0233`, `0234`); obtain exchange filings via browser/NSE if peer margin triangulation needed in A5 |
| `EXT-GAP-0033` | Private startup tech/sales compensation bands & CA/legal retainers (`EXT-GAP-0034`) | Govt wage datasets exclude private Bengaluru/Kochi engineering & institutional B2B sales bands; NIXI omits retail registrar table | Gather founder recruitment assumptions, local CA quotes & market ranges cleanly for A6 sensitivity scenarios |
| `EXT-GAP-0035` | Karnataka ELEVATE 2026 guidelines, Tamil Nadu TANSEED circulars, KSUM IdeaBox login-gated scheme PDFs | `missionstartupkarnataka.org` timeout; `eitbt.karnataka.gov.in` SSL error; `startuptn.in` SPA shell; IdeaBox requires applicant login | Classify ELEVATE/TANSEED as *Insufficient evidence*; verify KSUM IdeaBox circulars only upon founder/Kerala selection without pre-counting grants |

---

## 3. Top A5 Priority Decisions Required from Astra

1. **Sec 9 DPDP Readiness Gate before `2027-05-13`:** Can PathUp validate commercial revenue via pure B2B institutional profiles **without student behavioural tracking or unconsented <18 lead generation**?
2. **Legacy Technical Remediation:** Remove `send_default_pii=True` (`settings.py:261`), block unauthenticated legacy `campus/views.py`, forbid Vercel Hobby commercial deployment, and keep PyMuPDF (`AGPL-3.0`) out of network APIs.
3. **Shiksha Organic-Traffic Compression (`-27.2%` Q2FY27 billings):** How does Info Edge's public warning on AI search summaries compressing student referral traffic reshape PathUp Core's acquisition & monetization assumptions in A5/A6?
4. **Entity & Tax Optimization:** Compare Pvt Ltd vs LLP under Income-tax Act 2025 (`Sec 140/119`), DPIIT/KSUM eligibility, and Entry 44 TBI incubation vs GST RCM obligations on US SaaS bills.
