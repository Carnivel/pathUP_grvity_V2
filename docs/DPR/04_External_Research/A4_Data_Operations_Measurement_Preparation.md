# PATHUP DPR — A4 DATA OPERATIONS MEASUREMENT PREPARATION SPECIFICATION

**Purpose:** Reproducible measurement methodology and candidate non-PII document sample prepared by Hydrogen (`H2.2`) for Astra's substantive evaluation and approval during `A4` (`Q-A4-01` through `Q-A4-04`).  
**Status:** **PREPARATION SPECIFICATION ONLY** — Zero throughput measurements, labour costs, or timing claims are fabricated or executed here. No PathUp databases or production systems were modified.  
**Machine-Readable Schema:** [A4_Data_Operations_Measurement_Schema.csv](12_Operations/A4_Data_Operations_Measurement_Schema.csv) (`EXT-DAT-0028`)  
**Candidate Sample Inventory:** [A4_Candidate_Sample_Documents.csv](09_Educational_Data/A4_Candidate_Sample_Documents.csv) (`EXT-DAT-0024`)

---

## 1. Time-Dimension Separation Rules

Every timed step in an `A4` offline feasibility experiment must record **three strictly separated durations** (in integer seconds) so Astra can model engineering compute separately from reviewer staffing:

1. **Automated Processing Time (`automated_processing_time_sec`):** Unattended script/parser/OCR/API execution wall time (e.g., `pypdf`/`pdfplumber`/`docling` run duration, LLM API request latency, SHA-256 hashing, JSON validation, or `prepare_locked()` projection build).
2. **Human Labour Time (`human_labour_sec`):** Active hands-on operator or reviewer effort (locating URLs, verifying extracted fees against PDF pages, fixing column/font errors, mapping locators, inspecting `IN_REVIEW` proposals, bilingual review).
3. **Elapsed Wall-Clock Time (`elapsed_wall_clock_sec`):** End-to-end calendar/clock duration including queue wait times, batch API turnaround, and multi-actor handoff intervals (`submit()` -> `review()` -> `publish()`).

---

## 2. Reproducible 11-Metric Measurement Specification

| Metric ID | Stage | What to Measure | Unit(s) | Start -> Stop Boundary | Required Separation / Controls |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`OPM-01`** | Source Discovery | **Time to locate an authoritative source** | `human_labour_sec`, `elapsed_wall_clock_sec` per institution/source | Operator starts query on official portal -> official PDF/HTML/JSON downloaded, SHA-256 hashed & `SourceDocument` logged | Log failed/timeout portals (`404`/`403`/timeout) separately; record whether source is single-institution or multi-institution bulk |
| **`OPM-02`** | Institution Extraction | **Time to extract an institution record** | `automated_processing_time_sec`, `human_labour_sec`, `elapsed_wall_clock_sec` per `Campus` | Parser/operator starts extracting `Organization`/`Campus`/identifiers -> valid V2 `Campus` candidate JSON | Separate automated API/HTML parse (`UGC` JSON) from manual disambiguation (`F03` trust/campus splits) |
| **`OPM-03`** | Course Offering Extraction | **Time to extract a course offering** | `automated_processing_time_sec`, `human_labour_sec`, `elapsed_wall_clock_sec` per `Offering` | Start extracting degree, specialization, duration, mode, intake -> valid V2 `Offering` + `AdmissionScope` JSON | Log taxonomy crosswalk effort (`78` static course IDs vs V2 canonical `Course`) separately |
| **`OPM-04`** | Fee Verification | **Time to verify fees** | `human_labour_sec`, `elapsed_wall_clock_sec` per `FeeSchedule` | Reviewer opens authoritative fee table (`KEA`/`TNEA`/prospectus) -> all `FeeComponent` items marked `known`, `confirmed_zero`, or `unknown` with locator | Verify `academic_year`, `cohort_year`, `FeeAudience` quota, and `billing_unit` (`year` vs `semester` vs `full_program`) |
| **`OPM-05`** | Quality & Rework | **Number of manual corrections** | `count` per record and per `100` fields | Raw extractor output enters inspection -> all defects fixed or rejected against blind gold set | Classify defect type (`gutter_concatenation`, `legacy_font_garble`, `header_swap`, `unit_mismatch`, `wrong_entity`) |
| **`OPM-06`** | Independent Review | **Human review time** | `human_labour_sec`, `elapsed_wall_clock_sec` per `DataProposal` & per `FieldAssertion` | Reviewer opens frozen `IN_REVIEW` proposal -> submits `APPROVED`, `CHANGES_REQUESTED`, or `REJECTED` with note | Enforce separate `Reviewer != Submitter` actor boundary (`core_v2/proposal.py` `L375-376`) |
| **`OPM-07`** | Evidence Prep | **Evidence preparation time** | `automated_processing_time_sec`, `human_labour_sec` per `SourceLocator` | Start registering `SourceRegistry`/`SourceDocument` -> all `FieldAssertion` `value_digest` & `SourceLocator` coordinates bound | Omit `evidence_excerpt` whenever `rights_code != 'citation'` (`core_v2/evidence.py` `L113-114`) |
| **`OPM-08`** | AI Processing Usage | **AI processing usage** | `input_tokens`, `output_tokens`, `cached_tokens`, `pages`, `USD_cost`, `latency_ms` | API call sent in offline experiment -> structured JSON response & provider `usage` metadata logged | Measure deterministic parser vs OCR vs LLM fallback on identical pages; track `Batch` (`50%` discount) eligibility |
| **`OPM-09`** | Multilingual Handling | **Translation requirements** | `characters_translated`, `human_labour_sec`, `non_unicode_page_count` | Non-English / legacy-font text encountered -> mapped to English canonical fields & verified by fluent reader | Separate Unicode Kannada/Malayalam/Tamil from non-Unicode legacy fonts (`KEA` p.1, `TN DGE` fonts) |
| **`OPM-10`** | Publication Prep | **Data publication preparation time** | `automated_processing_time_sec`, `human_labour_sec` per release & target | `publish()` -> `prepare_locked()` -> outbox/Meilisearch/Redis `ProjectionWatermark` -> `activate()` | Run **only** in isolated disposable V2 test environment; never mutate `pathup_db_v2` serving |
| **`OPM-11`** | Ongoing Maintenance | **Subsequent update effort** | `human_labour_sec`, `elapsed_wall_clock_sec`, `% fields changed` per amendment | New round/amendment notice (`KEA ED 223/281`, `TNEA R1..Supp`) detected -> delta proposal activated | Measure incremental `base_version_id` diff cost separately from initial cold ingestion |

