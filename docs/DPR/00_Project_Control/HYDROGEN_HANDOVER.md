# Hydrogen-to-Astra Handover (Phase H1)

## Current checkpoint | 10 December 2026

A6 is **APPROVED WITH DOCUMENTED LIMITATIONS** (`DEC-0029`). **H3 is COMPLETE WITH DOCUMENTED LIMITATIONS (Ready for Founder Review)**; `PathUp_Five_Year_Financial_Model.xlsx` and all supporting CSVs/reports are validated in `docs/DPR/11_Financial_Workbook/`. **`A8` remains Pending separate founder authorization.** See [H3-to-A8 Financial Handover](../11_Financial_Workbook/H3_to_A8_Financial_Handover.md) and [H3 Validation Report](../16_Quality_Assurance/H3_Financial_Workbook_Validation_Report.md).

Earlier handovers below are historical.

## A. Assignment Details

- **Phase:** H1 — Internal Discovery, Document Authority, Evidence Preparation and Research Workspace Initialization
- **Agent:** Antigravity + Hydrogen (Execution and Research Support Agent)
- **Inspection Date:** `2026-12-05` (Asia/Kolkata)
- **Repository Root:** `c:\Users\anandhu\pathupu_test_antigravity`
- **Parent Revision:** Branch `feature/pathup-database-v2`, HEAD `e63ee60ccffdc1b0de4b34cb2db8f4c633f775ec` (dirty working tree preserved)
- **Nested Repository Revision (`Path_Up/`):** Branch `feature/pathup-database-v2`, HEAD `d7ea6e435efce0ae7107bd84da0e24a30734eddd` (dirty working tree preserved)
- **Completion Status:** **Complete with documented limitations** (Ready for Founder Review; A1 pending Founder Authorization)

---

## B. Work Completed

- Inspected parent and nested Git repositories read-only and recorded exact branch/HEAD/dirty states.
- Initialized `docs/DPR/` workspace and created all persistent project control files (`00_Project_Control/`).
- Inventoried and SHA-256-hashed all internal documents (`Internal_Document_Inventory.csv`), excluded rejected Gemini DPR remnants (`DPR Docs/` empty) and personal-use roadmaps (`DOC-0049`, `DOC-0096`), and resolved all 21 pointer stubs to final targets.
- Built document authority, section-level supersession, outdated claims, contradiction, and product-scope clarification registers (`Document_Authority/`).
- Mapped repository components, technologies, architecture relationships, 10 internal product briefs, 23 preliminary capabilities, and 34 line-numbered code references.
- Populated traceable internal evidence registers (`06_Evidence_Registers/`) and the token-optimized `Astra_Reading_Package/` (3,200 words across 6 files).
- Executed mechanical QA and repository safety verification (`16_Quality_Assurance/H1_Validation_Report.md`).

---

## C. Actual Evidence Inventory (Calculated from Generated Registers)

| Metric | Count | Source Register |
|---|---|---|
| Total repository items inventoried (docs + visual assets) | **101** | `Internal_Document_Inventory.csv` |
| Markdown / text documents discovered | **89** | `Internal_Document_Inventory.csv` |
| Documents successfully extracted | **87** | `Internal_Document_Inventory.csv` |
| Documents excluded (personal-use roadmaps) | **2** | `Internal_Document_Inventory.csv` (`DOC-0049`, `DOC-0096`) |
| Visual binary/SVG assets (metadata only) | **12** | `Unreadable_or_Inaccessible_Documents.csv` |
| Restricted/excluded entries logged | **5** | `Excluded_and_Restricted_Sources.csv` |
| Restricted-authority documents | **4** | `Document_Authority_Register.csv` |
| Historical-authority documents | **19** | `Document_Authority_Register.csv` |
| Section-level supersession mappings | **10** | `Document_Supersession_Matrix.csv` |
| Outdated implementation claims catalogued | **7** | `Outdated_Implementation_Claims.csv` |
| Pointer documents resolved | **21** | `Pointer_Document_Resolution_Register.csv` |
| Unresolved pointer documents | **0** | `Pointer_Document_Resolution_Register.csv` |
| Repository components indexed | **10** | `Repository_Component_Inventory.csv` |
| Technologies inventoried | **22** | `Technology_Inventory.csv` |
| Internal evidence records | **40** | `Internal_Evidence_Register.csv` |
| Preliminary company statements | **17** | `Preliminary_Company_Statement_Register.csv` |
| Product capabilities indexed | **23** | `Preliminary_Product_Capability_Matrix.csv` |
| High-value code references | **34** | `High_Value_Code_References.csv` |
| Contradictions recorded | **12** | `Internal_Contradiction_Register.csv` |
| Information gaps recorded | **18** | `Internal_Information_Gap_Register.csv` |

