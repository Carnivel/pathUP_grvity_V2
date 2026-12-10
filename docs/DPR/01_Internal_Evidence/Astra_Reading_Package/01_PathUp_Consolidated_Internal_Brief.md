# 01 — PathUp Consolidated Internal Brief

**Prepared for:** Codex + Astra (Phase A1) · **As of:** `2026-12-05`  
**Rule:** Every factual claim below cites its internal evidence ID (`INT-EVD-*`) or document (`DOC-*`). Unverified, historical, and proposed items are explicitly qualified.

---

## 1. Project Identity & Documented Vision

PathUp (`https://pathup.in`, tagline *"Where Potential Meets Opportunity"*) is an early-stage Indian education discovery and educational data intelligence initiative (`INT-EVD-0001`, `INT-EVD-0003`, `DOC-0038`). Its documented vision is to help higher-secondary (Class 11–12) students, undergraduate applicants, and parents compare colleges, courses, fees, cutoffs, exams, and careers using verified, source-traceable data, while optionally offering institutional attendance/ERP tools (`PathUp Acadamix`/`Campus`) and B2B/referral monetization (`DOC-0038` Sec 3–9).

Geographically, repository artifacts reveal **three competing framings** (`CONF-0009`):
1. **Kerala roots:** `acadamixConfig.js` lists Kochi, Alappuzha, and Trivandrum (`INT-EVD-0011`); `about/page.jsx` states `"Based In: Kerala, India"`; `DOC-0002` calls it *"Kerala's Smartest College Discovery Platform"*.
2. **Karnataka pilot:** Database V2 Phase 3B (`DOC-0036`, `DOC-0037`) targets a manual 10-campus **Karnataka** pilot (preserving 4 legacy routes `945`, `1026`, `1659`, `1667` + 6 unselected, `INT-EVD-0024`).
3. **Pan-India / International:** `Home.jsx` and `DOC-0038` Sec 10 frame pan-India discovery (with `Home` FAQ stating 100% India focus), whereas `DOC-0085`/`refference_docs/06` mention exploratory study-abroad/IELTS/visa referrals (`DOC-0038` L592).

## 2. Student-Facing Platform (`PathUp Core`)

The Next.js `16.1.6` / React `19.2.3` frontend (`next_frontend/src/app/`) implements public discovery routes (`/colleges`, `/colleges/[slug]`, `/compare`, `/fee-atlas`, `/predictor`, `/courses`, `/courses/[slug]`, `/courses/[slug]/[state]`, `/exams`, `/careers`, `/scholarships`, `/guides`, `/explore/[slug]`) and 5 client-side student calculators under `/tools/*` (`INT-EVD-0005`, `CODE-0001`–`CODE-0007`).

**Key verified limitations:**
- **Static Fallbacks & Disconnected Course IDs:** `coursesData.js` contains **78** unique numeric course IDs across **6** frontend streams (`INT-EVD-0007`), whereas legacy `pathup_db` contained **85** Core `Course` rows across **4** streams with **0** persisted `CoursePublicMapping` rows (`INT-EVD-0015`). In V2 preview (`CORE_V2_PREVIEW`), `courseApi.js` keeps all 78 numeric routes editorial-only and displays `"Verified fees unavailable"` when unpopulated (`INT-EVD-0040`). When the API is offline, `api.js` consumers fall back silently to bundled sample JS data (`DOC-0041`, `DOC-0098`).
- **Stub / Unbuilt Surfaces:** `/admissions` is a 15-line placeholder (`INT-EVD-0008`); `/ambassador` logs submissions only to `console.log` (`INT-EVD-0009`); student accounts, saved shortlists, AI recommendations, and mobile apps have **zero** code (`DOC-0038` Sec 11, `INT-EVD-0005`, `INT-EVD-0006`).

## 3. Backend Monolith & Legacy Database V1 (`pathup_db`)

The Django `6.0.2` / DRF `3.16.1` backend (`Path_Up/pathup_backend/`) houses `colleges`, `cms`, `campus`, and uncommitted `core_v2` (`INT-EVD-0002`, `INT-EVD-0006`).