---

## 3. Candidate Public Document Sample for Controlled Offline Feasibility Experiment

The `15` archived public non-PII documents listed in [A4_Candidate_Sample_Documents.csv](09_Educational_Data/A4_Candidate_Sample_Documents.csv) (`SMP-01`–`SMP-15`) span all three candidate states (`Karnataka`, `Kerala`, `Tamil Nadu`) and five technical format classes:

1. **Standardized Institutional PDFs (`SMP-01`–`SMP-07`):** `7` NIRF 2025 Institutional DCS PDFs (`Kristu Jayanti`, `MIT Manipal`, `MSRIT` in KA; `NIT Calicut`, `Rajagiri` in KL; `Loyola`, `PSG Tech` in TN) testing multi-page intake, placement, and median-salary extraction.
2. **Structured JSON & Large HTML Directories (`SMP-08`, `SMP-09`, `SMP-15`):** `UGC_Universities_All_API.json`, `NBA_Accredited_Programs.html` (`15,749` rows with prose validity dates & unnormalized level codes), and `DCE_KA_Government_First_Grade_Colleges.html` (bilingual English/Kannada).
3. **High-Density Multi-Column & Prospectus PDFs (`SMP-10`, `SMP-13`):** `TNEA_2026_Information_about_Colleges.pdf` (`25.1 MB`, gutter-sensitive layout) and `Calicut_FYUGP_Prospectus_2026_27.pdf` (`266` pp. rules + fees).
4. **Statutory Fee & Cutoff Matrices (`SMP-11`, `SMP-14`):** `KEA_UGCET_2026_Fee_Structure_Breakup_English.pdf` and `KEAM_2026_Last_Rank_Engg_Phase2.pdf`.
5. **Hybrid Text + Scanned + Legacy-Font PDF (`SMP-12`):** `KEA_UGCET_2026_Eng_Seat_Matrix_Final_30062026_Eng.pdf` (`434` pp.: p.1 legacy Kannada font, `pp.2–370` OCR text, `pp.371–434` image scans).

**Mandatory Experimental Caveat:** This candidate sample is **purposive across document format hazards and is NOT statistically representative** of all Indian or regional institutions. Astra will review, adjust, and approve the final sample and protocol before any timed experiment executes in `A4`.
