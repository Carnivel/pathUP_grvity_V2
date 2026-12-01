"use client";

import React, { useState } from "react";
import { CheckCircle2, ExternalLink, Plus, Trash2, XCircle } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

const CLAIM_CATEGORIES = [
  { value: "fee", label: "Tuition / Fee" },
  { value: "eligibility", label: "Eligibility Rule" },
  { value: "deadline", label: "Admission / Exam Deadline" },
  { value: "accreditation", label: "Accreditation / Ranking" },
  { value: "cutoff", label: "Cutoff / Rank" },
  { value: "general", label: "General Factual Claim" },
];

const SOURCE_TYPES = [
  { value: "official_govt", label: "Official Govt / Counseling Portal" },
  { value: "university_prospectus", label: "University / College Prospectus" },
  { value: "exam_authority", label: "Exam Conducting Body" },
  { value: "college_website", label: "Official College Website" },
  { value: "regulatory_body", label: "Regulatory Body (AICTE/UGC/NAAC)" },
  { value: "other", label: "Other Primary Source" },
];

export default function SourcesTab({
  revision,
  isEditable,
  isReviewer,
  onInsertCiteMark,
  onPickMedia,
  onRefresh,
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    claim_category: "general",
    claim_statement: "",
    source_url: "",
    source_type: "official_govt",
    source_publisher: "",
    accessed_at: "",
    supporting_asset: null,
    supporting_asset_title: "",
    applicable_year: "2026-27",
    scope_note: "",
  });

  const claims = revision?.claims || [];

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!revision?.id) return;
    setBusy(true);
    setErr("");
    try {
      await studioApi.addClaim(revision.id, {
        claim_category: form.claim_category,
        claim_statement: form.claim_statement,
        source_url: form.source_url,
        source_type: form.source_type,
        source_publisher: form.source_publisher,
        accessed_at: form.accessed_at || null,
        supporting_asset: form.supporting_asset || null,
        applicable_year: form.applicable_year,
        scope_note: form.scope_note,
      });
      setForm((prev) => ({
        ...prev,
        claim_statement: "",
        source_url: "",
        source_publisher: "",
        accessed_at: "",
        supporting_asset: null,
        supporting_asset_title: "",
        scope_note: "",
      }));
      await onRefresh?.();
    } catch (error) {
      setErr(error?.message || "Could not save claim evidence.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {!revision?.id ? (
        <div className="rounded-xl bg-[var(--cms-surface-subtle)] p-4 text-[11px] text-[var(--cms-text-muted)]">
          Start typing your article title or content first so the draft revision is initialized, then attach verified citations.
        </div>
      ) : (
        <>
          {err && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">{err}</div>}

          {claims.length === 0 ? (
            <div className="rounded-xl bg-[var(--cms-surface-subtle)] p-3.5 text-[11px] text-[var(--cms-text-muted)]">
              No fact claims attached to revision v{revision.revision_number} yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {claims.map((c) => (
                <div key={c.id} className="rounded-xl border border-[var(--cms-border)] p-3 space-y-1.5 bg-[var(--cms-surface)]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-[var(--cms-text-primary)] leading-snug">
                      <span className="font-mono text-[10px] text-[#5b7349] mr-1">[#{c.id}]</span>
                      {c.claim_statement}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex-shrink-0 ${
                        c.status === "verified"
                          ? "bg-emerald-100 text-emerald-800"
                          : c.status === "rejected"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {c.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--cms-text-muted)]">
                    <span className="px-1.5 py-0.5 rounded bg-[var(--cms-surface-subtle)]">{c.claim_category}</span>
                    {c.applicable_year && <span className="px-1.5 py-0.5 rounded bg-[var(--cms-surface-subtle)]">{c.applicable_year}</span>}
                    {c.source_publisher && <span className="px-1.5 py-0.5 rounded bg-[#e8eedc] text-[#46583b]">{c.source_publisher}</span>}
                    {c.accessed_at && <span>Accessed: {c.accessed_at}</span>}
                    <span>{SOURCE_TYPES.find((s) => s.value === c.source_type)?.label || c.source_type}</span>
                  </div>
                  {c.supporting_asset_detail?.file_url && (
                    <a
                      href={c.supporting_asset_detail.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-[#5b7349] hover:underline"
                    >
                      Supporting Proof: {c.supporting_asset_detail.title || `Asset #${c.supporting_asset}`}
                    </a>
                  )}

                  <a
                    href={c.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#46583b] hover:underline break-all"
                  >
                    {c.source_url} <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                  </a>

                  {c.scope_note && <div className="text-[11px] text-[var(--cms-text-secondary)]">{c.scope_note}</div>}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {isEditable && (
                      <button
                        type="button"
                        onClick={() => onInsertCiteMark?.(c.id)}
                        className="text-[10px] font-semibold text-[#46583b] bg-[#e8eedc] px-2 py-0.5 rounded cursor-pointer hover:bg-[#dce6cc]"
                      >
                        Cite in selection
                      </button>
                    )}

                    <div className="flex items-center gap-1.5 ml-auto">
                      {isReviewer && revision.workflow_status === "IN_REVIEW" && c.status !== "verified" && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              await studioApi.verifyClaim(c.id, "verified", "Verified source");
                              await onRefresh?.();
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Verify
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await studioApi.verifyClaim(c.id, "rejected", "Insufficient proof");
                              await onRefresh?.();
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        </>
                      )}
                      {isEditable && !revision.is_frozen && (
                        <button
                          type="button"
                          onClick={async () => {
                            await studioApi.deleteClaim(c.id);
                            await onRefresh?.();
                          }}
                          title="Delete claim"
                          className="p-1 text-[var(--cms-text-muted)] hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {isEditable && !revision.is_frozen && (
            <form onSubmit={handleAdd} className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/50 p-3 space-y-2">
              <div className="font-bold text-[var(--cms-text-primary)] flex items-center gap-1">
                <Plus className="w-3.5 h-3.5 text-[#5b7349]" /> Add Source Citation
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.claim_category}
                  onChange={(e) => setForm({ ...form, claim_category: e.target.value })}
                  className="px-2 py-1.5 cms-input text-[11px]"
                >
                  {CLAIM_CATEGORIES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={form.applicable_year}
                  onChange={(e) => setForm({ ...form, applicable_year: e.target.value })}
                  placeholder="Year (2026-27)"
                  className="px-2 py-1.5 cms-input text-[11px]"
                />
              </div>
              <select
                value={form.source_type}
                onChange={(e) => setForm({ ...form, source_type: e.target.value })}
                className="w-full px-2 py-1.5 cms-input text-[11px]"
              >
                {SOURCE_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                required
                type="text"
                value={form.claim_statement}
                onChange={(e) => setForm({ ...form, claim_statement: e.target.value })}
                placeholder="Factual statement (e.g. Tuition fee is Rs 8,650/yr)"
                className="w-full px-2.5 py-1.5 cms-input"
              />
              <input
                required
                type="url"
                value={form.source_url}
                onChange={(e) => setForm({ ...form, source_url: e.target.value })}
                placeholder="Authoritative https:// source URL..."
                className="w-full px-2.5 py-1.5 cms-input font-mono text-[11px]"
              />
              <input
                type="text"
                value={form.scope_note}
                onChange={(e) => setForm({ ...form, scope_note: e.target.value })}
                placeholder="Scope note (e.g. General quota 2026 prospectus)..."
                className="w-full px-2.5 py-1.5 cms-input text-[11px]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.source_publisher}
                  onChange={(e) => setForm({ ...form, source_publisher: e.target.value })}
                  placeholder="Publisher (e.g. CEE Kerala)"
                  className="px-2 py-1.5 cms-input text-[11px]"
                />
                <input
                  type="date"
                  value={form.accessed_at}
                  onChange={(e) => setForm({ ...form, accessed_at: e.target.value })}
                  aria-label="Source accessed date"
                  className="px-2 py-1.5 cms-input text-[11px]"
                />
              </div>
              {onPickMedia && (
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-[var(--cms-text-muted)]">
                    {form.supporting_asset ? `Proof: ${form.supporting_asset_title || `#${form.supporting_asset}`}` : "Supporting proof asset (optional)"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onPickMedia((asset) =>
                        setForm((prev) => ({
                          ...prev,
                          supporting_asset: asset.id,
                          supporting_asset_title: asset.title || asset.alt_text || `#${asset.id}`,
                        }))
                      )
                    }
                    className="cms-btn-secondary px-2 py-0.5 text-[10px] cursor-pointer"
                  >
                    {form.supporting_asset ? "Change" : "Attach Asset"}
                  </button>
                </div>
              )}
              <button type="submit" disabled={busy} className="w-full cms-btn-secondary py-1.5 font-semibold cursor-pointer">
                {busy ? "Adding..." : "Attach Citation"}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