A read-only forensic audit of local legacy `pathup_db` (`127.0.0.1:3306`, MySQL 9.6.0) on **2 December 2026** (`DOC-0063`, `INT-EVD-0012`–`INT-EVD-0015`) established:
- **Coverage & Quality:** `838` college rows (`834` draft, `4` published/completed), `62` universities, `85` courses, and `411` offerings (`395` on draft colleges, `16` on published colleges). All `838` rows shared a Karnataka Private tag; `744` matched address-like city tokens; `544` ratings exceeded `5.0` (including all 4 published colleges) on a 5-point UI scale; all `411` fee schedules carried `legacy-unverifie` with only `3` positive undated ₹80,000 rows; and `EntranceExam`/`ExamCutoff` had **0 rows**.
- **Schema Drift & Search:** `pathup_db` contained `2` unrecovered `colleges` migration records (`0009_career_*`, `0010_career_*`) and `39` live-only columns (`Course.trending` NOT NULL without default, creating an ORM insert hazard). Local Meilisearch refused connection during the Dec 2 audit (`INT-EVD-0015`).

*Warning:* Legacy `pathup_db` counts and promotional `"10,00+ Colleges"` UI copy (`DOC-0002`, `INT-EVD-0004`) must **never** be presented as verified national coverage or commercial traction (`CONF-0005`).

## 4. Database V2 (`core_v2` / `pathup_db_v2`)

Designed on `2026-12-02` (`DOC-0062`, `INT-EVD-0021`) and implemented in uncommitted `Path_Up/pathup_backend/core_v2/` (`7` migrations `0001`–`0007`), Database V2 separates canonical identity/academic/outcome tables from immutable `RecordVersion` history, field-level `FieldAssertion` + `AssertionEvidence` + `SourceLocator` provenance, and release-pinned SQL projections (`PublishedRelease`, `PublicationCursor`, `v3a_public_*` views).

**Current checkpoint (`DOC-0037`, `2026-12-04`, `INT-EVD-0023`–`INT-EVD-0024`):**
- **Private Infrastructure Accepted:** `core_v2.0007` is applied on local serving `127.0.0.1:13306/pathup_db_v2` (`45` migrations, `87` Core tables, `317` indexes, `146` checks, `246` FKs). Eight scoped MySQL principals (`pathup_pilot_*`), 8 checked views, and 5 triggers are installed; superseded Phase 2C accounts are locked. An empty position-0 release (`8b3b32b9-82b2-456e-94fe-9cd4bc986ebe`) is active behind loopback Next.js gateway `127.0.0.1:3100` (`pilot-server.mjs`, `INT-EVD-0026`).
- **Explicit Holds & Bottlenecks:** `pathup_db_v2` holds **0 real educational rows**. Real data collection, canonical publication, and public production remain **on hold**. Independent Reviewer and Publisher humans are unassigned (`DOC-0037` L104–112). In 400-campus synthetic benchmarks (`DOC-0032`, `INT-EVD-0022`), 5-target commits (`2,789 ms` p95) and activation (`59.22 s` p95) passed provisional limits, but public Finder (`639 ms`), Fee Scopes (`238 ms`), and Search (`170 ms`) missed the `150 ms` p95 target under shared local MySQL CPU/I/O load.
- **Uncommitted Governance Delta (`CONF-0004`):** Working tree files add `is_authorized_owner_direct_publisher` (`core_v2/proposal.py:75-88`, `INT-EVD-0025`) used in `:3200` CMS rehearsal (`v2_rehearsal_cms.py`). Astra must verify with the founder whether single-owner direct publish is strictly for local rehearsal or intended for bootstrap operations.

## 5. PathUp CMS & Studio

