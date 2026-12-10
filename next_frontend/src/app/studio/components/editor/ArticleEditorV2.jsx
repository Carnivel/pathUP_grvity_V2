"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RotateCcw, Sparkles } from "lucide-react";
import { studioApi } from "@/lib/studioApi";
import { useStudioWorkspace } from "../StudioWorkspaceContext";
import StickyEditorialHeader from "./StickyEditorialHeader";
import ArticleCanvas from "./ArticleCanvas";
import InspectorSidebar from "./InspectorSidebar";
import MediaPickerModal from "./MediaPickerModal";
import EntityPickerModal from "./EntityPickerModal";
import ConflictResolutionModal from "./ConflictResolutionModal";
import ResponsivePreviewModal from "./ResponsivePreviewModal";
import ShortcutsModal from "./ShortcutsModal";
import { useSerializedAutosave } from "./useSerializedAutosave";
import {
  clearRecoverySnapshot,
  purgeExpiredRecoverySnapshots,
  readRecoverySnapshot,
  saveRecoverySnapshot,
} from "./draftRecoveryStorage";
import { hasSchemaV3Features } from "./pathupBlockAdapter";

function buildDraftForm(article, rev) {
  return {
    title: rev?.title || "",
    proposed_slug: rev?.proposed_slug || article?.slug || "",
    description: rev?.description || "",
    reading_time: rev?.reading_time || "5 min read",
    category_id: rev?.category || article?.category || "",
    author_profile_id: rev?.author_profile || "",
    featured_asset_id: rev?.featured_asset || "",
    featured_image_url: rev?.featured_image_url || "",
    body_blocks: Array.isArray(rev?.body_blocks) ? rev.body_blocks : [],
    faqs: Array.isArray(rev?.faqs) ? rev.faqs : [],
    tag_ids: Array.isArray(rev?.tag_ids) ? rev.tag_ids : [],
    related_college_ids: Array.isArray(rev?.related_college_ids) ? rev.related_college_ids : [],
    related_course_ids: Array.isArray(rev?.related_course_ids) ? rev.related_course_ids : [],
    related_guide_slugs: Array.isArray(rev?.related_guide_slugs) ? rev.related_guide_slugs : [],
    language: rev?.language || "en",
    target_states: Array.isArray(rev?.target_states) ? rev.target_states : [],
    focus_keyword: rev?.focus_keyword || "",
    related_keywords: Array.isArray(rev?.related_keywords) ? rev.related_keywords : [],
    schema_types: Array.isArray(rev?.schema_types) && rev.schema_types.length ? rev.schema_types : ["Article"],
    seo_title: rev?.seo_title || "",
    seo_description: rev?.seo_description || "",
    canonical_path: rev?.canonical_path || "",
    noindex: Boolean(rev?.noindex),
    og_title: rev?.og_title || "",
    og_description: rev?.og_description || "",
    og_image_asset_id: rev?.og_image_asset || null,
    _syncNonce: 0,
  };
}

function buildSavePayload(form) {
  return {
    title: (form.title || "").trim(),
    proposed_slug: (form.proposed_slug || "").trim(),
    description: form.description || "",
    reading_time: form.reading_time || "5 min read",
    category_id: form.category_id ? Number(form.category_id) : null,
    author_profile_id: form.author_profile_id ? Number(form.author_profile_id) : null,
    featured_asset_id: form.featured_asset_id ? Number(form.featured_asset_id) : null,
    featured_image_url: form.featured_image_url || "",
    body_blocks: Array.isArray(form.body_blocks) ? form.body_blocks : [],
    faqs: Array.isArray(form.faqs) ? form.faqs : [],
    tag_ids: Array.isArray(form.tag_ids) ? form.tag_ids : [],
    related_college_ids: Array.isArray(form.related_college_ids) ? form.related_college_ids : [],
    related_course_ids: Array.isArray(form.related_course_ids) ? form.related_course_ids : [],
    related_guide_slugs: Array.isArray(form.related_guide_slugs) ? form.related_guide_slugs : [],
    language: form.language || "en",
    target_states: Array.isArray(form.target_states) ? form.target_states : [],
    focus_keyword: form.focus_keyword || "",
    related_keywords: Array.isArray(form.related_keywords) ? form.related_keywords : [],
    schema_types: Array.isArray(form.schema_types) ? form.schema_types : ["Article"],
    seo_title: form.seo_title || "",
    seo_description: form.seo_description || "",
    canonical_path: form.canonical_path || "",
    noindex: Boolean(form.noindex),
    og_title: form.og_title || "",
    og_description: form.og_description || "",
    og_image_asset_id: form.og_image_asset_id ? Number(form.og_image_asset_id) : null,
  };
}

