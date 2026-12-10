# H2-03 Evidence Packet: Regional Admission Flows (`KEAM`, `KEA UGCET`, `TNEA` `2025` & `2026`)

**Manifest Request:** `H2-03` (Supports `A2 / Q-A2-01 & Q-A2-02`) | **Priority:** `P1` | **Status:** `Acquired - verified` (`2026-12-05`)
**Primary Sources (`33` files):** `Kerala_KEAM/` (`8`), `Karnataka_KEA/` (`10`), `Tamil_Nadu_TNEA/` (`15`) (`EXT-SRC-0016..EXT-SRC-0048 (33 files)`).
**Extracted Datasets:** `EXT-DAT-0006` (`6` rows), `EXT-DAT-0007` (`452` rows), `EXT-DAT-0008` (`392` rows), `EXT-DAT-0009` (`10` rows). Zero personal candidate PII stored.

## 1. Cross-State Cycle Comparison (`EXT-DAT-0006`)

| State / Portal | Cycle | Scope | Registered / Appeared / Eligible | Participating Colleges | Seat Matrix / Vacancy Evidence (Direct Primary Parse) |
|---|---|---|---|---|---|
| Kerala (CEE Kerala (KEAM)) | 2025 | Engineering / Architecture / B.Pharm | Reg: Not separately published in KEAM Prospectus/LastRank PDFs / App: 86549 (Engg, Kerala PRD press release cited) / RankList: 67505 (Engg final rank list, PRD cited) | 138 (Engg: 18 G, 25 N, 95 S); 56 (B.Pharm); 27 (Arch) | Pool: Unit-level seat matrix only in CAP portal; not aggregated in Prospectus | Vacant: Not aggregated in public PDF |
| Kerala (CEE Kerala (KEAM)) | 2026 | Engineering / Architecture / B.Pharm | Reg: ~148146 total KEAM / 108409 Engg (secondary press cited) / App: 96747 (Engg, Kerala govt press release cited) / RankList: 65438 (Engg final rank list, Kerala govt press release cited) | 139 (Engg: 18 G, 25 N, 96 S); 66 (B.Pharm); 26 (Arch) | Pool: Unit-level seat matrix only in CAP portal; not aggregated in Prospectus | Vacant: Not aggregated in public PDF |
| Karnataka (KEA (UGCET / KCET)) | 2025-26 | Engineering (UGCET Govt Quota) | Reg: 330787 (secondary press cited) / App: 311996 (secondary press cited) / RankList: 275677 | 192 colleges with post-allotment vacancies parsed | Pool: 77068 Round-1 Engineering seats (63824 General + 8912 HK + 4332 Special Category parsed directly from KEA PDFs) | Vacant: 14940 unallotted/vacant after all rounds (parsed from KEA PDF) |
| Karnataka (KEA (UGCET / KCET)) | 2026-27 | Engineering (UGCET Govt Quota) | Reg: Not in primary KEA bulletin / App: Not in primary KEA bulletin / RankList: Not in primary KEA bulletin | 200 colleges with unallotted seats after Round 3 | Pool: Published June 2026 Seat Matrix PDF uses legacy non-Unicode Kannada font encoding (unreadable); flagged in Gap Register | Vacant: 24283 unallotted engineering seats after Round 3 (verified against printed Prof Code Total 24283) |
| Tamil Nadu (DOTE Tamil Nadu (TNEA)) | 2025 | B.E. / B.Tech Single Window Counselling | Reg: >302000 (secondary press cited) / App: Not exam-based (Class 12 PCM marks merit) / RankList: Historic 2025 vacancy/rank PDFs return 403 on static CDN | 425 DTE TN listed engineering colleges across 5 categories | Pool: >202000 (secondary press cited) | Vacant: ~42512-45000 before supplementary (secondary press cited) |
| Tamil Nadu (DOTE Tamil Nadu (TNEA)) | 2026 | B.E. / B.Tech Single Window Counselling (Gen + 7.5% Govt School) | Reg: Not published in static PDFs / App: Not exam-based (Class 12 marks merit) / RankList: Candidate rank/allotment PDFs excluded per PII rule | 417 participating engineering colleges parsed (~3462 college-branch rows) | Pool: Initial seat matrix not separately published; post-R1 vacant = 156436 (Gen Acad) + 12451 (7.5% Govt) = 168887 seats still open | Vacant: Gen Acad: R1=156436, R2=106484, R3=53612, SCA-SC=44450, Supp=44796; 7.5% Govt: R1=12451, R2=2481, R3=31, SCA-SC=6, Supp=10 |

## 2. Kerala (`KEAM 2025 & 2026`) Participating Institutions by Management Code (`EXT-DAT-0007`)

