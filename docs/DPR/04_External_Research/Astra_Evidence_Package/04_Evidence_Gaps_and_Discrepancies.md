# Critical Discrepancies & Evidence Gaps (`H2` Audit Summary)

Use `06_Evidence_Registers/External_Source_Discrepancy_Register.csv` (`11` items) and `H2_Acquisition_Gap_Register.csv` (`13` items) for full row IDs.

## High-Impact Discrepancies (`EXT-DISC-0001..0011`)

1. **AISHE Stock vs Flow (`EXT-DISC-0001`):** Table 6/43 UG figures (`34.58M` India; `2.10M` KA, `0.97M` KL, `2.75M` TN) are cumulative all-year **stock**, whereas Table 33 (`7.78M` India) is annual **out-turn**. First-year UG intake is omitted from public AISHE tables (`AISHE Metadata s.3.2`).
2. **AISHE Imputation vs Actual (`EXT-DISC-0002`):** Table 6/43/47 include statistical imputation for non-responding colleges; management split (Table 5), modes (6a-6d), and disciplines (Table 11/12) are actual-response only.
3. **University & College Universe Mismatches (`EXT-DISC-0003`, `0004`):** AISHE includes INIs (`KA 6, KL 6, TN 9`) inside registered universities whereas UGC 2026 API (`180` target-state universities) excludes INIs. College directories (`AISHE` vs `UGC 2f/12B` vs `DTE/DCE` vs `NIRF`) overlap non-trivially and cannot be added together.
4. **Admission Data Quirks (`EXT-DISC-0006`, `0007`, `0008`):** KEA June 2026 seat matrix PDF fails UTF-8 decoding (legacy Kannada font); KEA 2025 vacancy (`14,940` post-all-rounds) differs from 2026 R3 unallotted (`24,283` post-R3) in stage definition; TNEA 2026 R3 General Academic PDF swapped `BC/BCM` and `SC/SCA` column headers (corrected in `EXT-DAT-0009`).
5. **Competitor Traffic vs Pricing Signals (`EXT-DISC-0009`, `0010`, `0011`):** Shiksha suffered `-30%` organic visit compression in FY26 (`460M -> 322M`) from AI search summaries while expanding PBT (`+131M`). Private rivals publish un-audited KPIs and zero public B2B rate cards; NISM/MDI public EOI caps represent premier national buyers, not private regional colleges.

## Key P1 Information Gaps (`EXT-GAP-0001..0009`)

- **Student Sizing Gaps:** Absent standalone Class 12 & board pass-outs in UDISE+ (`EXT-GAP-0003`); absent centralized non-engineering UG counselling flows (`EXT-GAP-0005`).
- **Institutional Supply Gaps:** AICTE bulk dashboard unreachable (`EXT-GAP-0006`, TCP `10061` / HTTP `404`); Kerala unaided Arts/Science state portal list & Karnataka unaided Arts/Science list incomplete (`EXT-GAP-0007`).
- **Commercial Pricing Gaps:** No realized public award prices (`EXT-GAP-0009`) or private aggregator B2B rate cards (`EXT-GAP-0008`) obtained under public P1 acquisition.
