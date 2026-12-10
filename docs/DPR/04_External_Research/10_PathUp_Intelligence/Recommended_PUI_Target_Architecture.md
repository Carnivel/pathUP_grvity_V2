# One isolated research worker and a governed handoff
Start with a controlled file workspace, a source registry and a human-operated queue. A single separately permissioned worker can later run reusable adapters. Keep Core publication in its existing services. Add no event platform or autonomous agent fleet. The following design is proposed; references to Core describe reuse targets, not installed PUI integrations.

|Priority and module|Input → output and dependency|Reuse or implementation|Failure, security and cost driver|
|---|---|---|---|
|MVP source registry|Issuer + field authority + terms → approved acquisition profile|Reuse SourceRegistry rights/trust scope, retain versioned permission evidence|Hold unknown rights; restricted editor; researcher time|
|MVP acquisition|Reviewed source URL → dated original|Manual official download or authorized export|Block redirects outside approved scope, log failure and quota; researcher time|
|MVP original storage|Bytes + origin → private immutable object|File/object store separate from public assets; SourceDocument reference|Restrict read and retention, cap file size and isolate document decoding; storage/backup|
|MVP fingerprint|Original bytes → SHA-256, edition, retrieval timestamp|Digest once and reuse across field locators|Collision in source key with changed digest creates version; hashing/IO|
|MVP HTML/PDF adapter|Approved version → rows with source coordinates|Local standard parser for structured input, versioned PDF rules for repeated forms|Enforce bounded resources; quarantine layout mismatch; engineering per template|
|MVP validation|Typed values + scope → errors/accepted candidates|Schema, currency/period/category checks; align with core proposal validation|Hold missing qualifiers and impossible ranges; QA time|
|MVP normalization|Literal strings → canonical units plus original|Explicit year, currency, language and alias maps|Preserve dash/zero distinctions; bilingual exceptions cost review|
|MVP entity resolution|Issuer IDs and aliases → proposed campus/offer|Reuse Organization/Campus/Offering and identifier model|Human adjudicates collisions; no automatic fuzzy merge; reviewer minutes|
|MVP duplicates|Source hash + candidate identity/version → duplicate or new work|Reuse content references and ProposalReceipt on handoff|Conflict with same key held; avoids repeat processing|
|MVP field mapping|Value + table coordinates → assertion evidence edges|Reuse SourceLocator and AssertionEvidence|Reject unsupported field; record source scope; review key costs|
|MVP conflict queue|New/old evidence + periods → decision or hold|Use RecordVersion base comparison and separate contradiction notes|Freeze material claim on overlap; named adjudicator|
|MVP human workbench|Candidate, original, competing values → recorded review|Start with structured templates and existing Studio where applicable|Separate machine/human grants; no silent acceptance; labour dominates|
|MVP private staging|Reviewed batch → candidate revision|File-backed research queue until durable integration is justified|No service database credentials; log revision; secure storage|
|MVP handoff|Governed locators + approved candidate → draft/receipt|Initially human Studio entry; later integrate receive using an authenticated internal transport|Producer retry identical payload, stop on conflict, rotate keys; integration maintenance|
|MVP publication|Eligible human proposal → canonical commit → served release|Reuse proposal, publication, outbox, releases, SQL/search parity|Hold activation on delivery lag; rollback rehearsal and operator time|
|MVP metrics|Per-stage events → defect, time and backlog report|Start with OPM-01–11 and counts by field risk|Separate hands-on from waiting; restrict logs; sampling time|
|Later scheduler|Rights, cadence and update window → worklist|Single scheduled job or existing background worker after approval|Respect quotas, backoff and stop on denial; maintenance|
|Later change monitor|New digest and effective scope → changed rows|Start with hash then schema-aware diff; use official notices where available|Hash change may be cosmetic; exact same file may have expired; review time|
|Later OCR|Image page → words/coordinates + confidence flags|Local OCR on approved language packs, targeted crops and anchor validation|Keep source pixels; route missed headings to bilingual checker; CPU and labour|
|Optional language model|Redacted permitted extract → schema-constrained candidate|Sandbox input as untrusted evidence, no tools or publisher credentials|Reject unsupported spans, retain model/version and costs; A5 processor review|

The critical interface is the receipt for a constrained draft referencing previously registered locators. Signed transport does not itself create field authority, admit new sources or approve publication.
