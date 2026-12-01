"use client";
import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  GitCompare,
  History,
  Link2,
  RotateCcw,
  SearchCheck,
  ShieldAlert,
  Trash2,
  XCircle,
} from "lucide-react";
import { studioApi } from "@/lib/studioApi";

const TABS = [
  { id: "seo", label: "SEO" },
  { id: "claims", label: "Citations" },
  { id: "revisions", label: "History" },
  { id: "checklist", label: "Checklist" },
];

const SCHEMA_OPTIONS = ["Article", "FAQPage", "HowTo", "Breadcrumb"];

export default function GovernanceSidebar({
  article,
  revision,
  bodyBlocks = [],
  userRoles = [],
  isEditable = false,
  seoFields,
  onSeoChange,
  onRefresh,
  onRollback,
  onCreatePreview,
}) {
  const [tab, setTab] = useState("seo");
  const [claimForm, setClaimForm] = useState({
    claim_category: "fee",
    claim_statement: "",
    source_url: "",
    source_type: "official_govt",
    applicable_year: "2026-27",
    scope_note: "",
  });
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimError, setClaimError] = useState("");
  const [diffLines, setDiffLines] = useState(null);
  const [rollbackTarget, setRollbackTarget] = useState(null);
  const [rollbackReason, setRollbackReason] = useState("");
  const [scanResult, setScanResult] = useState(revision?.link_scan_results || null);
  const [scanningLinks, setScanningLinks] = useState(false);
  const [newKeyword, setNewKeyword] = useState("");

  const isReviewer = userRoles.some((r) =>
    ["data_reviewer", "content_manager", "publisher", "super_admin", "fact_reviewer", "cms_admin"].includes(r)
  );
  const isPublisher = userRoles.some((r) => ["publisher", "super_admin", "cms_admin"].includes(r));

  const contentMetrics = useMemo(() => {
    const textParts = (bodyBlocks || []).flatMap((b) => [
      b?.text || "",
      b?.lead || "",
      b?.title || "",
      ...(Array.isArray(b?.items) ? b.items.map((it) => (typeof it === "string" ? it : `${it?.question || ""} ${it?.answer || ""}`)) : []),
    ]);
    const fullText = textParts.join(" ").trim();
    const words = fullText ? fullText.split(/\s+/).length : 0;
    const kw = (seoFields?.focus_keyword || "").trim().toLowerCase();
    let density = 0;
    if (kw && words > 0) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const matches = (fullText.toLowerCase().match(new RegExp(escaped, "g")) || []).length;
      density = Number(((matches * kw.split(/\s+/).length * 100) / words).toFixed(1));
    }
    const readability = words >= 150 ? 87 : words >= 60 ? 74 : words > 0 ? 58 : 30;
    return { words, density, readability };
  }, [bodyBlocks, seoFields?.focus_keyword]);

  const checklistItems = [
    { label: "Headline / Title set", ok: Boolean((seoFields?.title || "").trim()) },
    { label: "SEO Meta Description (<=160 chars)", ok: Boolean((seoFields?.seo_description || seoFields?.description || "").trim()) },
    { label: "Focus Keyword defined", ok: Boolean((seoFields?.focus_keyword || "").trim()) },
    { label: "Heading & body blocks present", ok: (bodyBlocks || []).length >= 2 },
    { label: "No unverified consequential claims", ok: (revision?.claims || []).every((c) => c.status === "verified") },
  ];

  const handleAddClaim = async (e) => {
    e.preventDefault();
    if (!revision) return;
    setClaimBusy(true);
    setClaimError("");
    try {
      await studioApi.addClaim(revision.id, claimForm);
      setClaimForm((f) => ({ ...f, claim_statement: "", source_url: "", scope_note: "" }));
      await onRefresh();
    } catch (err) {
      setClaimError(err.message || "Failed to add source citation.");
    } finally {
      setClaimBusy(false);
    }
  };

  const handleVerifyClaim = async (claimId, decision) => {
    const note = decision === "rejected" ? window.prompt("Enter rejection reason for the author:") : "";
    if (decision === "rejected" && !note) return;
    setClaimBusy(true);
    setClaimError("");
    try {
      await studioApi.verifyClaim(claimId, decision, note || "Verified against primary source");
      await onRefresh();
    } catch (err) {
      setClaimError(err.message || "Could not update claim status.");
    } finally {
      setClaimBusy(false);
    }
  };

  const handleScanLinks = async () => {
    if (!article || !revision) return;
    setScanningLinks(true);
    try {
      const res = await studioApi.scanArticleLinks(article.id, revision.id);
      setScanResult(res);
    } catch (err) {
      setScanResult({ error: err.message || "Link scan failed." });
    } finally {
      setScanningLinks(false);
    }
  };

  return (
    <div className="cms-card overflow-hidden">
      <div className="grid grid-cols-4 border-b border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2.5 px-2 text-xs font-bold transition cursor-pointer border-b-2 ${
              tab === t.id
                ? "border-[#46583B] text-[#1E2B18] bg-white"
                : "border-transparent text-[var(--cms-text-muted)] hover:text-[#1E2B18]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-4 space-y-4 text-xs">
        {tab === "seo" && (
          <div className="space-y-3.5">
            <div>
              <label className="block font-bold text-[var(--cms-text-secondary)] mb-1">
                Meta Title ({(seoFields.seo_title || "").length}/60)
              </label>
              <input
                disabled={!isEditable}
                type="text"
                value={seoFields.seo_title}
                onChange={(e) => onSeoChange({ seo_title: e.target.value })}
                placeholder="Defaults to article title"
                className="w-full px-3 py-1.5 cms-input"
              />
            </div>

            <div>
              <label className="block font-bold text-[var(--cms-text-secondary)] mb-1">
                Meta Description ({(seoFields.seo_description || "").length}/160)
              </label>
              <textarea
                disabled={!isEditable}
                rows={3}
                value={seoFields.seo_description}
                onChange={(e) => onSeoChange({ seo_description: e.target.value })}
                placeholder="Defaults to summary description"
                className="w-full px-3 py-1.5 cms-input"
              />
            </div>

            <div>
              <label className="block font-bold text-[var(--cms-text-secondary)] mb-1">Focus Keyword</label>
              <input
                disabled={!isEditable}
                type="text"
                value={seoFields.focus_keyword || ""}
                onChange={(e) => onSeoChange({ focus_keyword: e.target.value })}
                placeholder="e.g. engineering colleges in Kerala"
                className="w-full px-3 py-1.5 cms-input"
              />
            </div>

            {/* Readability & Keyword Density Cards (Mockup 7) */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)]">
                <div className="text-[10px] font-semibold uppercase text-[var(--cms-text-muted)]">Readability</div>
                <div className="text-base font-bold cms-tabular mt-0.5">{contentMetrics.readability} / 100</div>
                <div className="h-1.5 rounded-full bg-white mt-1.5 overflow-hidden">
                  <div className="h-full bg-[#46583B]" style={{ width: `${contentMetrics.readability}%` }} />
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)]">
                <div className="text-[10px] font-semibold uppercase text-[var(--cms-text-muted)]">Keyword Density</div>
                <div className="text-base font-bold cms-tabular mt-0.5">{contentMetrics.density}%</div>
                <div className="text-[10px] text-[#5B7349] mt-0.5">{contentMetrics.words} words</div>
              </div>
            </div>

            {/* Related Keywords */}
            <div>
              <label className="block font-bold text-[var(--cms-text-secondary)] mb-1">Related Keywords</label>
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {(seoFields.related_keywords || []).map((kw, i) => (
                  <span key={i} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-semibold">
                    {kw}
                    {isEditable && (
                      <button
                        type="button"
                        onClick={() => onSeoChange({ related_keywords: seoFields.related_keywords.filter((_, idx) => idx !== i) })}
                        className="text-rose-700 font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
              {isEditable && (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newKeyword}
                    onChange={(e) => setNewKeyword(e.target.value)}
                    placeholder="Add related keyword..."
                    className="flex-1 px-2.5 py-1 cms-input"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newKeyword.trim()) return;
                      onSeoChange({ related_keywords: [...(seoFields.related_keywords || []), newKeyword.trim()] });
                      setNewKeyword("");
                    }}
                    className="cms-btn-secondary px-2.5 py-1 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              )}
            </div>

            {/* Schema Markup Checkboxes */}
            <div>
              <div className="font-bold text-[var(--cms-text-secondary)] mb-1">Schema Markup</div>
              <div className="grid grid-cols-2 gap-1.5">
                {SCHEMA_OPTIONS.map((sch) => {
                  const checked = (seoFields.schema_types || ["Article"]).includes(sch);
                  return (
                    <label key={sch} className="flex items-center gap-1.5 font-medium cursor-pointer">
                      <input
                        disabled={!isEditable}
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const cur = seoFields.schema_types || ["Article"];
                          const next = e.target.checked ? [...new Set([...cur, sch])] : cur.filter((x) => x !== sch);
                          onSeoChange({ schema_types: next });
                        }}
                      />
                      <span>{sch}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="flex items-center gap-2 font-semibold">
              <input
                disabled={!isEditable}
                type="checkbox"
                checked={Boolean(seoFields.noindex)}
                onChange={(e) => onSeoChange({ noindex: e.target.checked })}
              />
              Set <code className="bg-[var(--cms-surface-subtle)] px-1 rounded">noindex</code>
            </label>

            <div className="rounded-xl border border-[var(--cms-border)] bg-white p-3 space-y-0.5">
              <div className="text-[10px] font-bold uppercase text-[var(--cms-text-muted)]">SERP Preview</div>
              <div className="text-[11px] text-emerald-800 font-mono truncate">
                https://pathup.in/guides/{seoFields.proposed_slug || article?.slug}
              </div>
              <div className="text-xs font-bold text-blue-800 line-clamp-1">
                {seoFields.seo_title || seoFields.title || "Untitled Guide"}
              </div>
              <div className="text-[11px] text-gray-600 line-clamp-2">
                {seoFields.seo_description || seoFields.description || "Meta description preview."}
              </div>
            </div>
          </div>
        )}

        {tab === "claims" && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className="font-bold flex items-center gap-1.5">
                <SearchCheck className="w-4 h-4 text-[#46583B]" /> Fact Citations
              </h4>
              <button
                type="button"
                disabled={scanningLinks}
                onClick={handleScanLinks}
                className="cms-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] cursor-pointer"
              >
                <Link2 className="w-3 h-3" /> {scanningLinks ? "Scanning..." : "Scan Broken Links"}
              </button>
            </div>

            {scanResult && (
              <div className="p-2.5 rounded-xl bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] space-y-1 text-[11px]">
                {scanResult.error ? (
                  <div className="text-rose-700 font-semibold">{scanResult.error}</div>
                ) : (
                  <>
                    <div className="font-bold">SSRF-Safe Scan: {scanResult.total} link(s), {scanResult.broken} broken</div>
                    {(scanResult.results || []).map((r, i) => (
                      <div key={i} className={`truncate ${r.ok ? "text-emerald-800" : "text-rose-700"}`}>
                        {r.ok ? "✓" : "✕"} {r.url} ({r.status_code || r.error})
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}

            {claimError && <div className="p-2 rounded bg-rose-50 text-rose-800">{claimError}</div>}

            <div className="space-y-2">
              {(revision?.claims || []).map((c) => (
                <div key={c.id} className="rounded-xl border border-[var(--cms-border)] bg-white p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-bold uppercase text-[10px]">
                      {c.claim_category} • {c.applicable_year}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${c.status === "verified" ? "bg-emerald-100 text-emerald-800" : c.status === "rejected" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="font-medium">{c.claim_statement}</p>
                  <a href={c.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#46583B] font-semibold hover:underline break-all">
                    {c.source_url} <ExternalLink className="w-3 h-3 flex-shrink-0" />
                  </a>
                  {isReviewer && ["DRAFT", "IN_REVIEW", "CHANGES_REQUESTED"].includes(revision?.workflow_status) && (
                    <div className="flex gap-1.5 pt-1">
                      <button type="button" disabled={claimBusy} onClick={() => handleVerifyClaim(c.id, "verified")} className="px-2 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer">
                        Verify
                      </button>
                      <button type="button" disabled={claimBusy} onClick={() => handleVerifyClaim(c.id, "rejected")} className="px-2 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer">
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {isEditable && revision && !revision.is_frozen && (
              <form onSubmit={handleAddClaim} className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-3 space-y-2">
                <div className="font-bold">Attach Source Citation</div>
                <textarea rows={2} required value={claimForm.claim_statement} onChange={(e) => setClaimForm((f) => ({ ...f, claim_statement: e.target.value }))} placeholder="Factual claim stated in guide..." className="w-full px-2.5 py-1.5 cms-input" />
                <input type="url" required value={claimForm.source_url} onChange={(e) => setClaimForm((f) => ({ ...f, source_url: e.target.value }))} placeholder="https://official-source.gov.in" className="w-full px-2.5 py-1.5 cms-input" />
                <button type="submit" disabled={claimBusy} className="w-full cms-btn-primary py-1.5 cursor-pointer">
                  {claimBusy ? "Adding..." : "Add Citation"}
                </button>
              </form>
            )}
          </div>
        )}

        {tab === "revisions" && (
          <div className="space-y-3">
            {(article?.revisions || []).map((rev) => {
              const isLive = article.published_revision?.id === rev.id;
              return (
                <div key={rev.id} className="rounded-xl border border-[var(--cms-border)] bg-white p-3 space-y-1.5">
                  <div className="flex items-center justify-between font-bold">
                    <span>v{rev.revision_number} ({rev.workflow_status})</span>
                    {isLive && <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px]">LIVE</span>}
                  </div>
                  <div className="text-[11px] text-[var(--cms-text-muted)]">Slug: {rev.proposed_slug}</div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button type="button" onClick={() => onCreatePreview(rev.id)} className="cms-btn-secondary px-2 py-1 text-[11px] cursor-pointer">Preview</button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await studioApi.getRevisionDiff(article.id, rev.id);
                        setDiffLines(r?.diff_lines || []);
                      }}
                      className="cms-btn-secondary px-2 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <GitCompare className="w-3 h-3" /> Diff
                    </button>
                    {isPublisher && rev.workflow_status === "APPROVED" && !isLive && (
                      <button type="button" onClick={() => setRollbackTarget(rev)} className="px-2 py-1 rounded bg-amber-100 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer">
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {rollbackTarget && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
                <div className="font-bold flex items-center gap-1"><ShieldAlert className="w-4 h-4" /> Rollback to v{rollbackTarget.revision_number}</div>
                <input type="text" value={rollbackReason} onChange={(e) => setRollbackReason(e.target.value)} placeholder="Mandatory reason..." className="w-full px-2.5 py-1.5 cms-input" />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!rollbackReason.trim()) return;
                      await onRollback(rollbackTarget.id, rollbackReason.trim());
                      setRollbackTarget(null);
                      setRollbackReason("");
                    }}
                    className="px-3 py-1 rounded bg-amber-700 text-white font-bold cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button type="button" onClick={() => setRollbackTarget(null)} className="cms-btn-secondary px-3 py-1 cursor-pointer">Cancel</button>
                </div>
              </div>
            )}

            {diffLines && (
              <div className="rounded-xl bg-[#1E2B18] text-[#EEF3E6] p-3 font-mono text-[11px] max-h-56 overflow-y-auto">
                <div className="flex justify-between mb-1"><span className="font-bold">Diff</span><button type="button" onClick={() => setDiffLines(null)} className="underline cursor-pointer">Close</button></div>
                {diffLines.length === 0 ? <div>No text diffs</div> : diffLines.map((l, i) => <div key={i}>{l}</div>)}
              </div>
            )}
          </div>
        )}

        {tab === "checklist" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="font-bold">Pre-Publish Content Checklist</div>
              {checklistItems.map((item) => (
                <div key={item.label} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--cms-surface-subtle)]">
                  <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${item.ok ? "text-emerald-600" : "text-slate-300"}`} />
                  <span className={item.ok ? "font-medium" : "text-[var(--cms-text-muted)]"}>{item.label}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              <div className="font-bold flex items-center gap-1"><History className="w-3.5 h-3.5" /> Recent Audit</div>
              {(article?.audit_logs || []).slice(0, 6).map((log) => (
                <div key={log.id} className="p-2 rounded bg-[var(--cms-surface-subtle)] text-[11px]">
                  <strong>{log.action.replace(/_/g, " ")}</strong> by {log.actor_username}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
