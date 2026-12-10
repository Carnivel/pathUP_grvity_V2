# Architecture Evidence Summary

**Prepared:** 2026-12-05 (Phase H1)  
**Purpose:** Synthesize directly observed architectural boundaries and distinguish current code from documented proposals (without creating definitive/polished DPR diagrams—all system boundary interpretations remain subject to Astra validation in A1/A4).

---

## 1. Observed Architectural Layers

1. **Public Student Presentation & Edge Layer (`next_frontend/`):** Next.js `16.1.6` App Router renders student discovery pages (`/colleges`, `/courses`, `/exams`, `/careers`, `/compare`, `/fee-atlas`, `/predictor`, `/tools`, `/guides`, `/explore/[slug]`). `src/proxy.js` enforces `noindex`/`no-store` on `/studio/*` and `/preview/*` and fail-open `301`/`302`/`410` resolution on `/guides/*` and `/explore/*`. When the backend API is unreachable, multiple student pages fall back to bundled static JS datasets (`coursesData.js`, `careersData.js`, `examsData.js`, `guides.js`).
2. **Backend Monolith & Profile Split (`Path_Up/pathup_backend/`):** A single Django `6.0.2` / DRF `3.16.1` repository supports **two distinct runtime profiles**:
   - **Legacy V1 Profile (`settings.py`, `urls.py`):** Mounts `colleges`, `cms` (Phases 0–5), and `campus` against a single `pathup_db` connection (`3306`). Legacy `settings.py` still carries literal dev/local secrets and open CORS, and `campus/views.py` lacks authentication.
   - **Database V2 Profile (`settings_v2.py`, `urls_v2.py` / `urls_phase3a.py`, `pilot.py`):** Opt-in isolated profile pinned to `127.0.0.1:13306` (`pathup_db_v2` or disposable test schemas), enforcing strict process-to-MySQL-principal separation (`runtime`, `public`, `editor`, `reviewer`, `publisher`, `prepare`, `projector`, `campus`, plus disabled `research`), checked MySQL views, and triggers.
3. **Database V2 Canonical & Release Architecture (`core_v2/`):** Separates immutable versioned canonical facts (`CatalogObject`, `RecordVersion`, `FieldAssertion`, `AssertionEvidence`, `SourceRegistry`, `SourceDocument`, `SourceLocator`) from sealed public read projections (`PublishedRelease`, `PublicationCursor`, `PublicCollegeProjection`, `PublicOfferingProjection`, `PublicFeeProjection`, `PublicReferenceProjection`) served exclusively through active-release SQL views (`v3a_public_*`).
4. **CMS V2 & Outbox Convergence (`cms/` + `studio/`):** Implements dual editorial (`EditorialArticle`/`ArticleRevision`, 31 structured blocks, Tiptap Editor V2) and governed catalog (`DataProposal` / `/studio/catalog-v2/`) workflows, plus a lease-protected transactional outbox (`cms/outbox.py`), MVCC Meilisearch zero-downtime swap (`colleges/search_service.py`), bounded Next.js cache revalidation (`/api/cms/revalidate`), and SSRF-safe webhooks (`cms/webhooks.py`).
5. **PathUp Intelligence Boundary (`core_v2/handoff.py`):** Currently consists only of an HMAC-SHA256 signed, draft-only Python adapter (`receive()`) backed by MySQL checked view `v2_research_cms_draft`, alongside legacy CLI CSV/Excel importers (`colleges/importers.py`) and static JS enrichment scripts (`enrich*.cjs`). Automated web/PDF crawlers and LLM extraction pipelines remain **proposed** (zero code).

## 2. Unverified / Target Architecture Elements (Requires Astra Validation)

- **Production Topology:** Live DNS, Cloudflare, Nginx, Gunicorn, systemd, Vercel/Node hosting, off-host MySQL/media backups, and SSL configuration are not present in source control.
- **Database V2 Real-Data & Staffing Gate:** `pathup_db_v2` holds `0` real educational rows (`DOC-0037`); independent reviewer and publisher human seats remain unassigned; uncommitted `owner_direct_publish` code exists in the working tree for local rehearsal (`:3200`).
- **Institutional ERP (`Acadamix`):** 6 of 9 modules shown on `/solutions` (`timetables`, `fees`, `alerts`, `analytics`, `parent portal`, `biometrics`) are unimplemented proposals.
