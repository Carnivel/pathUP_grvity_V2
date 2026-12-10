# 05 — PathUp CMS & Studio Brief

## 1. Purpose and Scope
Covers `Path_Up/pathup_backend/cms/` and `next_frontend/src/app/studio/`, including Article Editor V2, Studio RBAC/MFA, governed catalog operations, SEO management, and Phase 5 Integrations.

## 2. Relevant Original Documents
- `docs/PATHUP_CMS_V2_COMPLETE_GUIDE.md` (`DOC-0061`)
- `docs/13_ARTICLE_EDITOR_V2_ARCHITECTURE.md` (`DOC-0050`, 2026-12-01)
- `docs/05_PATHUP_CMS_ARCHITECTURE.md` (`DOC-0042`, v2.1, 2026-12-01)
- `backend_docs/.store/PATHUP_DATABASE_V2_CMS_INTEGRATION_REPORT.md` (`DOC-0007`, 2026-12-03)

## 3. Documented Product Intent
Provide an internal governed publishing workspace separating public student delivery from editorial/catalog mutations via immutable revisions, source citations (`ClaimEvidence` / `ProposalEvidence`), RBAC separation of duties, and transactional outbox convergence to Meilisearch, Next.js ISR, and webhooks.

## 4. Directly Observed Repository Evidence
- **Backend (`cms/`):** 34 models across migrations `0001`–`0008`; 8 canonical roles (`cms/permissions.py`); HS256 JWT + Redis/MySQL fail-closed `UserSessionRecord` (`cms/auth.py`); encrypted RFC 6238 TOTP MFA + 8 recovery codes (`cms/mfa.py`); regional state scoping (`cms/scoping.py`); 31 validated block types (`V1–V4`, `cms/blocks.py`); lease-bounded outbox (`cms/outbox.py`); `MultiFernet` + `PinnedIPHTTPAdapter` SSRF-safe webhooks (`cms/webhooks.py`).
- **Frontend (`studio/`):** BFF proxy (`studioServer.js`), Tiptap 3.35.1 Editor V2 (`ArticleEditorV2.jsx`), serialized autosave with `409 Conflict` resolution & 24h local recovery, SEO control center (`/studio/seo`), Integrations dashboard (`/studio/integrations`), and **uncommitted** `/studio/catalog-v2/` UI (`Workspace.jsx`, `GuidedForm.jsx`, `ProposalDetail.jsx`, `Sources.jsx`, `Records.jsx`, `Publication.jsx`).

## 5. Existing Reported Test Evidence
- P0 Editor V2 (`DOC-0050`): 24/24 Django `cms` tests, 19 Vitest tests, 3 Playwright E2E suites, 5k/10k word stress benchmarks (`80.14ms` / `97.4ms`).
- Phases 1–5 (`DOC-0061`): `cms.tests`, `tests_phase1..5_m2`, `tests_editor_v2`, `tests_editor_v2_p1`, Vitest (24 tests across 6 files), `revalidate-prod.mjs`.
- V2 Catalog Studio (`DOC-0032`): split-profile browser workflow passed proposal through compensating restoration; source-registration browser UI gaps were partially addressed in working tree (`catalog-v2/Sources.jsx`, `catalog-v2-rehearsal.spec.mjs`).

## 6. Existing Reported Deployment Evidence
- Local legacy `pathup_db` on Dec 2 (`DOC-0063`) held 8 articles (4 published, 4 draft), 9 revisions, 4 assets, 4 categories, and **0 rows** in `ClaimEvidence`, `DataProposal`, `CoreVersionSnapshot`, `DeliveryOutboxEvent`, and redirects.
- Local V2 private serving `pathup_db_v2` (`DOC-0037`) held 0 editorial articles; webhooks remain disabled in private pilot; isolated CMS rehearsal runs via `v2_rehearsal_cms.py` on `:3200`.

## 7. Applicable Environment
Runs in both Legacy V1 (`urls.py` + `/studio/colleges|courses`) and V2 Compatibility (`urls_phase3a.py` + `/studio/catalog-v2/`, returning HTTP `410` on legacy catalog Studio endpoints).

## 8. Contradictions and Superseded Descriptions
- `DOC-0038` Sec 11 and `DOC-0089` mark CMS `PROPOSED` (obsolete).
- `DOC-0042` (`05_PATHUP_CMS_ARCHITECTURE.md`) has severe intra-document contradictions: Sec 2/6/24 show Editor V2 `IMPLEMENTED`, while Sec 3.3/4/5.4/7/27 still mark roles/models/Wagtail-vs-Django as `PROPOSED`.

## 9. Known Limitations
- Legacy `pathup_db` had zero populated `ClaimEvidence` or `DataProposal` rows on Dec 2 (`DOC-0063`).
- In V2 serving, `pathup_curator` account is pending and independent reviewer/publisher users are unassigned (`DOC-0037`).
- P1 domain blocks/comments/snapshots in Editor V2 vs P0 are still evolving alongside uncommitted `catalog-v2/` UI.

## 10. Questions Requiring Astra or Founder Review
1. Is CMS Studio strictly internal operations tooling, or will any external partners/institutions ever receive Studio logins?
2. Which editorial articles (`8` in legacy DB vs `12` in static `guides.js`) are active/verified for launch?