---

## D. Major Observations

- **PathUp Core (Student Platform):** Directly observed Next.js `16.1.6` discovery routes (`/colleges`, `/compare`, `/fee-atlas`, `/predictor`, `/courses`, `/exams`, `/careers`, `/guides`, `/explore/[slug]`, 5 `/tools/*`). Static `coursesData.js` has `78` numeric IDs across `6` streams; `/admissions` is a 15-line stub; `/ambassador` logs only to `console.log`; student accounts and mobile apps have zero code. Legacy `pathup_db` (`DOC-0063`, `2026-12-02`) held `838` colleges (`4` published), `544` ratings `>5`, `3` undated positive fee rows, and `0` cutoffs.
- **Backend (`Path_Up`):** Django `6.0.2` / DRF `3.16.1` monolith splits into Legacy V1 (`settings.py`, `urls.py`) and uncommitted Database V2 (`settings_v2.py`, `urls_phase3a.py`, `core_v2/`). Legacy `pathup_db` had 2 missing `colleges` migrations and 39 live-only columns (`Course.trending` insert hazard).
- **Database V2:** `DOC-0037` (`2026-12-04`) reports `core_v2.0007` applied on local serving `127.0.0.1:13306/pathup_db_v2` (87 Core tables, 8 principals/views/triggers), with an empty position-0 release active on loopback gateway `:3100`. **Real educational rows = 0.** Independent Reviewer/Publisher seats remain unassigned; uncommitted working tree adds `owner_direct_publish` (`core_v2/proposal.py:75-88`).
- **CMS & Studio:** Extensively implemented across Phases 0–5 (`DOC-0061`: `34` models, `31` blocks, Tiptap Editor V2, JWT+TOTP MFA, 8 roles, `DataProposal`, lease outbox, MVCC Meilisearch swap, `MultiFernet` webhooks). Note `DOC-0038` Sec 11 and parts of `DOC-0042` contain obsolete `PROPOSED` text, and `urls_phase3a.py` returns `410` on legacy Studio catalog endpoints in favor of uncommitted `/studio/catalog-v2/`.
- **PathUp Intelligence:** Only CLI importers, 5 `enrich*.cjs` scripts, and an HMAC-signed draft-only Python adapter (`core_v2/handoff.py`, `DOC-0029`) exist. Zero AI/LLM SDKs or web/PDF crawlers exist.
- **PathUp Insights:** Scope ambiguity `INS-01` (`DOC-0043`) remains open between `/api/insights/fee-atlas/` + SEO aggregates and `/guides`. Conversion analytics are unbuilt.
- **Institutional (`Campus` / `Acadamix`):** `/solutions` markets 9 ERP modules; backend implements only attendance/batches/CSV/demo-leads. Legacy `campus/views.py` is unauthenticated; V2 `core_v2/campus_access.py` enforces JWT + `CampusMembership` + SQL `FOR SHARE`. Zero billing code exists.
- **Infrastructure & Security:** Local Windows V2 loopback infrastructure is verified (`DOC-0037`), but production hosting (`https://pathup.in`), VPS/Nginx/systemd, backups, and CI/CD are absent from the repo. Legacy `settings.py` retains literal credentials, `CORS_ALLOW_ALL_ORIGINS=True`, and `send_default_pii=True`.

---

## E. Critical Issues for Astra Verification

1. **Commercial Product Scope (`CONF-0011`, `GAP-0006`):** Determine whether Acadamix/Campus ERP and Insights belong in immediate DPR commercial modelling (`Product_Scope_Clarification_Register.csv`). **Priority: Critical.**
2. **Verified Data Coverage & Rollout (`CONF-0005`, `GAP-0008`, `GAP-0009`):** Reconcile `0` real rows in `pathup_db_v2`, unassigned Reviewer/Publisher seats, and uncommitted `owner_direct_publish` vs 10-campus Karnataka pilot plan (`DOC-0036`, `DOC-0037`). **Priority: Critical.**
3. **Production Operations & Traction (`GAP-0001`–`GAP-0005`):** Confirm legal entity, historical spend, live `https://pathup.in` state, traffic, and partnerships outside the repo. **Priority: Critical.**
4. **Public Read Tail Latency (`DOC-0032`, `GAP-0011`):** Assess shared-MySQL 400-campus p95 misses (`639 ms` Finder vs `150 ms` target) before scaling projections. **Priority: High.**
5. **Legacy Security & DPDP Compliance (`CONF-0008`, `GAP-0012`–`GAP-0014`):** Verify whether legacy `settings.py` credentials or unauthenticated `campus/views.py` were ever exposed publicly, and assess DPDP Act 2023 compliance. **Priority: Critical.**

