# 09 — Business and Strategy Brief

## 1. Purpose and Scope
Summarizes all internal business, monetization, market, and geographic positioning statements in the repository, strictly separating documented hypotheses from verified commercial facts.

## 2. Relevant Original Documents
- `docs/01_PRODUCT_OVERVIEW.md` (`DOC-0038`, Sec 4, 5, 9, 10, 2026-11-30)
- `refference_docs/01_PRODUCT_OVERVIEW.md` (`DOC-0085`, 2026-11-30)
- `PathUP_Website_Evaluation.txt` (`DOC-0002`, Undated)
- `next_frontend/src/pathup_Acadamix/data/acadamixConfig.js` (`CODE-0017`)
- `next_frontend/src/app/ambassador/page.jsx` (`CODE-0008`)

## 3. Documented Product Intent
- **Target Users:** Higher-secondary students (Class 11–12), UG applicants, and parents (`DOC-0038`).
- **Proposed Monetization (`DOC-0038` Sec 9):** Institutional B2B SaaS (`Acadamix`/`Campus`) + ERP add-ons, college admission referral commissions, labelled institutional promotions, student ambassador referrals (`/ambassador`), and exploratory third-party referrals (banking/loans, hostels, study-abroad/IELTS/visa).
- **Geography:** Kerala roots (Kochi, Alappuzha, Trivandrum in `acadamixConfig.js`; `"Based In: Kerala, India"` in `about/page.jsx`; KEAM), South India expansion hypotheses (Karnataka/Bengaluru, Tamil Nadu), and pan-India UI framing.

## 4. Directly Observed Repository Evidence
- **Zero commercial/revenue code:** No payment gateway, subscription billing, pricing tiers, ad-serving, or referral attribution backend exists.
- `/ambassador` form logs only to `console.log`; `/admissions` is a 15-line stub; `solutions/page.jsx` submits institutional demo leads (`InstitutionDemoLeadAPIView`).
- **Data reality vs marketing copy:** `DOC-0002` notes `"10,00+ Colleges"` typo on hero UI, while `DOC-0063` measured `4` published legacy colleges (`838` total, all tagged Karnataka Private) and `DOC-0037` holds `0` real facts in `pathup_db_v2` with a 10-campus Karnataka pilot plan (`DOC-0036`).

## 5. Existing Reported Test Evidence
Not applicable (no commercial/billing workflows exist to test).

## 6. Existing Reported Deployment Evidence
Zero verified commercial deployments, paying tenants, or active contracts in repo (`DOC-0038` Sec 9 explicitly states: *"zero active revenue, zero signed institutional or service-provider contracts, zero pricing tiers, and zero payment-processing integrations"*).

## 7. Applicable Environment
Documentation & UI copy only.

## 8. Contradictions and Superseded Descriptions
- Kerala-first (`DOC-0002`, `acadamixConfig.js`) vs Karnataka 10-campus DB V2 pilot (`DOC-0036`) vs Pan-India UI framing (`Home.jsx`) vs International study-abroad mentions (`DOC-0085`).
- Excluded restricted roadmaps (`DOC-0049`, `DOC-0096`) and rejected Gemini DPR projections are strictly excluded.

## 9. Known Limitations
- **Total absence of founder financial/company facts** in the repository: legal entity status, incorporation, founder/team structure, historical spend, cash runway, traffic, active users, pricing, and partnerships are all missing.

## 10. Questions Requiring Astra or Founder Review
1. Legal entity, founder equity/roles, capital invested, burn rate, and funding goal (Founder).
2. Immediate commercial focus: B2C discovery/lead-gen vs B2B Acadamix SaaS vs dual-engine (Founder + Astra).
3. Confirmed Year-1 launch geography (Kerala, Karnataka, Tamil Nadu, or pan-India) and primary validation evidence.
