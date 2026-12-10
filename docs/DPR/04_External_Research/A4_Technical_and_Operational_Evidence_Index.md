# A4 TECHNICAL AND OPERATIONAL EVIDENCE INDEX (ASTRA TOKEN-OPTIMIZED HANDOVER)

**Prepared By:** Antigravity + Hydrogen (`H2.2`) · **Date:** `2026-12-06`  
**Purpose:** Compact navigation index allowing Astra to inspect highest-value `A4` evidence (`Q-A4-01`–`Q-A4-04`) first without re-reading `H1`, `A1`, `A2`, or `A3` packages or rescanning the codebase.  
**Gate Status:** `GATE-A4` remains **Pending** separate founder authorization.

---

## 1. Evidence Map by A4 Sub-Workstream

| A4 Sub-Workstream | Primary H2.2 / H1 Files to Read First | Core Evidence Summary |
| :--- | :--- | :--- |
| **1. Educational Data Strategy (`09_Educational_Data/`, `Q-A4-01`)** | 1. [Educational_Data_Source_Catalog_and_Rights.csv](09_Educational_Data/Educational_Data_Source_Catalog_and_Rights.csv) (`EXT-DAT-0022`)<br>2. [NBA_Accredited_Programs_Structure_Summary.csv](09_Educational_Data/NBA_Accredited_Programs_Structure_Summary.csv) (`EXT-DAT-0023`)<br>3. [OGD_India_GODL_Gazette_Notification.pdf](../05_Primary_Sources/H2_2_Technical_Sources/Educational_Sources_and_Rights/OGD_India_GODL_Gazette_Notification.pdf) (`EXT-SRC-0140`) | `13` official data domains mapped with formats, `robots.txt` (`data.gov.in` `Disallow: /` vs GODL commercial reuse), portal copyright footers (`AICTE`, `NIRF`), and `15,749` NBA rows (`9,159` `<=2024` vs `6,492` `>=2025`). |
| **2. PathUp Intelligence (`10_PathUp_Intelligence/`, `Q-A4-03`)** | 1. [PathUp_Intelligence_Internal_Capability_Inventory.csv](10_PathUp_Intelligence/PathUp_Intelligence_Internal_Capability_Inventory.csv) (`EXT-DAT-0026`)<br>2. [Data_Extraction_and_OSS_Tooling_Matrix.csv](10_PathUp_Intelligence/Data_Extraction_and_OSS_Tooling_Matrix.csv) (`EXT-DAT-0025`)<br>3. [06_PathUp_Intelligence_Brief.md](../01_Internal_Evidence/Product_Information/06_PathUp_Intelligence_Brief.md) (`H1`) | Separates built components (legacy CLI/Excel importers, `core_v2` field evidence & `RecordVersion`, unwired HMAC `handoff.py` draft receiver, `owner_direct_publish`, MVCC Meilisearch swap) from unbuilt components (`0` AI SDKs, `0` crawlers, `0` PDF extractors). Flags `PyMuPDF 2.2` AGPL-3.0 vs `MIT`/`BSD-3` parsers. |
| **3. Infrastructure Feasibility & Cost (`11_Technology/`, `Q-A4-04`)** | 1. [Infrastructure_and_AI_Vendor_Pricing_2026.csv](11_Technology/Infrastructure_and_AI_Vendor_Pricing_2026.csv) (`EXT-DAT-0027`)<br>2. [PATHUP_DATABASE_V2_PHASE_3A_BLOCKER_RESOLUTION_REPORT.md](../../backend_docs/.store/phase-3a/PATHUP_DATABASE_V2_PHASE_3A_BLOCKER_RESOLUTION_REPORT.md) (`DOC-0032`)<br>3. [07_Infrastructure_and_Deployment_Brief.md](../01_Internal_Evidence/Product_Information/07_Infrastructure_and_Deployment_Brief.md) (`H1`) | Verified vendor list rates (`DigitalOcean BLR1`, `Hetzner`, `AWS RDS/S3/Backup ap-south-1`, `Cloudflare R2`, `Vercel`, `Meilisearch`, `Sentry`, `Vertex AI Gemini`, `OpenAI`, `GCP DocAI/Translate`, `AWS Textract`) paired with `DOC-0032`/`0034` 400-campus tail-latency misses (`639 ms` Finder p95). |
| **4. Data Acquisition Economics & Ops Prep (`12_Operations/`, `Q-A4-02`)** | 1. [A4_Data_Operations_Measurement_Preparation.md](A4_Data_Operations_Measurement_Preparation.md)<br>2. [A4_Data_Operations_Measurement_Schema.csv](12_Operations/A4_Data_Operations_Measurement_Schema.csv) (`EXT-DAT-0028`)<br>3. [A4_Candidate_Sample_Documents.csv](09_Educational_Data/A4_Candidate_Sample_Documents.csv) (`EXT-DAT-0024`) | Reproducible `11`-metric spec (`OPM-01`–`OPM-11`) separating automated, elapsed, and human labour time, plus `15` candidate non-PII docs (`SMP-01`–`SMP-15`) incl. `7` extracted NIRF 2025 DCS PDFs. |