---

## F. Founder Confirmation Requirements

See `01_Internal_Evidence/Astra_Reading_Package/05_Founder_Information_Gaps.md` (`GAP-0001`–`GAP-0009`, `GAP-0012`–`GAP-0013`, `GAP-0018`): legal entity, cap table, capital/burn/funding ask, live hosting/traffic, commercial scope, launch geography, staffing for V2 Reviewer/Publisher, security remediation confirmation, and primary customer research authorization.

---

## G. Astra Reading Sequence

1. `00_Project_Control/HYDROGEN_HANDOVER.md` *(this document)*
2. `00_Project_Control/MASTER_SPECIFICATION.md`
3. `00_Project_Control/PROJECT_STATE.md`
4. `01_Internal_Evidence/Astra_Reading_Package/00_READ_FIRST.md`
5. `01_Internal_Evidence/Astra_Reading_Package/01_PathUp_Consolidated_Internal_Brief.md`
6. `01_Internal_Evidence/Astra_Reading_Package/02_Critical_Evidence_Index.md`
7. `01_Internal_Evidence/Astra_Reading_Package/03_Astra_Reading_Priority.md`

---

## H. Validation Results

All file integrity, CSV parsing, unique-ID, cross-reference resolution, pointer-target resolution, exclusion compliance, and Git working-tree safety checks passed (see `16_Quality_Assurance/H1_Validation_Report.md`).

---

## I. Next Authorized Phase

**A1 — Internal Project Assessment and Research Methodology (Codex + Astra)** — **Pending Founder Authorization.** Hydrogen stops here.

---

# Hydrogen-to-Astra Handover (Phase H2)

**Date:** `2026-12-05` (Asia/Kolkata)  
**Author:** Antigravity + Hydrogen  
**H2 Status:** **COMPLETE WITH DOCUMENTED LIMITATIONS** *(First-priority P1 requests `H2-01`..`H2-06` acquired and verified; Staged P2 requests `H2-07`..`H2-10` preserved as `Deferred - awaiting A4/A5 gate` per manifest dependencies)*  
**Next Pending Gate:** **`A2`** — *Industry, regional markets, problem validation & market sizing* (Codex + Astra — **Pending Separate Founder Authorization**). Hydrogen stops here without starting A2 analysis.

---

## A. Acquisition Scope Summary (`H2-01` through `H2-10`)

| Request ID | Domain / Focus | Primary Files | Extracted CSVs | Packet / Delivery Path | Final Status |
|---|---|---|---|---|---|
| `H2-01` | AISHE Higher Ed (`2021-22`..`2023-24`, Metadata) | 7 | `EXT-DAT-0001..0003` | `04_External_Research/01_Industry/H2_01_AISHE_Evidence_Packet.md` | **Acquired - verified** |
| `H2-02` | UDISE+ Feeder Cohorts (`2022-23`..`2025-26`) | 8 | `EXT-DAT-0004..0005` | `04_External_Research/02_Regional_Markets/H2_02_UDISE_Evidence_Packet.md` | **Acquired - verified** |
| `H2-03` | KEAM / KEA / TNEA Admission Flows (`2025`, `2026`) | 33 | `EXT-DAT-0006..0009` | `04_External_Research/02_Regional_Markets/H2_03_Regional_Admissions_Evidence_Packet.md` | **Acquired - verified** |
| `H2-04` | UGC, MoE INI, AICTE, DTE TN, DCE KA, NIRF 2025 | 17 | `EXT-DAT-0010..0013` | `04_External_Research/02_Regional_Markets/H2_04_Recognized_Institutions_Evidence_Packet.md` | **Acquired - verified** |
| `H2-05` | Competitors (Info Edge/Shiksha, Collegedunia, Careers360, CollegeDekho) & Portals | 12 | `EXT-DAT-0014` | `04_External_Research/05_Competitors/H2_05_Competitor_Evidence_Packet.md` | **Acquired - verified** |
| `H2-06` | Public Institutional Tenders, EOIs & Policies (NISM, MDI, DESPU) | 6 | `EXT-DAT-0015` | `04_External_Research/06_Customer_Research/H2_06_Institutional_Procurement_Evidence_Packet.md` | **Acquired - verified** |
| `H2-07..10` | Staged `A4/A5` Evidence (Sample Inst, Cloud Pricing, Legal Texts, Funding) | 0 | None | `04_External_Research/Astra_Evidence_Package/05_A4_A5_Staged_Evidence_Status.md` | **Deferred - awaiting A4/A5 gate** |

