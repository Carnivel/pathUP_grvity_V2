# H2-04 Evidence Packet: Recognized Institution Universe Across Target States (`2025-2026`)

**Manifest Request:** `H2-04` (Supports `A2 / Q-A2-02`) | **Priority:** `P1` | **Status:** `Acquired - verified` (`2026-12-05`)
**Primary Sources (`17` files):** `UGC_Universities_All_API.json`, `UGC_Colleges_2f_12B_Directory.html`, `UGC_Autonomous_Colleges_List.pdf`, `MoE_Institutions_of_National_Importance.pdf`, `AICTE_Approval_Process_Handbook.pdf`, `AICTE_Public_Notice_EdTech_2026_10_23.pdf`, `DCE_KA_*` (`2`), `DTE_TN_*` (`5`), `NIRF_2025_*` (`4`) (`EXT-SRC-0049..EXT-SRC-0065 (17 files)`).
**Extracted Datasets:** `EXT-DAT-0010` (`180` rows), `EXT-DAT-0011` (`2,594` rows), `EXT-DAT-0012` (`1,352` rows), `EXT-DAT-0013` (`7` rows).

## 1. Recognized Universities (`UGC Live 2026`, `1,307` India Total -> `180` Target States)

| State | Central | State | Private | Deemed to be Univ | UGC Total (Excl INIs) | MoE INIs (AISHE 23-24 T1) | Combined (UGC + INI Ref) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Karnataka | 1 | 43 | 30 | 18 | **92** | 6 | 98 |
| Kerala | 1 | 15 | 0 | 3 | **19** | 6 | 25 |
| Tamil Nadu | 2 | 22 | 9 | 36 | **69** | 9 | 78 |

## 2. Colleges, Autonomous Institutions, State Directories & NIRF 2025 Footprint

| Regulatory / State Registry | Karnataka | Kerala | Tamil Nadu | India / Notes |
|---|---:|---:|---:|---|
| UGC Section `2(f)` & `12(B)` Colleges (`EXT-DAT-0011`) | **1,257** | **407** | **930** | Target 3 States = **2,594** of `14,996` India |
| UGC Autonomous Colleges (as on `30.06.2026`, `EXT-DAT-0013`) | **139** | **77** | **435** | Target 3 States = **651** of `1,877` India (`34.7%`) |
| DTE Tamil Nadu Engg Lists (`5` categories, `EXT-DAT-0012`) | N/A | N/A | **425** | 3 Aided, 4 AU Dept, 16 AU Const, 200 SF, 202 Non-SF (vs 417 in TNEA 2026) |
| DCE Karnataka Govt & Private Aided Lists (`EXT-DAT-0012`) | **789** | N/A | N/A | 444 Govt First Grade + 345 Private Aided (excludes Pvt Unaided) |
| NIRF 2025 Top-Ranked Entries (`Overall/Uni/Engg/College`) | **26** | **28** | **84** | Total target-state ranking appearances = **138** |

## 3. Overlap Warnings & Access Blockers

- **Do Not Sum Across Lists (`EXT-DISC-0004`):** UGC `2(f)/12(B)`, UGC Autonomous, DTE/DCE, and NIRF overlap heavily with one another and with AISHE totals (`KA 4,529`, `KL 1,564`, `TN 2,983`). Entity deduplication is required before computing distinct institutional TAM.
- **AICTE Bulk Portal Outage (`EXT-GAP-0006`):** `www.aicte-india.org` refused TCP connections (`WinError 10061`) and `facilities.aicte-india.org/dashboard/pages/angulardashboard.php` returned HTTP `404` during acquisition. Official `AICTE_Approval_Process_Handbook.pdf` and Oct 2026 EdTech Public Notice were captured from `aicte.gov.in` instead.
- **State Coverage Asymmetry (`EXT-GAP-0007`):** DCE Karnataka excludes private unaided degree colleges; Kerala lacks a consolidated public unaided Arts/Science list equivalent to DTE TN.
