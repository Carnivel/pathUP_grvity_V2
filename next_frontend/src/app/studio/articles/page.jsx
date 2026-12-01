"use client";
import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Calendar,
  Copy,
  FileEdit,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import StudioShell, { STATUS_BADGE_MAP } from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

const STATUS_TABS = [
  { key: "ALL", label: "All" },
  { key: "DRAFT", label: "Drafts" },
  { key: "IN_REVIEW", label: "In Review" },
  { key: "CHANGES_REQUESTED", label: "Needs Update" },
  { key: "APPROVED", label: "Approved" },
  { key: "SCHEDULED", label: "Scheduled" },
  { key: "PUBLISHED", label: "Published" },
  { key: "TRASH", label: "Trash" },
];

const CONTENT_TYPES = [
  { value: "guide", label: "Educational Guide" },
  { value: "comparison", label: "Course / College Comparison" },
  { value: "exam_explainer", label: "Entrance Exam Explainer" },
  { value: "admission_timeline", label: "Admissions Timeline" },
  { value: "scholarship_guide", label: "Scholarship Guide" },
  { value: "announcement", label: "News & Announcement" },
];

function ArticlesWorkspaceInner({ user }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatus = (searchParams.get("status") || "ALL").toUpperCase();
  const editorV2Enabled = user?.editor_v2?.can_use_v2 !== false;
  const openNewInitially = !editorV2Enabled && searchParams.get("new") === "1";

  const [counts, setCounts] = useState({});
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [statusFilter, setStatusFilter] = useState(
    STATUS_TABS.some((t) => t.key === initialStatus) ? initialStatus : "ALL"
  );
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showNewModal, setShowNewModal] = useState(openNewInitially);

  const [newForm, setNewForm] = useState({
    title: "",
    slug: "",
    description: "",
    content_type: "guide",
    category_id: "",
    brief_notes: "",
    due_date: "",
  });
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (statusFilter === "TRASH") {
        qs.set("trashed", "true");
      } else if (statusFilter !== "ALL") {
        qs.set("status", statusFilter);
      }
      if (categoryFilter) qs.set("category_id", categoryFilter);
      if (stateFilter) qs.set("state", stateFilter);
      if (search.trim()) qs.set("q", search.trim());
      qs.set("limit", "50");

      const [dashRes, listRes, catRes] = await Promise.all([
        studioApi.dashboard(),
        studioApi.listArticles(qs.toString()),
        studioApi.listCategories(),
      ]);
      setCounts(dashRes?.counts || {});
      setArticles(listRes?.results || []);
      setCategories(catRes?.results || []);
    } catch (err) {
      setError(err.message || "Failed to load editorial workspace.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, stateFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const canCreate = (user.roles || []).some((r) =>
    ["content_writer", "content_manager", "seo_manager", "super_admin", "author", "cms_admin"].includes(r)
  );

  const handleCreateArticle = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      const payload = {
        ...newForm,
        category_id: newForm.category_id ? Number(newForm.category_id) : null,
        due_date: newForm.due_date || null,
        body_blocks: [
          { type: "section_heading", level: 2, text: "Overview" },
          { type: "paragraph", text: newForm.description || "Draft introduction paragraph." },
        ],
      };
      const created = await studioApi.createArticle(payload);
      setShowNewModal(false);
      router.push(`/studio/articles/${created.id}/edit`);
    } catch (err) {
      setError(err.message || "Could not create article.");
    } finally {
      setCreating(false);
    }
  };

  const totalPipeline =
    (counts.DRAFT || 0) + (counts.IN_REVIEW || 0) + (counts.APPROVED || 0) + (counts.SCHEDULED || 0) || 1;
  const scheduledArticles = articles.filter((a) => a.status === "SCHEDULED" && a.scheduled_publish_at).slice(0, 4);

  return (
    <div className="p-5 lg:p-7 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Articles</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Manage blog and SEO articles — create, edit, schedule, and optimize content across 22 structured block types.
          </p>
        </div>
        {canCreate &&
          (editorV2Enabled ? (
            <Link
              href="/studio/articles/new"
              className="cms-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs no-underline cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Article
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="cms-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Article
            </button>
          ))}
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 font-medium">
          {error}
        </div>
      )}

      {/* 4-Card KPI Strip (Mockup 6) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { key: "DRAFT", label: "Drafts", value: counts.DRAFT ?? 0 },
          { key: "SCHEDULED", label: "Scheduled", value: counts.SCHEDULED ?? 0 },
          { key: "PUBLISHED", label: "Published", value: counts.PUBLISHED ?? 0 },
          { key: "CHANGES_REQUESTED", label: "Needs Update", value: counts.CHANGES_REQUESTED ?? 0 },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setStatusFilter(card.key)}
            className={`text-left rounded-xl p-4 border transition cursor-pointer ${
              statusFilter === card.key
                ? "bg-[#46583B] text-white border-[#46583B] shadow-sm"
                : "cms-card hover:border-[#A3B18A]"
            }`}
          >
            <div className={`text-xs font-semibold ${statusFilter === card.key ? "text-[#DCE6D0]" : "text-[var(--cms-text-muted)]"}`}>
              {card.label}
            </div>
            <div className="text-2xl font-bold cms-tabular mt-1">{card.value}</div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-9 space-y-4">
          {/* Filters */}
          <div className="cms-card p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                    statusFilter === tab.key
                      ? "bg-[#E8EEDC] text-[#1E2B18] border border-[#C9D8B8]"
                      : "bg-transparent text-[var(--cms-text-secondary)] border border-[var(--cms-border)] hover:bg-[var(--cms-surface-subtle)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search articles by title or slug..."
                  className="w-full pl-9 pr-3 py-1.5 cms-input"
                />
              </div>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 py-1.5 cms-input">
                <option value="">Category: All</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="px-3 py-1.5 cms-input">
                <option value="">State: All Regions</option>
                <option value="Kerala">Kerala</option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamil Nadu">Tamil Nadu</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="cms-card overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">Loading articles...</div>
            ) : articles.length === 0 ? (
              <div className="p-12 text-center text-xs text-[var(--cms-text-muted)]">No articles found in this view.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] uppercase tracking-wider text-[10px] text-[var(--cms-text-secondary)]">
                      <th className="px-4 py-3 font-bold">Article Title</th>
                      <th className="px-3 py-3 font-bold">Category</th>
                      <th className="px-3 py-3 font-bold">Author</th>
                      <th className="px-3 py-3 font-bold">SEO Score</th>
                      <th className="px-3 py-3 font-bold">Status</th>
                      <th className="px-3 py-3 font-bold">Updated</th>
                      <th className="px-4 py-3 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cms-border)]">
                    {articles.map((art) => (
                      <tr key={art.id} className="hover:bg-[var(--cms-surface-subtle)]/55 transition">
                        <td className="px-4 py-3">
                          <Link href={`/studio/articles/${art.id}/edit`} className="font-bold text-sm text-inherit hover:text-[#5B7349] block no-underline">
                            {art.title}
                          </Link>
                          <span className="text-[11px] text-[var(--cms-text-muted)] font-mono">/guides/{art.slug}</span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-semibold">
                            {art.category_name || "Uncategorized"}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-medium">{art.author_name || art.owner_username || "—"}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-bold cms-tabular w-6">{art.seo_score ?? 0}</span>
                            <div className="w-14 h-1.5 rounded-full bg-[var(--cms-surface-subtle)] overflow-hidden">
                              <div className="h-full bg-[#46583B]" style={{ width: `${art.seo_score ?? 0}%` }} />
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${STATUS_BADGE_MAP[art.status] || "bg-gray-100"}`}>
                            {art.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-[var(--cms-text-muted)]">
                          {new Date(art.updated_at).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {statusFilter === "TRASH" ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await studioApi.restoreArticle(art.id);
                                  await loadData();
                                }}
                                className="cms-btn-secondary px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <RotateCcw className="w-3.5 h-3.5 shrink-0" /> Restore
                              </button>
                            ) : (
                              <>
                                <Link
                                  href={`/studio/articles/${art.id}/edit`}
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-[var(--cms-surface-subtle)] text-[#46583B] shrink-0"
                                  title="Edit"
                                  aria-label={`Edit ${art.title}`}
                                >
                                  <FileEdit className="w-4 h-4 shrink-0" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const copy = await studioApi.duplicateArticle(art.id);
                                    router.push(`/studio/articles/${copy.id}/edit`);
                                  }}
                                  className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-[var(--cms-surface-subtle)] text-[var(--cms-text-secondary)] cursor-pointer shrink-0"
                                  title="Duplicate article"
                                  aria-label={`Duplicate ${art.title}`}
                                >
                                  <Copy className="w-4 h-4 shrink-0" />
                                </button>
                                {art.status !== "PUBLISHED" && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await studioApi.trashArticle(art.id, "Moved to Trash from Articles list");
                                      await loadData();
                                    }}
                                    className="inline-flex items-center justify-center w-7 h-7 rounded-md hover:bg-rose-50 text-rose-700 cursor-pointer shrink-0"
                                    title="Move to Trash"
                                    aria-label={`Move ${art.title} to Trash`}
                                  >
                                    <Trash2 className="w-4 h-4 shrink-0" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Rail: Content Pipeline + Upcoming Scheduled Posts (Mockup 6) */}
        <aside className="xl:col-span-3 space-y-4 text-xs">
          <div className="cms-card p-4 space-y-3">
            <div className="font-bold flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#46583B]" /> Content Pipeline
            </div>
            {[
              { label: "In Writing (Draft)", val: counts.DRAFT || 0 },
              { label: "In Review", val: counts.IN_REVIEW || 0 },
              { label: "Ready to Publish", val: counts.APPROVED || 0 },
              { label: "Scheduled", val: counts.SCHEDULED || 0 },
            ].map((stage) => {
              const pct = Math.round((stage.val / totalPipeline) * 100);
              return (
                <div key={stage.label} className="space-y-1">
                  <div className="flex justify-between font-semibold">
                    <span>{stage.label}</span>
                    <span className="cms-tabular">{stage.val} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--cms-surface-subtle)] overflow-hidden">
                    <div className="h-full bg-[#46583B]" style={{ width: `${Math.max(5, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cms-card p-4 space-y-2.5">
            <div className="font-bold flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#46583B]" /> Upcoming Scheduled Posts
            </div>
            {scheduledArticles.length === 0 ? (
              <p className="text-[11px] text-[var(--cms-text-muted)]">No scheduled articles queued.</p>
            ) : (
              scheduledArticles.map((sa) => (
                <Link key={sa.id} href={`/studio/articles/${sa.id}/edit`} className="block p-2.5 rounded-lg bg-[var(--cms-surface-subtle)] hover:bg-[var(--cms-active-surface)] no-underline text-inherit">
                  <div className="font-semibold truncate">{sa.title}</div>
                  <div className="text-[11px] text-violet-800 mt-0.5">{new Date(sa.scheduled_publish_at).toLocaleString("en-IN")}</div>
                </Link>
              ))
            )}
          </div>
        </aside>
      </div>

      {/* New Article Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <div className="cms-card max-w-lg w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Create New Editorial Article</h2>
              <button type="button" onClick={() => setShowNewModal(false)} className="p-1.5 rounded-lg hover:bg-[var(--cms-surface-subtle)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateArticle} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold uppercase mb-1">Article Title</label>
                <input type="text" required value={newForm.title} onChange={(e) => setNewForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Best B.Tech Colleges in Kerala 2026" className="w-full px-3.5 py-2 cms-input" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase mb-1">URL Slug (optional)</label>
                  <input type="text" value={newForm.slug} onChange={(e) => setNewForm((f) => ({ ...f, slug: e.target.value }))} placeholder="auto-generated" className="w-full px-3.5 py-2 cms-input font-mono" />
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1">Content Type</label>
                  <select value={newForm.content_type} onChange={(e) => setNewForm((f) => ({ ...f, content_type: e.target.value }))} className="w-full px-3.5 py-2 cms-input">
                    {CONTENT_TYPES.map((ct) => <option key={ct.value} value={ct.value}>{ct.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold uppercase mb-1">Category</label>
                  <select value={newForm.category_id} onChange={(e) => setNewForm((f) => ({ ...f, category_id: e.target.value }))} className="w-full px-3.5 py-2 cms-input">
                    <option value="">Select category...</option>
                    {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold uppercase mb-1">Target Due Date</label>
                  <input type="date" value={newForm.due_date} onChange={(e) => setNewForm((f) => ({ ...f, due_date: e.target.value }))} className="w-full px-3.5 py-2 cms-input" />
                </div>
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">Summary Description</label>
                <textarea rows={2} value={newForm.description} onChange={(e) => setNewForm((f) => ({ ...f, description: e.target.value }))} className="w-full px-3.5 py-2 cms-input" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewModal(false)} className="cms-btn-secondary px-4 py-2 cursor-pointer">Cancel</button>
                <button type="submit" disabled={creating} className="cms-btn-primary px-5 py-2 cursor-pointer">{creating ? "Creating..." : "Create Draft →"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudioArticlesListPage() {
  return (
    <StudioShell>
      {({ user }) => (
        <Suspense fallback={<div className="p-8 text-center text-xs">Loading articles...</div>}>
          <ArticlesWorkspaceInner user={user} />
        </Suspense>
      )}
    </StudioShell>
  );
}