Total: **`83` primary files** in `05_Primary_Sources/` (`EXT-SRC-0001`..`0083`), **`15` structured CSV datasets** in `04_External_Research/` (`EXT-DAT-0001`..`0015`), **`6` per-request Evidence Packets**, **`4` external registers**, and **`6` token-optimized Astra briefs** (`2,299` words total).

---

## B. Critical H2 Methodological Warnings & Blockers for Astra (`A2` / `A3`)

1. **AISHE Stock vs Flow (`EXT-DISC-0001`):** `UG_Est_Total` (`34.58M` India, `2.10M` KA, `0.97M` KL, `2.75M` TN in `2023-24`) is multi-year cumulative **stock**, not annual freshman intake (withheld per `AISHE_Metadata_Official.pdf` s.3.2); use `Out-Turn` (`7.78M` India UG) + `UDISE+` + state admission flows.
2. **AISHE Imputation vs Actual (`EXT-DISC-0002`):** Total/UG/PG/GER columns (`Table 6/43/47`) include imputation; management split, distance/online modes, and programme/outturn tables cover Actual Survey Responses only.
3. **UDISE+ 11-12 Combined & Kerala 2022-23 Artifact (`EXT-GAP-0003`, `EXT-DISC-0005`):** UDISE+ booklets aggregate Grades `11-12` (`Existing Structure`) and omit standalone Class 12 splits and board completions; Kerala's `2022-23` printed retention of `100.0%` is a capped reporting artifact prior to `~90%` readings in `2023-26`.
4. **Institution Universe Overlaps (`EXT-DISC-0003`, `0004`):** AISHE universities include INIs (`6 KA, 6 KL, 9 TN`), whereas UGC `2026` API (`180` target-state universities) excludes INIs. College directories (`AISHE`, `UGC 2(f)/12(B)`, `UGC Autonomous`, `DTE TN`, `DCE KA`, `NIRF`) overlap heavily and cannot be summed blindly.
5. **Admission & Portal Gaps (`EXT-GAP-0004`..`0007`, `EXT-DISC-0006`..`0008`):** `www.aicte-india.org` refused TCP (`WinError 10061`) & `facilities.aicte-india.org` angular endpoint returned `404`; TNEA `2025` historic PDFs returned `403`; KEA June `2026` seat matrix uses unreadable legacy Kannada fonts; TNEA `2026` Round 3 Gen Acad PDF swapped `BC/BCM` & `SC/SCA` headers (corrected in `EXT-DAT-0009`); general Arts/Science UG flows are decentralized across university portals.
6. **AI Search Signal vs Opacity in Competitors & Procurement (`EXT-DISC-0009`..`0011`, `EXT-GAP-0008`, `0009`):** Shiksha FY26 organic visits fell `-30%` (`460M -> 322M`) per Info Edge AR p.49 (attributed to AI chatbots & search summaries) even as B2B clients rose (`1,400+ -> 1,600+`) and PBT turned `+INR 131 Mn`. Private competitors publish no audited financials or public rate cards; NISM/MDI public EOIs omit winning L1/QCBS unit prices.

---

## C. Priority Reading Sequence for Astra (`A2` / `A3`)

1. `00_Project_Control/HYDROGEN_HANDOVER.md` *(Phase H2 section)*
2. `04_External_Research/Astra_Evidence_Package/00_H2_READ_FIRST.md`
3. `04_External_Research/Astra_Evidence_Package/01_H2_01_02_Sector_and_Feeder_Data.md`
4. `04_External_Research/Astra_Evidence_Package/02_H2_03_04_Regional_Admissions_and_Institutions.md`
5. `04_External_Research/Astra_Evidence_Package/03_H2_05_06_Competitors_and_Procurement.md`
6. `04_External_Research/Astra_Evidence_Package/04_Evidence_Gaps_and_Discrepancies.md`
7. `04_External_Research/Astra_Evidence_Package/05_A4_A5_Staged_Evidence_Status.md`
8. Deep-dive registers & CSVs in `06_Evidence_Registers/` and `04_External_Research/` as required.

---

## D. Validation & Repository Safety Result

