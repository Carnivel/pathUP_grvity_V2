"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import {
  AlertTriangle,
  ChevronDown,
  Globe,
  HelpCircle,
  ImagePlus,
  ListTree,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { buildPathUpEditorExtensions } from "./EditorTiptapExtensions";
import {
  computeBodyWordCount,
  computeReadingTime,
  createBlockId,
  extractHeadingOutline,
  pathupBlocksToTiptapDoc,
  tiptapDocToPathupBlocks,
} from "./pathupBlockAdapter";
import { ARTICLE_STARTER_PRESETS } from "./articleTemplates";
import { EditorNodeContext } from "./nodeViews/PathUpStructuredBlockView";
import BlockGutterControls from "./BlockGutterControls";
import FloatingFormatToolbar from "./FloatingFormatToolbar";
import SlashCommandMenu from "./SlashCommandMenu";
import { studioApi } from "@/lib/studioApi";

function slugifyTitle(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 220);
}

export default function ArticleCanvas({
  isNew = false,
  article,
  activeRevision,
  form,
  isEditable,
  isSlugEditable = true,
  assets = [],
  categories = [],
  authors = [],
  colleges = [],
  courses = [],
  claims = [],
  onPatchForm,
  onEditorReady,
  onPickMedia,
  onPickEntity,
  onOpenBlockComments,
  onUploadInlineAsset,
  onApplyTemplate,
  focusTitleOnMount = false,
}) {
  const titleRef = useRef(null);
  const descRef = useRef(null);
  const editorContainerRef = useRef(null);
  const slashKeyHandlerRef = useRef(null);
  const lastLoadedRevKeyRef = useRef("");
  const skipNextOnUpdateRef = useRef(false);

  const [slugEditing, setSlugEditing] = useState(false);
  const [manualSlugLocked, setManualSlugLocked] = useState(Boolean(!isNew && form?.proposed_slug));
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [showFaqSection, setShowFaqSection] = useState(Boolean((form?.faqs || []).length > 0));
  const [slashState, setSlashState] = useState({
    open: false,
    query: "",
    coords: null,
    range: null,
    editor: null,
  });

  const slashBridgeRef = useRef({
    onOpen: (props) => {
      const rect = props.clientRect?.();
      setSlashState({
        open: true,
        query: props.query || "",
        coords: rect ? { top: rect.top, bottom: rect.bottom, left: rect.left } : null,
        range: props.range,
        editor: props.editor,
        registerKeyHandler: (fn) => {
          slashKeyHandlerRef.current = fn;
          return () => {
            if (slashKeyHandlerRef.current === fn) slashKeyHandlerRef.current = null;
          };
        },
      });
    },
    onUpdate: (props) => {
      const rect = props.clientRect?.();
      setSlashState((prev) => ({
        ...prev,
        open: true,
        query: props.query || "",
        coords: rect ? { top: rect.top, bottom: rect.bottom, left: rect.left } : prev.coords,
        range: props.range,
        editor: props.editor,
      }));
    },
    onKeyDown: ({ event }) => {
      if (slashKeyHandlerRef.current) {
        return slashKeyHandlerRef.current(event);
      }
      return false;
    },
    onClose: () => {
      slashKeyHandlerRef.current = null;
      setSlashState((prev) => ({ ...prev, open: false }));
    },
  });

  // Lookup maps for Core / Asset NodeViews
  const assetsById = useMemo(
    () => Object.fromEntries((assets || []).map((a) => [a.id, a])),
    [assets]
  );
  const collegesById = useMemo(
    () => Object.fromEntries((colleges || []).map((c) => [c.id, c])),
    [colleges]
  );
  const coursesById = useMemo(
    () => Object.fromEntries((courses || []).map((c) => [c.id, c])),
    [courses]
  );

  const revSyncKey = `${activeRevision?.id || "new"}:${activeRevision?.draft_version || 0}:${form?._syncNonce || 0}`;
  const [initialMount] = useState(() => ({
    key: revSyncKey,
    parse: pathupBlocksToTiptapDoc(form?.body_blocks || []),
  }));
  const structuralError = useMemo(() => {
    const blocks = form?.body_blocks;
    if (blocks !== undefined && blocks !== null && !Array.isArray(blocks)) {
      return "Article body_blocks payload is corrupted (not an array).";
    }
    if (Array.isArray(blocks)) {
      for (let i = 0; i < blocks.length; i += 1) {
        if (!blocks[i] || typeof blocks[i] !== "object") {
          return `Block at index ${i} is malformed.`;
        }
      }
    }
    if (revSyncKey === initialMount.key && !initialMount.parse.ok) {
      return initialMount.parse.error || "Incompatible document structure.";
    }
    return "";
  }, [form?.body_blocks, revSyncKey, initialMount]);
  const adapterError = structuralError;
  const effectiveEditable = Boolean(isEditable && !adapterError);

  const extensions = useMemo(() => buildPathUpEditorExtensions(), []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: initialMount.parse.ok ? initialMount.parse.doc : { type: "doc", content: [{ type: "paragraph" }] },
    editable: effectiveEditable,
    editorProps: {
      attributes: {
        class: "pathup-editor-prose min-h-[420px]",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Article body editor",
      },
      handleDrop: (view, event) => {
        if (!effectiveEditable) return false;
        const droppedFile = event.dataTransfer?.files?.[0];
        if (!droppedFile || !droppedFile.type.startsWith("image/")) return false;
        event.preventDefault();
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY });
        uploadFileAndInsert(droppedFile, coords?.pos);
        return true;
      },
      handlePaste: (_view, event) => {
        if (!effectiveEditable) return false;
        const pastedImage = Array.from(event.clipboardData?.files || []).find((f) =>
          f.type.startsWith("image/")
        );
        if (!pastedImage) return false;
        event.preventDefault();
        uploadFileAndInsert(pastedImage, null);
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (skipNextOnUpdateRef.current) {
        skipNextOnUpdateRef.current = false;
        return;
      }
      const nextBlocks = tiptapDocToPathupBlocks(ed.getJSON());
      onPatchForm({ body_blocks: nextBlocks });
    },
  });

  const uploadFileAndInsert = async (file, pos = null) => {
    if (!file || !editor) return;
    try {
      const fd = new FormData();
      fd.append("file", file);
      const baseTitle = file.name ? file.name.replace(/\.[^.]+$/, "") : "Article Image";
      fd.append("title", baseTitle.slice(0, 180));
      fd.append("alt_text", "");
      fd.append("folder", "Guides");
      const created = await studioApi.uploadAsset(fd);
      onUploadInlineAsset?.(created);
      const blockId = createBlockId();
      const nodeJson = {
        type: "pathupStructuredBlock",
        attrs: {
          blockId,
          blockType: "image",
          payload: {
            id: blockId,
            type: "image",
            asset_id: created.id,
            asset_version_id: created.current_version_id || undefined,
            url: created.url || "",
            alt: created.alt_text || "",
            caption: "",
            align: "center",
          },
        },
      };
      if (typeof pos === "number") {
        editor.chain().focus().insertContentAt(pos, nodeJson).run();
      } else {
        editor.chain().focus().insertContent(nodeJson).run();
      }
    } catch {
      // Allow media modal fallback on upload error
    }
  };

  useEffect(() => {
    editor?.commands?.setPathUpSlashHandlers?.(slashBridgeRef.current);
    onEditorReady?.(editor);
  }, [editor, onEditorReady]);

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(effectiveEditable);
  }, [editor, effectiveEditable]);

  // Synchronize external revision reloads (revision switch / conflict reload / recovery restore) cleanly
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    if (lastLoadedRevKeyRef.current === revSyncKey) return;
    lastLoadedRevKeyRef.current = revSyncKey;

    const parsed = pathupBlocksToTiptapDoc(form?.body_blocks || []);
    if (!parsed.ok) {
      return;
    }
    skipNextOnUpdateRef.current = true;
    try {
      editor.commands.setContent(parsed.doc, { emitUpdate: false });
    } finally {
      skipNextOnUpdateRef.current = false;
    }
  }, [revSyncKey, editor, form?.body_blocks, form?._syncNonce]);

  useEffect(() => {
    if (focusTitleOnMount) {
      setTimeout(() => titleRef.current?.focus(), 60);
    }
  }, [focusTitleOnMount]);

  // Auto-resize title & description textareas naturally
  useEffect(() => {
    if (titleRef.current) {
      titleRef.current.style.height = "auto";
      titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
    }
    if (descRef.current) {
      descRef.current.style.height = "auto";
      descRef.current.style.height = `${descRef.current.scrollHeight}px`;
    }
  }, [form?.title, form?.description]);

  const coverAsset = form?.featured_asset_id ? assetsById[Number(form.featured_asset_id)] : null;
  const coverUrl = coverAsset?.url || form?.featured_image_url || "";
  const categoryObj = categories.find((c) => String(c.id) === String(form?.category_id));
  const authorObj = authors.find((a) => String(a.id) === String(form?.author_profile_id));
  const wordCount = useMemo(
    () => computeBodyWordCount(form?.body_blocks || [], form?.faqs || []),
    [form?.body_blocks, form?.faqs]
  );
  const autoReadTime = useMemo(
    () => computeReadingTime(form?.body_blocks || [], form?.faqs || []),
    [form?.body_blocks, form?.faqs]
  );
  const outline = useMemo(() => extractHeadingOutline(form?.body_blocks || []), [form?.body_blocks]);

  const scrollToHeading = (blockId) => {
    setOutlineOpen(false);
    const el = editorContainerRef.current?.querySelector(`[data-block-id="${blockId}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleTitleChange = (e) => {
    const val = e.target.value;
    const patch = { title: val };
    if (isNew && !manualSlugLocked) {
      patch.proposed_slug = slugifyTitle(val);
    }
    onPatchForm(patch);
  };

  const nodeCtxValue = useMemo(
    () => ({
      assetsById,
      collegesById,
      coursesById,
      onPickMedia,
      onPickEntity,
      onOpenBlockComments,
    }),
    [assetsById, collegesById, coursesById, onPickMedia, onPickEntity, onOpenBlockComments]
  );

  const showNewTemplatesBar = isNew && !form?.title && (!form?.body_blocks || form.body_blocks.length === 0);

  return (
    <div className="max-w-[780px] mx-auto px-5 sm:px-10 py-8 pb-28">
      {adapterError && (
        <div className="mb-6 rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-950 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-700 mt-0.5 flex-shrink-0" />
          <div>
            <strong>Read-Only Adapter Safeguard:</strong> {adapterError} Editing is disabled to prevent data loss.
          </div>
        </div>
      )}

      {showNewTemplatesBar && (
        <div className="mb-6 rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface)] p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--cms-text-muted)] mb-2">
            Start blank or load a structured PathUp template
          </div>
          <div className="flex flex-wrap gap-2">
            {ARTICLE_STARTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  const blocks = typeof preset.blocks === "function" ? preset.blocks() : preset.blocks;
                  onApplyTemplate?.({ content_type: preset.content_type, body_blocks: blocks });
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--cms-border)] hover:border-[#5b7349] hover:bg-[#f3f6ef] text-left transition cursor-pointer"
              >
                <div className="text-xs font-semibold text-[var(--cms-text-primary)]">{preset.label}</div>
                <div className="text-[10px] text-[var(--cms-text-muted)]">{preset.description}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Cover Image Zone */}
      <div className="mb-6">
        {coverUrl ? (
          <div className="group relative rounded-2xl overflow-hidden border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] max-h-[340px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverUrl}
              alt={coverAsset?.alt_text || form?.title || "Article cover"}
              className="w-full max-h-[340px] object-cover"
            />
            {effectiveEditable && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition">
                <button
                  type="button"
                  onClick={() =>
                    onPickMedia((selected) =>
                      onPatchForm({ featured_asset_id: selected.id, featured_image_url: selected.url || "" })
                    )
                  }
                  className="px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs font-medium hover:bg-black cursor-pointer"
                >
                  Change Cover
                </button>
                <button
                  type="button"
                  onClick={() => onPatchForm({ featured_asset_id: "", featured_image_url: "" })}
                  className="p-1.5 rounded-lg bg-black/70 text-white hover:bg-rose-700 cursor-pointer"
                  aria-label="Remove cover image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {coverAsset && !coverAsset.alt_text?.trim() && (
              <div className="bg-amber-50 border-t border-amber-200 px-3 py-1.5 text-[11px] text-amber-900">
                Missing cover asset alt text in Media Library — required before submitting for review.
              </div>
            )}
          </div>
        ) : (
          effectiveEditable && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--cms-text-muted)]">
              <button
                type="button"
                onClick={() =>
                  onPickMedia((selected) =>
                    onPatchForm({ featured_asset_id: selected.id, featured_image_url: selected.url || "" })
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-[var(--cms-surface-subtle)] hover:text-[var(--cms-text-primary)] transition cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#5b7349]" /> Add cover image
              </button>
              <button
                type="button"
                onClick={() => setShowCoverUrlInput((v) => !v)}
                className="text-[11px] hover:underline cursor-pointer"
              >
                or paste image URL
              </button>
              {showCoverUrlInput && (
                <input
                  type="url"
                  value={form?.featured_image_url || ""}
                  onChange={(e) => onPatchForm({ featured_image_url: e.target.value })}
                  placeholder="https://..."
                  className="px-2.5 py-1 cms-input text-xs min-w-[240px]"
                />
              )}
            </div>
          )
        )}
      </div>

      {/* Inline Editable Article Title (H1) */}
      <textarea
        ref={titleRef}
        rows={1}
        readOnly={!effectiveEditable}
        value={form?.title || ""}
        onChange={handleTitleChange}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            descRef.current?.focus();
          }
        }}
        placeholder="Write your article title..."
        className="w-full resize-none bg-transparent border-none outline-none text-3xl sm:text-[2.35rem] font-extrabold leading-[1.18] tracking-tight text-[var(--cms-text-primary)] placeholder:text-[var(--cms-text-muted)]/55 overflow-hidden"
      />

      {/* Inline Editable Slug Bar */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[var(--cms-text-muted)]">
        <Globe className="w-3.5 h-3.5 text-[#5b7349] flex-shrink-0" />
        <span className="font-mono text-[11px]">/guides/</span>
        {slugEditing && effectiveEditable && isSlugEditable ? (
          <input
            autoFocus
            type="text"
            value={form?.proposed_slug || ""}
            onChange={(e) => {
              setManualSlugLocked(true);
              onPatchForm({ proposed_slug: e.target.value });
            }}
            onBlur={() => setSlugEditing(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "Escape") setSlugEditing(false);
            }}
            className="px-2 py-0.5 cms-input font-mono text-[11px] min-w-[220px]"
          />
        ) : (
          <button
            type="button"
            disabled={!effectiveEditable || !isSlugEditable}
            onClick={() => setSlugEditing(true)}
            title={isSlugEditable ? "Click to edit URL slug" : "Slug locked for your role"}
            className={`inline-flex items-center gap-1 font-mono text-[11px] px-1.5 py-0.5 rounded ${
              effectiveEditable && isSlugEditable
                ? "hover:bg-[var(--cms-surface-subtle)] text-[var(--cms-text-secondary)] cursor-pointer"
                : "text-[var(--cms-text-muted)]"
            }`}
          >
            <span>{form?.proposed_slug || slugifyTitle(form?.title) || "auto-generated-from-title"}</span>
            {!isSlugEditable && <Lock className="w-2.5 h-2.5" />}
          </button>
        )}
        {article?.status === "PUBLISHED" && form?.proposed_slug && form.proposed_slug !== article.slug && (
          <span className="text-[11px] text-amber-700 font-medium">
            301 redirect: {article.slug} → {form.proposed_slug}
          </span>
        )}
      </div>

      {/* Inline Subtitle / Introduction */}
      <textarea
        ref={descRef}
        rows={1}
        readOnly={!effectiveEditable}
        value={form?.description || ""}
        onChange={(e) => onPatchForm({ description: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            editor?.commands.focus("start");
          }
        }}
        placeholder="Add a brief subtitle or introduction..."
        className="mt-3 w-full resize-none bg-transparent border-none outline-none text-[17px] leading-relaxed text-[var(--cms-text-secondary)] placeholder:text-[var(--cms-text-muted)]/60 overflow-hidden"
      />

      {/* Quiet Editorial Meta & Document Outline Strip */}
      <div className="mt-4 pb-5 mb-6 border-b border-[var(--cms-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--cms-text-muted)]">
        <div className="flex flex-wrap items-center gap-2">
          <span>{authorObj?.display_name || "PathUp Editorial Team"}</span>
          <span>·</span>
          <span>{categoryObj?.name || "Uncategorized"}</span>
          <span>·</span>
          <span className="cms-tabular">{wordCount} words</span>
          <span>·</span>
          <span>{form?.reading_time || autoReadTime}</span>
        </div>

        {outline.length > 0 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setOutlineOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--cms-surface-subtle)] hover:bg-[#e8eedc] text-[#1e2b18] font-medium cursor-pointer"
            >
              <ListTree className="w-3.5 h-3.5 text-[#5b7349]" />
              <span>{outline.length} sections</span>
              <ChevronDown className="w-3 h-3" />
            </button>
            {outlineOpen && (
              <div className="absolute right-0 mt-1.5 w-64 cms-card shadow-xl py-1.5 z-40 max-h-64 overflow-y-auto">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--cms-text-muted)]">
                  Document Outline
                </div>
                {outline.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => scrollToHeading(h.id)}
                    style={{ paddingLeft: `${10 + (h.level - 2) * 12}px` }}
                    className="w-full text-left pr-3 py-1.5 hover:bg-[var(--cms-surface-subtle)] text-xs truncate cursor-pointer"
                  >
                    {h.text}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Document ProseMirror Surface */}
      <EditorNodeContext.Provider value={nodeCtxValue}>
        <div ref={editorContainerRef} className="relative">
          <BlockGutterControls editor={editor} containerRef={editorContainerRef} editable={effectiveEditable} />
          <FloatingFormatToolbar editor={editor} claims={claims} editable={effectiveEditable} />
          <SlashCommandMenu
            state={slashState}
            onClose={() => setSlashState((prev) => ({ ...prev, open: false }))}
          />
          <EditorContent editor={editor} />
        </div>
      </EditorNodeContext.Provider>

      {/* Bottom Quick-Insert Trigger for Discovery */}
      {effectiveEditable && editor && (
        <div className="mt-6 flex flex-wrap items-center gap-2 pt-4 border-t border-dashed border-[var(--cms-border)]">
          <button
            type="button"
            onClick={() => {
              const endPos = editor.state.doc.content.size;
              editor.chain().focus().insertContentAt(endPos, { type: "paragraph", content: [{ type: "text", text: "/" }] }).run();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cms-border)] hover:border-[#5b7349] hover:bg-[var(--cms-surface-subtle)] text-xs font-medium text-[var(--cms-text-secondary)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#5b7349]" /> Insert block (or type <kbd className="font-mono bg-[var(--cms-surface-subtle)] px-1 rounded">/</kbd>)
          </button>

          {!showFaqSection && (
            <button
              type="button"
              onClick={() => {
                setShowFaqSection(true);
                if (!form?.faqs?.length) {
                  onPatchForm({ faqs: [{ question: "", answer: "" }] });
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cms-border)] hover:bg-[var(--cms-surface-subtle)] text-xs font-medium text-[var(--cms-text-secondary)] cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#5b7349]" /> Add Article FAQ Section
            </button>
          )}
        </div>
      )}

      {/* Structured Article FAQs (Revision FAQs JSON-LD source) */}
      {(showFaqSection || (form?.faqs || []).length > 0) && (
        <section className="mt-8 rounded-2xl border border-[var(--cms-border)] bg-[var(--cms-surface)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[var(--cms-text-primary)]">Article FAQs</h3>
              <p className="text-[11px] text-[var(--cms-text-muted)]">
                Rendered in the dedicated FAQ accordion section below the article.
              </p>
            </div>
            {effectiveEditable && (
              <button
                type="button"
                onClick={() =>
                  onPatchForm({ faqs: [...(form?.faqs || []), { question: "", answer: "" }] })
                }
                className="cms-btn-secondary px-3 py-1 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            )}
          </div>

          {(form?.faqs || []).map((faq, idx) => (
            <div key={idx} className="rounded-xl border border-[var(--cms-border)] p-3 space-y-2 bg-[var(--cms-surface-subtle)]/40">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={!effectiveEditable}
                  value={faq.question || ""}
                  onChange={(e) => {
                    const next = [...(form?.faqs || [])];
                    next[idx] = { ...faq, question: e.target.value };
                    onPatchForm({ faqs: next });
                  }}
                  placeholder={`Question ${idx + 1}...`}
                  className="flex-1 px-2.5 py-1.5 cms-input text-xs font-semibold"
                />
                {effectiveEditable && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = (form?.faqs || []).filter((_, i) => i !== idx);
                      onPatchForm({ faqs: next });
                      if (next.length === 0) setShowFaqSection(false);
                    }}
                    className="p-1.5 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                disabled={!effectiveEditable}
                value={faq.answer || ""}
                onChange={(e) => {
                  const next = [...(form?.faqs || [])];
                  next[idx] = { ...faq, answer: e.target.value };
                  onPatchForm({ faqs: next });
                }}
                placeholder="Factual answer..."
                className="w-full px-2.5 py-1.5 cms-input text-xs"
              />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
