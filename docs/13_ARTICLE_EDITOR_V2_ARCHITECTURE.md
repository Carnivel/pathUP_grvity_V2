# 13 — PathUp CMS: Article Editor V2 (`P0`) Technical Specification & Runbook

| Attribute | Value |
|---|---|
| **Document ID** | `PATHUP-DOC-13` |
| **Version** | `1.0 (P0 Release)` |
| **Date** | `2026-12-01` |
| **Branch** | `feat/article-editor-v2` |
| **Parent Architecture** | [05_PATHUP_CMS_ARCHITECTURE.md](file:///c:/Users/anandhu/pathupu_test_antigravity/docs/05_PATHUP_CMS_ARCHITECTURE.md) |
| **Status** | Implemented (`P0`), Verified (`Django`, `Vitest`, `Playwright E2E`, `ESLint`, `Next Build`) |

---

## 1. Architecture Overview

Article Editor V2 replaces the previous form-heavy studio composer with a calm, distraction-free, document-first workspace built inside PathUp Studio while preserving 100% of existing Django CMS models, authentication, RBAC separation of duties, optimistic concurrency, regional scoping, and public `/guides/[slug]` SSR rendering.

### Four-Zone Workspace (`ArticleEditorV2.jsx`)
1. **Collapsible Studio Left Rail**: Managed cleanly via [StudioWorkspaceContext.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/StudioWorkspaceContext.jsx) and [StudioShell.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/StudioShell.jsx) with icon-rail mode and full Focus Mode (`Ctrl/Cmd+Shift+F`) hiding chrome cleanly.
2. **Sticky Editorial Header**: [StickyEditorialHeader.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/StickyEditorialHeader.jsx) renders explicit save states (`New draft`, `Unsaved changes`, `Saving...`, `Saved at ...`, `Offline · Saved locally`, `Save failed`, `Conflict detected`), Undo/Redo triggers, Responsive Preview toggle, Focus Mode, Inspector toggle, and strict role-filtered workflow transitions (`Save Draft`, `Submit`, `New Working Draft`, `Changes`/`Approve`, `Schedule`/`Publish`).
3. **Document-First Canvas**: [ArticleCanvas.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/ArticleCanvas.jsx) renders inline Cover Image upload/picker, auto-resizing H1 Headline, inline `/guides/<slug>` editor, subtitle introduction, automatic reading-time & word-count strip, Document Outline navigator, Tiptap (`@tiptap/react` 3.35.1 MIT) rich canvas, [FloatingFormatToolbar.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/FloatingFormatToolbar.jsx), [SlashCommandMenu.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/SlashCommandMenu.jsx), and [BlockGutterControls.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/BlockGutterControls.jsx) (`+` inserter, drag reorder, move up/down, duplicate, delete).
4. **Collapsible 6-Tab Inspector**: [InspectorSidebar.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/InspectorSidebar.jsx) houses `Details`, `SEO`, `Sources`, `Checklist`, `History`, and `Publish`.

---

## 2. Formal Content Schema (`block_schema_version = 3`)

Authoritative validation lives in [blocks.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/blocks.py) (`ALLOWED_BLOCK_TYPES`, `validate_and_normalize_blocks`) and mirrors cleanly in [pathupBlockAdapter.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/pathupBlockAdapter.js).

### 2.1 Complete Formal Block Inventory (22 Types)
- **Schema v1 (`V1_BLOCK_TYPES`, 7 keys)**: `section_heading`, `paragraph`, `list`, `table`, `callout`, `image`, `college_embed`.
- **Schema v2 (`V2_BLOCK_TYPES`, 14 keys)**: `heading`, `bullet_list`, `ordered_list`, `image_gallery`, `video_embed`, `comparison_table`, `quotation`, `faq`, `college_card`, `course_card`, `data_chart`, `related_articles`, `cta`, `table_of_contents`.
- **Schema v3 (`V3_BLOCK_TYPES`, 1 key + run/alignment/nesting extensions)**: `divider`.

### 2.2 Inline Formatting Marks (`ALLOWED_MARK_TYPES`, 9 Marks)
Validated inside canonical `runs` arrays (`item_runs`, `header_runs`, `row_runs`, `answer_runs`):
- `bold`, `italic`, `underline`, `strike`, `code`, `superscript`, `subscript`, `link` (`href`, `target` in `{'_blank', '_self'}`), `cite` (`claim_id` integer validated against `ClaimEvidence` IDs on the revision).

### 2.3 Validation Bounds & Security Limits
- `MAX_BLOCKS_PER_ARTICLE = 400`
- `MAX_BODY_BLOCKS_BYTES = 2 * 1024 * 1024` (2 MB)
- `MAX_LIST_DEPTH = 4` (enforced both on backend validation and live ProseMirror `filterTransaction` guard in [EditorTiptapExtensions.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/EditorTiptapExtensions.jsx))
- `MAX_TEXT_LENGTH = 20000`, `MAX_RUNS_PER_FIELD = 500`
- **Authoritative Plain-Text Mirror**: Backend `_normalize_rich_or_plain_text()` regenerates `text` from validated `runs`; tampered client plain-text mirrors never override canonical runs.
- **Allowed Video Embed Hosts**: `youtube.com`, `www.youtube.com`, `m.youtube.com`, `youtu.be`, `youtube-nocookie.com`, `www.youtube-nocookie.com`, `vimeo.com`, `player.vimeo.com`.
- **Two-Stage Validation (`strict=False` vs `strict=True`)**: Draft saves allow unfinished blocks (`strict=False`) while still enforcing payload size caps, safe URL schemes (`http:`, `https:`, `/`), disallowed marks, list depth `<= 4`, and valid claim IDs. Submitting for review / approving / publishing executes `strict=True`, requiring non-empty alt text, cleared asset rights, complete table/list fields, verified `ClaimEvidence`, and available slugs.
- **Unknown Block Preservation**: Non-core / unrecognized block objects in `existing_blocks` are preserved read-only (`PathUpUnsupportedView.jsx`) verbatim on round-trip rather than dropped silently; raw tampering on draft submission without matching existing block identity is rejected.
- **No P0 Database Migration Required**: Existing `ArticleRevision.block_schema_version` (`0004`) supports `3` cleanly. Zero unused P1 models were added in P0.

---

## 3. Autosave, Concurrency & Recovery Architecture

Implemented across [useSerializedAutosave.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/useSerializedAutosave.js) (`SerializedSaveController`) and [draftRecoveryStorage.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/draftRecoveryStorage.js):

1. **Deferred `/studio/articles/new` Creation**: Opening `/studio/articles/new` creates zero database rows while blank. Once meaningful content is entered and saved/autosaved, `POST /api/studio/proxy/articles/` executes once (locked via `createPromiseRef`), swaps local recovery keys cleanly to the server revision ID, and transitions the browser URL cleanly via `window.history.replaceState` without interrupting cursor focus.
2. **Single-Flight Serialized Queue (Zero Request Cancellation)**: At most one active `PATCH` runs at a time. Subsequent edits while in-flight coalesce cleanly in `queuedSnapshot` and flush immediately upon server ACK, advancing `confirmedDraftVersion` strictly from server responses.
3. **Optimistic Concurrency (`409 Conflict`)**: Server mismatches on `expected_draft_version` halt autosave cleanly, preserve the unsynced snapshot locally, and open [ConflictResolutionModal.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/ConflictResolutionModal.jsx) with side-by-side headline/slug/block inspection (`Load Latest Server Revision` — intentionally **no force-merge**).
4. **Workflow Flush Barrier**: `runProtectedTransition()` awaits `autosave.flushBeforeTransition()` so Submit / Approve / Publish / Link Scan never operate against an un-saved draft.
5. **Scoped Local Recovery**: Stored under `pathup_editor_recovery:v1:<userId>:<articleId>:<revisionId>` with 24h TTL (`DEFAULT_RECOVERY_TTL_MS`), strict non-secret field allowlisting (zero auth tokens or passwords), automatic delete on server ACK, and full sweep on logout (`StudioShell.jsx`).

---

## 4. API & Core Integration Highlights

- [views_phase3.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/views_phase3.py) (`StudioLinkSuggestionsView` & `studioApi.getLinkSuggestions(q, kind)`): Supports `?kind=guide|college|course` filtering for inline link autocomplete and card insertion.
- [core_adapter.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/core_adapter.py): Resolves `College` (`logo`, `snapshot_meta`) and `Course` (`CoursePublicMapping` `public_course_id`, `public_url`, `slug`, `snapshot_meta`) cleanly without N+1 queries.
- [services.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/services.py): Remaps `[cite]` `claim_id` attributes cleanly via `_remap_cite_claim_ids()` whenever an immutable revision is cloned (`create_working_revision`).
- [serializers.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/serializers.py): Exposes `word_count`, `checklist`, `schema_capabilities` (`requires_v2_editor`, `legacy_editable`), and per-user `editor_v2` rollout flags.
- [views.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/views.py): `StudioRevisionDiffView` diffs across all 22 block types.

---

## 5. Feature Flags, Safe Rollback & Recovery Runbook

### Configuration Controls
- `PATHUP_ARTICLE_EDITOR_V2_ENABLED` (`settings.py`, env default `'True'`)
- `PATHUP_ARTICLE_EDITOR_V2_ROLES` / `PATHUP_ARTICLE_EDITOR_V2_USERNAMES` (`settings.py` allowlists)
- `CMSSetting` key `'article_editor_v2_enabled'` (`services.get_editor_v2_policy_for_user`)
- Frontend override: `NEXT_PUBLIC_PATHUP_EDITOR_V2=false` or per-request URL override `?editor=legacy`

### Standard Non-Destructive Rollback Procedure
1. Toggle `PATHUP_ARTICLE_EDITOR_V2_ENABLED=False` (or `CMSSetting` override) without reversing database migrations (`0001`–`0004` stay untouched so zero revision data is lost).
2. Staff are cleanly routed back to [LegacyArticleEditor.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/LegacyArticleEditor.jsx) and `/studio/articles?new=1`.
3. **Read-Only Compatibility Guard (`canEditInLegacyEditor`)**: If a revision uses `block_schema_version >= 3` or `hasSchemaV3Features(body_blocks)`, `LegacyArticleEditor` locks editing and saving cleanly while displaying an explicit fallback warning and option to reopen in V2 when permitted — guaranteeing zero silent loss of inline marks, dividers, or nested lists.
4. **Public SSR Continuity**: [GuideBlockRenderer.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/components/guides/GuideBlockRenderer.jsx) and [RichTextRenderer.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/components/guides/RichTextRenderer.jsx) always render Schema v1, v2, and v3 blocks independently of the editor feature flag.

---

## 6. Verification & Measured Performance Results

| Verification Check | Scope & Outcome |
|---|---|
| `python manage.py check` | Passed (`0` issues identified) |
| `python manage.py test cms --noinput --verbosity=2` | **24 / 24 tests passed** (`157.809s`, `OK`) including 4 suites in [tests_editor_v2.py](file:///c:/Users/anandhu/pathupu_test_antigravity/Path_Up/pathup_backend/cms/tests_editor_v2.py) |
| `npx vitest run` (`next_frontend`) | **4 files / 19 tests passed** (`5.14s`, `0` failed): adapter roundtrip (22 blocks, v1/v2/v3, XSS safety), Tiptap headless operations & nesting guard, serialized autosave queue + 409/offline recovery, Header/Conflict/Slash/Legacy guard UI |
| `npx eslint` (scoped to all modified & created files + `e2e/*.js`) | **0 errors, 0 warnings**; full repo `npm run lint` unchanged from pre-existing baseline (`36` issues: 14 errors, 22 warnings in untouched routes) |
| `npm run build` (`next_frontend`) | Exited `0`; compiled & generated `218 / 218` routes (`/studio/articles/new`, `/studio/articles/[id]/edit`, `/guides/[slug]`, `/guides/preview/[token]`) |
| `npx playwright test` ([article-editor-v2.spec.js](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/e2e/article-editor-v2.spec.js)) | **3 / 3 E2E suites passed** (`33.8s`) against isolated live Django + Next.js production servers using real Chrome, TOTP MFA Reviewer/Publisher logins, offline recovery, `409 Conflict`, Legacy fallback, and public SSR rendering |

### Measured 5,000 & 10,000 Word Stress Benchmarks ([tiptapIntegration.test.jsx](file:///c:/Users/anandhu/pathupu_test_antigravity/next_frontend/src/app/studio/components/editor/__tests__/tiptapIntegration.test.jsx))
Measured in headless Vitest (`jsdom` + full `Editor` instance mount + round-trip serialization):
- **5,000+ word document (`187` blocks)**: `80.14ms` (final pass; observed range `36.4ms` – `80.8ms`)
- **10,000+ word document (`374` blocks)**: `97.4ms` (final pass; observed range `55.49ms` – `180.52ms`)

---

## 7. Modified & Created File Inventory

### Backend (`Path_Up/pathup_backend/`)
- `pathup_backend/settings.py` (V2 feature flag & role/user settings)
- `cms/blocks.py` (Formal Schema v1/v2/v3 validator, 22 blocks, 9 marks, plain-text mirror regeneration, draft vs strict boundary)
- `cms/core_adapter.py` (Single-query Course mapping & snapshot metadata enrichment)
- `cms/services.py` (Policy resolver, word count & reading time, checklist evaluation, draft/strict transitions, `_remap_cite_claim_ids`)
- `cms/serializers.py` (SEO scoring across rich runs, `word_count`, `checklist`, `schema_capabilities`, `editor_v2`)
- `cms/views.py`, `cms/views_phase1.py`, `cms/views_phase3.py` (22-block revision diff, `Phase1StudioThrottle`, typed `?kind=` link suggestions)
- `cms/tests_editor_v2.py` (Schema v3 security, RBAC/concurrency, Core adapter, and rollback flag test suites)

### Frontend (`next_frontend/`)
- `package.json`, `package-lock.json`, `vitest.config.mjs`, `playwright.config.mjs`, `.gitignore`
- `src/lib/studioApi.js`
- `src/app/components/guides/{RichTextRenderer.jsx,SvgDataChart.jsx,GuideBlockRenderer.jsx,GuideArticleView.jsx}` & `src/app/guides/[slug]/page.jsx`
- `src/app/studio/{StudioShell.jsx,studio.css}`, `src/app/studio/components/{StudioWorkspaceContext.jsx,GovernanceSidebar.jsx}`
- `src/app/studio/articles/{page.jsx,new/page.jsx,[id]/edit/page.jsx}`
- `src/app/studio/components/editor/*` (`ArticleEditorV2.jsx`, `ArticleCanvas.jsx`, `StickyEditorialHeader.jsx`, `FloatingFormatToolbar.jsx`, `SlashCommandMenu.jsx`, `BlockGutterControls.jsx`, `EditorTiptapExtensions.jsx`, `pathupBlockAdapter.js`, `useSerializedAutosave.js`, `draftRecoveryStorage.js`, `articleTemplates.js`, `ConflictResolutionModal.jsx`, `MediaPickerModal.jsx`, `EntityPickerModal.jsx`, `ResponsivePreviewModal.jsx`, `ShortcutsModal.jsx`, `LegacyArticleEditor.jsx`, `InspectorSidebar.jsx`, `inspector/*.jsx`, `nodeViews/*.jsx`, `__tests__/*`)
- `e2e/article-editor-v2.spec.js`

---

## 8. P1 & P2 Roadmap (Out of P0 Scope)

- **P1 Scope (Next Milestone)**: Additive DB migration `0005` for inline editorial comment threads (`ArticleComment`), OG override fields (`og_title`, `og_description`, `og_image_asset`), approved educational snapshots with staleness notifications, expanded `ClaimEvidence` fields, and rich structured domain widgets (`college_comparison`, `fee_structure`, `placement_stats`, `cutoff_table`, `admission_timeline`, `eligibility_criteria`, `entrance_exam`, `scholarship_info`, `source_reference`), plus cursor pagination in Media/Catalog pickers for >1,000 assets.
- **P2 Scope (Future)**: PathUp Intelligence draft ingestion, human-reviewed AI editorial suggestions, and CRDT real-time multiplayer authoring.