Mechanical QA, full `83/83` SHA-256 verification, CSV sum verification, zero-PII checks, and Git working-tree preservation passed (`16_Quality_Assurance/H2_Validation_Report.md`). Zero modifications outside `docs/DPR/` (`Parent HEAD e63ee60ccffdc1b0de4b34cb2db8f4c633f775ec`, `Path_Up HEAD d7ea6e435efce0ae7107bd84da0e24a30734eddd`).

**H2 Execution Completed. Next Pending Gate: `A2` (Codex + Astra) — Awaiting Separate Founder Authorization.**

---

# Hydrogen-to-Astra Handover (Phase H2.1 — Intermediate Targeted Evidence Acquisition)

**Date:** `2026-12-06`  
**Preceding Gate:** `GATE-A2` Approved with Documented Limitations  
**Current Intermediate Task:** **`H2.1`** (`COMPLETE`)  
**Next Pending Gate:** **`GATE-A3`** (`Pending` Separate Founder Authorization)

---

## A. H2.1 Scope Delivered (`F01`–`F05`)

1. **`F01` (High — `Partially Completed`):** Extracted Kerala `2024-25` DCE First-Year Arts/Science (`105,926` = `50,289 BA + 39,276 BSc + 16,361 BCom`) & `2025-26` DTE B.Tech sanctioned intake (`52,118` across `166` cols) from `EXT-SRC-0094` (`EXT-DAT-0016`) + `Calicut FYUGP CAP 2026-27` rules (`EXT-SRC-0096`). Documented `TNGASA 503` & decentralized `UUCMS/KL CAP` statewide net-joining aggregation block (`EXT-GAP-0014`).
2. **`F02` (High — `Partially Completed`):** Extracted CBSE `Table-IX` Statewise Full Subjects & `Table-I/II` repeaters (`2025` & `2026` visual verification -> `EXT-DAT-0017`), Kerala DHSE+VHSE (`2025 SAY` separated), KA ES II PUC `2024-25` (`73.45%`), and visual TN DGE March `2025` (`7,92,494` sch / `16,904` pvt -> `EXT-DAT-0018`). Isolated `2026` KSEAB/DGE press figures as provisional (`dge.tn.gov.in` SSL/S3 `404`), verified `0` domestic domicile matrices in AISHE 60 tables (`Tables 16–18` Foreign only), and logged CISCE/NIOS state absences (`EXT-GAP-0015`, `0016`).
3. **`F03` (High — `Partially Completed; Buyer Confirmation Deferred to A3`):** Built `454`-institution private crosswalk (`TN 213`, `KA 128`, `KL 113` in `EXT-DAT-0019`), matching `225` across `2+` registries and flagging `65` shared-domain/group clusters while excluding `32` pure Govt/Anna Univ codes. Staged structured non-fabricated A3 buyer interview protocol (`A3_Additional_Evidence_Index.md`).
4. **`F04` (Medium — `Completed with KEA Amendment Caveat`):** Preserved A2 TNEA `422` colleges / `3,468` branch rows and proved root cause (`pypdf` column concatenation + 1-digit codes `1–5`); visually verified `KEAM 2025/2026 Highlights` and `KEA ED 101 TEC 2026` Annexures A–V (`160,461` intake / `75,549` KEA seats -> `EXT-DAT-0020`, `EXT-DISC-0017`, `0018`).
5. **`F05` (High — `Partially Completed`):** Verified `TN ES 2025-26 Sec 6.12.1` (`61` univs, `1,632` Arts/Sci cols; `Table 7.4` is Water Supply) & `KA ES 2025-26 Tables 11.20–21` (`861` Govt+Aided cols / `567,588` enrolled, excl Unaided -> `EXT-DAT-0021`); logged `TVA_BOK_0065875` (`2024-25 Table 7.4: 4,75,546`) `404` blocker preserving A2 definition exclusion (`EXT-GAP-0017`).

---

## B. Priority Reading Sequence for Astra (`A3` Start Upon Authorization)

1. `00_Project_Control/HYDROGEN_HANDOVER.md` *(this H2.1 section)*
2. `04_External_Research/H2.1_Targeted_Evidence_Acquisition_Report.md`
3. `04_External_Research/A3_Additional_Evidence_Index.md` *(datasets map + A3 fieldwork instruments)*
4. `16_Quality_Assurance/H2.1_Validation_Report.md`
5. `03_Research_Methodology/A2_Hydrogen_Followup_Manifest.csv` & `06_Evidence_Registers/*.csv`

