# A2 research validation

**READY WITH LIMITATIONS for founder review, 6 December 2026 IST.** The decision-grade outputs are annual board-event volumes, historical enrolment, a management-specific institutional frame and documented limits on commercial inference. A2 cannot support a revenue forecast or a commercial launch selection.

## Source and unit checks

| Check | Finding |
|---|---|
| AISHE publisher and vintage | DoHE lists the final 2022–23 and 2023–24 reports on 8 July 2026 and corresponding workbooks on 9 July. Later survey reference-date announcements do not supersede the final observations. National Table 6 stock trends checked in the 2021–22 and 2022–23 original workbooks as well as 2023–24. |
| Survey frames | 2023–24 Table 1(a) gives 48,246 registered colleges and 46,468 respondents. Table 5 management categories sum exactly to respondents nationally and in each state. Table 6 estimated stock includes imputation. Table 33 pass-outs are actual-response flows. First-year entrants unresolved. |
| UDISE+ | The existing-structure 2025–26 booklet, p85, Table 5.1, col 8 gives a combined XI–XII stock. Inspected original state and India rows. |
| Class XII | Independently acquired MoSPI's Women and Men in India 2025, which republishes DoSEL board returns for examination year 2024. Visual inspection of printed pp136–137 and 140 resolved a shifted web transcription. The TN examining-board row is 760,606 appeared and 719,196 passed. A later DGE table independently reports both. The national figures use the printed Total column. Sex subtotals do not always cross-foot to it; the publisher's total is retained. |
| Ownership | Table 1's broad private classification includes deemed government-aided entries. For the narrow candidate frame, state-private and privately deemed types are shown separately. Blank legal-type cells are not imputed. Standalones, programmes, directory subsets and campuses are not appended as extra buyers. |
| Coverage and validity | The historical institutional sample misses nonrespondents and later changes. UGC legal status, AICTE programme-level approval, active counselling participation and purchasing authority require entity matching. The H2 AICTE handbook is not a census of current approved seats. |
| Reproduction | Run [verify_a2.py](verify_a2.py) with Python, openpyxl and PyMuPDF. The script checks the AISHE ledger against original cells, evaluates component sums, reconciles all four CSV views and recounts ten TNEA PDFs. Manually inspect board totals on the cited pages. |
| Commercial validation | No approved commercial price, penetration, independent-buyer count, sales capacity or retention observation exists. Monetary outputs remain blank/unestimated. Twelve problem hypotheses record alternatives, counterevidence and evidence still needed. |

## Counselling extraction exceptions

H2's community subtotals could add correctly even when the parser missed entire branches. The A2 recount grouped numeric cells by their vertical position and aligned them to the seven printed community headings. Each of the ten PDFs yielded 3,468 complete branch rows. No candidate lists were processed.

| 2026 snapshot | H2 general academic | A2 general academic | H2 government-school pool | A2 government-school pool |
|---|---:|---:|---:|---:|
| Round 1 | 156,436 | 156,762 | 12,451 | 12,464 |
| Round 2 | 106,484 | 106,583 | 2,481 | 2,481 |
| Round 3 | 53,612 | 53,668 | 31 | 31 |
| SCA–SC conversion | 44,450 | 44,450 | 6 | 6 |
| Supplementary | 44,796 | 44,845 | 10 | 10 |

The preliminary coordinate check mistakenly included the words SCA and SC in the conversion-sheet title. Restricting header detection to the numeric table columns resolved the failure. The rise of 395 general-academic vacancies from conversion to supplementary is observable; the cause is unresolved. Do not derive confirmed admissions from these snapshots. The original H2 files remain available for comparison. Karnataka's printed 2026 R3 total was confirmed. KEAM's publicly available last-rank table is suitable for historical category comparisons, while reported exam headcounts without source-matched definitions were excluded from the sizing base.

## Outstanding acceptance limits

The original 2024 DoSEL report link returned HTTP 404. MoSPI's official republication supplied the comparable board rows. The 2025 Karnataka board release was inspected on a third-party mirror and carries lower confidence. Some web sources have an edition or cycle without an independently established exact publication day. Original board-host verification and common current-year coverage remain in F02. Source-level validation applies only to the named cells, pages and purposes. H2's reported 83 files, 15 datasets, six priority requests, four deferred requests, 11 discrepancies, 13 gaps and 2,299 briefing words remain historical acquisition claims.

All eleven H2 discrepancy rows have A2 dispositions. The discrepancy register also records new extraction, transcription and legal-type issues. Substantive gaps include independent purchasing entities, interstate flows, matched district coverage, unique all-UG admissions, actual distribution access, adoption and price. The [follow-up manifest](../03_Research_Methodology/A2_Hydrogen_Followup_Manifest.csv) assigns five targeted acquisition requests. A3 user and buyer research requires separate founder approval.

## Repository boundary

A2 writes were confined to docs/DPR. The parent and nested HEADs match the recorded baseline. Parent non-DPR status entries matched the initial listing and the nested working tree still showed 41 pre-existing entries. This is a path/status check, not a byte audit of unrelated dirty files. No application, database or deployment work was performed. Only the archived primary-source PDF was added; no final-format DPR was produced. Project controls identify the founder as the next decision-maker.

## Final checks

The final verification run reconciled 133 ledger rows and all ten TNEA totals. Separate checks passed for cited local links in the 17 requested report and calculation files, CSV field counts, claim and hypothesis source IDs, and the archived MoSPI SHA-256. The 12 hypothesis dispositions reconcile to 1 strongly supported, 4 partially supported, 6 plausible but unvalidated and 1 insufficient. Source records 0084 through 0092 document the additional A2 evidence.
