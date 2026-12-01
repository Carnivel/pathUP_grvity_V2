"use client";

import React, { useMemo, useState } from "react";
import { Monitor, SearchCheck, Smartphone, XCircle } from "lucide-react";
import { computeBodyWordCount } from "../pathupBlockAdapter";

const SCHEMA_OPTIONS = ["Article", "FAQPage", "Breadcrumb", "HowTo"];

export default function SeoTab({
  article,
  revision,
  form,
  isEditable,
  userRoles = [],
  isSuperAdmin = false,
  assetsById = {},
  onPickMedia,
  onPatchForm,
  onScanLinks,
}) {
  const [serpMode, setSerpMode] = useState("desktop");
  const [scanning, setScanning] = useState(false);

  const canManageCriticalSeo =
    isSuperAdmin ||
    userRoles.some((r) => ["seo_manager", "content_manager", "publisher"].includes(r));

  const effTitle = (form?.seo_title || form?.title || "Untitled Guide").trim();
  const effDesc = (form?.seo_description || form?.description || "Discover verified colleges, fees, cutoffs, and career pathways on PathUp.").trim();
  const effSlug = form?.proposed_slug || article?.slug || "article-slug";

  const wordCount = useMemo(
    () => computeBodyWordCount(form?.body_blocks || [], form?.faqs || []),
    [form?.body_blocks, form?.faqs]
  );

  // Purely informational guidance — never a hard publish requirement
  const focusKw = (form?.focus_keyword || "").trim().toLowerCase();
  const keywordHits = useMemo(() => {
    if (!focusKw) return null;
    const corpus = `${effTitle} ${effDesc} ${(form?.body_blocks || [])
      .map((b) => [b.text, b.title, ...(b.items || [])].filter(Boolean).join(" "))
      .join(" ")}`.toLowerCase();
    return corpus.split(focusKw).length - 1;
  }, [focusKw, effTitle, effDesc, form?.body_blocks]);

  return (
    <div className="space-y-4 text-xs">
      {/* Live SERP Snippet Preview */}
      <div className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-bg)] p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--cms-text-muted)]">
            Search Snippet Preview
          </span>
          <div className="inline-flex rounded-md border border-[var(--cms-border)] overflow-hidden">
            <button
              type="button"
              onClick={() => setSerpMode("desktop")}
              aria-label="Desktop preview"
              className={`px-2 py-0.5 cursor-pointer ${serpMode === "desktop" ? "bg-[#46583b] text-white" : "bg-[var(--cms-surface)]"}`}
            >
              <Monitor className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setSerpMode("mobile")}
              aria-label="Mobile preview"
              className={`px-2 py-0.5 cursor-pointer ${serpMode === "mobile" ? "bg-[#46583b] text-white" : "bg-[var(--cms-surface)]"}`}
            >
              <Smartphone className="w-3 h-3" />
            </button>
          </div>
        </div>
        <div className={`rounded-lg bg-white p-2.5 border border-slate-200 ${serpMode === "mobile" ? "max-w-[270px]" : ""}`}>
          <div className="text-[11px] text-emerald-800 truncate">
            https://pathup.in/guides/{effSlug}
          </div>
          <div className="text-[13px] font-semibold text-blue-700 leading-snug line-clamp-2 mt-0.5">
            {effTitle.slice(0, serpMode === "mobile" ? 56 : 65)}
          </div>
          <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5 leading-snug">
            {effDesc.slice(0, serpMode === "mobile" ? 120 : 160)}
          </div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="font-semibold text-[var(--cms-text-secondary)]">SEO Title</label>
          <span className={`text-[10px] cms-tabular ${effTitle.length > 60 ? "text-amber-700 font-semibold" : "text-[var(--cms-text-muted)]"}`}>
            {effTitle.length} / 60
          </span>
        </div>
        <input
          type="text"
          disabled={!isEditable}
          value={form?.seo_title || ""}
          onChange={(e) => onPatchForm({ seo_title: e.target.value })}
          placeholder="Custom SEO title (optional; falls back to headline)"
          className="w-full px-2.5 py-1.5 cms-input"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="font-semibold text-[var(--cms-text-secondary)]">Meta Description</label>
          <span className={`text-[10px] cms-tabular ${effDesc.length > 160 ? "text-amber-700 font-semibold" : "text-[var(--cms-text-muted)]"}`}>
            {effDesc.length} / 160
          </span>
        </div>
        <textarea
          rows={3}
          disabled={!isEditable}
          value={form?.seo_description || ""}
          onChange={(e) => onPatchForm({ seo_description: e.target.value })}
          placeholder="Compelling meta description (optional)"
          className="w-full px-2.5 py-1.5 cms-input"
        />
      </div>

      <div>
        <label className="block font-semibold text-[var(--cms-text-secondary)] mb-1">Focus Keyword (Informational)</label>
        <input
          type="text"
          disabled={!isEditable}
          value={form?.focus_keyword || ""}
          onChange={(e) => onPatchForm({ focus_keyword: e.target.value })}
          placeholder="e.g. engineering colleges in kerala"
          className="w-full px-2.5 py-1.5 cms-input"
        />
        {focusKw && (
          <div className="text-[10px] text-[var(--cms-text-muted)] mt-1">
            Keyword mentions: <strong>{keywordHits}</strong> across {wordCount} words (informational guidance only).
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="font-semibold text-[var(--cms-text-secondary)]">Canonical Path</label>
          {!canManageCriticalSeo && <span className="text-[10px] text-[var(--cms-text-muted)]">SEO Role</span>}
        </div>
        <input
          type="text"
          disabled={!isEditable || !canManageCriticalSeo}
          value={form?.canonical_path || ""}
          onChange={(e) => onPatchForm({ canonical_path: e.target.value })}
          placeholder={`/guides/${effSlug}`}
          className="w-full px-2.5 py-1.5 cms-input font-mono"
        />
      </div>

      <div className="space-y-1.5">
        <div className="font-semibold text-[var(--cms-text-secondary)]">Structured JSON-LD Types</div>
        <div className="flex flex-wrap gap-1.5">
          {SCHEMA_OPTIONS.map((sch) => {
            const active = (form?.schema_types || ["Article"]).includes(sch);
            return (
              <button
                key={sch}
                type="button"
                disabled={!isEditable}
                onClick={() => {
                  const cur = Array.isArray(form?.schema_types) ? form.schema_types : ["Article"];
                  onPatchForm({
                    schema_types: active ? cur.filter((x) => x !== sch) : [...cur, sch],
                  });
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                  active ? "bg-[#e8eedc] border-[#5b7349] text-[#1e2b18]" : "border-[var(--cms-border)]"
                }`}
              >
                {sch}
              </button>
            );
          })}
        </div>
      </div>

      <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
        <div>
          <div className="font-semibold text-[var(--cms-text-primary)]">Search Engine Noindex</div>
          <div className="text-[10px] text-[var(--cms-text-muted)]">
            {canManageCriticalSeo ? "Prevent search indexing when published" : "Restricted to SEO Manager / Publisher"}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          disabled={!isEditable || !canManageCriticalSeo}
          aria-checked={Boolean(form?.noindex)}
          data-checked={Boolean(form?.noindex)}
          onClick={() => onPatchForm({ noindex: !form?.noindex })}
          className="cms-switch"
        >
          <span className="cms-switch-thumb" />
        </button>
      </label>

      <div className="pt-2 border-t border-[var(--cms-border)] space-y-2.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--cms-text-muted)]">
          Social Card (OpenGraph) Overrides
        </div>
        <div>
          <label className="block font-semibold text-[var(--cms-text-secondary)] mb-1">OG Title</label>
          <input
            type="text"
            disabled={!isEditable}
            value={form?.og_title || ""}
            onChange={(e) => onPatchForm({ og_title: e.target.value })}
            placeholder="Social share title (falls back to SEO title)"
            className="w-full px-2.5 py-1.5 cms-input"
          />
        </div>
        <div>
          <label className="block font-semibold text-[var(--cms-text-secondary)] mb-1">OG Description</label>
          <textarea
            rows={2}
            disabled={!isEditable}
            value={form?.og_description || ""}
            onChange={(e) => onPatchForm({ og_description: e.target.value })}
            placeholder="Social share summary (falls back to meta description)"
            className="w-full px-2.5 py-1.5 cms-input"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[var(--cms-text-secondary)] truncate">
            {form?.og_image_asset_id
              ? `OG Image: ${assetsById[form.og_image_asset_id]?.title || `#${form.og_image_asset_id}`}`
              : "OG Image: Uses Featured Image"}
          </span>
          {isEditable && onPickMedia && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onPickMedia((asset) => onPatchForm({ og_image_asset_id: asset.id }))}
                className="cms-btn-secondary px-2 py-0.5 text-[10px] cursor-pointer"
              >
                {form?.og_image_asset_id ? "Change" : "Choose Image"}
              </button>
              {form?.og_image_asset_id && (
                <button
                  type="button"
                  onClick={() => onPatchForm({ og_image_asset_id: null })}
                  className="text-[10px] text-rose-700 hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Social Card Preview</div>
          <div className="font-bold text-slate-900 line-clamp-1">{form?.og_title || effTitle}</div>
          <div className="text-[11px] text-slate-600 line-clamp-2">{form?.og_description || effDesc}</div>
        </div>
      </div>

      {article?.id && (
        <div className="pt-2 border-t border-[var(--cms-border)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--cms-text-secondary)]">Outbound Link Scanner</span>
            <button
              type="button"
              disabled={scanning}
              onClick={async () => {
                setScanning(true);
                try {
                  await onScanLinks?.();
                } finally {
                  setScanning(false);
                }
              }}
              className="cms-btn-secondary px-2.5 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer"
            >
              <SearchCheck className="w-3.5 h-3.5" /> {scanning ? "Scanning..." : "Scan Links"}
            </button>
          </div>
          {revision?.link_scan_results?.total !== undefined && (
            <div className="rounded-lg bg-[var(--cms-surface-subtle)] p-2.5 space-y-1 text-[11px]">
              <div>
                Checked <strong>{revision.link_scan_results.total}</strong> link(s) —{" "}
                <span className={revision.link_scan_results.broken > 0 ? "text-rose-700 font-bold" : "text-emerald-700 font-semibold"}>
                  {revision.link_scan_results.broken} broken
                </span>
              </div>
              {(revision.link_scan_results.results || [])
                .filter((r) => !r.ok)
                .map((r, i) => (
                  <div key={i} className="text-rose-700 flex items-center gap-1 truncate">
                    <XCircle className="w-3 h-3 flex-shrink-0" /> {r.url} ({r.reason || r.status_code})
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