Contrary to obsolete Nov 30 statements (`DOC-0038` Sec 11, stale sections of `DOC-0042`), **PathUp CMS V2 is extensively implemented** across Phases 0–5 (`DOC-0050`, `DOC-0061`, `INT-EVD-0016`, `INT-EVD-0017`):
- **Editorial & Security:** `34` Django models (`0001`–`0008`), `31` validated block types (`V1–V4`), Tiptap `3.35.1` Article Editor V2 with serialized autosave, `409 Conflict` resolution, 24h local recovery, HS256 JWT `HttpOnly` BFF (`studioServer.js`), RFC 6238 TOTP MFA (`cms/mfa.py`), 8 RBAC roles, and state-level `UserEditorialScope`.
- **Operations & Integrations:** `DataProposal` staged governance, CSV/JSON bulk import staging, `AssetFileVersion` media replacement, `/explore/[slug]` SEO landing pages, cycle-free single-hop redirects, lease-claimed `DeliveryOutboxEvent` runner (`90s`/`60s`/`25s`), MVCC Meilisearch zero-downtime swap (`colleges/search_service.py`), bounded `/api/cms/revalidate/` (`<=50` paths), and `MultiFernet` + `PinnedIPHTTPAdapter` SSRF-safe webhooks (webhooks disabled in Phase 3B.0 pilot).
- **V2 Compatibility Split (`CONF-0003`):** Under `urls_phase3a.py:48-66` (`INT-EVD-0019`), legacy `studio/colleges|courses|corrections|proposals|imports/` return `HTTP 410`, replaced by uncommitted `/studio/catalog-v2/` UI (`INT-EVD-0020`) and `core_v2/studio_compatibility.py`.

## 6. PathUp Intelligence (PUI)

`DOC-0044` outlines a proposed automated research platform (source registry, HTML/PDF extraction, LLM fallback, conflict workbench). **Actual implementation (`INT-EVD-0027`, `INT-EVD-0028`):**
- **Implemented:** Legacy CLI CSV/Excel importers (`import_colleges`, `import_excel_data`), 5 static JS `enrich*.cjs` scripts, and `core_v2/handoff.py` (`DOC-0029`) — an HMAC-SHA256 signed **draft-only Python adapter** inserting into `v2_research_cms_draft` with `ProposalReceipt` idempotency.
- **Not Implemented / Gated:** Zero AI/LLM SDKs, zero web crawlers, zero PDF table extractors, and zero live PUI endpoint, queue, or producer credentials.

## 7. PathUp Insights & Institutional (`Acadamix` / `Campus`) Scope

- **Insights (`INS-01`, `CONF-0010`):** `/api/insights/fee-atlas/` (`FeeAtlasAPIView` / `core_v2` `FeeAtlas`) and Redis SEO aggregates (`seo_views.py`) are implemented alongside `/guides` ("Guides & Insights"), but onward discovery conversion tracking is unbuilt (`DOC-0043`). Founders must clarify whether Insights is a separate product or part of Core.
- **Institutional (`Campus` / `Acadamix`, `CONF-0008`, `CONF-0011`):** `/solutions` markets 9 ERP modules (`modulesData.js`), while backend implements only attendance/batches/CSV/demo-leads (`INT-EVD-0010`). Critically, **legacy `campus/views.py`** still uses `AnonRateThrottle` with zero authentication (`INT-EVD-0030`), whereas **V2 `core_v2/campus_access.py`** + `/api/campus/[...path]` enforce JWT + `CampusMembership` + SQL `FOR SHARE` (`INT-EVD-0031`, `INT-EVD-0032`). Zero B2B billing or subscription logic exists (`INT-EVD-0005`, `INT-EVD-0006`).

## 8. Infrastructure, Security, Maturity & Business Direction

- **Infrastructure (`INT-EVD-0026`, `INT-EVD-0035`):** Windows V2 pilot/rehearsal scripts (`v2_local.py`, `v2_pilot.py`, `v2_rehearsal_cms.py`, `pilot-server.mjs`) are verified on loopback only. Legacy `run website.bat` references a deleted root `pathup_backend/` path (`DOC-0047`). Production Ubuntu VPS/Nginx/systemd/Vercel/backup configurations are **absent** from the repo (`GAP-0003`).
- **Security (`INT-EVD-0029`, `INT-EVD-0033`, `INT-EVD-0036`):** Legacy `settings.py` still retains literal `SECRET_KEY` and DB password values, `CORS_ALLOW_ALL_ORIGINS = True`, and Sentry `send_default_pii = True`. V2 `settings_v2.py` enforces DPAPI env secrets and strict connection allowlists. DPDP Act 2023 / Rules 2025 compliance (especially under-18 parental consent) is unverified (`GAP-0014`).
- **Commercial & Company Baseline (`INT-EVD-0003`, `GAP-0001`–`GAP-0007`):** **Zero** active revenue, contracts, pricing tiers, traffic metrics, legal entity details, or financial records exist in the repository. All monetization paths in `DOC-0038` Sec 9 are exploratory hypotheses awaiting founder confirmation and Astra Phase A1–A6 validation.
