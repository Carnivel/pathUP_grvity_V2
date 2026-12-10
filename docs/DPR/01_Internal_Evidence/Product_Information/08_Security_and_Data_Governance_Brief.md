# 08 — Security and Data Governance Brief

## 1. Purpose and Scope
Summarizes observed security controls, unresolved legacy risks, V2 hardening, and data governance posture at a redacted control level.

## 2. Relevant Original Documents
- `docs/09_SECURITY_ARCHITECTURE.md` (`DOC-0046`, 2026-11-30, Restricted Reference)
- `docs/PATHUP_DATABASE_AUDIT.md` (`DOC-0063`, 2026-12-02)
- `backend_docs/.store/PATHUP_DATABASE_V2_PUBLICATION_SECURITY_REPORT.md` (`DOC-0026`, 2026-12-03)
- `backend_docs/.store/PATHUP_DATABASE_V2_SECURITY_HARDENING_REPORT.md` (`DOC-0027`, 2026-12-03)
- `backend_docs/.store/phase-3b/PATHUP_DATABASE_V2_PRIVATE_PILOT_READINESS_REPORT.md` (`DOC-0037`, 2026-12-04)

## 3. Documented Product Intent
Protect student PII (especially under-18 `campus` attendance records under India's DPDP Act 2023 / DPDP Rules 2025), enforce editorial separation of duties, isolate public reads from canonical/research writes, and eliminate hardcoded secrets.

## 4. Directly Observed Repository Evidence
- **Legacy V1 Profile (`settings.py`, `campus/views.py`):** Direct inspection confirms `settings.py` still contains hardcoded `SECRET_KEY` and DB password literals (`L32, L98`), `CORS_ALLOW_ALL_ORIGINS = True` (`L125`), and `send_default_pii=True` (`L261`). `campus/views.py` (`L68-205`) still relies solely on `AnonRateThrottle` without authentication or tenant checks.
- **CMS V2 Controls (`cms/`):** HS256 JWT in `HttpOnly` cookies via Next.js BFF (`studioServer.js`), CSRF double-submit, Redis+MySQL fail-closed session revocation (`cms/auth.py`), encrypted TOTP MFA (`cms/mfa.py`), 8-role RBAC (`cms/permissions.py`), regional state scoping (`cms/scoping.py`), `MultiFernet` webhook secret rotation, and `PinnedIPHTTPAdapter` SSRF protection (`cms/webhooks.py`).
- **Database V2 Controls (`settings_v2.py`, `core_v2/`):** Env-injected DPAPI secrets, schema/port/principal connection verification (`check_v2_connection`), 8 scoped `@localhost` MySQL principals, 8 checked views (`v3a_public_*`, `v3a_editor_*`, `v3a_reviewer_proposal`, `v2_research_cms_draft`), 5 triggers (`v3a_runtime_outbox`, attendance batch guards), and authenticated tenant-scoped `core_v2/campus_access.py`.
- **Working Tree Change:** `core_v2/proposal.py` (`L75-88`) adds `is_authorized_owner_direct_publisher` (opt-in via `PATHUP_V2_OWNER_DIRECT_PUBLISH_ENABLED`), used in `v2_rehearsal_cms.py`.

## 5. Existing Reported Test Evidence
- `DOC-0026`, `DOC-0027`, `DOC-0037` report cross-role SQL denial tests, trigger enforcement checks, cross-tenant Campus denials, and bridge-header rejection tests passing on disposable and serving V2 MySQL schemas.
- `DOC-0061` reports `cms.tests_phase5_m2` covering SSRF/IP-pinning and `MultiFernet` key rotation.

## 6. Existing Reported Deployment Evidence
8 scoped principals and guard objects installed on local serving `pathup_db_v2` (`DOC-0037`); legacy `pathup_db` and production VPS security posture remain unverified.

## 7. Applicable Environment
Dual posture: hardened local V2 private pilot vs unhardened legacy V1 `settings.py`/`campus/views.py`.

## 8. Contradictions and Superseded Descriptions
- `DOC-0046` (`2026-11-30`) predates CMS MFA/JWT/webhooks and V2 `campus_access.py`; however, legacy `settings.py` and `campus/views.py` risks remain present in the V1 code path.
- `owner_direct_publish` in the uncommitted tree weakens two-person separation if ever enabled outside local rehearsal.

## 9. Known Limitations
- Zero automated SAST/DAST/dependency vulnerability scanning (`pip-audit`, `npm audit`, `gitleaks`) in CI (`DOC-0046`).
- No DPDP Act consent/retention/erasure legal sign-off or under-18 Verifiable Parental Consent implementation exists.
- Legacy `settings.py` secret exposure needs rotation/remediation if any shared credentials were used in production.

## 10. Questions Requiring Astra or Founder Review
1. Were any credentials in `settings.py` ever used on a live server, and have they been rotated?
2. Is legacy `campus/views.py` exposed on any live deployment?
3. What DPDP Act 2023 / Rules 2025 compliance scope is required before onboarding students or institutional tenants?
