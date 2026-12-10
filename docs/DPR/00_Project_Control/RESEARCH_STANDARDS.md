# PathUp DPR Programme — Research & Evidence Standards

1. **Evidence Traceability:** Every claim must cite a registered evidence source (`DOC-*`, `INT-EVD-*`, `CODE-*`, or future `EXT-EVD-*`) with exact repository-relative paths, sections, and line ranges where applicable.
2. **Source Authority:** Classify every source by authority, date, version, revision, and environment. Never treat pointer files (`docs/PATHUP_DATABASE_V2_*.md`) as primary evidence; always resolve to the final target report.
3. **Version & Revision Control:** Record parent (`c:\Users\anandhu\pathupu_test_antigravity`) and nested (`Path_Up/`) Git branches, commit SHAs, and uncommitted dirty working-tree context separately.
4. **Explicit Uncertainty:** Mark unverified claims, missing operational proofs, and ambiguous product boundaries as `Requires_Astra_Review`, `Requires_Founder_Confirmation`, or `Unknown`.
5. **Zero Fabricated Information:** Never invent dates, metrics, user counts, revenue, partnerships, or test results. If a creation date is not explicitly stated inside a file, record `Not explicitly stated` rather than guessing from filesystem timestamps.
6. **Environment-Specific Claims:** Strictly distinguish:
   - Legacy local DB (`127.0.0.1:3306`, `pathup_db`),
   - Disposable V2 test/rehearsal DBs (`127.0.0.1:13306`, `test_pathup_db_v2_*`, port `3200`),
   - Serving local V2 private pilot DB/gateway (`127.0.0.1:13306`, `pathup_db_v2`, port `3100`),
   - Public production (`https://pathup.in` — currently unverified from repository source).
7. **Facts vs. Plans vs. Assumptions:** Separate implemented code, executed test passes, approved design specs, proposed future capabilities, and commercial hypotheses.
8. **Legacy & Synthetic Data Guardrails:** Never represent legacy draft/completed counts (`838` colleges, `4` published, `85` courses, `411` offerings, `544` ratings > 5, `3` undated fee rows), static JS catalog items (`78` numeric course IDs), or disposable Phase 2B/3A synthetic benchmarks (`400` campuses, `5,000` offerings, `~160k` field assertions) as verified production coverage or commercial traction.
9. **Reproducible Calculations:** All summary counts in handovers, QA reports, and future financial models must be computed directly from the underlying datasets/files.
10. **Confidentiality & Exclusion Compliance:** Exclude credentials, secrets, PII, rejected Gemini DPR material, and restricted personal-use roadmap contents (`12_DEVELOPMENT_ROADMAP.md`).
11. **Human Approval Gates:** Critical commercial scope, legal, financial, and release decisions require explicit founder sign-off.
