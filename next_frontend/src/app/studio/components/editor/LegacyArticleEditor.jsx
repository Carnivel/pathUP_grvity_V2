"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Eye,
  FilePlus2,
  Globe,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { STATUS_BADGE_MAP } from "../../StudioShell";
import BlockEditor from "../BlockEditor";
import GovernanceSidebar from "../GovernanceSidebar";
import { canEditInLegacyEditor } from "./pathupBlockAdapter";
import { studioApi } from "@/lib/studioApi";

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
    tag_ids: rev?.tag_ids || [],
    related_college_ids: rev?.related_college_ids || [],
    related_course_ids: rev?.related_course_ids || [],
    related_guide_slugs: rev?.related_guide_slugs || [],
    language: rev?.language || "en",
    target_states: Array.isArray(rev?.target_states) ? rev.target_states : [],
    target_cities: Array.isArray(rev?.target_cities) ? rev.target_cities : [],
    focus_keyword: rev?.focus_keyword || "",
    related_keywords: Array.isArray(rev?.related_keywords) ? rev.related_keywords : [],
    schema_types: Array.isArray(rev?.schema_types) && rev.schema_types.length ? rev.schema_types : ["Article"],
    seo_title: rev?.seo_title || "",
    seo_description: rev?.seo_description || "",
    canonical_path: rev?.canonical_path || "",
    noindex: Boolean(rev?.noindex),
  };
}