**H2.1 Intermediate Task Complete. `GATE-A3` Remains `Pending` Separate Founder Authorization.**

---

# Hydrogen-to-Astra Handover (Phase H2.2 — Technical, Educational Data & Operational Evidence Preparation)

**Date:** `2026-12-06`  
**Preceding Gate:** `GATE-A3` Secondary Research Approved with Documented Limitations *(Primary customer validation remains pending)*  
**Current Intermediate Task:** **`H2.2`** (`COMPLETE`)  
**Next Pending Gate:** **`GATE-A4`** (`Pending` Separate Founder Authorization)

---

## A. H2.2 Scope Delivered (`H2-07`, `H2-08`, PUI Evidence Package & Ops Measurement Prep)

1. **`H2-07` (`Partially Completed` — Educational Data Sources, Infrastructure, Rights & Candidate Sample):**
   - Catalogued `13` official data domains (`EXT-DAT-0022`), acquired the `15,749`-row NBA Accredited Programmes portal (`EXT-SRC-0138` -> `EXT-DAT-0023` exposing `9,159` `<=2024` vs `6,492` `>=2025` rows & `UG`/`Under Graduate` splits), archived the `OGD India GODL Gazette Notification` (`EXT-SRC-0140`) alongside `data.gov.in/robots.txt` (`Disallow: /`, `EXT-SRC-0141`, `EXT-DISC-0025`), captured portal `robots.txt`/copyright notices (`EXT-SRC-0136..0142`), and curated `15` candidate non-PII public sample docs (`EXT-DAT-0024`, incl. `7` extracted `NIRF 2025 DCS` PDFs `EXT-SRC-0129..0135`). Logged `NAAC` (`EXT-GAP-0021`) and `Kerala AFRC/HED` (`EXT-GAP-0022`) HTTPS timeouts; final representative pilot sample remains pending Astra's `A4` sample gate (`EXT-GAP-0010`).
2. **`H2-08` (`Acquired — Verified` — Extraction Tooling, AI, Cloud, DB, Storage, Search & Monitoring Pricing):**
   - Archived `28` primary vendor pricing & PyPI OSS package files (`EXT-SRC-0143..0170`), producing `EXT-DAT-0025` (`9` OSS tools + `5` Cloud APIs, highlighting `PyMuPDF 2.2` dual `GNU AGPL-3.0 / Artifex Commercial License` vs `MIT`/`BSD-3` parsers) and `EXT-DAT-0027` (`16` infrastructure/AI pricing rows across DigitalOcean `BLR1`, Hetzner, AWS RDS/S3/Backup `ap-south-1`, Cloudflare R2, Vercel, Meilisearch Cloud/OSS, Sentry, Vertex AI Gemini, OpenAI). Logged AWS EC2 Mumbai `314.9 MB` JSON / Hetzner per-SKU HTML omissions (`EXT-GAP-0024`). Final stack decision remains with Astra in `A4`.
3. **`H2-09` & `H2-10` (A5-Specific Requests):** Preserved cleanly as **`Deferred - awaiting A4/A5 gate`**.
4. **PathUp Intelligence Internal Evidence Package (`EXT-DAT-0026`):** Synthesized H1/A1 code & doc evidence across importers, PUI target design, V2 field-level evidence, unwired HMAC `handoff.py` draft receiver, two-person review, `owner_direct_publish`, `RecordVersion`, MVCC Meilisearch sync, and synthetic `400`-campus benchmarks — separating implemented from proposed capabilities (`0` AI SDKs, `0` crawlers, `0` PDF extractors, `0` real V2 rows).
5. **Data Operations Measurement Preparation (`EXT-DAT-0028` & `A4_Data_Operations_Measurement_Preparation.md`):** Reproducible `11`-metric spec (`OPM-01`–`OPM-11`) separating automated processing, elapsed wall-clock, and human labour time with `0` fabricated timings or costs.
6. **Preserved A3 Conclusions:** Free essential student discovery; `₹3,000`/`₹6,000` experimental offer prices; unresolved buyer authority; pending primary customer validation; undecided launch state; unestimated TAM/SAM/SOM; quarantined `E002` (`F03-KA-001`) conflict.

---

## B. Priority Reading Sequence for Astra (`A4` Start Upon Separate Authorization)