function hasMeaningfulDraftContent(snap) {
  if (!snap) return false;
  if (snap.title?.trim() || snap.description?.trim()) return true;
  return (snap.body_blocks || []).some((b) => {
    if (!b || typeof b !== "object") return false;
    if (b.text?.trim() || b.title?.trim() || b.url?.trim() || b.asset_id || b.college_id || b.course_id) return true;
    if (Array.isArray(b.items) && b.items.some((x) => (typeof x === "string" ? x.trim() : Boolean(x)))) return true;
    return false;
  });
}

export default function ArticleEditorV2({ user, articleId: initialArticleId = null, isNew = false }) {
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebarCollapsed, focusMode, toggleFocusMode, setHasUnsavedArticleEdits } =
    useStudioWorkspace();

  const [article, setArticle] = useState(isNew ? { status: "DRAFT", content_type: "guide", revisions: [], audit_logs: [] } : null);
  const [form, setForm] = useState(isNew ? () => buildDraftForm(null, null) : null);
  const [loading, setLoading] = useState(!isNew);
  const [actionBusy, setActionBusy] = useState(false);
  const [banner, setBanner] = useState({ type: "", text: "" });

  // Reference catalogs
  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [tags, setTags] = useState([]);
  const [assets, setAssets] = useState([]);
  const [resolvedColleges, setResolvedColleges] = useState([]);
  const [resolvedCourses, setResolvedCourses] = useState([]);

  // Inspector & Modal state
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState("details");
  const [commentBlockFilter, setCommentBlockFilter] = useState("");
  const [editorInstance, setEditorInstance] = useState(null);
  const [recoveryPrompt, setRecoveryPrompt] = useState(null);
  const [conflictModal, setConflictModal] = useState({ open: false, details: null, localSnapshot: null });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [mediaPicker, setMediaPicker] = useState({ open: false, callback: null });
  const [entityPicker, setEntityPicker] = useState({ open: false, kind: "college", callback: null });

  // Workflow modals
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [scheduleModal, setScheduleModal] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");
  const [scheduleTz, setScheduleTz] = useState("Asia/Kolkata");
  const [archiveModal, setArchiveModal] = useState(false);
  const [archiveReason, setArchiveReason] = useState("");

  // Authoritative mutable refs for serialized saves & single-flight blank creation
  const articleRef = useRef(article);
  articleRef.current = article;
  const activeRevision = article?.working_revision || article?.published_revision || null;
  const workingRevRef = useRef(activeRevision);
  workingRevRef.current = activeRevision;
  const formRef = useRef(form);
  formRef.current = form;
  const createPromiseRef = useRef(null);
  const pendingContentTypeRef = useRef("guide");
  const loadSeqRef = useRef(0);
  const userDirtyOrRestoredRef = useRef(false);
  const recoveryHandledRef = useRef(false);
  const hadExplicitTitleRef = useRef(!isNew);
  const hadExplicitSlugRef = useRef(!isNew);

  // Roles & Capabilities
  const userRoles = user?.roles || [];
  const isSuperAdmin = Boolean(user?.is_superuser || userRoles.includes("super_admin") || userRoles.includes("cms_admin"));
  const canEditRole =
    isSuperAdmin ||
    userRoles.some((r) => ["content_writer", "content_manager", "seo_manager", "author"].includes(r));
  const isReviewer =
    isSuperAdmin ||
    userRoles.some((r) => ["data_reviewer", "content_manager", "publisher", "fact_reviewer"].includes(r));
  const isPublisher = isSuperAdmin || userRoles.includes("publisher");
  const isSlugEditable = isSuperAdmin || isPublisher || userRoles.some((r) => ["content_manager", "seo_manager", "content_writer"].includes(r));

  const isEditable = Boolean(
    canEditRole && (isNew && !article?.id ? true : activeRevision && !activeRevision.is_frozen)
  );

  // Scoped draft recovery helpers
  const persistScopedRecovery = useCallback(
    (snapshot, draftVer) => {
      if (!user?.id || !snapshot) return;
      saveRecoverySnapshot({
        userId: user.id,
        articleId: articleRef.current?.id || "new",
        revisionId: workingRevRef.current?.id || "new",
        payload: { ...snapshot, baseDraftVersion: draftVer ?? null },
      });
    },
    [user?.id]
  );

  const clearScopedRecovery = useCallback(() => {
    if (!user?.id) return;
    clearRecoverySnapshot({
      userId: user.id,
      articleId: articleRef.current?.id || "new",
      revisionId: workingRevRef.current?.id || "new",
    });
  }, [user?.id]);

  // Serialized save queue engine (deferred /new creation OR PATCH existing revision)
  const autosave = useSerializedAutosave({
    debounceMs: 2000,
    saveFn: async (snapshot, expectedDraftVersion) => {
      const curArt = articleRef.current;
      const curRev = workingRevRef.current;

      if (!curArt?.id || !curRev?.id) {
        if (!hasMeaningfulDraftContent(snapshot)) {
          return null;
        }
        if (!createPromiseRef.current) {
          const fallbackTitle = snapshot.title?.trim() || "Untitled Draft";
          const fallbackSlugBase = (snapshot.proposed_slug || fallbackTitle)
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, "")
            .trim()
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-")
            .slice(0, 180) || "draft";
          const tempSlug = snapshot.proposed_slug?.trim() || `${fallbackSlugBase}-${Date.now().toString(36).slice(-4)}`;

          createPromiseRef.current = studioApi
            .createArticle({
              ...snapshot,
              title: fallbackTitle,
              slug: tempSlug,
              proposed_slug: tempSlug,
              content_type: pendingContentTypeRef.current || curArt?.content_type || "guide",
              block_schema_version: 3,
            })
            .finally(() => {
              createPromiseRef.current = null;
            });
        }
        const created = await createPromiseRef.current;
        if (user?.id) {
          clearRecoverySnapshot({ userId: user.id, articleId: "new", revisionId: "new" });
        }
        articleRef.current = created;
        workingRevRef.current = created.working_revision;
        const createdSlug = created.working_revision?.proposed_slug || created.slug || "";
        if (createdSlug && formRef.current && !formRef.current.proposed_slug?.trim()) {
          const backfilled = { ...formRef.current, proposed_slug: createdSlug };
          formRef.current = backfilled;
          setForm((prev) => (prev && !prev.proposed_slug?.trim() ? { ...prev, proposed_slug: createdSlug } : prev));
        }
        setArticle(created);
        setResolvedColleges(created.working_revision?.resolved_colleges || []);
        setResolvedCourses(created.working_revision?.resolved_courses || []);
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", `/studio/articles/${created.id}/edit`);
        }
        return created.working_revision;
      }

      if (curRev.is_frozen) return null;
      const patchPayload = {
        ...snapshot,
        expected_draft_version: expectedDraftVersion ?? curRev.draft_version,
      };
      if (!patchPayload.proposed_slug?.trim() && !hadExplicitSlugRef.current) {
        patchPayload.proposed_slug = curRev.proposed_slug || curArt.slug || "";
      }
      if (!patchPayload.title?.trim() && !hadExplicitTitleRef.current) {
        patchPayload.title = curRev.title || curArt.title || "Untitled Draft";
      }
      return studioApi.saveRevision(curArt.id, curRev.id, patchPayload);
    },
    onSaved: (ack) => {
      if (!ack) return;
      workingRevRef.current = ack;
      if (articleRef.current) {
        articleRef.current = {
          ...articleRef.current,
          working_revision: ack,
          slug: articleRef.current.status === "DRAFT" ? (ack.proposed_slug || articleRef.current.slug) : articleRef.current.slug,
        };
      }
      setBanner((prev) => (prev.type === "error" ? { type: "", text: "" } : prev));
      setArticle((prev) =>
        prev
          ? {
              ...prev,
              working_revision: ack,
              slug: prev.status === "DRAFT" ? (ack.proposed_slug || prev.slug) : prev.slug,
            }
          : prev
      );
      if (Array.isArray(ack.resolved_colleges)) setResolvedColleges(ack.resolved_colleges);
      if (Array.isArray(ack.resolved_courses)) setResolvedCourses(ack.resolved_courses);
      setConflictModal({ open: false, details: null, localSnapshot: null });
    },
    isConflictError: (err) => err?.status === 409 && Boolean(articleRef.current?.id && workingRevRef.current?.id),
    onConflict: (err, localSnap) => {
      setConflictModal({
        open: true,
        details: err?.details || {},
        localSnapshot: localSnap,
      });
    },
    onFailure: (err) => {
      setBanner({ type: "error", text: err?.message || "Draft save failed. Local copy retained safely." });
    },
    onRecoverySave: persistScopedRecovery,
    onRecoveryClear: clearScopedRecovery,
  });

  // Load initial data
  const loadWorkbench = useCallback(
    async ({ forceFormSync = false, allowOverwriteDirty = false } = {}) => {
      const reqSeq = ++loadSeqRef.current;
      if (allowOverwriteDirty) {
        userDirtyOrRestoredRef.current = false;
        recoveryHandledRef.current = false;
      }
      purgeExpiredRecoverySnapshots();
      try {
        const catalogsPromise = Promise.all([
          studioApi.listCategories(),
          studioApi.listAuthors(),
          studioApi.listTags(),
          studioApi.listAssets("asset_kind=image"),
        ]);

        if (isNew && !articleRef.current?.id) {
          const [catRes, authRes, tagRes, assetRes] = await catalogsPromise;
          if (reqSeq !== loadSeqRef.current) return;
          setCategories(catRes?.results || []);
          setAuthors(authRes?.results || []);
          setTags(tagRes?.results || []);
          setAssets(assetRes?.results || []);

          const preserveEarlyEdits =
            !allowOverwriteDirty &&
            (userDirtyOrRestoredRef.current || autosave.isDirty() || hasMeaningfulDraftContent(formRef.current));

          if (!preserveEarlyEdits) {
            const emptyForm = buildDraftForm(null, null);
            formRef.current = emptyForm;
            setForm(emptyForm);
            autosave.seedConfirmedState(buildSavePayload(emptyForm), 1);
            hadExplicitTitleRef.current = false;
            hadExplicitSlugRef.current = false;
          }

          if (user?.id && !recoveryHandledRef.current) {
            const rec = readRecoverySnapshot({ userId: user.id, articleId: "new", revisionId: "new" });
            if (rec && hasMeaningfulDraftContent(rec)) {
              setRecoveryPrompt(rec);
            }
          }
          setLoading(false);
          return;
        }

        const targetId = articleRef.current?.id || initialArticleId;
        const [artData, [catRes, authRes, tagRes, assetRes]] = await Promise.all([
          studioApi.getArticle(targetId),
          catalogsPromise,
        ]);
        if (reqSeq !== loadSeqRef.current) return;

        articleRef.current = artData;
        const rev = artData.working_revision || artData.published_revision;
        workingRevRef.current = rev;
        setArticle(artData);
        const nextForm = buildDraftForm(artData, rev);

        const preserveExistingEdits =
          !allowOverwriteDirty && (userDirtyOrRestoredRef.current || autosave.isDirty());

        if (!preserveExistingEdits) {
          if (forceFormSync || !formRef.current) {
            nextForm._syncNonce = (formRef.current?._syncNonce || 0) + 1;
            formRef.current = nextForm;
            setForm(nextForm);
            autosave.seedConfirmedState(buildSavePayload(nextForm), rev?.draft_version || 1);
            hadExplicitTitleRef.current = Boolean(nextForm.title?.trim());
            hadExplicitSlugRef.current = Boolean(nextForm.proposed_slug?.trim());
          } else if (workingRevRef.current?.id !== rev?.id) {
            const synced = { ...nextForm, _syncNonce: (formRef.current?._syncNonce || 0) + 1 };
            formRef.current = synced;
            setForm(synced);
            autosave.seedConfirmedState(buildSavePayload(nextForm), rev?.draft_version || 1);
            hadExplicitTitleRef.current = Boolean(nextForm.title?.trim());
            hadExplicitSlugRef.current = Boolean(nextForm.proposed_slug?.trim());
          }
        }
        setResolvedColleges(rev?.resolved_colleges || []);
        setResolvedCourses(rev?.resolved_courses || []);
        setCategories(catRes?.results || []);
        setAuthors(authRes?.results || []);
        setTags(tagRes?.results || []);
        setAssets(assetRes?.results || []);

        if (user?.id && rev && !rev.is_frozen && canEditRole && !recoveryHandledRef.current) {
          const rec = readRecoverySnapshot({
            userId: user.id,
            articleId: artData.id,
            revisionId: rev.id,
          });
          if (rec && hasMeaningfulDraftContent(rec)) {
            setRecoveryPrompt(rec);
          }
        }
      } catch (err) {
        if (reqSeq === loadSeqRef.current) {
          setBanner({ type: "error", text: err?.message || "Failed to load article workspace." });
        }
      } finally {
        if (reqSeq === loadSeqRef.current) {
          setLoading(false);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [initialArticleId, isNew, user?.id, canEditRole]
  );

  useEffect(() => {
    loadWorkbench({ forceFormSync: true });
    return () => {
      loadSeqRef.current += 1;
    };
  }, [loadWorkbench]);

  // Sync unsaved warning indicator cleanly
  useEffect(() => {
    const dirty = ["dirty", "offline", "failed", "conflict"].includes(autosave.status.state);
    setHasUnsavedArticleEdits(dirty);
    const onBeforeUnload = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      setHasUnsavedArticleEdits(false);
    };
  }, [autosave.status.state, setHasUnsavedArticleEdits]);

  // Keyboard shortcuts: Cmd+S & Cmd+Shift+F
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && isEditable) {
        e.preventDefault();
        if (formRef.current) {
          autosave.manualSaveNow(buildSavePayload(formRef.current));
        }
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFocusMode();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEditable, autosave, toggleFocusMode]);

  const patchForm = useCallback(
    (patch) => {
      if (!isEditable) return;
      userDirtyOrRestoredRef.current = true;
      if ("title" in patch) {
        hadExplicitTitleRef.current = Boolean(patch.title?.trim());
      }
      if ("proposed_slug" in patch) {
        hadExplicitSlugRef.current = Boolean(patch.proposed_slug?.trim());
      }
      const base = formRef.current || buildDraftForm(articleRef.current, workingRevRef.current);
      const next = { ...base, ...patch };
      formRef.current = next;
      setForm(next);
      autosave.markDirty(buildSavePayload(next));
    },
    [isEditable, autosave]
  );

  const handleApplyTemplate = useCallback(
    ({ content_type, body_blocks }) => {
      userDirtyOrRestoredRef.current = true;
      pendingContentTypeRef.current = content_type || "guide";
      setArticle((prev) => (prev ? { ...prev, content_type: content_type || prev.content_type } : prev));
      const base = formRef.current || buildDraftForm(articleRef.current, workingRevRef.current);
      const next = {
        ...base,
        body_blocks,
        _syncNonce: (base?._syncNonce || 0) + 1,
      };
      formRef.current = next;
      setForm(next);
      if (hasMeaningfulDraftContent(next)) {
        autosave.markDirty(buildSavePayload(next));
      }
    },
    [autosave]
  );

  // Strict workflow transition barrier: flushes pending saves & confirms latest server revision
  const runProtectedTransition = async (transitionFn, successMessage) => {
    setActionBusy(true);
    setBanner({ type: "", text: "" });
    try {
      await autosave.flushBeforeTransition();
      const curArt = articleRef.current;
      const curRev = workingRevRef.current;
      if (!curArt?.id || !curRev?.id) {
        throw new Error("Save your draft content before performing workflow actions.");
      }
      await transitionFn(curArt.id, curRev.id, curArt);
      await loadWorkbench({ forceFormSync: true, allowOverwriteDirty: true });
      if (successMessage) setBanner({ type: "success", text: successMessage });
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Workflow action failed." });
    } finally {
      setActionBusy(false);
    }
  };

  const handleOpenPrivateToken = async (revId = activeRevision?.id) => {
    if (!article?.id || !revId) return;
    try {
      const res = await studioApi.createPreviewGrant(article.id, revId, 120);
      if (res?.preview_path) {
        window.open(res.preview_path, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Could not create preview link." });
    }
  };

  if (loading || !form) {
    return (
      <div className="p-12 text-center text-xs text-[var(--cms-text-muted)]">
        Preparing document workspace...
      </div>
    );
  }

  const contributors = new Set(
    [
      activeRevision?.created_by,
      activeRevision?.submitted_by,
      ...(activeRevision?.edited_by_user_ids || []),
    ].filter(Boolean)
  );
  const isSelfContributor = contributors.has(user?.id);

  // Legacy toggle allowed only if active revision won't lose schema v3 structures
  const canSwitchToLegacy = Boolean(
    article?.id && (!activeRevision || (!hasSchemaV3Features(activeRevision.body_blocks) && Number(activeRevision.block_schema_version || 1) < 3))
  );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--cms-bg)]">
      <StickyEditorialHeader
        isNew={isNew}
        article={article}
        activeRevision={activeRevision}
        saveStatus={autosave.status}
        isEditable={isEditable}
        canEditRole={canEditRole}
        isReviewer={isReviewer}
        isPublisher={isPublisher}
        actionBusy={actionBusy}
        focusMode={focusMode}
        onToggleFocusMode={toggleFocusMode}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebarCollapsed={toggleSidebarCollapsed}
        inspectorOpen={inspectorOpen}
        onToggleInspector={() => setInspectorOpen((v) => !v)}
        canUndo={Boolean(editorInstance?.can().undo())}
        canRedo={Boolean(editorInstance?.can().redo())}
        onUndo={() => editorInstance?.chain().focus().undo().run()}
        onRedo={() => editorInstance?.chain().focus().redo().run()}
        onSaveDraft={() => autosave.manualSaveNow(buildSavePayload(formRef.current))}
        onOpenPreview={() => setPreviewOpen(true)}
        onCreatePreviewLink={() => handleOpenPrivateToken(activeRevision?.id)}
        onSubmitReview={() =>
          runProtectedTransition(
            (artId, revId) => studioApi.submitRevision(artId, revId, "Submitted from Article Editor V2"),
            "Submitted! Snapshot frozen for editorial review."
          )
        }
        onStartWorkingDraft={async () => {
          setActionBusy(true);
          try {
            await studioApi.createWorkingRevision(article.id, activeRevision?.id || null);
            await loadWorkbench({ forceFormSync: true, allowOverwriteDirty: true });
            setBanner({ type: "success", text: "New working draft created safely." });
          } catch (err) {
            setBanner({ type: "error", text: err?.message || "Could not start draft." });
          } finally {
            setActionBusy(false);
          }
        }}
        onOpenRejectModal={() => setRejectModal(true)}
        onApprove={() =>
          runProtectedTransition(
            (artId, revId) => studioApi.approveRevision(artId, revId, "Approved", overrideReason),
            "Revision approved and ready for publication."
          )
        }
        onOpenScheduleModal={() => setScheduleModal(true)}
        onPublish={() =>
          runProtectedTransition(
            (artId, revId, curArt) =>
              studioApi.publishArticle(artId, revId, curArt?.published_revision?.id || null, "", overrideReason),
            "Article published live!"
          )
        }
        onOpenArchiveModal={() => setArchiveModal(true)}
        onReopenDraft={async () => {
          setActionBusy(true);
          try {
            await studioApi.reopenArticle(article.id, "Reopened in Studio");
            await loadWorkbench({ forceFormSync: true, allowOverwriteDirty: true });
          } finally {
            setActionBusy(false);
          }
        }}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        canSwitchToLegacy={canSwitchToLegacy}
        onSwitchToLegacy={() => router.push(`/studio/articles/${article.id}/edit?editor=legacy`)}
        onBackClick={() => {
          if (["dirty", "failed", "offline"].includes(autosave.status.state)) {
            return window.confirm("You have unsaved changes still syncing. Leave without finishing sync?");
          }
          return true;
        }}
      />

      {/* Contextual Notices */}
      <div className="max-w-4xl mx-auto w-full px-5 pt-3 space-y-2 empty:hidden">
        {recoveryPrompt && (
          <div className="rounded-xl border border-[#a3b18a] bg-[#f3f6ef] px-4 py-2.5 text-xs text-[#1e2b18] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#46583b]" />
              <span>
                Unsynced local draft from{" "}
                <strong>{new Date(recoveryPrompt.savedAt).toLocaleString()}</strong> found for this session.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const base = formRef.current || form || buildDraftForm(articleRef.current, workingRevRef.current);
                  userDirtyOrRestoredRef.current = true;
                  recoveryHandledRef.current = true;
                  const next = {
                    ...base,
                    title: recoveryPrompt.title ?? base.title,
                    description: recoveryPrompt.description ?? base.description,
                    proposed_slug: recoveryPrompt.proposed_slug ?? base.proposed_slug,
                    body_blocks: Array.isArray(recoveryPrompt.body_blocks) ? recoveryPrompt.body_blocks : base.body_blocks,
                    faqs: Array.isArray(recoveryPrompt.faqs) ? recoveryPrompt.faqs : base.faqs,
                    _syncNonce: (base._syncNonce || 0) + 1,
                  };
                  if (next.title?.trim()) hadExplicitTitleRef.current = true;
                  if (next.proposed_slug?.trim()) hadExplicitSlugRef.current = true;
                  formRef.current = next;
                  setForm(next);
                  setRecoveryPrompt(null);
                  autosave.markDirty(buildSavePayload(next));
                }}
                className="cms-btn-primary px-3 py-1 cursor-pointer"
              >
                Restore Unsynced Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  recoveryHandledRef.current = true;
                  clearScopedRecovery();
                  setRecoveryPrompt(null);
                }}
                className="cms-btn-secondary px-3 py-1 cursor-pointer"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {activeRevision?.review_decision_note && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>
              <strong>Reviewer Note:</strong> {activeRevision.review_decision_note}
            </span>
          </div>
        )}

        {activeRevision?.is_frozen && (
          <div className="rounded-xl border border-[#c9d8b8] bg-[#e8eedc]/70 px-4 py-2.5 text-xs text-[#1e2b18]">
            Revision <strong>v{activeRevision.revision_number}</strong> ({activeRevision.workflow_status}) is frozen and read-only. Start a{" "}
            <strong>New Working Draft</strong> to continue editing safely.
          </div>
        )}

        {activeRevision?.stale_snapshot_count > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>{activeRevision.stale_snapshot_count}</strong> embedded Core educational snapshot(s) have newer canonical data in PathUp Core.
            </span>
            <button
              type="button"
              disabled={actionBusy}
              onClick={async () => {
                setActionBusy(true);
                try {
                  await studioApi.refreshRevisionSnapshots(article.id, activeRevision.id);
                  await loadWorkbench({ forceFormSync: false });
                  setBanner({ type: "success", text: "Educational Core snapshots refreshed." });
                } catch (err) {
                  setBanner({ type: "error", text: err?.message || "Could not refresh snapshots." });
                } finally {
                  setActionBusy(false);
                }
              }}
              className="cms-btn-secondary px-3 py-1 font-semibold cursor-pointer"
            >
              Refresh Snapshots
            </button>
          </div>
        )}

        {banner.text && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-medium border flex items-center justify-between gap-2 ${
              banner.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : "bg-emerald-50 border-emerald-200 text-emerald-900"
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner({ type: "", text: "" })} className="underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Main Split: Document Canvas + Collapsible Inspector */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="flex-1 min-w-0">
          <ArticleCanvas
            isNew={isNew && !article?.id}
            article={article}
            activeRevision={activeRevision}
            form={form}
            isEditable={isEditable}
            isSlugEditable={isSlugEditable}
            assets={assets}
            categories={categories}
            authors={authors}
            colleges={resolvedColleges}
            courses={resolvedCourses}
            claims={activeRevision?.claims || []}
            onPatchForm={patchForm}
            onEditorReady={setEditorInstance}
            onPickMedia={(cb) => setMediaPicker({ open: true, callback: cb })}
            onPickEntity={(kind, cb) => setEntityPicker({ open: true, kind, callback: cb })}
            onOpenBlockComments={(blockId) => {
              setCommentBlockFilter(blockId || "");
              setInspectorOpen(true);
              setInspectorTab("comments");
            }}
            onUploadInlineAsset={(newAsset) => setAssets((prev) => [newAsset, ...prev])}
            onApplyTemplate={handleApplyTemplate}
            focusTitleOnMount={isNew}
          />
        </div>

        {!focusMode && (
          <InspectorSidebar
            open={inspectorOpen}
            activeTab={inspectorTab}
            onTabChange={setInspectorTab}
            article={article}
            activeRevision={activeRevision}
            form={form}
            user={user}
            isEditable={isEditable}
            isReviewer={isReviewer}
            isPublisher={isPublisher}
            isSuperAdmin={isSuperAdmin}
            isSelfContributor={isSelfContributor}
            userRoles={userRoles}
            categories={categories}
            authors={authors}
            tags={tags}
            assetsById={Object.fromEntries(assets.map((a) => [a.id, a]))}
            resolvedColleges={resolvedColleges}
            resolvedCourses={resolvedCourses}
            commentBlockFilter={commentBlockFilter}
            onClearCommentBlockFilter={() => setCommentBlockFilter("")}
            overrideReason={overrideReason}
            onOverrideReasonChange={setOverrideReason}
            actionBusy={actionBusy}
            onPatchForm={patchForm}
            onToggleTag={(tagId) => {
              const cur = form.tag_ids || [];
              patchForm({
                tag_ids: cur.includes(tagId) ? cur.filter((id) => id !== tagId) : [...cur, tagId],
              });
            }}
            onLinkCollege={(c) => {
              if ((form.related_college_ids || []).includes(c.id)) return;
              setResolvedColleges((prev) => [...prev, { ...c, available: true }]);
              patchForm({ related_college_ids: [...(form.related_college_ids || []), c.id] });
            }}
            onUnlinkCollege={(id) => {
              setResolvedColleges((prev) => prev.filter((x) => x.id !== id));
              patchForm({ related_college_ids: (form.related_college_ids || []).filter((x) => x !== id) });
            }}
            onLinkCourse={(c) => {
              if ((form.related_course_ids || []).includes(c.id)) return;
              setResolvedCourses((prev) => [...prev, { ...c, available: true }]);
              patchForm({ related_course_ids: [...(form.related_course_ids || []), c.id] });
            }}
            onUnlinkCourse={(id) => {
              setResolvedCourses((prev) => prev.filter((x) => x.id !== id));
              patchForm({ related_course_ids: (form.related_course_ids || []).filter((x) => x !== id) });
            }}
            onUpdateArticleMeta={async (metaPatch) => {
              if (!article?.id) return;
              try {
                const updated = await studioApi.patchArticle(article.id, metaPatch);
                setArticle(updated);
              } catch (err) {
                setBanner({ type: "error", text: err?.message || "Could not update article settings." });
              }
            }}
            onScanLinks={async () => {
              if (!article?.id) return;
              await autosave.flushBeforeTransition();
              const res = await studioApi.scanArticleLinks(article.id, activeRevision?.id || null);
              setArticle((prev) =>
                prev && prev.working_revision
                  ? { ...prev, working_revision: { ...prev.working_revision, link_scan_results: res } }
                  : prev
              );
            }}
            onInsertCiteMark={(claimId) => {
              if (editorInstance && isEditable) {
                editorInstance.chain().focus().setMark("cite", { claim_id: claimId }).run();
              }
            }}
            onPickMedia={(cb) => setMediaPicker({ open: true, callback: cb })}
            onRefresh={() => loadWorkbench({ forceFormSync: false })}
            onCreatePreviewLink={handleOpenPrivateToken}
            onRollback={async (revId, reason) => {
              await studioApi.rollbackArticle(article.id, revId, reason);
              await loadWorkbench({ forceFormSync: true, allowOverwriteDirty: true });
              setBanner({ type: "success", text: "Rolled back live revision cleanly." });
            }}
            onScheduleClick={() => setScheduleModal(true)}
            onCancelSchedule={async () => {
              setActionBusy(true);
              try {
                await studioApi.cancelSchedule(article.id, "Cancelled in Studio");
                await loadWorkbench({ forceFormSync: false });
              } finally {
                setActionBusy(false);
              }
            }}
            onPublishNow={() =>
              runProtectedTransition(
                (artId, revId, curArt) =>
                  studioApi.publishArticle(artId, revId, curArt?.published_revision?.id || null, "", overrideReason),
                "Article published live!"
              )
            }
            onOpenArchiveModal={() => setArchiveModal(true)}
          />
        )}
      </div>

      {/* Modals */}
      <MediaPickerModal
        open={mediaPicker.open}
        initialAssets={assets}
        onClose={() => setMediaPicker({ open: false, callback: null })}
        onAssetUploaded={(created) => setAssets((prev) => [created, ...prev])}
        onSelect={(asset) => mediaPicker.callback?.(asset)}
      />

      <EntityPickerModal
        open={entityPicker.open}
        kind={entityPicker.kind}
        onClose={() => setEntityPicker({ open: false, kind: "college", callback: null })}
        onSelect={(item) => {
          if (entityPicker.kind === "college") {
            setResolvedColleges((prev) =>
              prev.some((c) => c.id === item.id) ? prev : [...prev, { ...item, available: true }]
            );
          } else if (entityPicker.kind === "course") {
            setResolvedCourses((prev) =>
              prev.some((c) => c.id === item.id) ? prev : [...prev, { ...item, available: true }]
            );
          }
          entityPicker.callback?.(item);
        }}
      />

      <ConflictResolutionModal
        open={conflictModal.open}
        conflictDetails={conflictModal.details}
        localSnapshot={conflictModal.localSnapshot}
        onClose={() => setConflictModal((prev) => ({ ...prev, open: false }))}
        onReloadServer={async () => {
          clearScopedRecovery();
          setConflictModal({ open: false, details: null, localSnapshot: null });
          await loadWorkbench({ forceFormSync: true, allowOverwriteDirty: true });
          setBanner({ type: "success", text: "Loaded latest server revision cleanly." });
        }}
      />

      <ResponsivePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        article={article}
        activeRevision={activeRevision}
        form={form}
        assets={assets}
        categories={categories}
        authors={authors}
        resolvedColleges={resolvedColleges}
        resolvedCourses={resolvedCourses}
        onOpenPrivateToken={handleOpenPrivateToken}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {/* Request Changes Modal */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!rejectNote.trim()) return;
              setRejectModal(false);
              await runProtectedTransition(
                (artId, revId) => studioApi.requestChanges(artId, revId, rejectNote.trim(), overrideReason),
                "Returned revision with reviewer feedback."
              );
              setRejectNote("");
              setOverrideReason("");
            }}
            className="cms-card max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-bold">Request Revision Changes</h3>
            <textarea
              required
              rows={3}
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder="Explain required corrections or missing citations..."
              className="w-full px-3 py-2 cms-input text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectModal(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">
                Return to Author
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Modal */}
      {scheduleModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!scheduleAt) return;
              setScheduleModal(false);
              await runProtectedTransition(
                (artId, revId) =>
                  studioApi.scheduleArticle(artId, revId, new Date(scheduleAt).toISOString(), scheduleTz),
                "Scheduled publication saved."
              );
            }}
            className="cms-card max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-bold">Schedule Publication</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Date &amp; Time</label>
              <input
                required
                type="datetime-local"
                value={scheduleAt}
                onChange={(e) => setScheduleAt(e.target.value)}
                className="w-full px-3 py-2 cms-input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Timezone</label>
              <select value={scheduleTz} onChange={(e) => setScheduleTz(e.target.value)} className="w-full px-3 py-2 cms-input text-xs">
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setScheduleModal(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-lg bg-violet-700 text-white text-xs font-semibold cursor-pointer">
                Confirm Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Withdraw / Archive Modal */}
      {archiveModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!archiveReason.trim()) return;
              setArchiveModal(false);
              setActionBusy(true);
              try {
                await studioApi.archiveArticle(article.id, archiveReason.trim());
                setArchiveReason("");
                await loadWorkbench({ forceFormSync: true, allowOverwriteDirty: true });
                setBanner({ type: "success", text: "Article withdrawn from public delivery." });
              } catch (err) {
                setBanner({ type: "error", text: err?.message || "Could not withdraw article." });
              } finally {
                setActionBusy(false);
              }
            }}
            className="cms-card max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-bold">Withdraw / Archive Guide</h3>
            <p className="text-xs text-[var(--cms-text-muted)]">
              Removes guide from public delivery while retaining full revision &amp; audit history.
            </p>
            <textarea
              required
              rows={2}
              value={archiveReason}
              onChange={(e) => setArchiveReason(e.target.value)}
              placeholder="Mandatory withdrawal reason..."
              className="w-full px-3 py-2 cms-input text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setArchiveModal(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold cursor-pointer">
                Archive Guide
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
