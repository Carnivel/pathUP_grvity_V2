"use client";

import React from "react";
import { CalendarClock, Globe, Share2, ShieldAlert } from "lucide-react";

export default function PublishTab({
  article,
  activeRevision,
  isPublisher,
  isSuperAdmin,
  isSelfContributor,
  overrideReason,
  onOverrideReasonChange,
  actionBusy,
  onScheduleClick,
  onCancelSchedule,
  onPublishNow,
  onCreatePreviewLink,
  onOpenArchiveModal,
}) {
  const showOverrideBox =
    isSuperAdmin &&
    isSelfContributor &&
    ["IN_REVIEW", "APPROVED"].includes(activeRevision?.workflow_status || "");

  return (
    <div className="space-y-4 text-xs">
      <div className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/60 p-3 space-y-1.5">
        <div className="flex justify-between">
          <span className="text-[var(--cms-text-muted)]">Article Status</span>
          <strong className="text-[var(--cms-text-primary)]">{article?.status || "DRAFT"}</strong>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--cms-text-muted)]">Working Revision</span>
          <strong>
            {activeRevision ? `v${activeRevision.revision_number} (${activeRevision.workflow_status})` : "Unsaved Draft"}
          </strong>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--cms-text-muted)]">Live Published</span>
          <strong>
            {article?.published_revision ? `v${article.published_revision.revision_number}` : "Not yet live"}
          </strong>
        </div>
        {article?.published_at && (
          <div className="flex justify-between">
            <span className="text-[var(--cms-text-muted)]">Published Date</span>
            <span>{new Date(article.published_at).toLocaleDateString()}</span>
          </div>
        )}
      </div>

      {article?.scheduled_publish_at && (
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 space-y-2 text-violet-950">
          <div className="font-bold flex items-center gap-1.5">
            <CalendarClock className="w-4 h-4 text-violet-700" />
            Scheduled Publication
          </div>
          <div className="text-[11px]">
            {new Date(article.scheduled_publish_at).toLocaleString()} ({article.scheduled_timezone})
          </div>
          {isPublisher && (
            <button
              type="button"
              disabled={actionBusy}
              onClick={onCancelSchedule}
              className="cms-btn-secondary px-2.5 py-1 text-[11px] cursor-pointer"
            >
              Cancel Schedule
            </button>
          )}
        </div>
      )}

      {showOverrideBox && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-1.5 text-amber-950">
          <div className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-700" /> Super Admin Separation Override
          </div>
          <p className="text-[11px]">
            You authored/edited this revision. Emergency approval or publishing requires an audited justification note.
          </p>
          <input
            type="text"
            value={overrideReason}
            onChange={(e) => onOverrideReasonChange?.(e.target.value)}
            placeholder="Mandatory emergency audit reason..."
            className="w-full px-2.5 py-1.5 cms-input bg-white"
          />
        </div>
      )}

      {isPublisher &&
        activeRevision?.workflow_status === "APPROVED" &&
        article?.published_revision?.id !== activeRevision?.id && (
          <div className="space-y-2">
            <button
              type="button"
              disabled={actionBusy}
              onClick={onPublishNow}
              className="w-full cms-btn-primary py-2 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" /> Publish Approved Revision Now
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={onScheduleClick}
              className="w-full py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" /> Schedule Future Publication
            </button>
          </div>
        )}

      {activeRevision?.id && (
        <button
          type="button"
          onClick={() => onCreatePreviewLink?.(activeRevision.id)}
          className="w-full cms-btn-secondary py-2 inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" /> Generate Expiring Private Preview Link
        </button>
      )}

      {(article?.slug_redirects || []).length > 0 && (
        <div className="pt-2 border-t border-[var(--cms-border)] space-y-1.5">
          <div className="font-bold text-[var(--cms-text-secondary)]">Active 301 Redirects</div>
          {article.slug_redirects.map((r) => (
            <div key={r.id} className="font-mono text-[11px] text-[var(--cms-text-muted)]">
              /{r.old_slug} → /{article.slug}
            </div>
          ))}
        </div>
      )}

      {isPublisher && article?.status === "PUBLISHED" && (
        <div className="pt-2 border-t border-[var(--cms-border)]">
          <button
            type="button"
            disabled={actionBusy}
            onClick={onOpenArchiveModal}
            className="w-full py-2 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 font-semibold hover:bg-rose-100 cursor-pointer"
          >
            Withdraw / Archive From Public Delivery
          </button>
        </div>
      )}
    </div>
  );
}
