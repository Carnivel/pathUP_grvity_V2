"use client";
import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Eye, ShieldCheck } from "lucide-react";
import StudioShell from "../../../StudioShell";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";
import { LegacyRecord } from "../../../catalog-v2/Records";

export default function StudioCollegePreviewPage({ params }) {
  const resolved = use(params);
  if (CORE_V2_PREVIEW) return <StudioShell><LegacyRecord kind="campus" id={resolved.id} /></StudioShell>;
  return (
    <StudioShell>
      {() => <CollegePreviewPane collegeId={Number(resolved.id)} />}
    </StudioShell>
  );
}

function CollegePreviewPane({ collegeId }) {
  const [data, setData] = useState(null);
  const [selectedProposal, setSelectedProposal] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await studioApi.getStudioCollege(collegeId);
        if (!active) return;
        setData(res);
        const pending = (res?.proposals || []).find((p) => ["DRAFT", "IN_REVIEW", "APPROVED"].includes(p.status));
        if (pending) {
          const detail = await studioApi.getDataProposal(pending.id).catch(() => null);
          if (active && detail) setSelectedProposal(detail);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [collegeId]);

  if (loading || !data?.college) {
    return <div className="cms-card p-10 text-center text-xs text-[var(--cms-text-muted)]">Loading Studio preview...</div>;
  }

  const col = data.college;
  const display = selectedProposal ? { ...col, ...(selectedProposal.proposed_payload || {}) } : col;

  return (
    <div className="space-y-4">
      <div className="cms-card p-4 flex flex-wrap items-center justify-between gap-3 bg-[#E8EEDC]/70 border-[#C9D8B8]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1E2B18]">
          <Eye className="w-4 h-4 text-[#46583B]" />
          {selectedProposal ? (
            <span>
              Authenticated Studio Preview — Showing staged changes from Proposal #{selectedProposal.id} ({selectedProposal.status}) over Live v{col.version}
            </span>
          ) : (
            <span>Authenticated Studio Preview — Showing Current Core v{col.version}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/studio/colleges/${collegeId}/edit`} className="cms-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 no-underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Editor
          </Link>
          {col.status === "completed" && !col.is_archived && col.slug && (
            <Link href={`/colleges/${col.slug}`} target="_blank" className="cms-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 no-underline">
              Live Public Page <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      <div className="cms-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cms-border)] pb-4">
          <div>
            <h1 className="text-2xl font-bold">{display.name}</h1>
            <p className="text-sm text-[var(--cms-text-secondary)] mt-1">
              {[display.city, display.district, display.state, display.country].filter(Boolean).join(", ")}
            </p>
            <div className="flex flex-wrap gap-2 mt-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)]">{display.ownership_type}</span>
              {display.nirf_rank && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-semibold">
                  NIRF #{display.nirf_rank} ({display.nirf_year || "Latest"})
                </span>
              )}
              {display.last_verified_at && (
                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-900 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </span>
              )}
            </div>
          </div>
          {display.website_url && (
            <a href={display.website_url} target="_blank" rel="noopener noreferrer" className="cms-btn-secondary px-3.5 py-2 text-xs no-underline">
              Visit Official Website
            </a>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold">Overview</h2>
          <p className="text-sm text-[var(--cms-text-secondary)] leading-relaxed whitespace-pre-wrap">
            {display.description || "No detailed institution overview added yet."}
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold">Course Offerings ({(data.offerings || []).length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {(data.offerings || []).map((off) => (
              <div key={off.id} className="p-3 rounded-xl border border-[var(--cms-border)] flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold">{off.course_name}</div>
                  <div className="text-[11px] text-[var(--cms-text-muted)]">
                    Intake: {off.seat_intake ?? "—"} · Year: {off.fee_academic_year || "unscheduled"}
                  </div>
                </div>
                <div className="text-right font-bold cms-tabular">
                  {off.tuition_status === "known" && off.tuition_amount != null
                    ? `₹${Number(off.tuition_amount).toLocaleString("en-IN")}`
                    : off.tuition_status === "confirmed_zero"
                    ? "₹0 (Verified)"
                    : "Not Disclosed"}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
