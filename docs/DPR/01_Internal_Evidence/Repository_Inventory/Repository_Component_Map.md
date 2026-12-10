# Repository Component Map

```text
c:\Users\anandhu\pathupu_test_antigravity (Parent Repo: feature/pathup-database-v2 @ e63ee60 + dirty)
├── next_frontend/                         # Next.js 16.1.6 App Router (Student Core + Studio + Acadamix + Pilot Gateway)
│   ├── pilot-server.mjs                   # Loopback private pilot gateway (127.0.0.1:3100 -> 18100)
│   └── src/
│       ├── proxy.js                       # Edge proxy: Studio noindex + /guides|/explore redirect/410 resolver
│       ├── app/
│       │   ├── colleges/, compare/, fee-atlas/, predictor/, courses/, exams/, careers/, tools/, guides/, explore/
│       │   ├── solutions/, campus/, admissions/, ambassador/, scholarships/, about/
│       │   ├── studio/                    # PathUp Studio UI (Editor V2 + uncommitted catalog-v2/ workbench)
│       │   └── api/                       # BFF routes (/api/studio/*, /api/campus/*, /api/cms/revalidate)
│       ├── data/                          # Static JS datasets (coursesData.js [78 IDs], careersData.js, examsData.js)
│       ├── lib/                           # api.js, cmsApi.js, courseApi.js, studioServer.js, studioApi.js, catalogMode.js
│       └── pathup_Acadamix/               # Institutional Acadamix brand/module config
│
├── Path_Up/ (Nested Repo: feature/pathup-database-v2 @ d7ea6e4 + dirty)
│   └── pathup_backend/                    # Django 6.0.2 + DRF 3.16.1 monolith
│       ├── pathup_backend/                # settings.py (legacy), settings_v2.py, pilot.py, urls.py, urls_v2.py, urls_phase3a.py
│       ├── colleges/                      # Core V1 catalog, Fee Atlas, Predictor, Search, SEO, Importers, CatalogApply
│       ├── cms/                           # Editorial CMS + Studio APIs (34 models, 8 migrations, MFA, Outbox, Webhooks)
│       ├── campus/                        # Legacy Campus attendance & demo leads
│       ├── core_v2/                       # Normalized DB V2 schema (7 migrations), Catalog API, Proposal/Pub, Handoff, Campus Access
│       └── v2_*.py                        # Isolated V2 lifecycle, pilot launcher, rehearsal CMS (:3200), SQL guard installers
│
├── docs/                                  # Docs v2.0 (01-13), CMS V2 Guide, DB V2 Design, DB Audit, 19 pointers, docs/DPR/
├── refference_docs/                       # Reference Docs v1.0 (01-14 + README)
├── backend_docs/.store/                   # DB V2 Phase 1-3B acceptance, parity, crosswalk, security, PUI contract
├── .pathup-v2-local/                      # Local V2 runtime logs, DPAPI vaults, Meilisearch binaries (Git-ignored)
└── Root scripts                           # run/stop/restart .bat (stale path), *-pathup-v2.ps1, enrich*.cjs
```