---

## 2. Targeted PathUp Intelligence & V2 Code/Report Pointers (Zero Full-Repo Rescan Needed)

| Capability Area | Exact Source / Doc Locator | Implementation Status | Key Constraint for A4 |
| :--- | :--- | :--- | :--- |
| Importers & static enrichers | `Path_Up/pathup_backend/colleges/importers.py` (`L77-416`), `import_excel_data.py` (`L7-42`), `enrich*.cjs` | Legacy/static built; V2 routes `410` (`urls_phase3a.py` `L48-66`) | Legacy CLI lacks `SourceLocator` provenance |
| PUI target architecture | `docs/07_PATHUP_INTELLIGENCE_ARCHITECTURE.md` (`DOC-0044` Sec 2, 4) | Proposed (zero crawler/AI/PDF code) | `0` AI SDKs in `requirements-v2-win-py313.txt` or `package.json` |
| V2 field-level evidence | `core_v2/governance.py` (`SourceRegistry` `L19`, `SourceDocument` `L46`, `SourceLocator` `L70`, `FieldAssertion` `L181`, `AssertionEvidence` `L208`), `core_v2/evidence.py` | Source & empty local DB schema | `0` real educational facts in `pathup_db_v2` (`DOC-0037`) |
| Draft handoff & receipts | `core_v2/handoff.py` (`receive` `L119-152`), `ProposalReceipt` (`governance.py` `L244`), `DOC-0029` | Python adapter built; **unwired** | `handoff.py` `L120`: no URL, credentials, queue, or live process |
| Human review & two-person rule | `core_v2/proposal.py` (`authorize` `L57-72`, `submit` `L357`, `review` `L373`), `DOC-0037` (`L104-140`) | Enforced in code | Reviewer & Publisher accounts unassigned in serving (`DOC-0037`) |
| Publication & releases | `core_v2/publication.py` (`publish` `L507-522`), `core_v2/releases.py` (`prepare_locked` `L240`, `activate` `L290`) | Local position-0 empty release | Webhooks disabled in pilot; real-data hold active |
| Owner direct publish | `core_v2/proposal.py` (`L75-103`), `core_v2/publication.py` (`L525-546`), `v2_rehearsal_cms.py` | Uncommitted working tree (default off) | No rehearsal-only code guard; `DEC-0008` pending founder policy |
| Record versioning | `core_v2/governance.py` (`RecordVersion` `L118`, `EffectiveSelection` `L158`), `core_v2/publication.py` (`L164-216`) | Implemented | Unpopulated with real history; sustained burst starvation untested |
| Search synchronization | `colleges/search_service.py` (`L154-201, 545-650`), `cms/outbox.py`, `ProjectionWatermark` | Implemented | Real-data reindex lag unmeasured; Dec 2 audit saw Meili offline |
| Performance test reports | `DOC-0032` (`L25-68`), `DOC-0034` (`L7-25`), `DOC-0037` (`L1-283`) | Disposable synthetic runs only | `400`-campus Finder p95 `639 ms` vs `150 ms` target on shared MySQL |

---

## 3. Outstanding Gaps, Unresolved Limitations & Deferred A5 Items

- **Acquisition Blockers Logged:** `NAAC` portals (`EXT-GAP-0021`) and `Kerala AFRC / HED` (`EXT-GAP-0022`) timed out on HTTPS; `AICTE` bulk dashboard remains down (`EXT-GAP-0006`); `AWS EC2` Mumbai `314.9 MB` JSON and `Hetzner` per-SKU tables omitted from static HTML (`EXT-GAP-0024`); portal crawl/reuse ambiguity (`EXT-GAP-0023`).
- **Outstanding Measurement Requirements:** All `11` metrics in `OPM-01`–`OPM-11` (`EXT-GAP-0025`) await Astra's `A4` approval and controlled execution; zero throughput or labour estimates are inferred.
- **Deferred A5 Requests (Untouched):**
  - `H2-09` (`EXT-GAP-0012`): DPDP Act/Rules, Gazette notifications & legal commencement texts (`Deferred - awaiting A4/A5 gate`).
  - `H2-10` (`EXT-GAP-0013`): Official startup funding schemes & comparable audited filings (`Deferred - awaiting A4/A5 gate`).
- **Preserved A3 Open Items:** Primary customer validation, buyer authority (`EXT-GAP-0018`, `E002` quarantine `EXT-DISC-0021`), commercial launch state, and monetary TAM/SAM/SOM remain unresolved pending separate founder fieldwork authorization.
