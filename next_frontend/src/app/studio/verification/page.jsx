"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  GitCompare,
  MessageSquare,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import StudioShell, { STATUS_BADGE_MAP } from "../StudioShell";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";
import Workspace from "../catalog-v2/Workspace";

function renderVal(val) {
  if (val === null || val === undefined || val === "") return <span className="text-[var(--cms-text-muted)] italic">Empty</span>;
  if (typeof val === "object") return <span className="font-mono text-[10px] break-all">{JSON.stringify(val)}</span>;
  return <span className="break-words">{String(val)}</span>;
}

export default function StudioVerificationPage() {
  if (CORE_V2_PREVIEW) return <StudioShell><div className="cms-page-container"><Workspace verification /></div></StudioShell>;
  return (
    <StudioShell>
      {({ user }) => <VerificationQueueWorkspace user={user} />}
    </StudioShell>
  );
}

function VerificationQueueWorkspace({ user }) {
  const searchParams = useSearchParams();
  const initialPropId = searchParams?.get("proposal");

  const [proposals, setProposals] = useState([]);
  const [counts, setCounts] = useState({});
  const [statusFilter, setStatusFilter] = useState("QUEUE");
  const [q, setQ] = useState("");
  const [loadingList, setLoadingList] = useState(true);

  const [selectedId, setSelectedId] = useState(initialPropId ? Number(initialPropId) : null);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [reviewNote, setReviewNote] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [outbox, setOutbox] = useState(null);
  const [showOutbox, setShowOutbox] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const roles = user?.roles || [];
  const isSuperAdmin = user?.is_superuser || roles.includes("super_admin") || roles.includes("cms_admin");
  const isReviewer = isSuperAdmin || roles.includes("data_reviewer") || roles.includes("content_manager");
  const isPublisher = isSuperAdmin || roles.includes("publisher");
  const hasDualReviewerPublisher = isSuperAdmin || (roles.includes("data_reviewer") && roles.includes("publisher"));

  const loadList = useCallback(async () => {
    setLoadingList(true);
    try {
      const sp = new URLSearchParams();
      sp.set("limit", "50");
      if (statusFilter) sp.set("status", statusFilter);
      if (q.trim()) sp.set("q", q.trim());
      const res = await studioApi.listDataProposals(sp.toString());
      const items = res?.results || [];
      setProposals(items);
      setCounts(res?.status_counts || {});
      if (!selectedId && items.length > 0) {
        setSelectedId(items[0].id);
      }
    } catch (err) {
      setError(err.message || "Failed to load verification queue.");
    } finally {
      setLoadingList(false);
    }
  }, [statusFilter, q, selectedId]);

  const loadDetail = useCallback(async (id) => {
    if (!id) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    try {
      const res = await studioApi.getDataProposal(id);
      setDetail(res);
    } catch (err) {
      setError(err.message || "Could not load proposal detail.");
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  const loadOutbox = useCallback(async () => {
    try {
      const res = await studioApi.getOutboxStatus();
      setOutbox(res);
    } catch {
      // optional view
    }
  }, []);

  useEffect(() => {
    loadList();
    loadOutbox();
  }, [loadList, loadOutbox]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const refreshAfterMutation = async (newId = null) => {
    await loadList();
    await loadOutbox();
    const targetId = newId || selectedId;
    if (newId) setSelectedId(newId);
    if (targetId) await loadDetail(targetId);
  };

  const runAction = async (fn, successMsg, nextSelectId = null) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fn();
      setNotice(successMsg);
      setReviewNote("");
      setOverrideReason("");
      await refreshAfterMutation(typeof nextSelectId === "function" ? nextSelectId(res) : nextSelectId);
    } catch (err) {
      setError(err.message || "Action failed.");
      if (err.status === 409 && selectedId) {
        await loadDetail(selectedId);
        await loadList();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim() || !detail) return;
    setBusy(true);
    try {
      await studioApi.addProposalComment(detail.id, commentBody.trim());
      setCommentBody("");
      await loadDetail(detail.id);
    } catch (err) {
      setError(err.message || "Failed to post comment.");
    } finally {
      setBusy(false);
    }
  };

  const isContributor = detail && user && (detail.edited_by_user_ids || []).includes(user.id);
  const needsOverrideReason = Boolean(isContributor && isSuperAdmin);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Verification Queue</h1>
          <p className="text-xs text-[var(--cms-text-secondary)] mt-0.5">
            Maker-checker review, source verification, conflict reconciliation, and atomic Core publication.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOutbox((v) => !v)}
            className="cms-btn-secondary px-3 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Delivery Outbox ({outbox?.counts?.FAILED || 0} retry · {outbox?.counts?.DEAD_LETTER || 0} DLQ)
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 font-medium flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-3 text-xs text-[#1E2B18] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Outbox Monitoring Drawer */}
      {showOutbox && outbox && (
        <div className="cms-card p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-sm">Transactional Delivery Outbox (Redis / Meilisearch / Revalidate)</h2>
              <p className="text-[11px] text-[var(--cms-text-muted)]">
                Succeeded: {outbox.counts?.SUCCEEDED || 0} · Pending: {outbox.counts?.PENDING || 0} · Failed/Retry: {outbox.counts?.FAILED || 0} · Dead Letter: {outbox.counts?.DEAD_LETTER || 0}
              </p>
            </div>
            {isPublisher && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(() => studioApi.retryOutbox(), "Outbox retry sweep completed.")}
                className="cms-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Sweep Due Events Now
              </button>
            )}
          </div>
          {(outbox.events || []).length > 0 && (
            <div className="max-h-40 overflow-y-auto border border-[var(--cms-border)] rounded-lg divide-y divide-[var(--cms-border)]">
              {outbox.events.slice(0, 12).map((ev) => (
                <div key={ev.id} className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-semibold">
                    #{ev.id} {ev.event_type}
                  </span>
                  <span className="text-[var(--cms-text-muted)] truncate flex-1">{ev.last_error || "Clean"}</span>
                  <span className="font-bold">{ev.status} ({ev.attempts})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: "In Review", val: counts.IN_REVIEW || 0, icon: Clock },
          { label: "Ready to Publish", val: counts.APPROVED || 0, icon: ShieldCheck },
          { label: "Conflicts", val: counts.CONFLICT || 0, icon: AlertTriangle },
          { label: "Published Total", val: counts.PUBLISHED || 0, icon: CheckCircle2 },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="cms-card p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#5B7349] text-white flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-[var(--cms-text-secondary)]">{card.label}</div>
                <div className="text-xl font-bold cms-tabular">{card.val}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Split Pane Workbench matching Mockup 9 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Queue */}
        <div className="lg:col-span-5 cms-card overflow-hidden">
          <div className="p-3 border-b border-[var(--cms-border)] space-y-2.5">
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {[
                { id: "QUEUE", label: "Active Queue" },
                { id: "IN_REVIEW", label: `In Review (${counts.IN_REVIEW || 0})` },
                { id: "APPROVED", label: `Approved (${counts.APPROVED || 0})` },
                { id: "CONFLICT", label: `Conflicts (${counts.CONFLICT || 0})` },
                { id: "DRAFT", label: `Drafts (${counts.DRAFT || 0})` },
                { id: "PUBLISHED", label: "Published" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusFilter(t.id)}
                  className={`px-2.5 py-1 rounded-full border font-semibold cursor-pointer ${
                    statusFilter === t.id
                      ? "bg-[#E8EEDC] text-[#1E2B18] border-[#5B7349]"
                      : "bg-[var(--cms-surface)] border-[var(--cms-border)] text-[var(--cms-text-secondary)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search proposals by college, title, or state..."
              className="cms-input w-full px-3 py-1.5 text-xs"
            />
          </div>

          <div className="divide-y divide-[var(--cms-border)] max-h-[680px] overflow-y-auto">
            {loadingList ? (
              <div className="p-8 text-center text-xs text-[var(--cms-text-muted)]">Loading queue...</div>
            ) : proposals.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--cms-text-muted)]">No proposals match this filter.</div>
            ) : (
              proposals.map((p) => {
                const active = selectedId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                      active ? "bg-[#E8EEDC]/70 border-l-4 border-l-[#46583B]" : "hover:bg-[var(--cms-surface-subtle)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{p.title}</div>
                        <div className="text-[11px] text-[var(--cms-text-muted)] mt-0.5">
                          {p.target_type} · {p.action} · {p.target_state || "Global"} · by {p.submitted_by || p.created_by || "staff"}
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold flex-shrink-0 ${STATUS_BADGE_MAP[p.status] || ""}`}>
                        {p.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-[10px] text-[var(--cms-text-muted)]">
                      <span>Citations: {p.verified_evidence_count}/{p.evidence_count}</span>
                      {p.is_stale_against_live && (
                        <span className="text-orange-700 font-bold flex items-center gap-0.5">
                          <AlertTriangle className="w-3 h-3" /> Live Drift Detected
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail Inspector matching Mockup 9 */}
        <div className="lg:col-span-7 cms-card p-5 space-y-4">
          {loadingDetail ? (
            <div className="py-12 text-center text-xs text-[var(--cms-text-muted)]">Loading proposal diff...</div>
          ) : !detail ? (
            <div className="py-12 text-center text-xs text-[var(--cms-text-muted)]">
              Select a proposal from the left queue to inspect its diff, sources, and actions.
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--cms-border)]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold">{detail.title}</h2>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_BADGE_MAP[detail.status] || ""}`}>
                      {detail.status}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--cms-text-muted)] mt-1 flex flex-wrap gap-3">
                    <span>Proposal #{detail.id} (rev {detail.proposal_revision})</span>
                    <span>State: {detail.target_state || "Global"}</span>
                    <span>Author: {detail.created_by || "—"}</span>
                    {detail.base_core_version != null && (
                      <span>
                        Base v{detail.base_core_version}
                        {detail.live_core_version != null ? ` / Live v${detail.live_core_version}` : ""}
                      </span>
                    )}
                  </div>
                </div>
                {detail.target_college_id && (
                  <Link
                    href={`/studio/colleges/${detail.target_college_id}/edit`}
                    className="cms-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1 no-underline"
                  >
                    Open College <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>

              {/* Conflict / 3-Way Reconciliation Alert */}
              {(detail.status === "CONFLICT" || detail.is_stale_against_live) && (
                <div className="rounded-xl bg-orange-50 border border-orange-200 p-3.5 text-xs text-orange-950 space-y-2">
                  <div className="font-bold flex items-center gap-1.5">
                    <GitCompare className="w-4 h-4 text-orange-700" />
                    Version Conflict Detected (Base v{detail.base_core_version} vs Current Live v{detail.live_core_version})
                  </div>
                  <p>
                    The live Core record was modified concurrently after this proposal was staged. Reconcile onto the latest Core snapshot before fresh review &amp; publication.
                  </p>
                  {detail.status === "CONFLICT" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        runAction(
                          () => studioApi.reconcileDataProposal(detail.id),
                          "Created reconciled draft rebased onto live Core. Submit for fresh review.",
                          (res) => res?.id
                        )
                      }
                      className="cms-btn-primary px-3 py-1.5 text-xs cursor-pointer"
                    >
                      Reconcile onto Live v{detail.live_core_version}
                    </button>
                  )}
                </div>
              )}

              {/* Field Change Comparison Table */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--cms-text-secondary)] mb-2">
                  Change Comparison ({(detail.changed_fields || []).length} field(s))
                </h3>
                <div className="border border-[var(--cms-border)] rounded-xl overflow-hidden text-xs">
                  <table className="w-full">
                    <thead className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)]">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold">Field</th>
                        <th className="text-left px-3 py-2 font-semibold">Reviewed Base</th>
                        {detail.current_live_snapshot && detail.is_stale_against_live && (
                          <th className="text-left px-3 py-2 font-semibold text-orange-800">Current Live</th>
                        )}
                        <th className="text-left px-3 py-2 font-semibold">Proposed Change</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cms-border)]">
                      {Object.keys(detail.proposed_payload || {}).length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-3 py-4 text-center text-[var(--cms-text-muted)]">
                            Action: <span className="font-semibold">{detail.action}</span>
                          </td>
                        </tr>
                      ) : (
                        Object.entries(detail.proposed_payload || {}).map(([field, nextVal]) => {
                          const baseVal = (detail.base_snapshot || {})[field];
                          const liveVal = (detail.current_live_snapshot || {})[field];
                          const changed = JSON.stringify(baseVal) !== JSON.stringify(nextVal);
                          return (
                            <tr key={field} className={changed ? "bg-[#F3F6EF]/60" : ""}>
                              <td className="px-3 py-2 font-mono font-semibold text-[11px]">{field}</td>
                              <td className="px-3 py-2 text-[var(--cms-text-secondary)]">{renderVal(baseVal)}</td>
                              {detail.current_live_snapshot && detail.is_stale_against_live && (
                                <td className="px-3 py-2 text-orange-900 bg-orange-50/40">{renderVal(liveVal)}</td>
                              )}
                              <td className="px-3 py-2 font-medium text-[#1E2B18]">{renderVal(nextVal)}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Source Citations */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--cms-text-secondary)]">
                  Source Citations ({(detail.evidences || []).length})
                </h3>
                {(detail.evidences || []).length === 0 ? (
                  <p className="text-xs text-[var(--cms-text-muted)]">No source citations attached to this proposal.</p>
                ) : (
                  <div className="space-y-2">
                    {detail.evidences.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3 rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold">
                            [{ev.field_path}] {ev.claim_statement}
                          </div>
                          {ev.source_url && (
                            <a
                              href={ev.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-[#5B7349] hover:underline truncate block mt-0.5"
                            >
                              {ev.source_url}
                            </a>
                          )}
                        </div>
                        {ev.is_verified ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8EEDC] text-[#1E2B18] text-[11px] font-bold flex-shrink-0">
                            <Check className="w-3 h-3" /> Verified ({ev.verified_by})
                          </span>
                        ) : (
                          isReviewer &&
                          detail.status === "IN_REVIEW" && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  () => studioApi.verifyProposalEvidence(detail.id, ev.id, true, overrideReason),
                                  `Verified citation for '${ev.field_path}'.`
                                )
                              }
                              className="cms-btn-secondary px-3 py-1 text-[11px] cursor-pointer flex-shrink-0"
                            >
                              Verify Citation
                            </button>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reviewer Notes & Comments */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-[var(--cms-text-secondary)] mb-1">
                    Review Decision Note (Required for Reject/Request Changes)
                  </label>
                  <textarea
                    rows={3}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Document verification findings or correction feedback..."
                    className="cms-input w-full px-3 py-2 text-xs"
                  />
                  {needsOverrideReason && (
                    <div className="mt-2">
                      <label className="block text-[11px] font-bold text-rose-800 mb-1">
                        Super Admin Self-Override Reason (min 8 chars)
                      </label>
                      <input
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="Emergency break-glass audit justification..."
                        className="cms-input w-full px-3 py-1.5 text-xs border-rose-300"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-[var(--cms-text-secondary)] flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" /> Discussion ({(detail.comments || []).length})
                  </div>
                  <div className="max-h-24 overflow-y-auto space-y-1.5 text-[11px]">
                    {(detail.comments || []).map((c) => (
                      <div key={c.id} className="p-2 rounded-lg bg-[var(--cms-surface-subtle)]">
                        <span className="font-bold">{c.author}:</span> {c.body}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddComment} className="flex gap-1.5">
                    <input
                      type="text"
                      value={commentBody}
                      onChange={(e) => setCommentBody(e.target.value)}
                      placeholder="Add internal review note..."
                      className="cms-input flex-1 px-2.5 py-1.5 text-xs"
                    />
                    <button type="submit" disabled={busy} className="cms-btn-secondary px-2.5 py-1.5 text-xs cursor-pointer">
                      Post
                    </button>
                  </form>
                </div>
              </div>

              {/* Role-Separated Decision Bar matching Mockup 9 */}
              <div className="pt-3 border-t border-[var(--cms-border)] flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-[var(--cms-text-muted)]">
                  {isContributor && !isSuperAdmin
                    ? "Separation of duties active: another team reviewer must approve & publish this change."
                    : "Maker-checker governance active."}
                </div>

                <div className="flex flex-wrap gap-2">
                  {detail.status === "DRAFT" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => runAction(() => studioApi.submitDataProposal(detail.id), "Proposal frozen & submitted for review.")}
                      className="cms-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Submit for Review
                    </button>
                  )}

                  {detail.status === "IN_REVIEW" && isReviewer && (
                    <>
                      <button
                        type="button"
                        disabled={busy || (isContributor && !isSuperAdmin)}
                        onClick={() =>
                          runAction(
                            () => studioApi.reviewDataProposal(detail.id, "CHANGES_REQUESTED", reviewNote, overrideReason),
                            "Requested changes and opened next editable revision.",
                            (res) => res?.next_draft?.id || detail.id
                          )
                        }
                        className="cms-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 text-rose-800 border-rose-200 cursor-pointer disabled:opacity-45"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Request Changes
                      </button>

                      <button
                        type="button"
                        disabled={busy || (isContributor && !isSuperAdmin)}
                        onClick={() =>
                          runAction(
                            () => studioApi.reviewDataProposal(detail.id, "APPROVED", reviewNote, overrideReason),
                            "Proposal verified and APPROVED (ready for Publisher release)."
                          )
                        }
                        className="cms-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve Only
                      </button>

                      {hasDualReviewerPublisher && (
                        <button
                          type="button"
                          disabled={busy || (isContributor && !isSuperAdmin)}
                          onClick={() =>
                            runAction(
                              () => studioApi.approveAndPublishProposal(detail.id, reviewNote, overrideReason),
                              "Proposal approved and atomically published to PathUp Core!"
                            )
                          }
                          className="cms-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                        >
                          <UploadCloud className="w-3.5 h-3.5" /> Approve &amp; Publish
                        </button>
                      )}
                    </>
                  )}

                  {detail.status === "APPROVED" && isPublisher && (
                    <button
                      type="button"
                      disabled={busy || (isContributor && !isSuperAdmin)}
                      onClick={() =>
                        runAction(
                          () => studioApi.publishDataProposal(detail.id, overrideReason),
                          "Published approved proposal to live Core catalog and queued cache/search sync!"
                        )
                      }
                      className="cms-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <UploadCloud className="w-3.5 h-3.5" /> Publish Live
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
