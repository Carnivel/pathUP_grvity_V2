# 06 — PathUp Intelligence (PUI) Brief

## 1. Purpose and Scope
Separates PathUp Intelligence's documented target vision from actually implemented CLI importers, static enrichment scripts, and the V2 draft-handoff adapter.

## 2. Relevant Original Documents
- `backend_docs/.store/PATHUP_INTELLIGENCE_HANDOFF_CONTRACT.md` (`DOC-0029`, 2026-12-03)
- `docs/07_PATHUP_INTELLIGENCE_ARCHITECTURE.md` (`DOC-0044`, 2026-11-30)
- `docs/PATHUP_DATABASE_AUDIT.md` (`DOC-0063`, Sec 5, 2026-12-02)
- `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PHASE_3B_PILOT_PLAN.md` (`DOC-0036`, 2026-12-04)

## 3. Documented Product Intent
Build an auditable educational data research, source management, extraction (deterministic HTML/PDF + fallback AI), normalization, entity resolution, and human-review pipeline that feeds candidate facts to Core/CMS without ever auto-publishing unverified AI outputs.

## 4. Directly Observed Repository Evidence
- **Implemented Draft Handoff Adapter (`core_v2/handoff.py`, `core_v2/evidence.py`):** Signed HMAC-SHA256 Python function `receive()` validating JSON envelopes (`<=262,144` bytes, duplicate-key rejection, `ProposalReceipt` idempotency, pre-registered `SourceLocator` checks) and inserting draft-only proposals via MySQL checked view `v2_research_cms_draft`. Line 120 explicitly notes: *"This adapter has no URL, configured credentials, queue, or live process."*
- **Implemented Manual CLI / Static Scripts:** `import_colleges.py`, `import_excel_data.py` (`pandas`), `colleges/importers.py` (CSV/JSON proposal staging), and 5 root Node scripts (`enrich*.cjs`) modifying static frontend JS files.
- **Unbuilt / Zero Code:** Zero AI/LLM SDKs (`requirements-v2-win-py313.txt`, `package.json`), zero web crawlers, zero PDF table extractors, and zero automated source-discovery jobs.

## 5. Existing Reported Test Evidence
- `DOC-0026` & `DOC-0029` report disposable MySQL tests verifying that `pathup_v2_research` can insert draft proposals via `v2_research_cms_draft`, cannot write `cms_dataproposal` or canonical tables directly, and rejects forged approvals.
- `DOC-0061` lists `cms.tests_phase3` covering CSV/JSON `stage_import_proposals`.

## 6. Existing Reported Deployment Evidence
Disabled in local V2 serving (`DOC-0037`): `pathup_v2_research` has no active listener, queue, route, or producer credentials, and superseded `pathup_v2_research` was locked on Dec 4. Phase 3B (`DOC-0036`) plans **manual** research-to-publication for 10 Karnataka campuses.

## 7. Applicable Environment
Disposable V2 `research` process (`core_v2/handoff.py`); legacy CLI scripts run locally.

## 8. Contradictions and Superseded Descriptions
- `DOC-0044` (`2026-11-30`) states no handoff/provenance contract exists; partially superseded on `2026-12-03` by `DOC-0029` and `core_v2/handoff.py` (draft adapter only).
- Product descriptions must not conflate the draft-receipt adapter with an operational AI data-collection platform.

## 9. Known Limitations
- Zero automated external acquisition or AI extraction exists today.
- Scaling beyond the 10-campus manual pilot depends on building the external staging/acquisition pipeline (`DOC-0063` Sec 5).

## 10. Questions Requiring Astra or Founder Review
1. What is the real operational cost and staffing plan for manual data verification vs building PUI automated/AI extraction?
2. Is PUI purely internal data infrastructure, or intended as a future commercial data/intelligence product?
3. What legal/scraping/copyright policies govern target college websites, prospectuses, and regulatory directories (AICTE, NIRF, KEA/KEA/KEAM)?
