"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ExternalLink,
  GitMerge,
  Globe,
  History,
  Link2,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import StudioShell, { STATUS_BADGE_MAP } from "../../../StudioShell";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";
import { LegacyRecord } from "../../../catalog-v2/Records";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "eligibility", label: "Eligibility" },
  { id: "curriculum", label: "Curriculum" },
  { id: "fees", label: "Fees" },
  { id: "seats", label: "Seats" },
  { id: "placements", label: "Placements" },
  { id: "career", label: "Career Scope" },
  { id: "seo", label: "SEO" },
];

function CourseWorkbenchInner({ user }) {
  const { id } = useParams();
  const router = useRouter();
  const courseId = Number(id);

  const [tab, setTab] = useState("overview");
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [evidences, setEvidences] = useState([
    { field_path: "overview_summary", claim_statement: "", source_url: "", source_type: "official_website", applicable_year: "2026-27" },
  ]);
  const [draftProposalId, setDraftProposalId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState({ type: "", text: "" });

  const userRoles = user?.roles || [];
  const isGlobalEditor =
    Boolean(user?.is_superuser || user?.scope?.all_states) &&
    userRoles.some((r) => ["data_editor", "publisher", "super_admin"].includes(r));
  const isPublisher = Boolean(user?.is_superuser || userRoles.includes("publisher") || userRoles.includes("super_admin"));

  const loadCourse = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studioApi.getStudioCourse(courseId);
      setData(res);
      const c = res.course || {};
      setForm({
        degree_name: c.degree_name || "",
        specialization_name: c.specialization_name || "",
        stream_name: c.stream_name || "",
        duration_years: c.duration_years || "4.0",
        slug: c.slug || "",
        overview_summary: c.overview_summary || "",
        eligibility_summary: c.eligibility_summary || "",
        career_outcomes: Array.isArray(c.career_outcomes) ? c.career_outcomes : [],
      });
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Failed to load Course workbench." });
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const buildCleanedEvidences = () =>
    evidences.filter((e) => e.source_url.trim() || e.claim_statement.trim());

  const handleSaveProposal = async () => {
    if (!form) return null;
    setBusy(true);
    setBanner({ type: "", text: "" });
    try {
      let prop;
      const payload = { ...form, course_id: courseId };
      if (draftProposalId) {
        prop = await studioApi.updateDataProposal(draftProposalId, {
          proposed_payload: payload,
          evidences: buildCleanedEvidences(),
        });
      } else {
        prop = await studioApi.createDataProposal({
          target_type: "course",
          action: "update",
          title: `Update Shared Course: ${data.name}`,
          summary_note: "Course template update from /studio/courses workbench",
          proposed_payload: payload,
          evidences: buildCleanedEvidences(),
        });
        setDraftProposalId(prop.id);
      }
      setBanner({ type: "success", text: `Saved Draft Proposal #${prop.id} (live Core v${data.course.version} unchanged).` });
      await loadCourse();
      return prop.id;
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Failed to save draft proposal." });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitReview = async () => {
    const pid = draftProposalId || (await handleSaveProposal());
    if (!pid) return;
    setBusy(true);
    try {
      await studioApi.submitDataProposal(pid);
      setDraftProposalId(null);
      setBanner({ type: "success", text: `Proposal #${pid} frozen and submitted to Verification Queue.` });
      await loadCourse();
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Submit failed." });
    } finally {
      setBusy(false);
    }
  };

  const handleRollback = async (snapshotId) => {
    const reason = window.prompt("Enter mandatory audit reason (>= 8 chars) for Course rollback:");
    if (!reason || reason.trim().length < 8) return;
    setBusy(true);
    try {
      await studioApi.rollbackCoreSnapshot(snapshotId, reason.trim());
      setBanner({ type: "success", text: "Course template rolled back cleanly with monotonic version advance." });
      await loadCourse();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (loading || !data || !form) {
    return <div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">Loading Course Workbench...</div>;
  }

  const blast = data.blast_radius || {};
  const knownFees = (data.offerings || []).filter((o) => o.normalized_annual_tuition != null);
  const minAnnual = knownFees.length ? Math.min(...knownFees.map((o) => o.normalized_annual_tuition)) : null;
  const maxAnnual = knownFees.length ? Math.max(...knownFees.map((o) => o.normalized_annual_tuition)) : null;

  const qualityChecks = [
    { label: "Overview Summary", ok: Boolean(form.overview_summary.trim()) },
    { label: "Eligibility Criteria", ok: Boolean(form.eligibility_summary.trim()) },
    { label: "Career Outcomes", ok: form.career_outcomes.length > 0 },
    { label: "Public Mapping", ok: (data.public_mappings || []).length > 0 },
  ];
  const completeness = Math.round((qualityChecks.filter((c) => c.ok).length / qualityChecks.length) * 100);

  return (
    <div className="min-h-screen pb-16">
      {/* Header Bar (Mockup 5) */}
      <div className="sticky top-[64px] z-20 bg-[var(--cms-surface)]/95 backdrop-blur border-b border-[var(--cms-border)] px-5 lg:px-7 py-3">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Link href="/studio/courses" className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B7349] hover:underline no-underline">
                <ArrowLeft className="w-4 h-4" /> Courses
              </Link>
              <h1 className="text-lg font-bold tracking-tight">{data.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-semibold">
                v{data.course.version}
              </span>
            </div>
            <div className="text-[11px] text-[var(--cms-text-muted)] mt-0.5 flex flex-wrap items-center gap-2">
              <span>Course ID: <strong className="font-mono">CRSE-{courseId}</strong></span>
              <span>•</span>
              <span>Canonical Slug: <code className="font-mono">{data.course.slug}</code></span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isGlobalEditor ? (
              <>
                <button type="button" disabled={busy} onClick={handleSaveProposal} className="cms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer">
                  <Save className="w-3.5 h-3.5" /> Save Proposal Draft
                </button>
                <button type="button" disabled={busy} onClick={handleSubmitReview} className="cms-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer">
                  <Send className="w-3.5 h-3.5" /> Submit for Review
                </button>
              </>
            ) : (
              <span className="text-[11px] px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                Read-Only (Global Course Editor Scope Required)
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-5 lg:px-7 pt-5 space-y-5">
        {/* Mandatory Blast-Radius Banner */}
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-700 flex-shrink-0" />
            <span>
              <strong>Blast-Radius Warning:</strong> {blast.warning}
              {blast.states_affected?.length > 0 ? ` Regions: ${blast.states_affected.join(", ")}.` : ""}
            </span>
          </div>
          <Link href="/studio/verification" className="text-xs font-bold underline text-amber-900">
            Open Verification Queue →
          </Link>
        </div>

        {banner.text && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
              banner.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : "bg-[#E8EEDC] border-[#C9D8B8] text-[#1E2B18]"
            }`}
          >
            {banner.text}
          </div>
        )}

        {/* 8-Tab Ribbon (Mockup 5) */}
        <div className="cms-card px-2 pt-2 flex overflow-x-auto gap-1 border-b">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-xs font-bold whitespace-nowrap rounded-t-lg transition cursor-pointer ${
                tab === t.id
                  ? "bg-[#E8EEDC] text-[#1E2B18] border-b-2 border-[#46583B]"
                  : "text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Main Left 8 Columns */}
          <div className="xl:col-span-8 space-y-5">
            {tab === "overview" && (
              <div className="cms-card p-6 space-y-4 text-xs">
                <h2 className="text-sm font-bold">Course Basics</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Degree Type *</label>
                    <input disabled={!isGlobalEditor} type="text" value={form.degree_name} onChange={(e) => setForm((f) => ({ ...f, degree_name: e.target.value }))} className="w-full px-3 py-2 cms-input" />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Specialization *</label>
                    <input disabled={!isGlobalEditor} type="text" value={form.specialization_name} onChange={(e) => setForm((f) => ({ ...f, specialization_name: e.target.value }))} className="w-full px-3 py-2 cms-input" />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Stream</label>
                    <input disabled={!isGlobalEditor} type="text" value={form.stream_name} onChange={(e) => setForm((f) => ({ ...f, stream_name: e.target.value }))} className="w-full px-3 py-2 cms-input" />
                  </div>
                  <div>
                    <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Standard Duration (Years) *</label>
                    <input disabled={!isGlobalEditor} type="number" step="0.5" value={form.duration_years} onChange={(e) => setForm((f) => ({ ...f, duration_years: e.target.value }))} className="w-full px-3 py-2 cms-input" />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Course Overview Summary</label>
                  <textarea disabled={!isGlobalEditor} rows={5} value={form.overview_summary} onChange={(e) => setForm((f) => ({ ...f, overview_summary: e.target.value }))} placeholder="Canonical academic overview shown on /courses/[id]..." className="w-full px-3 py-2 cms-input" />
                </div>
              </div>
            )}

            {tab === "eligibility" && (
              <div className="cms-card p-6 space-y-4 text-xs">
                <h2 className="text-sm font-bold">National Eligibility Requirements</h2>
                <textarea
                  disabled={!isGlobalEditor}
                  rows={5}
                  value={form.eligibility_summary}
                  onChange={(e) => setForm((f) => ({ ...f, eligibility_summary: e.target.value }))}
                  placeholder="e.g. 10+2 or equivalent with Physics, Chemistry, and Mathematics with a minimum of 50% aggregate marks..."
                  className="w-full px-3.5 py-2.5 cms-input"
                />
              </div>
            )}

            {(tab === "curriculum" || tab === "career") && (
              <div className="cms-card p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Career Outcomes &amp; Roles ({form.career_outcomes.length})</h2>
                  {isGlobalEditor && (
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, career_outcomes: [...f.career_outcomes, ""] }))}
                      className="cms-btn-secondary inline-flex items-center gap-1 px-3 py-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Career Role
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {form.career_outcomes.map((role, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        disabled={!isGlobalEditor}
                        type="text"
                        value={role}
                        onChange={(e) => setForm((f) => ({ ...f, career_outcomes: f.career_outcomes.map((r, i) => (i === idx ? e.target.value : r)) }))}
                        placeholder="e.g. Software Architect"
                        className="flex-1 px-3 py-2 cms-input"
                      />
                      {isGlobalEditor && (
                        <button type="button" onClick={() => setForm((f) => ({ ...f, career_outcomes: f.career_outcomes.filter((_, i) => i !== idx) }))} className="p-2 text-rose-700 cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(tab === "fees" || tab === "seats" || tab === "placements") && (
              <div className="cms-card p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold">College-Specific Offerings ({(data.offerings || []).length})</h2>
                    <p className="text-[11px] text-[var(--cms-text-muted)]">
                      Normalized annual range: {minAnnual != null ? `₹${Math.round(minAnnual).toLocaleString("en-IN")} – ₹${Math.round(maxAnnual).toLocaleString("en-IN")}` : "Insufficient verified fees"}
                    </p>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-[10px] uppercase">
                        <th className="px-3 py-2">College</th>
                        <th className="px-3 py-2">State</th>
                        <th className="px-3 py-2">Seats</th>
                        <th className="px-3 py-2">Cutoff</th>
                        <th className="px-3 py-2">Normalized Fee</th>
                        <th className="px-3 py-2 text-right">Edit Offering</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cms-border)]">
                      {(data.offerings || []).map((o) => (
                        <tr key={o.id}>
                          <td className="px-3 py-2.5 font-semibold">{o.college_name}</td>
                          <td className="px-3 py-2.5">{o.college_state}</td>
                          <td className="px-3 py-2.5 cms-tabular">{o.seat_intake ?? "—"}</td>
                          <td className="px-3 py-2.5">{o.cutoff_rank || "—"}</td>
                          <td className="px-3 py-2.5 font-semibold cms-tabular">
                            {o.normalized_annual_tuition != null
                              ? `₹${Math.round(o.normalized_annual_tuition).toLocaleString("en-IN")} / yr`
                              : o.tuition_status}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <Link href={`/studio/colleges/${o.college_id}/edit`} className="cms-btn-secondary px-2.5 py-1 text-[11px] no-underline">
                              Open College →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === "seo" && (
              <div className="cms-card p-6 space-y-4 text-xs">
                <h2 className="text-sm font-bold">Canonical Slug &amp; Public SEO Mappings</h2>
                <div>
                  <label className="block font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Canonical Course Slug</label>
                  <input disabled={!isGlobalEditor} type="text" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} className="w-full px-3 py-2 cms-input font-mono" />
                </div>
                <div className="space-y-2">
                  <div className="font-semibold uppercase text-[11px] text-[var(--cms-text-muted)]">Mapped Public URLs (/courses/1..78)</div>
                  {(data.public_mappings || []).length === 0 ? (
                    <div className="p-3 rounded-lg bg-[var(--cms-surface-subtle)] text-[var(--cms-text-muted)]">No CoursePublicMapping attached yet.</div>
                  ) : (
                    data.public_mappings.map((m) => (
                      <div key={m.id} className="flex items-center justify-between p-3 rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]">
                        <div>
                          <div className="font-bold">/courses/{m.public_course_id}</div>
                          <div className="font-mono text-[11px] text-[var(--cms-text-muted)]">{m.canonical_slug}</div>
                        </div>
                        <Link href={`/courses/${m.public_course_id}`} target="_blank" className="inline-flex items-center gap-1 text-[#46583B] font-semibold">
                          Public Page <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    ))
                  )}
                </div>
                {(data.aliases || []).length > 0 && (
                  <div className="space-y-1.5">
                    <div className="font-semibold uppercase text-[11px] text-[var(--cms-text-muted)]">Merged Course Aliases</div>
                    {data.aliases.map((a) => (
                      <div key={a.id} className="inline-flex items-center gap-1.5 mr-2 px-3 py-1 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-mono">
                        <GitMerge className="w-3 h-3" /> {a.alias_slug}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Governance Rail (Mockup 5) */}
          <aside className="xl:col-span-4 space-y-4 text-xs">
            <div className="cms-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold flex items-center gap-1.5"><Link2 className="w-4 h-4 text-[#46583B]" /> Source Links</div>
                {isGlobalEditor && (
                  <button
                    type="button"
                    onClick={() =>
                      setEvidences((prev) => [
                        ...prev,
                        { field_path: "eligibility_summary", claim_statement: "", source_url: "", source_type: "official_website", applicable_year: "2026-27" },
                      ])
                    }
                    className="cms-btn-secondary px-2 py-1 text-[11px] cursor-pointer"
                  >
                    + Add Link
                  </button>
                )}
              </div>
              {evidences.map((ev, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-[var(--cms-surface-subtle)] space-y-1.5">
                  <input
                    disabled={!isGlobalEditor}
                    type="url"
                    value={ev.source_url}
                    onChange={(e) => setEvidences((prev) => prev.map((x, i) => (i === idx ? { ...x, source_url: e.target.value } : x)))}
                    placeholder="https://official-university.ac.in/syllabus.pdf"
                    className="w-full px-2.5 py-1.5 cms-input"
                  />
                  <input
                    disabled={!isGlobalEditor}
                    type="text"
                    value={ev.claim_statement}
                    onChange={(e) => setEvidences((prev) => prev.map((x, i) => (i === idx ? { ...x, claim_statement: e.target.value } : x)))}
                    placeholder="Verification note / syllabus statement"
                    className="w-full px-2.5 py-1.5 cms-input"
                  />
                </div>
              ))}
            </div>

            <div className="cms-card p-4 space-y-2.5">
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-[#46583B]" /> Verification Progress</span>
                <span className="text-[#46583B]">{completeness}%</span>
              </div>
              <div className="h-2 rounded-full bg-[var(--cms-surface-subtle)] overflow-hidden">
                <div className="h-full bg-[#46583B]" style={{ width: `${completeness}%` }} />
              </div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {qualityChecks.map((qc) => (
                  <div key={qc.label} className="flex items-center gap-1 text-[11px]">
                    <CheckCircle2 className={`w-3.5 h-3.5 ${qc.ok ? "text-emerald-600" : "text-slate-300"}`} />
                    <span>{qc.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="cms-card p-4 space-y-2.5">
              <div className="font-bold flex items-center gap-1.5"><History className="w-4 h-4 text-[#46583B]" /> Change History &amp; Snapshots</div>
              {(data.snapshots || []).length === 0 ? (
                <div className="text-[var(--cms-text-muted)]">Initial baseline v{data.course.version}.</div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {data.snapshots.map((s) => (
                    <div key={s.id} className="p-2.5 rounded-lg border border-[var(--cms-border)] space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span>v{s.version} ({s.source})</span>
                        {isPublisher && s.version !== data.course.version && (
                          <button type="button" onClick={() => handleRollback(s.id)} className="text-amber-800 hover:underline inline-flex items-center gap-1 cursor-pointer">
                            <RotateCcw className="w-3 h-3" /> Rollback
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--cms-text-muted)]">By {s.actor} — {s.reason}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {(data.proposals || []).length > 0 && (
              <div className="cms-card p-4 space-y-2">
                <div className="font-bold">Recent Course Proposals</div>
                {data.proposals.map((p) => (
                  <Link
                    key={p.id}
                    href={`/studio/verification?proposal=${p.id}`}
                    className="flex items-center justify-between p-2 rounded-lg bg-[var(--cms-surface-subtle)] hover:bg-[var(--cms-active-surface)] no-underline text-inherit"
                  >
                    <span className="truncate font-semibold">{p.title}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_BADGE_MAP[p.status] || ""}`}>{p.status}</span>
                  </Link>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function StudioCourseEditPage() {
  const { id } = useParams();
  if (CORE_V2_PREVIEW) return <StudioShell><LegacyRecord kind="course" id={id} /></StudioShell>;
  return <StudioShell>{({ user }) => <CourseWorkbenchInner user={user} />}</StudioShell>;
}
