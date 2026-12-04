# PathUp Intelligence Handoff Contract

**3 December 2026 IST · Internal synthetic contract**

The handoff is a Python adapter used by explicitly authorized disposable V2 processes. A deployed endpoint, queue and producer configuration remain gated. It creates or returns a CMS **draft** and a receipt. An operator must separately submit, verify and publish through the existing CMS workflow.

## Signed request

| Input | Contract |
| --- | --- |
| Byte body | UTF-8 JSON object, 1 to 262,144 bytes. Duplicate members are rejected. Decimal values use exact strings. |
| Producer credentials | Server-supplied producer name, secret of at least 32 bytes, corresponding non-staff account and allowed Core target kinds. |
| Authentication | Lowercase HMAC-SHA-256 over the exact timestamp string, one newline, and the raw body. Timestamp must include its UTC offset and fall within five minutes of server time. |
| Candidate identity | `producer`, `candidate_id` and positive integer `candidate_revision`. The name, ID and `idempotency_key` accept 1 to 96 ASCII letters, digits, dots, underscores, hyphens or colons. |
| Proposal | `proposal.targets` contains up to 64 typed create or update targets with stable UUIDs, expected versions, normalized fields and claims. Research has no withdrawal, restoration or merge authority. |
| Provenance | `sources` lists every cited locator exactly once. An entry binds `locator_id`, `source_code`, `document_key`, `content_sha256`, `locator_key` and nullable `excerpt_digest` to pre-registered evidence. |
| Validation output | `validation` is an object limited to 16 KiB after canonical serialization. It contributes to the receipt digest. CMS independently evaluates every assertion. |

A staff account or an account with CMS groups is ineligible as a synthetic producer. Authenticated identical requests replay the receipt and original proposal ID. Reuse with different content returns `replay_conflict`. A lower revision received after a higher revision returns `stale_candidate_revision`. A producer lock timeout returns `producer_busy`. Other codes are `invalid_payload_size`, `authentication_failed`, `producer_forbidden`, `invalid_payload` and `draft_received`. Invalid requests do not create a canonical record or an approved proposal.

The server stores the normalized receipt digest and scope identifiers, avoids writing secrets, and checks evidence against registered metadata. MySQL enforces draft-only inserts through a checked view. The research role has no INSERT or UPDATE grant on the underlying CMS proposal table. A source URL, a confidence score and a producer validation result never substitute for independent verification. Raw evidence upload, artifact retention and remote acquisition are deferred to the separately approved Intelligence phase.

[Adapter and validation](../../Path_Up/pathup_backend/core_v2/handoff.py) · [Evidence checks](../../Path_Up/pathup_backend/core_v2/evidence.py)