1. `00_Project_Control/HYDROGEN_HANDOVER.md` *(this H2.2 section)*
2. `04_External_Research/A4_Technical_and_Operational_Evidence_Index.md` *(token-optimized map + PUI code/doc pointers)*
3. `04_External_Research/H2.2_Technical_Evidence_Acquisition_Report.md`
4. `04_External_Research/A4_Data_Operations_Measurement_Preparation.md`
5. `16_Quality_Assurance/H2.2_Validation_Report.md`
6. Structured CSVs in `04_External_Research/09_Educational_Data/`, `10_PathUp_Intelligence/`, `11_Technology/`, `12_Operations/` & `06_Evidence_Registers/*.csv`

**H2.2 Intermediate Task Complete. `GATE-A4` Remains `Pending` Separate Founder Authorization.**

---

# Hydrogen-to-Astra Handover (Phase H2.3 — Regulatory, Financial & Funding Evidence Acquisition)

**Date:** `2026-12-10`  
**Preceding Gate:** `GATE-A4` Approved with Documented Limitations (`DEC-0021` — pilot-only, human time & primary WTP unmeasured)  
**Current Intermediate Task:** **`H2.3`** (`COMPLETE WITH DOCUMENTED GAPS`)  
**Next Pending Gate:** **`GATE-A5`** (`Pending separate founder authorization`)

---

## A. H2.3 Scope Delivered (`H2-09`, `H2-10` & Relevant `A4-HF03/06`)

1. **`H2-09` (`Acquired with documented gaps` — `04_External_Research/13_Regulatory/`):**
   - **DPDP Act 2023 & Rules 2025 (`G.S.R. 846(E)`):** Staggered effectiveness verified as of `2026-12-10` (`Rules 1,2,17-21` eff. `2025-11-13`; `Rule 4` Consent Managers eff. `2026-11-13`; **`Rules 3, 5-16, 22-23` commence `2027-05-13`** incl. Rule 10 verifiable parental consent, 1-yr logs Rule 6, breach 72h Rule 7). Under-18 Class 11-12 users fall under Sec 9 (`<18`); 4th Schedule Item 3 & Sec 17(3) omit third-party portal child exemptions.
   - **Codebase Privacy Data Flows (`EXT-DAT-0035`):** `14` workflows mapped (`0` student accounts live, `/ambassador` `console.log` collects Class 11-12 PII, `/predictor` ungated, `CompareContext` `localStorage`, **`settings.py:261` leaves `send_default_pii=True` for Sentry**).
   - **Consumer Protection & Ads (`EXT-DAT-0036`):** CPA 2019 (INR 10L/50L), CCPA Misleading Ads 2022, Dark Patterns 2023 (*Disguised Ads*, *Drip Pricing*, *False Urgency*), Coaching 2024 (via `EXT-SRC-0189` Ch.12; direct `403`), ASCI Education Guidelines.
   - **Copyright, OSS & Processor Terms (`EXT-DAT-0037`, `0038`):** Copyright Act 1957, CERT-In 70B (`6h` incident / `180d` Indian logs), GODL vs `robots.txt`; **Redis server split** (`<=7.2`/Valkey BSD-3 vs `7.4` RSALv2/SSPLv1 vs `8` AGPLv3) + `PyMuPDF` AGPL-3.0; **Vercel Hobby non-commercial/AI-training exclusion**, OpenAI 30d US abuse logs vs Vertex AI `asia-south1` / AWS `ap-south-1`.
   - **Entity, DPIIT, Udyam & Tax (`EXT-DAT-0039`):** Sole Prop ineligible for DPIIT; `INR 200 Cr` (`300 Cr` DeepTech) ceilings; Income-tax Act 2025 `Sec 140/119/146`; Udyam `S.O. 1364(E)` (`2.5/10 Cr` Micro eff. `2025-04-01`); **GST RCM risk on imported US SaaS**.
2. **`H2-10` (`Acquired with documented gaps` — `14_Financial_Research/` & `15_Funding/`):**
   - **Audited Comparables (`EXT-DAT-0041`, `0042`):** Info Edge AR26 (`INR 30,520.29 Mn` Standalone Rev, `37.28%` Op PBT) vs **Shiksha** (`INR 1,698 Mn` Rev, `+131 Mn` `7.71%` Op PBT FY26 -> **-27.2% YoY Q2FY27 billings, `-8 Mn` Q2 PBT** due to AI search summaries eroding Google organic referrals). Non-InfoEdge peers logged in `EXT-GAP-0032`.
   - **Staffing & Opex (`EXT-DAT-0043`, `0044`):** Karnataka 2026-27 Zone-1 Min Wage floor (`INR 17,295.81-20,972.20/mo`), MoSPI PLFS Q4 Apr-Jun 2024 Urban Means (`KA 28,478`, `KL 25,235`, `TN 23,268`), A4 `INR 300/hr` flagged unvalidated; DPIIT/Udyam `INR 0`, Google/Zoho Workspace INR, Razorpay `2% + GST`, A4 cloud baseline `INR 4,782-14,209/mo`.
   - **Startup Funding (`EXT-DAT-0045`, `0046`):** **SISFS closed `2026-05-31`** (`EXT-SRC-0255` p.32); Kerala KSUM Idea/Productisation/Market Accel/Seed Loan open (`Apply Now`, requires Kerala domicile + DPIIT); CGSS/FoF 2.0/SAMRIDH future-stage; MeitY GENESIS Tier-II/III only; KA ELEVATE & TN TANSEED blocked/SPA -> *Insufficient evidence*.

