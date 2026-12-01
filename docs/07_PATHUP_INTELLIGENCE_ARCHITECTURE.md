# 07 — PathUp Intelligence: AI, Research and Data Processing Architecture

## Table of Contents

- [1. Document Information](#1-document-information)
- [2. Executive Overview](#2-executive-overview)
- [3. Product Vision and Objectives](#3-product-vision-and-objectives)
- [4. Functional Domain Overview](#4-functional-domain-overview)
- [5. Research Domain and Information Requirements](#5-research-domain-and-information-requirements)
- [6. Source Management Architecture](#6-source-management-architecture)
- [7. Data Acquisition Architecture](#7-data-acquisition-architecture)
- [8. Data Extraction and Parsing Architecture](#8-data-extraction-and-parsing-architecture)
- [9. Data Normalization Architecture](#9-data-normalization-architecture)
- [10. Data Enrichment Architecture](#10-data-enrichment-architecture)
- [11. Data Quality and Validation Architecture](#11-data-quality-and-validation-architecture)
- [12. Data Provenance and Traceability](#12-data-provenance-and-traceability)
- [13. AI Architecture and Model Integration](#13-ai-architecture-and-model-integration)
- [14. Research Agent and Automation Architecture](#14-research-agent-and-automation-architecture)
- [15. Data Pipeline Architecture](#15-data-pipeline-architecture)
- [16. Research Job and Task Management](#16-research-job-and-task-management)
- [17. Canonical Data and Controlled Publishing](#17-canonical-data-and-controlled-publishing)
- [18. Integration with PathUp Core](#18-integration-with-pathup-core)
- [19. Integration with PathUp CMS](#19-integration-with-pathup-cms)
- [20. Integration with PathUp Insights](#20-integration-with-pathup-insights)
- [21. Integration with PathUp Institutional](#21-integration-with-pathup-institutional)
- [22. Storage and Information Lifecycle](#22-storage-and-information-lifecycle)
- [23. Frontend and Research Administration Interface](#23-frontend-and-research-administration-interface)
- [24. Backend and Technical Architecture](#24-backend-and-technical-architecture)
- [25. Performance, Cost and Resource Management](#25-performance-cost-and-resource-management)
- [26. Reliability and Failure Management](#26-reliability-and-failure-management)
- [27. Security, Privacy and Responsible AI](#27-security-privacy-and-responsible-ai)
- [28. Monitoring and Observability](#28-monitoring-and-observability)
- [29. Implementation Status Matrix](#29-implementation-status-matrix)
- [30. Technical Debt and Limitations](#30-technical-debt-and-limitations)
- [31. Future Evolution Roadmap](#31-future-evolution-roadmap)
- [32. Architectural Risks and Open Questions](#32-architectural-risks-and-open-questions)
- [33. Glossary](#33-glossary)
- [34. References](#34-references)

---

## 1. Document Information

| Field | Value |
|---|---|
| **Document Title** | PathUp Intelligence: AI, Research and Data Processing Architecture |
| **Document ID** | `PATHUP-DOC-07` |
| **Version** | `2.0` (Grounded in verified codebase and baseline docs) |
| **Creation Date** | `2026-11-30` |
| **Last Updated Date** | `2026-11-30` |
| **Document Status** | Baseline Draft — Pending Founder & Research Owner Sign-Off |
| **Intended Audience** | AI Engineers, Data Engineers, Backend Developers, Software Architects, Research Operators, Security Engineers, AI Coding Agents |
| **Scope** | Product, functional, and technical architecture of **PathUp Intelligence**—covering educational data research, source management, acquisition, extraction, normalization, enrichment, validation, provenance, AI-assisted processing, and controlled handoff to Core, CMS, and Insights. |
| **Related Documentation** | `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `docs/03_SYSTEM_ARCHITECTURE.md`, `refference_docs/04_PATHUP_CORE.md`, `refference_docs/05_PATHUP_CMS.md`, `docs/06_PATHUP_INSIGHTS_ARCHITECTURE.md`, `refference_docs/07_PATHUP_INTELLIGENCE.md`. |

---

## 2. Executive Overview

**PathUp Intelligence** is the educational data research, ingestion, normalization, enrichment, validation, and AI-assisted processing layer of the PathUp ecosystem. Its core purpose is to turn raw, scattered external educational information (college prospectuses, regulatory directories, spreadsheets, and course/career metadata) into clean, source-traceable, human-verified structured data.

### Current Implementation vs. Target Architecture

- **Currently Implemented (`PARTIALLY IMPLEMENTED`)**:
  - **CLI Bulk Importers**: `import_colleges.py` (CSV `DictReader`) and `import_excel_data.py` (`pandas.ExcelFile`) in `Path_Up/pathup_backend/colleges/management/commands/`.
  - **Static Dataset Enrichment**: Five Node.js scripts (`enrich.cjs`, `enrich_courses.cjs`, `enrich_fit.cjs`, `enrich_more.cjs`, `enrich_skills.cjs`) enriching frontend `src/data/*.js` files.
  - **Search & Behavioral Processing**: `sync_meilisearch.py` (zero-downtime index swap), `colleges/signals.py` (cache invalidation + search sync), and `colleges/tasks.py` (`calculate_trending_scores`, `precompute_seo_aggregates`).
  - **Basic Human Review**: `CollegeCorrectionReportAdmin` (`pending` -> `reviewed` -> `resolved`) and `CollegeAdmin` (`draft` <-> `completed`) in Django Admin.
- **Not Implemented (`PROPOSED` / Zero Code Found)**:
  - **Zero AI/LLM integrations** exist in the repository (verified across `colleges/`, `campus/`, and `next_frontend/package.json`).
  - No automated web crawler, PDF extractor, source registry, provenance store, entity-matching engine, or dedicated Intelligence review workbench exists.

### Product Boundaries
- **Intelligence** collects, extracts, normalizes, enriches, and validates candidate data with provenance—it **never** publishes directly to students.
- **Core** owns canonical public catalog records (`College`, `Course`, `ExamCutoff`) and accepts reviewed updates through a controlled handoff.
- **CMS** owns editorial authoring and publication approvals.
- **Insights** interprets and presents verified data/guides and measures discovery conversion—it does not duplicate Intelligence's collection/cleaning pipelines.
- **Institutional** owns tenant academic operations (`campus`) and is isolated from public scraping/research.

---

## 3. Product Vision and Objectives

### 3.1 Product Purpose
Maintaining accurate fees, seat intake, accreditations, and multi-year cutoffs across thousands of Indian colleges manually via spreadsheets creates severe staleness and operational overhead (`PathUP_Website_Evaluation.txt`). PathUp Intelligence exists to make educational data preparation **repeatable, auditable, and scalable** without sacrificing factual accuracy.

### 3.2 Strategic Objectives
- **Reduce Manual Collection Burden**: Replace ad-hoc spreadsheet entry with repeatable ingestion and deterministic/AI-assisted extraction (`PROPOSED`).
- **Improve Completeness & Freshness**: Track missing fields, applicable academic years, and overdue re-verification cycles (`PROPOSED`).
- **Standardize Inconsistent Inputs**: Normalize college names, degrees, specializations, fee periods (annual vs. total), and Indian academic years (`PARTIALLY IMPLEMENTED` in `import_excel_data.py`; full rules `PROPOSED`).
- **Maintain Source Traceability**: Attach dated, retrievable source references to consequential claims (`PROPOSED`).
- **Enforce Human Accountability**: Ensure AI-generated or extracted outputs remain **candidate** material requiring human approval before mutating canonical Core data (`PROPOSED`).

### 3.3 Target Users (**PROPOSED** — Beyond Current Django Admin Staff)
| User Persona | Responsibilities & Typical Tasks | Required Permissions |
|---|---|---|
| **Data Researchers / Operators** | Register approved sources, trigger/monitor collection & import jobs, resolve entity-matching ambiguities. | `SourceViewer`, `JobOperator`, `CandidateSubmitter` |
| **Data Verification Reviewers** | Inspect side-by-side diffs (observed vs. current canonical), verify source citations, approve or reject candidate updates. | `CandidateReviewer`, `HandoffApprover` (separated from collector role) |
| **Platform / Technical Admins** | Manage Celery queues, AI provider configs/quotas, pause faulty feeds, execute incident rollbacks. | `IntelligenceAdmin` |

---

## 4. Functional Domain Overview

| Module | Purpose | Inputs | Outputs | Status |
|---|---|---|---|---|
| **1. Source Management** | Register approved websites, PDFs, regulators, and collection permissions. | Source URL, owner, frequency, rights. | Approved source registry entries. | **PROPOSED** |
| **2. Data Acquisition** | Collect files, spreadsheets, approved web pages, and API payloads. | CSV/Excel files (`import_*`), URLs. | Raw captured payloads / DB rows. | **PARTIALLY IMPLEMENTED** |
| **3. Data Extraction & Parsing** | Convert HTML/PDF/CSV/Excel into typed candidate fields. | Raw files, HTML, PDFs. | Structured candidate JSON/records. | **PARTIALLY IMPLEMENTED** (CSV/Excel only) |
| **4. Data Normalization** | Standardize names, degrees, fee periods, years, and geography. | Raw extracted strings/numbers. | Conformed candidate attributes. | **PARTIALLY IMPLEMENTED** (Basic regex/cleaning in `import_excel_data.py`) |
| **5. Data Enrichment** | Fill missing attributes, map courses/skills/careers, compute trending scores. | Base entities + reference data. | Enriched datasets (`enrich*.cjs`, ZSETs). | **PARTIALLY IMPLEMENTED** |
| **6. Duplicate & Entity Matching** | Match incoming records to canonical `College`/`Course` IDs (`aicte_id`, name). | Candidate records + Core IDs. | Match / ambiguous-queue flags. | **PARTIALLY IMPLEMENTED** (`aicte_id` / `name` lookup in `import_excel_data.py`) |
| **7. Quality & Validation** | Detect missing, invalid, conflicting, or unverified AI values. | Normalized candidates. | Validation pass/fail + error logs. | **PROPOSED** |
| **8. Human Review & Conflict UI** | Side-by-side review of candidate diffs, corrections, and source conflicts. | Queued diffs, `CollegeCorrectionReport`. | Approved/rejected decisions. | **PARTIALLY IMPLEMENTED** (`CollegeCorrectionReportAdmin` only) |
| **9. AI-Assisted Processing** | Optional LLM extraction, classification, and anomaly detection. | Untrusted source excerpts. | Candidate diffs + uncertainty flags. | **PROPOSED** (Zero code today) |
| **10. Controlled Handoff & Sync** | Submit approved updates to Core and keep Meilisearch/Redis synchronized. | Approved changes. | Idempotent Core updates & index sync. | **PARTIALLY IMPLEMENTED** (`signals.py`, `sync_meilisearch.py`) |
| **11. Job & Pipeline Monitoring** | Track job status, queue lag, freshness, and failure alerts. | Celery tasks, beat runs. | Health status, logs, alerts. | **PARTIALLY IMPLEMENTED** (`SystemHealthAPIView`, Sentry) |

```mermaid
flowchart TB
    subgraph Intake["Acquisition & Prep"]
        SM["Source Management\n(PROPOSED)"] --> ACQ["Data Acquisition\n(CSV/Excel IMPLEMENTED;\nWeb/PDF PROPOSED)"]
        ACQ --> EXT["Extraction & Parsing\n(Deterministic + AI PROPOSED)"]
        EXT --> NORM["Normalization & Matching\n(aicte_id/slug + Rules PROPOSED)"]
        NORM --> ENR["Enrichment\n(enrich*.cjs IMPLEMENTED;\nAuto-Enrich PROPOSED)"]
    end

    subgraph Governance["Quality & Approval Gate"]
        ENR --> VAL["Validation & Conflict Detection\n(PROPOSED)"]
        VAL --> REV["Human Review Queue\n(CorrectionAdmin IMPLEMENTED;\nDiff Workbench PROPOSED)"]
    end

    subgraph Delivery["Controlled Handoff"]
        REV -->|"Approved Only"| HAND["Versioned Core Handoff\n(Direct ORM Today;\nIdempotent API PROPOSED)"]
        HAND --> CORE["PathUp Core (MySQL)"]
        CORE -->|"Signals / Sync"| SEARCH["Meilisearch & Redis"]
    end
```

---

## 5. Research Domain and Information Requirements

| Data Domain | Required Attributes | Source Types | Validation & Sensitivity | Status |
|---|---|---|---|---|
| **College & University** | `name`, `aicte_id`, `city`, `district`, `state`, `ownership_type`, `university`, `established_year`, `website_url`, `email`, `phone_number`. | Official college sites, AICTE/UGC directories, Excel/CSV sheets. | Match by durable ID (`aicte_id`) before name; avoid overwriting verified fields on `get_or_create`. | **IMPLEMENTED** (`colleges/models.py`, importers) |
| **Courses & Academic** | `Stream`, `Specialization`, `Degree`, `Course` (`duration_years`), `CollegeCourse` (`seat_intake`, `entrance_exam`, `cutoff_rank`). | University syllabi, college prospectuses, `courses` Excel sheet. | Prevent creating `"Unknown Degree"`/`"Unknown Spec"` pollution; validate duration > 0. | **IMPLEMENTED** (Models/importers) |
| **Fees & Financial** | `tuition_fee` (per-year basis), `hostel_fee`, applicable academic year, category. | Dated official fee notices, state fee-regulatory orders. | **High-impact**: Must preserve unit (annual vs. total) and academic year; never guess missing fees. | **PARTIALLY IMPLEMENTED** (`tuition_fee` / `hostel_fee` exist; year/provenance missing) |
| **Accreditation & Recognition** | `body_name` (NAAC, NBA), `grade` (A++, A), validity period. | NAAC/NBA official portals, regulator lists. | Must verify expiry/validity; stale grades mislead students. | **PARTIALLY IMPLEMENTED** (`Accreditation` model exists; no validity dates) |
| **Facilities & Infrastructure** | `Facility` tags (Hostel, Library, Labs, Sports, etc.). | Official campus disclosures, verified inspections. | Controlled vocabulary to avoid duplicate tags. | **IMPLEMENTED** (`Facility` M2M) |
| **Placements & Outcomes** | `Placement` (`average_salary`, `highest_salary`, `placement_percentage`, `major_recruiters`), reporting period. | NIRF disclosures, official placement reports. | **High-impact**: Require reporting year and cohort scope; flag outlier claims. | **PARTIALLY IMPLEMENTED** (Model exists; no reporting-year field) |

---

## 6. Source Management Architecture (**PROPOSED**)

No source registry exists in the current codebase. In the target architecture, **no automated collection may run against an unregistered or unapproved source**:
- **Required Source Metadata**: `source_id`, `organization_name`, `source_type` (`PRIMARY_INSTITUTION`, `REGULATOR`, `UNIVERSITY`, `APPROVED_DATASET`, `MANUAL`), `base_url`, `collection_method` (`MANUAL`, `FILE_IMPORT`, `API`, `HTML_FETCH`, `PDF_FETCH`), `permission_status` (`APPROVED`, `PAUSED`, `REVOKED`), `applicable_academic_year`, `crawl_cadence`, `last_checked_at`, and `attribution_note`.
- **Source Hierarchy & Trust**:
  1. **Primary Authoritative Sources**: Official college prospectuses/fee notices (for fees/intake), issuing regulators like AICTE/NMC/BCI (for recognition), affiliating universities (for affiliation).
  2. **Secondary References**: Aggregators or manually submitted user corrections (`CollegeCorrectionReport`)—treated as **leads requiring verification**, never auto-promoted.
- **No Unfounded Trust Scores**: Rather than an arbitrary numeric score, source authority is determined by **source class precedence + dated evidence**; conflicts between two primary sources defer automatic updates to human review.

```mermaid
flowchart LR
    Reg["Register Source\n(URL, Type, Rights, Cadence)"] --> Gate{"Permission =\nAPPROVED?"}
    Gate -->|"No / Paused / Revoked"| Block["Block Collection"]
    Gate -->|"Yes"| Fetch["Execute Bounded Collection"]
    Fetch -->|"Repeated Failure / Robots Block"| Pause["Auto-Pause & Alert Operator"]
    Fetch -->|"Success"| Stamp["Attach source_id, timestamp & version"]
```

---

## 7. Data Acquisition Architecture

| Method | Trigger | Processing & Output | Error Handling & Tracking | Status |
|---|---|---|---|---|
| **CSV / Excel File Import** | Manual CLI (`manage.py import_colleges` / `import_excel_data`) | Parses CSV `DictReader` or `pandas.ExcelFile` (`colleges` & `courses` sheets) in `transaction.atomic()`. | Logs row errors to stdout; `import_excel_data` warns on missing sheets. No DB import-job history stored. | **IMPLEMENTED** |
| **Node.js Enrichment Scripts** | Manual CLI (`node enrich*.cjs`) | Reads/rewrites `next_frontend/src/data/careersData.js` etc. in place. | No rollback/provenance; coupled to local JS syntax. | **IMPLEMENTED** *(Temporary)* |
| **Public Correction Intake** | Student HTTP `POST /api/colleges/<slug>/report-correction/` | Creates `CollegeCorrectionReport` (`status='pending'`). | Throttled via DRF; reviewed in Django Admin. | **IMPLEMENTED** |
| **Scheduled Web / PDF Collection** | Celery Beat / Operator trigger | Fetches approved HTML/PDFs respecting `robots.txt`, rate limits, and terms. | Auto-pauses on HTTP 403/429 or layout drift; **never bypasses CAPTCHAs or auth walls**. | **PROPOSED** |
| **Approved External APIs** | Scheduled / On-demand | Pulls structured regulator/exam feeds via authenticated clients with timeouts/quotas. | *Zero external educational data APIs are verified in current code.* | **PROPOSED** |

---

## 8. Data Extraction and Parsing Architecture

- **Current Deterministic Parsing (`IMPLEMENTED`)**:
  - `import_colleges.py` maps fixed CSV headers (`College Name`, `Location`, `Tuition Fee`, `Hostel Fee`, etc.).
  - `import_excel_data.py` uses `pandas` with `is_nan` / `clean_string` helpers and regex `re.search(r'1-\d+', aicte_id)` to extract AICTE IDs.
- **Target Deterministic-First Extraction (`PROPOSED`)**:
  - **HTML & Structured Tables**: Deterministic CSS/XPath/table parsers for known regulator and university layouts.
  - **PDF Documents**: Text/table extraction for official fee/cutoff circulars, retaining page/row references.
  - **AI-Assisted Extraction (Fallback Only)**: Used only for unstructured circulars/prospectuses where deterministic parsing fails. Must emit explicit `missing`, `ambiguous`, or `unverified` markers rather than guessing values, and must never fabricate source citations.

```mermaid
flowchart LR
    Raw["Raw Input\n(CSV / Excel / HTML / PDF)"] --> Det{"Structured / Known\nLayout?"}
    Det -->|"Yes"| Parser["Deterministic Parser\n(pandas / HTML / Table)"]
    Det -->|"No (Unstructured)"| AI["AI Extractor (PROPOSED)\n+ Schema Validator"]
    Parser --> Cand["Typed Candidate Record\n+ Page/Row Reference"]
    AI -->|"Flagged as Unverified Candidate"| Cand
```

---

## 9. Data Normalization Architecture

Educational sources across India vary widely in naming, currency formatting, and fee period conventions.

- **Current Behavior (`PARTIALLY IMPLEMENTED`)**:
  - `import_excel_data.py` normalizes `institution_type` strings (`government` -> `Government`, `*aided*` -> `Aided`, else `Private`) and truncates `adress` to 100 chars for `city`.
  - `import_colleges.py` creates missing `Stream`/`Specialization`/`Degree` rows verbatim, producing `"Unknown Array"` / `"Unknown Spec"` / `"Unknown Degree"` on blanks.
- **Target Normalization Rules (`PROPOSED`)**:
  - **Entity Matching**: Match colleges by durable `aicte_id` or canonical slug/aliases first; route name-only fuzzy matches to human disambiguation rather than auto-merging.
  - **Fee & Period Normalization**: Preserve raw observed string and unit (`INR 1,25,000 / semester` or `INR 4,00,000 / total 4 years`) alongside normalized annual `tuition_fee`; block auto-normalization if period or academic year is contradictory.
  - **Controlled Dictionaries**: Map degree variants (e.g., `B.E.`, `B.Tech`, `BTech`) and state/district spellings against a curated reference dictionary instead of creating new taxonomy rows automatically.

---

## 10. Data Enrichment Architecture

| Enrichment Operation | Original Input | Enrichment Source / Logic | Output & Destination | Approval & Safety | Status |
|---|---|---|---|---|---|
| **Career & Skill Metadata** | `careersData.js` entries | Hardcoded mappings in `enrich.cjs`, `enrich_courses.cjs`, `enrich_fit.cjs`, `enrich_more.cjs`, `enrich_skills.cjs`. | Mutates `next_frontend/src/data/*.js`. | Manual script execution; no DB provenance. | **IMPLEMENTED** *(Temporary)* |
| **Trending Score Enrichment** | Daily Redis view hashes + `College` ratings/reviews | `calculate_trending_scores` Celery task (7-day decay + log reviews). | Redis `rankings:trending:*` ZSETs. | Automated derived projection (safe). | **IMPLEMENTED** |
| **Missing Field Completion** | Incomplete `College` / `CollegeCourse` rows | Cross-referencing approved regulator/university sources. | Candidate field diffs. | Requires human approval before updating canonical MySQL. | **PROPOSED** |
| **AI Summaries & Tagging** | Verified college/course attributes | LLM summarization/classification strictly bounded to verified input facts. | Draft descriptions / suggested tags. | Must never overwrite human-verified text silently. | **PROPOSED** |

```mermaid
flowchart LR
    Base["Base Canonical Entity\n(College / Course)"] --> Enrich{"Enrichment Type"}
    Enrich -->|"Derived Behavioral"| Auto["Trending & Search Sync\n(Automated Redis/Meili)"]
    Enrich -->|"Factual / AI-Inferred"| Diff["Candidate Enrichment Diff\n(Tagged: Source vs. Inferred)"]
    Diff --> Gate["Human Approval Gate"]
    Gate -->|"Approved"| Base
```

---

## 11. Data Quality and Validation Architecture

### Quality Dimensions & Current Gaps
- **Completeness, Consistency, Validity, Uniqueness, Freshness, Traceability**: Currently enforced only by basic Django field constraints (`unique_together`, `DecimalField`, `EmailField`) and `import_excel_data.py` NaN checks. No automated freshness expiry, cross-source conflict detection, or quality-score tracking exists.

### Target Validation Workflow (**PROPOSED**)
1. **Schema & Type Validation**: Enforce required fields, positive numeric fees/intakes, valid academic years, and controlled enum values.
2. **Duplicate & Entity Collision Check**: Flag potential duplicate colleges sharing normalized name + district or `aicte_id`.
3. **Cross-Source Conflict Detection**: Compare incoming candidate values against both existing canonical MySQL values and competing sources; if they differ on a consequential claim (fees, cutoff, accreditation), route to Conflict Review.
4. **AI Output Sanity Check**: Reject any AI-extracted payload with missing citations, out-of-range numbers, or unsupported claims. *(Confidence scores guide review priority—they never replace source verification.)*

```mermaid
flowchart TD
    Cand["Normalized Candidate"] --> Schema{"Schema & Range\nValid?"}
    Schema -->|"No"| Reject["Validation Error Log\n(Quarantine)"]
    Schema -->|"Yes"| Match{"Matches Existing\nEntity?"}
    Match -->|"Ambiguous"| Disambig["Human Entity Disambiguation"]
    Match -->|"Clear"| Conflict{"Conflicts with\nCanonical / Other Source?"}
    Conflict -->|"Yes"| ConfQ["Conflict Review Queue"]
    Conflict -->|"No"| RevQ["Standard Approval Queue"]
```

---

## 12. Data Provenance and Traceability (**PROPOSED**)

Currently, `College` and `CollegeCourse` store **only the latest overwritten value**—there is no audit trail showing which spreadsheet, URL, or operator supplied a fee or when it was last verified.

In the target architecture, Intelligence maintains **attribute-level provenance** for consequential claims (`tuition_fee`, `seat_intake`, `closing_rank`, `accreditations`, `placement_rate`):
- **Observation Record**: `observation_id`, `source_id`, `captured_at`, `source_url_or_file`, `raw_excerpt_or_cell_ref`, `applicable_academic_year`.
- **Candidate & Decision Ledger**: `candidate_id`, `target_entity_id`, `field_name`, `raw_value`, `normalized_value`, `extractor_version` (or `model_id` + `prompt_version`), `validation_status`, `reviewer_id`, `decision` (`APPROVED`/`REJECTED`), `decision_reason`, `decided_at`, `base_core_version`.
- **History Retention**: When a field changes, prior observations and review decisions remain immutable for auditability and rollback.

---

## 13. AI Architecture and Model Integration (**PROPOSED — Zero Implementation Today**)

> [!IMPORTANT]
> **Verified Codebase Fact**: Extensive inspection of `Path_Up/pathup_backend/` and `next_frontend/package.json` confirms **zero AI/LLM SDKs, model configurations, or AI endpoints** are currently implemented. Everything in this section is **PROPOSED**.

### Where AI Is (and Is Not) Appropriate
- **Use Deterministic Code For**: CSV/Excel parsing, regex ID extraction, unit arithmetic, SQL deduplication, and 7-day trending decay math.
- **Evaluate AI/LLM For (`PROPOSED`)**: Unstructured PDF/prospectus field extraction, messy course-name classification assistance, anomaly flagging, and entity-matching suggestions.

### Model Integration, Structured Output & Human-in-the-Loop
1. **Provider Abstraction**: Wrap any future LLM provider behind an internal adapter with strict timeouts, token/cost budgets, retry with backoff, and env-managed API keys (`never` in client bundles or `settings.py`).
2. **Structured Output Validation**: Validate all LLM JSON responses against strict Pydantic/JSON schemas **and** domain rules (e.g., `tuition_fee` range checks, valid `Degree` enums). Syntactically valid JSON is never trusted without semantic validation.
3. **Evaluation Metrics**: Track extraction accuracy against human-verified gold sets, schema-failure rate, human acceptance rate, latency, and cost per college processed.
4. **Mandatory Human-in-the-Loop Gates**: Fees, accreditations, cutoffs, placement stats, conflicting sources, and low-confidence extractions **always** require human approval before touching Core.

```mermaid
flowchart LR
    Doc["Untrusted Source Excerpt\n(PDF / HTML)"] --> Prompt["Versioned Prompt + Adapter\n(Timeout & Budget Guard)"]
    Prompt --> LLM["External / Local LLM\n(PROPOSED)"]
    LLM --> Schema["JSON Schema + Domain\nSanity Validator"]
    Schema -->|"Invalid / Unsupported"| Fail["Quarantine & Log"]
    Schema -->|"Valid Candidate"| Gate["Human Review Queue\n(Zero Auto-Publish)"]
```

---

## 14. Research Agent and Automation Architecture (**PROPOSED**)

PathUp does **not** currently run autonomous research agents, and unnecessary multi-agent complexity should be avoided. If semi-automated research workflows are introduced later:
- **Deterministic Orchestration First**: Use Celery workflows/pipelines (fetch -> parse -> normalize -> validate -> queue for review) rather than open-ended autonomous agent loops.
- **Strict Write Boundaries**: Any research agent or Celery task may write **only** to Intelligence's staging/candidate tables—**never** directly to `College`, `CollegeCourse`, or `College.status = 'completed'`.

```mermaid
flowchart LR
    Task["Research Job\n(Approved Source List)"] --> Fetch["Bounded Fetcher"]
    Fetch --> Extract["Deterministic / AI Extractor"]
    Extract --> Stage["Candidate Staging Store\n(Write-Isolated)"]
    Stage --> Human["Human Reviewer"]
    Human -->|"Explicit Approval"| Core["Core Handoff"]
```

---

## 15. Data Pipeline Architecture

### Current Implemented Pipeline
1. Operator runs `import_colleges.py` or `import_excel_data.py` -> writes directly to MySQL (`College` defaults to `draft` unless already `completed`).
2. Staff curates & flips `status='completed'` in Django Admin -> `signals.py` invalidates Redis cache and queues `bulk_update_colleges_in_meilisearch` (or syncs directly if Celery is down).
3. Operator runs `sync_meilisearch` for full zero-downtime rebuilds.

### Target End-to-End Pipeline (**PROPOSED**)

```mermaid
flowchart LR
    R1["1. Research Request\n& Source Selection"] --> R2["2. Bounded Acquisition\n& Raw Capture"]
    R2 --> R3["3. Extraction\n(Deterministic / AI)"]
    R3 --> R4["4. Normalization\n& Entity Matching"]
    R4 --> R5["5. Enrichment\n& Quality Validation"]
    R5 --> R6["6. Conflict & Duplicate\nDetection"]
    R6 --> R7["7. Human Review\n& Sign-Off"]
    R7 --> R8["8. Versioned Idempotent\nCore Handoff"]
    R8 --> R9["9. Post-Commit Search\n& Cache Sync"]
```

---

## 16. Research Job and Task Management

- **Current Implementation (`IMPLEMENTED`)**:
  - Celery (`pathup_backend/celery.py`) backed by Redis DB `0` (broker) and DB `2` (results), with `CELERY_TASK_ACKS_LATE = True`, `soft_time_limit = 120s`, `time_limit = 300s`, and `max_tasks_per_child = 100`.
  - Currently executes `colleges.tasks` (`bulk_update_colleges_in_meilisearch`, `remove_college_from_meilisearch`, `calculate_trending_scores`, `precompute_seo_aggregates`) on the `search_indexing` queue.
  - CLI imports (`import_colleges`, `import_excel_data`) run synchronously in the shell with **no** durable job-history table in MySQL.
- **Target Job Management (`PROPOSED`)**:
  - Persist durable `ResearchJob` / `ImportBatch` records in MySQL (status, owner, row counts: created/updated/skipped/failed, error log) rather than relying on ephemeral Redis task results.
  - Route Intelligence ETL/extraction tasks to a dedicated `intelligence_etl` queue so heavy batch jobs never starve `search_indexing`.
  - Enforce idempotency keys per batch/row and allow operators to pause, cancel, or safely replay failed rows.

```mermaid
flowchart LR
    Op["Operator / Beat"] --> JobDB[("MySQL ResearchJob\n(Durable History)")]
    Op --> Broker[("Redis DB 0\n(queue: intelligence_etl)")]
    Broker --> Worker["Celery Worker\n(Bounded Concurrency)"]
    Worker -->|"Update Progress & Errors"| JobDB
    Worker -->|"Dead-Letter on Max Retries"| DLQ["Alert & Failed Row Queue"]
```

---

## 17. Canonical Data and Controlled Publishing

PathUp Intelligence **does not own** canonical educational records—**PathUp Core** (`colleges` models in MySQL) owns them.

### Information State Progression (**PROPOSED**)
`Raw Collected` -> `Extracted` -> `Normalized` -> `AI-Enriched (Unverified)` -> `Validated` -> `Human-Approved` -> `Canonical (Core MySQL)` -> `Published (status='completed')`.

### Controlled Handoff Protocol (**PROPOSED**)
- **Optimistic Concurrency / Base Version**: When Intelligence submits an approved candidate change, it includes `base_version` (or `updated_at` hash) and an `idempotency_key`.
- **Conflict Handling**: If Core's record was edited manually in Admin after Intelligence captured its baseline (`base_version` mismatch), Core rejects the auto-apply as a `CONFLICT` and routes it back to the reviewer with old, current, and proposed values.
- **Auditability**: Every applied or rejected handoff records `candidate_id`, `review_id`, `core_entity_id`, `idempotency_key`, and timestamp.

```mermaid
sequenceDiagram
    participant Intel as Intelligence Staging
    participant Rev as Human Reviewer
    participant Handoff as Core Handoff Service (PROPOSED)
    participant Core as Core MySQL (Authoritative)
    participant Search as Meilisearch & Redis

    Intel->>Rev: Present Candidate C-101 (base_version=12) + Source Proof
    Rev->>Handoff: Approve C-101 (review_id=RV-55, idempotency_key=K1)
    Handoff->>Core: Check current version == 12?
    alt Version matches (12)
        Core-->>Handoff: Apply update (version=13), return ACK
        Core->>Search: transaction.on_commit() -> Sync Index & Invalidate Cache
    else Version mismatch (Core already at 13)
        Core-->>Handoff: 409 Conflict (return current Core value)
        Handoff->>Rev: Re-queue for rebased review (no silent overwrite)
    end
```

---

## 18. Integration with PathUp Core

- **Current**: CLI importers write directly to `College`, `Course`, `CollegeCourse`; `CollegeAdmin` toggles `draft` <-> `completed`; `signals.py` updates Meilisearch and invalidates Redis caches; `CollegeCorrectionReport` accepts student-submitted corrections.
- **Target (`PROPOSED`)**: Intelligence submits only human-approved, field-whitelisted updates via the controlled handoff boundary. Unpublished/unapproved candidates remain invisible to `College.published`, `/api/colleges/*`, and Meilisearch.

---

## 19. Integration with PathUp CMS

- **Boundary**: Intelligence prepares factual evidence, source citations, and optional AI-assisted background briefs; **PathUp CMS** owns editorial authoring, fact-check sign-off, and article publication.
- **Rule**: AI-generated drafts or research summaries from Intelligence must never bypass CMS editorial review or gain autonomous publish authority.

---

## 20. Integration with PathUp Insights

- **Boundary**: Intelligence supplies clean, normalized, verified data into Core/CMS and computes raw behavioral trending rankings (`calculate_trending_scores`). Insights consumes published Core/CMS data to present Fee Atlas benchmarks, SEO summaries, and educational guides.
- **No Duplication**: Insights must not build separate scrapers or cleaning pipelines; Intelligence must not own public editorial presentation or onward-click conversion reporting.

```mermaid
flowchart LR
    Intel["PathUp Intelligence\n(Research, Extract, Normalize, Review)"] -->|"Reviewed Handoff (PROPOSED)"| Core["PathUp Core\n(Canonical Catalog)"]
    Intel -.->|"Source Evidence & Briefs (PROPOSED)"| CMS["PathUp CMS\n(Editorial Approval)"]
    Core -->|"Published Data"| Insights["PathUp Insights\n(Fee Atlas, SEO, Guides)"]
    CMS -.->|"Published Articles"| Insights
```

---

## 21. Integration with PathUp Institutional

- **Current**: Zero integration between `campus` and `colleges` importers/tasks.
- **Target Boundary (`PROPOSED`)**: An institution using `PathUp Acadamix` may submit authorized public catalog updates (e.g., official fees, intake, campus photos) into Intelligence/Core's review queue, **but** operational student PII (`CampusStudent`, `AttendanceRecord`, future fee receipts) must **never** be ingested into Intelligence's public research pipelines.

---

## 22. Storage and Information Lifecycle

- **Current Storage**:
  - MySQL (`pathup_db`): Stores final `College` / `Course` / `CollegeCorrectionReport` rows.
  - Local Repo / Disk: Root `colleges.csv`, `college_data_template.csv`, `enrich*.cjs`, `src/data/*.js`.
  - Redis: Ephemeral daily view hashes (7-day TTL via Beat cleanup) and Celery task state.
- **Target Lifecycle (`PROPOSED`)**:
  - Store Intelligence staging tables (`Source`, `Observation`, `CandidateChange`, `ReviewDecision`, `ResearchJob`) in MySQL (`intelligence` schema/app)—no separate data warehouse is needed at current scale.
  - Retain `ReviewDecision` and `HandoffAudit` logs long-term; purge or archive raw HTML/PDF captures according to source rights and retention policy.

---

## 23. Frontend and Research Administration Interface

- **Current Interface (`IMPLEMENTED`)**:
  - **Django Admin + Jazzmin** (`/admin/`): Manages `College`, `CollegeCourse`, `ExamCutoff`, and `CollegeCorrectionReportAdmin` (filterable by `status`, `field_name`).
  - **CLI Terminal**: `import_colleges`, `import_excel_data`, `sync_meilisearch`, `node enrich*.cjs`.
- **Target Interface (`PROPOSED`)**:
  - A dedicated internal **Research & Verification Workbench** (protected Django Admin extension or staff-only Next.js route) featuring: Source Registry, Job/Batch Monitor, Entity Disambiguation Queue, and Side-by-Side Diff & Conflict Reviewer (showing source citation, current Core value, proposed value, and mandatory rejection reason).

---

## 24. Backend and Technical Architecture

- **Current Backend Location**: All implemented Intelligence logic lives inside the **`colleges` app** (`Path_Up/pathup_backend/colleges/`) and root `enrich*.cjs` scripts:
  - `management/commands/import_colleges.py` & `import_excel_data.py`
  - `management/commands/sync_meilisearch.py` & `sync_search.py`
  - `signals.py` & `tasks.py`
- **Target Backend Architecture (`PROPOSED`, aligned with `ADR-01`)**:
  - Near-term: Organize Intelligence into a dedicated `intelligence/` Django app inside `pathup_backend` with its own `intelligence_etl` Celery queue and strict module boundary separating staging models from `colleges`.
  - Long-term extraction trigger: Extract into an independent service/worker deployment **only** when heavy web/PDF scraping, LLM inference, or security isolation threatens Core API stability.

```mermaid
flowchart TB
    subgraph Monolith["pathup_backend Modular Monolith"]
        IntelApp["intelligence/ App (PROPOSED)\nSources, Staging, Validation, Handoff"]
        CoreApp["colleges/ App (IMPLEMENTED)\nCanonical Models, Signals, Search"]
    end

    Broker[("Redis DB 0")] -->|"queue: intelligence_etl"| ETLWorker["ETL / Research Worker"]
    Broker -->|"queue: search_indexing"| SearchWorker["Search & Cron Worker"]
    ETLWorker --> IntelApp
    IntelApp -->|"Approved Handoff"| CoreApp
    CoreApp --> MySQL[("MySQL pathup_db")]
    SearchWorker --> Meili[("Meilisearch")]
```

---

## 25. Performance, Cost and Resource Management (**PROPOSED**)

No LLM spending or scraping throughput baselines exist today. Before enabling automated collection or AI extraction:
- **Cost Controls**: Set per-job and monthly token/API-call budgets; prefer deterministic parsing over LLMs wherever structure exists; cache extracted outputs by content hash to avoid reprocessing unchanged documents.
- **Concurrency & Rate Limits**: Enforce per-domain crawl delays and bounded Celery worker concurrency (`CELERY_WORKER_CONCURRENCY = 4` in `settings.py`) so external targets and internal MySQL are not overloaded.

---

## 26. Reliability and Failure Management

| Failure Scenario | Current Behavior (**VERIFIED**) | Target Recovery (**PROPOSED**) |
|---|---|---|
| **CSV / Excel Import Row Error** | `import_colleges.py` aborts entire atomic transaction on any row error; `import_excel_data.py` logs row errors and continues. | Row-level quarantine table + durable `ImportBatch` summary so valid rows succeed and failed rows can be fixed and replayed. |
| **Celery Broker Down During Save** | `signals.py` catches exception and executes synchronous Meilisearch HTTP call inside the web request. | Dispatch via `transaction.on_commit()`, plus periodic index-parity reconciliation job if async tasks fail. |
| **Source Site Down / Layout Changed** | N/A (no scraper implemented). | Circuit-breaker auto-pauses source after repeated failures; alerts operator instead of writing empty/corrupt records. |
| **Invalid AI Output / Quota Exhausted** | N/A (no AI implemented). | Schema validator quarantines bad output; quota exhaustion pauses AI queue while deterministic pipelines continue unaffected. |
| **Faulty Batch / Extractor Release** | Requires manual SQL cleanup. | Pause feed, identify affected `batch_id` via provenance ledger, and execute compensating rollback to prior Core values. |

```mermaid
flowchart LR
    Run["Pipeline Step"] -->|"Success"| Next["Next Stage"]
    Run -->|"Transient Error (429/Timeout)"| Retry["Exponential Backoff\n(Max Retries)"]
    Retry -->|"Exhausted"| Quarantine["Quarantine & Pause Source\n+ Alert Operator"]
    Run -->|"Schema / Sanity Failure"| Quarantine
```

---

## 27. Security, Privacy and Responsible AI

- **Untrusted External Content & Prompt Injection (`PROPOSED`)**: All scraped web pages, PDFs, and user-submitted correction notes must be treated as **untrusted data**. When passed to an LLM, strict system-prompt isolation, data-only delimiters, and output-schema validation must prevent embedded text from triggering unintended tool calls or modifying unrelated records.
- **Access Control & Least Privilege**: Separate `Collector`, `Reviewer`, and `HandoffService` permissions; restrict AI API keys to backend environment variables only.
- **Legal & Ethical Collection**: Respect `robots.txt`, rate limits, and copyright/terms; **never** build CAPTCHA bypasses or authentication-circumvention scrapers.
- **PII Scrubbing**: Strip incidental personal emails/phones from scraped public pages before storing observations or sending text to external LLM providers.

---

## 28. Monitoring and Observability

- **Implemented**: Sentry SDK (`CeleryIntegration`), JSON logs for `celery.task`, and `/api/health/` Celery worker ping.
- **Proposed Dual Monitoring**:
  - **System Health**: `intelligence_etl` queue depth, oldest pending job age, AI provider latency/error rates, token spend.
  - **Data Quality Metrics**: Completeness rate (populated required fields / expected fields), human approval vs. rejection rate, conflict rate, stale-claim count, and review-queue backlog age.

---

## 29. Implementation Status Matrix

| Functional Area | Capability | Status | Evidence | Notes |
|---|---|---|---|---|
| **Data Acquisition** | CSV & Excel bulk importers (`import_colleges`, `import_excel_data`) | **IMPLEMENTED** | `colleges/management/commands/` | CLI-only; no web UI or job history. |
| **Data Enrichment** | Root Node.js enrichment scripts (`enrich*.cjs`) | **IMPLEMENTED** | Root `enrich*.cjs` | Modifies static `src/data/*.js` directly. |
| **Search Sync** | Zero-downtime Meilisearch swap & signal sync | **IMPLEMENTED** | `sync_meilisearch.py`, `signals.py`, `tasks.py` | `sync_meilisearch.py` indexes `draft` colleges (`College.objects`). |
| **Behavioral Scoring** | 7-day decayed trending calculation | **IMPLEMENTED** | `colleges/tasks.py` | Runs every 6h via Celery Beat. |
| **Human Review** | `CollegeCorrectionReportAdmin` & `CollegeAdmin` bulk publish | **PARTIALLY IMPLEMENTED** | `colleges/admin.py` | Basic status toggle; no diff/provenance UI. |
| **Source Registry** | Approved source metadata, rights & cadence | **PROPOSED** | `refference_docs/07_PATHUP_INTELLIGENCE.md` | Zero code implemented. |
| **Automated Collection** | Scheduled web/PDF fetching & extraction | **PROPOSED** | `refference_docs/07_PATHUP_INTELLIGENCE.md` | Zero code implemented. |
| **Normalization & Matching** | Controlled dictionaries, fee-period rules, alias matching | **PARTIALLY IMPLEMENTED** | `import_excel_data.py` | Basic regex/cleaning only; full rules proposed. |
| **Provenance & Audit** | Attribute-level source history & `ResearchJob` ledger | **PROPOSED** | `refference_docs/07_PATHUP_INTELLIGENCE.md` | Zero code implemented. |
| **AI / LLM Integration** | LLM extraction, summarization, anomaly detection | **PROPOSED** | Verified absent in repo | Zero AI SDKs or model configs exist. |

---

## 30. Technical Debt and Limitations

1. **Direct Canonical Writes in Importers (`High`)**: `import_colleges.py` and `import_excel_data.py` write directly to MySQL without staging, provenance, or diff review, and `import_colleges.py` maps `Location` to both `city` and `state` while creating `"Unknown Array"`/`"Unknown Spec"`/`"Unknown Degree"` labels.
2. **Draft Colleges Indexed in Full Sync (`Medium`)**: `sync_meilisearch.py` queries `College.objects.all()` rather than `College.published.all()`.
3. **Static JS Enrichment Split (`Medium`)**: `enrich*.cjs` scripts mutate frontend JS files outside Django/MySQL, reinforcing data divergence.
4. **No Provenance or Academic-Year Scope (`High`)**: `CollegeCourse` and `Placement` lack `applicable_year`, `source_url`, and `last_verified_at` tracking.
5. **Pre-Commit Signal Dispatch (`Medium`)**: `colleges/signals.py` dispatches Celery tasks during `post_save` rather than `transaction.on_commit()`.

---

## 31. Future Evolution Roadmap

*(No delivery dates are invented; sequencing reflects risk and dependencies.)*

- **Current Priorities**:
  - Fix `sync_meilisearch.py` to query `College.published`, fix `import_colleges.py` city/state/unknown-label defects, and wrap `signals.py` Celery dispatch in `transaction.on_commit()`.
  - Deprecate root `enrich*.cjs` once `Course`/`Career` data migrates to MySQL.
- **Near-Term Improvements**:
  - Introduce `ResearchJob` / `ImportBatch` tracking and staging validation before committing CSV/Excel uploads.
  - Add `source_reference`, `applicable_year`, and `last_verified_at` provenance metadata to high-impact Core models (`CollegeCourse`, `Placement`).
- **Medium-Term Capabilities (`PROPOSED`)**:
  - Build Source Registry, deterministic regulator/university extractors, and a side-by-side Human Review & Conflict Workbench.
  - Implement versioned, idempotent Core handoff APIs.
- **Long-Term Possibilities (`PROPOSED`)**:
  - Add bounded AI-assisted PDF/prospectus extraction and entity-matching suggestions behind strict schema validation and human approval gates.
  - Evaluate extracting `PathUp Intelligence` into an independent service (`ADR-01` / `INT-01`) if scraping/LLM workloads impact Core SLOs.

---

## 32. Architectural Risks and Open Questions

1. **`INT-01` Service Topology (Founder Approval Required)**: Should Intelligence be built as a restricted `intelligence/` app inside `pathup_backend` first, or as a separate backend from day one?
2. **`INT-02` Evidence Retention & Legal Scope (Founder/Legal Approval Required)**: Which external sources are legally approved for automated collection, and how long may raw excerpts/PDFs be retained?
3. **`INT-03` Entity-Matching & Normalization Policy**: Define authoritative rules for merging renamed/multi-campus colleges and handling conflicting fee periods.
4. **`INT-04` AI Provider, Cost & Privacy Policy (Founder Approval Required)**: Approve whether external LLM APIs (e.g., Gemini/OpenAI) or local models may be used, monthly budget caps, and zero-retention/PII policies.
5. **Human Review Bandwidth**: Automated extraction without sufficient reviewer capacity will create a stale candidate backlog.

---

## 33. Glossary

- **Candidate Record (`PROPOSED`)**: An extracted, normalized, or AI-enriched field change awaiting human verification before it can update Core.
- **Provenance**: Traceable metadata linking a data value to its original source URL/document, capture timestamp, extraction method, and human approver.
- **Canonical Data**: Authoritative records stored in Core's MySQL database (`College`, `CollegeCourse`, `ExamCutoff`).
- **Controlled Handoff (`PROPOSED`)**: Versioned, idempotent API/service boundary through which approved Intelligence candidates update Core without silent overwrites.
- **Prompt Injection**: Security risk where untrusted external text (e.g., scraped HTML) attempts to hijack an LLM's instructions.

---

## 34. References

- **Product & Architecture Docs**: `docs/01_PRODUCT_OVERVIEW.md`, `refference_docs/02_EXISTING_SYSTEM_AUDIT.md`, `docs/03_SYSTEM_ARCHITECTURE.md`, `docs/06_PATHUP_INSIGHTS_ARCHITECTURE.md`, `refference_docs/07_PATHUP_INTELLIGENCE.md`.
- **Backend Source (`Path_Up/pathup_backend/colleges/`)**: `models.py`, `admin.py`, `signals.py`, `tasks.py`, `search_service.py`, `management/commands/import_colleges.py`, `import_excel_data.py`, `sync_meilisearch.py`, `sync_search.py`.
- **Root Enrichment Scripts**: `enrich.cjs`, `enrich_courses.cjs`, `enrich_fit.cjs`, `enrich_more.cjs`, `enrich_skills.cjs`, `college_data_template.csv`.