| Cycle | Stream & Phase | Govt (`G`) | Govt-Controlled SF (`N`) | Private SF (`S`) | Total Colleges |
|---|---|---:|---:|---:|---:|
| 2025 | Architecture (Phase 1 Final) | 4 | 0 | 23 | 27 |
| 2025 | B.Pharm (Phase 2 Final) | 4 | 0 | 52 | 56 |
| 2025 | Engineering (Phase 2 Final) | 18 | 25 | 95 | 138 |
| 2026 | Architecture (Phase 2) | 4 | 0 | 22 | 26 |
| 2026 | B.Pharm (Phase 2) | 5 | 0 | 61 | 66 |
| 2026 | Engineering (Phase 2) | 18 | 25 | 96 | 139 |

## 3. Karnataka (`KEA UGCET`) Engineering Seat Matrix & Vacancy Summary (`EXT-DAT-0008`)

| Dataset / Stage | Colleges Count | Total Seats / Vacant Seats | Primary Source & Verification Notes |
|---|---:|---:|---|
| `2025` Round-1 Seat Matrix (`Gen + HK + SPL`) | All UGCET Engg | **77,068** (`63,824 Gen + 8,912 HK + 4,332 SPL`) | Direct parse of `KEA_UGCET_2025_Engg_Fee_Matrix_English.pdf`, `_HK_`, `_SPL_` |
| `2025` Unallotted After All Rounds | 192 | **14,940** | Parsed `KEA_UGCET_2025_Engg_Vacancy_After_All_Rounds.pdf` |
| `2026` Unallotted After Round 3 | 200 | **24,283** | Verified against printed `Prof Code Total 24283` in `KEA_UGCET_2026_Engg_Unallotted_Round3.pdf` |
| `2026` June Final Seat Matrix PDF | Unavailable | Legacy Font Blocker | Published June 2026 matrix uses non-Unicode Kannada glyph encoding (`EXT-GAP-0004` / `EXT-DISC-0006`) |

## 4. Tamil Nadu (`TNEA 2026`) Vacancy Progression by Counselling Stage (`EXT-DAT-0009`, `417` colleges)

| Pool | Stage | OC | BC | BCM | MBC | SC | SCA | ST | Total Vacant | Source File |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| General Academic | After Round 1 | 43,302 | 42,119 | 5,665 | 32,422 | 25,824 | 5,331 | 1,773 | **156,436** | `TNEA_2026_Gen_Acad_Vacancy_After_R1.pdf` |
| General Academic | After Round 2 | 20,974 | 30,428 | 4,187 | 23,434 | 21,091 | 4,772 | 1,598 | **106,484** | `TNEA_2026_Gen_Acad_Vacancy_After_R2.pdf` |
| General Academic | After Round 3 | 5,172 | 16,906 | 2,531 | 12,258 | 12,105 | 3,345 | 1,295 | **53,612** | `TNEA_2026_Gen_Acad_Vacancy_After_R3.pdf` |
| General Academic | After SCA-to-SC Conversion | 3,869 | 14,548 | 2,262 | 9,886 | 10,011 | 2,679 | 1,195 | **44,450** | `TNEA_2026_Gen_Acad_Vacancy_After_SCA_SC.pdf` |
| General Academic | After Supplementary | 3,867 | 14,535 | 2,258 | 9,876 | 9,997 | 3,069 | 1,194 | **44,796** | `TNEA_2026_Gen_Acad_Vacancy_After_Supp.pdf` |
| Govt 7.5% School Academic | After Round 1 | 3,493 | 3,361 | 476 | 2,515 | 2,038 | 428 | 140 | **12,451** | `TNEA_2026_Govt_Acad_Vacancy_After_R1.pdf` |
| Govt 7.5% School Academic | After Round 2 | 222 | 571 | 204 | 342 | 803 | 258 | 81 | **2,481** | `TNEA_2026_Govt_Acad_Vacancy_After_R2.pdf` |
| Govt 7.5% School Academic | After Round 3 | 0 | 0 | 0 | 0 | 0 | 20 | 11 | **31** | `TNEA_2026_Govt_Acad_Vacancy_After_R3.pdf` |
| Govt 7.5% School Academic | After SCA-to-SC Conversion | 0 | 0 | 0 | 0 | 0 | 0 | 6 | **6** | `TNEA_2026_Govt_Acad_Vacancy_After_SCA_SC.pdf` |
| Govt 7.5% School Academic | After Supplementary | 0 | 0 | 0 | 0 | 0 | 4 | 6 | **10** | `TNEA_2026_Govt_Acad_Vacancy_After_Supp.pdf` |

## 5. Verification, Exclusion & Gap Notes

- **Zero Candidate PII:** Personal allotment/rank lists were intentionally excluded per H2 security constraints.
- **TNEA 2026 R3 PDF Header Swap Corrected (`EXT-DISC-0007`):** `TNEA_2026_Gen_Acad_Vacancy_After_R3.pdf` printed headers `OC BCM BC MBC SCA SC ST` instead of `OC BC BCM MBC SC SCA ST`. Community totals in `EXT-DAT-0009` are corrected and match PDF page sums (`53,612`).
- **Non-Engineering UG Gaps (`EXT-GAP-0005`):** Centralized public multi-round vacancy PDFs exist only for statutory engineering/professional streams; general Arts/Science/Commerce flows are fragmented across state/university portals.