---

## B. Priority Reading Sequence for Astra (`A5` Upon Separate Authorization)

1. `04_External_Research/Astra_Evidence_Package/A5_Regulatory_Evidence_Index.md`
2. `04_External_Research/Astra_Evidence_Package/A5_Financial_and_Funding_Evidence_Index.md`
3. `04_External_Research/Astra_Evidence_Package/A5_Critical_Evidence_Gaps_and_Decision_Questions.md`
4. `04_External_Research/H2.3_Regulatory_and_Financial_Evidence_Acquisition_Report.md`
5. `16_Quality_Assurance/H2.3_Validation_Report.md`

**H2.3 Intermediate Task Complete. `GATE-A5` Remains `Pending` Separate Founder Authorization (`DEC-0022`).**

---

## C. H2.3 Approval & Master Plan Amendment (`2026-12-10`, `DEC-0023`)

- **H2.3 Approval:** Founder approved `H2.3` with its documented evidence gaps (`GATE-H2.3` = `Approved with documented gaps`). H2.3 is complete; do not repeat evidence acquisition.
- **Revised 13-Phase Programme & Model Allocation:**
  - Introduced **`A8 — Master DPR Authoring`** (Codex / Astra, executing after `H3` and before `H4`) for complete intellectual authoring of the master DPR manuscript and all substantive sections.
  - Revised **`H4`** to **Professional DPR Design and Document Production** (Hydrogen), transforming Astra's approved `A8` manuscript into professional deliverables without independently modifying substantive conclusions or financial assumptions.
  - Preserved **`A7`** as an independent final substantive audit (Astra in a separate chat).
  - **Approved Remaining Execution Order:** `1. A5 (Astra)` -> `2. A6 (Astra)` -> `3. H3 (Hydrogen)` -> `4. A8 (Astra)` -> `5. H4 (Hydrogen)` -> `6. H5 (Hydrogen)` -> `7. A7 (Astra, separate chat)` -> `8. Final release (Hydrogen support assignment)`.
- **Preserved State:** All completed research, H2.3 gaps, `DEC-0022` founder inputs, A3 customer validation requirements, and A4 operational measurement gaps are preserved. **`GATE-A5` remains `Pending` separate founder authorization.**

---

## D. A5 Approval & Expanded Final Deliverable Specification (`2026-12-10`, `DEC-0026`)

- **A5 Approval:** Founder approved `A5` with its documented limitations (`GATE-A5` = `Approved with documented limitations`). `A5` is complete; do not repeat `A5` research.
- **Expanded Deliverable Specification:** Created [FINAL_DELIVERABLES_SPECIFICATION.md](FINAL_DELIVERABLES_SPECIFICATION.md) and [Final_Deliverable_Register.csv](Final_Deliverable_Register.csv) defining `DEL-01`–`DEL-23` (14 reports in `PDF`+`DOCX`, 5-year `XLSX` workbook, 15–20 slide investor & 30–40 slide business decks in `PPTX`+`PDF`, founder strategy handbook, evidence repository, reusable visual asset library, structured datasets, evidence indexes, and master library index).
- **Hydrogen Role (`H3`, `H4`, `H5`, `Final release`):** `H3` implements the 5-year `XLSX` workbook + chart-ready datasets; `H4` builds the design system, generates visual assets (with editable sources & traceable data), and produces all `PDF`/`DOCX`/`PPTX` deliverables in controlled batches from Astra's `A8` manuscripts without altering substantive conclusions; `H5` executes full-library mechanical QA; `Final release` applies `A7`-approved corrections, re-validates, and packages the library.
- **Next Pending Gate:** **`GATE-A6` remains `Pending separate founder authorization`** with all 8 evidence limitations preserved.