function ArticleWorkbenchContent({ user }) {
  const { id } = useParams();
  const articleId = Number(id);

  const [article, setArticle] = useState(null);
  const [form, setForm] = useState(null);
  const [draftVersion, setDraftVersion] = useState(1);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [assets, setAssets] = useState([]);
  const [resolvedColleges, setResolvedColleges] = useState([]);
  const [resolvedCourses, setResolvedCourses] = useState([]);
  const [collegeQuery, setCollegeQuery] = useState("");
  const [collegeSuggestions, setCollegeSuggestions] = useState([]);
  const [courseQuery, setCourseQuery] = useState("");
  const [courseSuggestions, setCourseSuggestions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState("saved");
  const [conflictInfo, setConflictInfo] = useState(null);
  const [banner, setBanner] = useState({ type: "", text: "" });
  const [actionBusy, setActionBusy] = useState(false);

  // Modals
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectNote, setRejectNote] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [scheduleModal, setScheduleModal] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");
  const [scheduleTz, setScheduleTz] = useState("Asia/Kolkata");
  const [archiveModal, setArchiveModal] = useState(false);
  const [archiveReason, setArchiveReason] = useState("");

  const autosaveTimer = useRef(null);

  const loadWorkbench = useCallback(async () => {
    setLoading(true);
    try {
      const [artData, catRes, tagRes, authRes, assetRes] = await Promise.all([
        studioApi.getArticle(articleId),
        studioApi.listCategories(),
        studioApi.listTags(),
        studioApi.listAuthors(),
        studioApi.listAssets(),
      ]);
      setArticle(artData);
      const rev = artData.working_revision || artData.published_revision;
      setForm(buildDraftForm(artData, rev));
      setDraftVersion(rev?.draft_version || 1);
      setResolvedColleges(rev?.resolved_colleges || []);
      setResolvedCourses(rev?.resolved_courses || []);
      setCategories(catRes?.results || []);
      setTags(tagRes?.results || []);
      setAuthors(authRes?.results || []);
      setAssets(assetRes?.results || []);
      setSaveState("saved");
      setConflictInfo(null);
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Failed to load article." });
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    loadWorkbench();
  }, [loadWorkbench]);

  const activeRevision = article?.working_revision || article?.published_revision;
  const userRoles = user?.roles || [];
  const isSuperAdmin = Boolean(user?.is_superuser || userRoles.includes("super_admin") || userRoles.includes("cms_admin"));
  const canEditRole =
    isSuperAdmin ||
    userRoles.some((r) => ["content_writer", "content_manager", "seo_manager", "author"].includes(r));
  const isReviewer =
    isSuperAdmin ||
    userRoles.some((r) => ["data_reviewer", "content_manager", "publisher", "fact_reviewer"].includes(r));
  const isPublisher = isSuperAdmin || userRoles.includes("publisher");
  const legacyCompatible = canEditInLegacyEditor(activeRevision);
  const isEditable = Boolean(canEditRole && activeRevision && !activeRevision.is_frozen && legacyCompatible);

  const patchForm = (patch) => {
    if (!isEditable) return;
    setForm((prev) => ({ ...prev, ...patch }));
    setSaveState("dirty");
  };

  const executeSave = useCallback(
    async (explicitExpectedVersion = null) => {
      if (!article || !activeRevision || activeRevision.is_frozen || !form || !canEditInLegacyEditor(activeRevision)) {
        return false;
      }
      setSaveState("saving");
      setBanner({ type: "", text: "" });
      try {
        const payload = {
          ...form,
          category_id: form.category_id ? Number(form.category_id) : null,
          author_profile_id: form.author_profile_id ? Number(form.author_profile_id) : null,
          featured_asset_id: form.featured_asset_id ? Number(form.featured_asset_id) : null,
          expected_draft_version: explicitExpectedVersion ?? draftVersion,
        };
        const updated = await studioApi.saveRevision(article.id, activeRevision.id, payload);
        setDraftVersion(updated.draft_version);
        setArticle((prev) => ({ ...prev, working_revision: updated }));
        setResolvedColleges(updated.resolved_colleges || []);
        setResolvedCourses(updated.resolved_courses || []);
        setSaveState("saved");
        setConflictInfo(null);
        return true;
      } catch (err) {
        if (err.status === 409) {
          setSaveState("conflict");
          setConflictInfo(err.details || {});
        } else {
          setSaveState("failed");
          setBanner({ type: "error", text: err.message || "Save failed." });
        }
        return false;
      }
    },
    [article, activeRevision, form, draftVersion]
  );

  // Warn before unload on unsaved edits
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (saveState === "dirty") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  // Cmd+S Save Draft shortcut
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && isEditable) {
        e.preventDefault();
        executeSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isEditable, executeSave]);

  // Debounced autosave
  useEffect(() => {
    if (saveState !== "dirty" || !isEditable) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      executeSave();
    }, 2400);
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [saveState, isEditable, executeSave]);

  const handleStartWorkingDraft = async () => {
    setActionBusy(true);
    setBanner({ type: "", text: "" });
    try {
      await studioApi.createWorkingRevision(article.id, activeRevision?.id || null);
      await loadWorkbench();
      setBanner({ type: "success", text: "New working draft created safely. Live page remains untouched." });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSubmitReview = async () => {
    setActionBusy(true);
    setBanner({ type: "", text: "" });
    try {
      if (saveState === "dirty") {
        const ok = await executeSave();
        if (!ok) return;
      }
      await studioApi.submitRevision(article.id, activeRevision.id);
      await loadWorkbench();
      setBanner({ type: "success", text: "Revision frozen and submitted for fact review." });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handleApprove = async () => {
    setActionBusy(true);
    setBanner({ type: "", text: "" });
    try {
      await studioApi.approveRevision(article.id, activeRevision.id, "Approved in Editorial Studio", overrideReason);
      setOverrideReason("");
      await loadWorkbench();
      setBanner({ type: "success", text: "Snapshot approved. Ready for Publisher." });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectNote.trim()) return;
    setActionBusy(true);
    setBanner({ type: "", text: "" });
    try {
      await studioApi.requestChanges(article.id, activeRevision.id, rejectNote.trim(), overrideReason);
      setRejectModal(false);
      setRejectNote("");
      setOverrideReason("");
      await loadWorkbench();
      setBanner({ type: "success", text: "Changes requested. Fresh working draft unlocked for author." });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handlePublish = async () => {
    setActionBusy(true);
    setBanner({ type: "", text: "" });
    try {
      await studioApi.publishArticle(
        article.id,
        activeRevision.id,
        article.published_revision?.id || null,
        "",
        overrideReason
      );
      setOverrideReason("");
      await loadWorkbench();
      setBanner({ type: "success", text: "Revision published live! Cache & redirects updated atomically." });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handleSchedule = async (e) => {
    e.preventDefault();
    if (!scheduleAt) return;
    setActionBusy(true);
    setBanner({ type: "", text: "" });
    try {
      await studioApi.scheduleArticle(article.id, activeRevision.id, new Date(scheduleAt).toISOString(), scheduleTz);
      setScheduleModal(false);
      await loadWorkbench();
      setBanner({ type: "success", text: "Scheduled publication saved." });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handleArchive = async (e) => {
    e.preventDefault();
    if (!archiveReason.trim()) return;
    setActionBusy(true);
    try {
      await studioApi.archiveArticle(article.id, archiveReason.trim());
      setArchiveModal(false);
      setArchiveReason("");
      await loadWorkbench();
      setBanner({ type: "success", text: "Article archived from public delivery." });
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handlePreview = async (revId = activeRevision?.id) => {
    if (!revId) return;
    try {
      const res = await studioApi.createPreviewGrant(article.id, revId, 120);
      if (res?.preview_path) {
        window.open(res.preview_path, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Could not create preview link." });
    }
  };

  const handleToggleTag = (tagId) => {
    if (!isEditable) return;
    const exists = form.tag_ids.includes(tagId);
    patchForm({
      tag_ids: exists ? form.tag_ids.filter((t) => t !== tagId) : [...form.tag_ids, tagId],
    });
  };

  if (loading || !article || !form) {
    return <div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">Loading editorial workbench...</div>;
  }

  const contributors = new Set(
    [
      activeRevision?.created_by,
      activeRevision?.submitted_by,
      ...(activeRevision?.edited_by_user_ids || []),
    ].filter(Boolean)
  );
  const isSelfContributor = contributors.has(user?.id);
  const showOverrideBox =
    isSuperAdmin &&
    isSelfContributor &&
    ["IN_REVIEW", "APPROVED"].includes(activeRevision?.workflow_status || "");

  return (
    <div className="min-h-screen pb-20">
      {/* Top Sticky Action Bar */}
      <div className="sticky top-[64px] z-20 bg-[var(--cms-surface)]/95 backdrop-blur border-b border-[var(--cms-border)] px-5 lg:px-7 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link href="/studio/articles" className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B7349] hover:underline no-underline">
              <ArrowLeft className="w-4 h-4" /> Articles
            </Link>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${STATUS_BADGE_MAP[article.status] || "bg-gray-100"}`}>
              {article.status}
            </span>
            {activeRevision && (
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] text-[11px] font-semibold">
                v{activeRevision.revision_number} ({activeRevision.workflow_status})
              </span>
            )}
            {isEditable && (
              <span className="text-xs font-medium text-[var(--cms-text-muted)]">
                {saveState === "saving"
                  ? "Autosaving..."
                  : saveState === "dirty"
                  ? "Unsaved changes"
                  : saveState === "failed"
                  ? "Save failed"
                  : saveState === "conflict"
                  ? "Conflict detected!"
                  : `Saved (draft v${draftVersion})`}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeRevision && (
              <button type="button" onClick={() => handlePreview(activeRevision.id)} className="cms-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer">
                <Eye className="w-3.5 h-3.5" /> Private Preview
              </button>
            )}

            {isEditable && (
              <>
                <button type="button" disabled={actionBusy} onClick={() => executeSave()} className="cms-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer">
                  <Save className="w-3.5 h-3.5" /> Save Draft
                </button>
                <button type="button" disabled={actionBusy} onClick={handleSubmitReview} className="cms-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer">
                  <Send className="w-3.5 h-3.5" /> Submit for Review
                </button>
              </>
            )}

            {canEditRole && activeRevision?.is_frozen && article.status !== "ARCHIVED" && (
              <button type="button" disabled={actionBusy} onClick={handleStartWorkingDraft} className="cms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer">
                <FilePlus2 className="w-3.5 h-3.5" /> New Working Draft
              </button>
            )}

            {isReviewer && activeRevision?.workflow_status === "IN_REVIEW" && (
              <>
                <button type="button" disabled={actionBusy} onClick={() => setRejectModal(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer">
                  <XCircle className="w-3.5 h-3.5" /> Request Changes
                </button>
                <button type="button" disabled={actionBusy} onClick={handleApprove} className="cms-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve Snapshot
                </button>
              </>
            )}

            {isPublisher && activeRevision?.workflow_status === "APPROVED" && article.published_revision?.id !== activeRevision.id && (
              <>
                <button type="button" disabled={actionBusy} onClick={() => setScheduleModal(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer">
                  <CalendarClock className="w-3.5 h-3.5" /> Schedule
                </button>
                <button type="button" disabled={actionBusy} onClick={handlePublish} className="cms-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer">
                  <Globe className="w-3.5 h-3.5" /> Publish Now
                </button>
              </>
            )}

            {isPublisher && article.status === "PUBLISHED" && (
              <button type="button" disabled={actionBusy} onClick={() => setArchiveModal(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 text-rose-800 bg-rose-50 text-xs font-semibold cursor-pointer">
                <Archive className="w-3.5 h-3.5" /> Withdraw
              </button>
            )}

            {article.status === "ARCHIVED" && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={async () => {
                  await studioApi.reopenArticle(article.id, "Reopened in Studio");
                  await loadWorkbench();
                }}
                className="cms-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reopen Draft
              </button>
            )}
          </div>
        </div>
      </div>

      {!legacyCompatible && (
        <div className="max-w-[1440px] mx-auto px-5 lg:px-7 pt-4">
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Read-Only Compatibility Fallback:</strong> This revision contains Schema v3 rich text or structured formatting that Legacy Editor cannot preserve without data loss. Editing and saving are locked safely.
            </div>
            {article?.editor_v2?.can_use_v2 && (
              <Link
                href={`/studio/articles/${article.id}/edit`}
                className="cms-btn-primary px-3 py-1.5 text-xs no-underline"
              >
                Reopen in Article Editor V2
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="max-w-[1440px] mx-auto px-5 lg:px-7 pt-5 space-y-5">
        {banner.text && (
          <div className={`rounded-xl px-4 py-3 text-xs font-semibold border ${banner.type === "error" ? "bg-rose-50 border-rose-200 text-rose-900" : "bg-[#E8EEDC] border-[#C9D8B8] text-[#1E2B18]"}`}>
            {banner.text}
          </div>
        )}

        {conflictInfo && (
          <div className="rounded-xl border-2 border-rose-400 bg-rose-50 p-5 space-y-3 text-xs">
            <div className="flex items-center gap-2 text-rose-950 font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-700" />
              Concurrent Edit Conflict Detected (Your draft v{conflictInfo.client_draft_version} vs Server v{conflictInfo.server_draft_version})
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={loadWorkbench} className="cms-btn-secondary px-3 py-1.5 cursor-pointer">
                Discard Mine &amp; Reload Server v{conflictInfo.server_draft_version}
              </button>
              <button type="button" onClick={() => executeSave(conflictInfo.server_draft_version)} className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold cursor-pointer">
                Keep Mine &amp; Save Over v{conflictInfo.server_draft_version}
              </button>
            </div>
          </div>
        )}

        {activeRevision?.review_decision_note && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-xs text-amber-950">
            <span className="font-bold block uppercase tracking-wider mb-0.5">Reviewer Feedback</span>
            {activeRevision.review_decision_note}
          </div>
        )}

        {showOverrideBox && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
            <span className="font-bold text-amber-950">
              Super Admin Emergency Override Reason (logged &amp; alerts other Super Admins because you authored/edited/submitted this revision):
            </span>
            <input
              type="text"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Mandatory audit justification..."
              className="flex-1 px-3 py-1.5 cms-input"
            />
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8 space-y-5">
            <section className="cms-card p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Headline / Title</label>
                <input
                  disabled={!isEditable}
                  type="text"
                  value={form.title}
                  onChange={(e) => patchForm({ title: e.target.value })}
                  className="w-full px-3.5 py-2.5 cms-input text-base font-bold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Proposed Public Slug</label>
                  <input
                    disabled={!isEditable}
                    type="text"
                    value={form.proposed_slug}
                    onChange={(e) => patchForm({ proposed_slug: e.target.value })}
                    className="w-full px-3.5 py-2 cms-input font-mono text-xs"
                  />
                  {article.status === "PUBLISHED" && form.proposed_slug !== article.slug && (
                    <p className="text-[11px] text-amber-700 mt-1">
                      Publishing this rename auto-creates a 301 redirect: <code className="font-mono">{article.slug}</code> → <code className="font-mono">{form.proposed_slug}</code>.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Reading Time</label>
                  <input
                    disabled={!isEditable}
                    type="text"
                    value={form.reading_time}
                    onChange={(e) => patchForm({ reading_time: e.target.value })}
                    className="w-full px-3.5 py-2 cms-input text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Summary Description</label>
                <textarea
                  disabled={!isEditable}
                  rows={2}
                  value={form.description}
                  onChange={(e) => patchForm({ description: e.target.value })}
                  className="w-full px-3.5 py-2 cms-input text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Category</label>
                  <select disabled={!isEditable} value={form.category_id || ""} onChange={(e) => patchForm({ category_id: e.target.value })} className="w-full px-3 py-2 cms-input">
                    <option value="">Uncategorized</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Author Byline</label>
                  <select disabled={!isEditable} value={form.author_profile_id || ""} onChange={(e) => patchForm({ author_profile_id: e.target.value })} className="w-full px-3 py-2 cms-input">
                    <option value="">PathUp Editorial Team</option>
                    {authors.map((a) => <option key={a.id} value={a.id}>{a.display_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Featured Asset</label>
                  <select disabled={!isEditable} value={form.featured_asset_id || ""} onChange={(e) => patchForm({ featured_asset_id: e.target.value })} className="w-full px-3 py-2 cms-input">
                    <option value="">None / External URL</option>
                    {assets.map((a) => <option key={a.id} value={a.id}>{a.title} ({a.status})</option>)}
                  </select>
                </div>
              </div>

              {!form.featured_asset_id && (
                <div>
                  <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Featured Image URL (Fallback)</label>
                  <input disabled={!isEditable} type="text" value={form.featured_image_url} onChange={(e) => patchForm({ featured_image_url: e.target.value })} placeholder="https://..." className="w-full px-3.5 py-2 cms-input text-xs" />
                </div>
              )}

              <div>
                <div className="text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1.5">Tags</div>
                <div className="flex flex-wrap gap-1.5">
                  {tags.filter((t) => !t.merged_into).map((tag) => {
                    const selected = form.tag_ids.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        disabled={!isEditable}
                        onClick={() => handleToggleTag(tag.id)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                          selected ? "bg-[#46583B] text-white border-[#46583B]" : "bg-[var(--cms-surface-subtle)] border-[var(--cms-border)]"
                        }`}
                      >
                        #{tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Structured Block Editor */}
            <section className="cms-card p-6">
              <BlockEditor
                blocks={form.body_blocks}
                onChange={(nextBlocks) => patchForm({ body_blocks: nextBlocks })}
                assets={assets}
                disabled={!isEditable}
              />
            </section>

            {/* FAQs & Core Entity Links */}
            <section className="cms-card p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider">FAQs ({form.faqs.length})</h3>
                {isEditable && (
                  <button type="button" onClick={() => patchForm({ faqs: [...form.faqs, { question: "", answer: "" }] })} className="cms-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Add FAQ
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {form.faqs.map((faq, idx) => (
                  <div key={idx} className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3.5 space-y-2">
                    <div className="flex gap-2">
                      <input
                        disabled={!isEditable}
                        type="text"
                        value={faq.question}
                        onChange={(e) => patchForm({ faqs: form.faqs.map((f, i) => (i === idx ? { ...f, question: e.target.value } : f)) })}
                        placeholder="Question..."
                        className="flex-1 px-3 py-1.5 cms-input text-xs font-semibold"
                      />
                      {isEditable && (
                        <button type="button" onClick={() => patchForm({ faqs: form.faqs.filter((_, i) => i !== idx) })} className="p-1.5 text-rose-700 cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <textarea
                      disabled={!isEditable}
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => patchForm({ faqs: form.faqs.map((f, i) => (i === idx ? { ...f, answer: e.target.value } : f)) })}
                      placeholder="Clear, verifiable answer..."
                      className="w-full px-3 py-1.5 cms-input text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[var(--cms-border)] text-xs">
                <div>
                  <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1.5">
                    Linked Core Colleges ({form.related_college_ids.length})
                  </label>
                  {isEditable && (
                    <input
                      type="text"
                      value={collegeQuery}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setCollegeQuery(val);
                        if (val.trim().length >= 2) {
                          const res = await studioApi.searchCoreColleges(val.trim()).catch(() => ({ results: [] }));
                          setCollegeSuggestions(res.results || []);
                        } else {
                          setCollegeSuggestions([]);
                        }
                      }}
                      placeholder="Search Core colleges to link..."
                      className="w-full px-3 py-1.5 cms-input mb-2"
                    />
                  )}
                  {collegeSuggestions.length > 0 && (
                    <div className="max-h-32 overflow-y-auto border border-[var(--cms-border)] rounded-lg bg-white mb-2 divide-y">
                      {collegeSuggestions.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            if (!form.related_college_ids.includes(c.id)) {
                              patchForm({ related_college_ids: [...form.related_college_ids, c.id] });
                              setResolvedColleges((prev) => [...prev, { ...c, available: true }]);
                            }
                            setCollegeSuggestions([]);
                            setCollegeQuery("");
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-[var(--cms-active-surface)] cursor-pointer"
                        >
                          {c.name} ({c.city})
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {form.related_college_ids.map((cid) => {
                      const info = resolvedColleges.find((c) => c.id === cid);
                      return (
                        <span key={cid} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-semibold">
                          {info ? info.name : `College #${cid}`}
                          {isEditable && (
                            <button type="button" onClick={() => patchForm({ related_college_ids: form.related_college_ids.filter((x) => x !== cid) })} className="text-rose-700 font-bold ml-1 cursor-pointer">×</button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1.5">
                    Linked Core Courses ({form.related_course_ids.length})
                  </label>
                  {isEditable && (
                    <input
                      type="text"
                      value={courseQuery}
                      onChange={async (e) => {
                        const val = e.target.value;
                        setCourseQuery(val);
                        if (val.trim().length >= 2) {
                          const res = await studioApi.searchCoreCourses(val.trim()).catch(() => ({ results: [] }));
                          setCourseSuggestions(res.results || []);
                        } else {
                          setCourseSuggestions([]);
                        }
                      }}
                      placeholder="Search Core courses to link..."
                      className="w-full px-3 py-1.5 cms-input mb-2"
                    />
                  )}
                  {courseSuggestions.length > 0 && (
                    <div className="max-h-32 overflow-y-auto border border-[var(--cms-border)] rounded-lg bg-white mb-2 divide-y">
                      {courseSuggestions.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            if (!form.related_course_ids.includes(c.id)) {
                              patchForm({ related_course_ids: [...form.related_course_ids, c.id] });
                              setResolvedCourses((prev) => [...prev, { ...c, available: true }]);
                            }
                            setCourseSuggestions([]);
                            setCourseQuery("");
                          }}
                          className="w-full text-left px-3 py-1.5 hover:bg-[var(--cms-active-surface)] cursor-pointer"
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {form.related_course_ids.map((cid) => {
                      const info = resolvedCourses.find((c) => c.id === cid);
                      return (
                        <span key={cid} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-semibold">
                          {info ? info.name : `Course #${cid}`}
                          {isEditable && (
                            <button type="button" onClick={() => patchForm({ related_course_ids: form.related_course_ids.filter((x) => x !== cid) })} className="text-rose-700 font-bold ml-1 cursor-pointer">×</button>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="xl:col-span-4 xl:sticky xl:top-28">
            <GovernanceSidebar
              article={article}
              revision={activeRevision}
              bodyBlocks={form.body_blocks}
              userRoles={userRoles}
              isEditable={isEditable}
              seoFields={{
                title: form.title,
                description: form.description,
                proposed_slug: form.proposed_slug,
                seo_title: form.seo_title,
                seo_description: form.seo_description,
                canonical_path: form.canonical_path,
                noindex: form.noindex,
                focus_keyword: form.focus_keyword,
                related_keywords: form.related_keywords,
                schema_types: form.schema_types,
              }}
              onSeoChange={(patch) => patchForm(patch)}
              onRefresh={loadWorkbench}
              onCreatePreview={handlePreview}
              onRollback={async (revId, reason) => {
                await studioApi.rollbackArticle(article.id, revId, reason);
                await loadWorkbench();
                setBanner({ type: "success", text: "Content rolled back cleanly while preserving canonical slug & redirects." });
              }}
            />
          </div>
        </div>
      </div>

      {/* Request Changes Modal */}
      {rejectModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleReject} className="cms-card max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold">Request Revision Changes</h3>
            <textarea required rows={3} value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} placeholder="Explain evidence gaps or required corrections..." className="w-full px-3 py-2 cms-input text-xs" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectModal(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer">Return to Author</button>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Modal */}
      {scheduleModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSchedule} className="cms-card max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold">Schedule Publication</h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Date &amp; Time</label>
              <input required type="datetime-local" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} className="w-full px-3 py-2 cms-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Timezone</label>
              <select value={scheduleTz} onChange={(e) => setScheduleTz(e.target.value)} className="w-full px-3 py-2 cms-input text-xs">
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setScheduleModal(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-lg bg-violet-700 text-white text-xs font-semibold cursor-pointer">Confirm Schedule</button>
            </div>
          </form>
        </div>
      )}

      {/* Archive Modal */}
      {archiveModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleArchive} className="cms-card max-w-md w-full p-6 space-y-4">
            <h3 className="text-base font-bold">Withdraw / Archive Guide</h3>
            <p className="text-xs text-[var(--cms-text-muted)]">Removes guide from public delivery while retaining full revision &amp; audit history.</p>
            <textarea required rows={2} value={archiveReason} onChange={(e) => setArchiveReason(e.target.value)} placeholder="Mandatory withdrawal reason..." className="w-full px-3 py-2 cms-input text-xs" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setArchiveModal(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">Cancel</button>
              <button type="submit" disabled={actionBusy} className="px-4 py-2 rounded-lg bg-rose-700 text-white text-xs font-semibold cursor-pointer">Archive Guide</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function LegacyArticleEditor({ user }) {
  return <ArticleWorkbenchContent user={user} />;
}
