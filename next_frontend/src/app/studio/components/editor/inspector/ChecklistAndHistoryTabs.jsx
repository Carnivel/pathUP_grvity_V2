"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Eye, GitCompare, History, RotateCcw } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

export function ChecklistTab({ revision, article, onSelectTab }) {
  const checklist = revision?.checklist;
  const items = checklist?.items || [];

  return (
    <div className="space-y-4 text-xs">
      {checklist ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg bg-[var(--cms-surface-subtle)] p-2.5 text-center">
              <div className="text-base font-bold cms-tabular text-[var(--cms-text-primary)]">{checklist.word_count ?? 0}</div>
              <div className="text-[10px] text-[var(--cms-text-muted)]">Words</div>
            </div>
            <div className="rounded-lg bg-[var(--cms-surface-subtle)] p-2.5 text-center">
              <div className="text-base font-bold cms-tabular text-[var(--cms-text-primary)]">{checklist.block_count ?? 0}</div>
              <div className="text-[10px] text-[var(--cms-text-muted)]">Blocks</div>
            </div>
            <div className="rounded-lg bg-[var(--cms-surface-subtle)] p-2.5 text-center">
              <div className="text-xs font-bold text-[#46583b] mt-0.5">{checklist.reading_time || "1 min read"}</div>
              <div className="text-[10px] text-[var(--cms-text-muted)]">Est. Read</div>
            </div>
          </div>

          <div
            className={`rounded-xl border px-3 py-2.5 font-semibold ${
              checklist.review_ready
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-amber-200 bg-amber-50 text-amber-950"
            }`}
          >
            {checklist.review_ready
              ? "Ready to submit for editorial review."
              : "Complete required blockers below before submitting for review."}
          </div>

          <div className="space-y-2">
            {items.map((item) => {
              const isBlocker = item.severity === "blocker" || item.severity === "publish_blocker";
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (item.target_tab && item.target_tab !== "canvas") {
                      onSelectTab?.(item.target_tab);
                    }
                  }}
                  className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--cms-surface-subtle)]/70 hover:bg-[var(--cms-surface-subtle)] transition cursor-pointer"
                >
                  {item.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className={`w-4 h-4 flex-shrink-0 mt-0.5 ${isBlocker ? "text-amber-600" : "text-slate-400"}`} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[var(--cms-text-primary)]">{item.label}</div>
                    {item.message && (
                      <div className="text-[11px] text-[var(--cms-text-muted)] mt-0.5 leading-snug">
                        {item.message}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div className="rounded-xl bg-[var(--cms-surface-subtle)] p-4 text-[11px] text-[var(--cms-text-muted)]">
          Server checklist activates once your draft revision initializes after your first title or content edit.
        </div>
      )}

      {(article?.audit_logs || []).length > 0 && (
        <div className="pt-2 border-t border-[var(--cms-border)] space-y-1.5">
          <div className="font-bold flex items-center gap-1 text-[var(--cms-text-secondary)]">
            <History className="w-3.5 h-3.5" /> Recent Activity
          </div>
          {article.audit_logs.slice(0, 6).map((log) => (
            <div key={log.id} className="p-2 rounded-lg bg-[var(--cms-surface-subtle)]/60 text-[11px]">
              <strong className="capitalize">{log.action.replace(/_/g, " ")}</strong> · @{log.actor_username}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function HistoryTab({ article, isPublisher, onCreatePreview, onRollback }) {
  const [diffLines, setDiffLines] = useState(null);
  const [diffTitle, setDiffTitle] = useState("");
  const [rollbackTarget, setRollbackTarget] = useState(null);
  const [rollbackReason, setRollbackReason] = useState("");
  const [busy, setBusy] = useState(false);

  const revisions = article?.revisions || [];

  const handleLoadDiff = async (rev) => {
    if (!article?.id) return;
    try {
      const res = await studioApi.getRevisionDiff(article.id, rev.id);
      setDiffLines(res?.diff_lines || []);
      setDiffTitle(`v${rev.revision_number} vs ${res?.base_revision_number ? `v${res.base_revision_number}` : "empty"}`);
    } catch {
      setDiffLines(["Could not load diff."]);
    }
  };

  return (
    <div className="space-y-3 text-xs">
      {revisions.length === 0 ? (
        <div className="rounded-xl bg-[var(--cms-surface-subtle)] p-4 text-[11px] text-[var(--cms-text-muted)]">
          Revision snapshots appear here once the article draft is saved.
        </div>
      ) : (
        <div className="space-y-2">
          {revisions.map((rev) => {
            const isPub = article.published_revision?.id === rev.id;
            const isWork = article.working_revision?.id === rev.id;
            return (
              <div key={rev.id} className="rounded-xl border border-[var(--cms-border)] p-3 space-y-1.5 bg-[var(--cms-surface)]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold">v{rev.revision_number}</span>
                    {isPub && <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">LIVE</span>}
                    {isWork && <span className="px-1.5 py-0.5 rounded bg-[#e8eedc] text-[#1e2b18] text-[10px] font-bold">WORKING</span>}
                  </div>
                  <span className="text-[10px] text-[var(--cms-text-muted)]">{rev.workflow_status}</span>
                </div>
                <div className="text-[11px] text-[var(--cms-text-muted)]">
                  By {rev.created_by_username || "staff"}
                  {rev.reviewed_by_username ? ` · Reviewed by ${rev.reviewed_by_username}` : ""}
                </div>
                {rev.review_decision_note && (
                  <div className="text-[11px] bg-amber-50 text-amber-900 rounded px-2 py-1">
                    {rev.review_decision_note}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleLoadDiff(rev)}
                    className="inline-flex items-center gap-1 text-[#46583b] font-semibold hover:underline cursor-pointer"
                  >
                    <GitCompare className="w-3 h-3" /> Compare Diff
                  </button>
                  <button
                    type="button"
                    onClick={() => onCreatePreview?.(rev.id)}
                    className="inline-flex items-center gap-1 text-[#46583b] font-semibold hover:underline cursor-pointer"
                  >
                    <Eye className="w-3 h-3" /> Preview
                  </button>
                  {isPublisher && rev.workflow_status === "APPROVED" && !isPub && (
                    <button
                      type="button"
                      onClick={() => setRollbackTarget(rev.id)}
                      className="inline-flex items-center gap-1 text-amber-800 font-semibold hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Rollback Here
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {rollbackTarget && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
          <div className="font-bold text-amber-950">Confirm Rollback Reason</div>
          <input
            type="text"
            value={rollbackReason}
            onChange={(e) => setRollbackReason(e.target.value)}
            placeholder="Mandatory rollback reason..."
            className="w-full px-2.5 py-1.5 cms-input bg-white"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!rollbackReason.trim()) return;
                setBusy(true);
                try {
                  await onRollback?.(rollbackTarget, rollbackReason.trim());
                  setRollbackTarget(null);
                  setRollbackReason("");
                } finally {
                  setBusy(false);
                }
              }}
              className="cms-btn-primary px-3 py-1 cursor-pointer"
            >
              Confirm
            </button>
            <button type="button" onClick={() => setRollbackTarget(null)} className="cms-btn-secondary px-3 py-1 cursor-pointer">
              Cancel
            </button>
          </div>
        </div>
      )}

      {diffLines && (
        <div className="rounded-xl bg-[#1e2b18] text-[#eef3e6] p-3 font-mono text-[10px] max-h-64 overflow-y-auto space-y-0.5">
          <div className="flex justify-between items-center mb-1.5 font-sans text-xs">
            <span className="font-bold">Diff ({diffTitle})</span>
            <button type="button" onClick={() => setDiffLines(null)} className="underline cursor-pointer">
              Close
            </button>
          </div>
          {diffLines.length === 0 ? (
            <div>No changes vs comparison revision.</div>
          ) : (
            diffLines.map((line, i) => (
              <div
                key={i}
                className={
                  line.startsWith("+")
                    ? "text-emerald-300"
                    : line.startsWith("-")
                    ? "text-rose-300"
                    : "text-white/75"
                }
              >
                {line}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
