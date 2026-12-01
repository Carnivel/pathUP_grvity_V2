"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CloudOff,
  ExternalLink,
  Eye,
  FilePlus2,
  Globe,
  HelpCircle,
  Loader2,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  PanelLeft,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  RefreshCw,
  Save,
  Send,
  Share2,
  Undo2,
  XCircle,
} from "lucide-react";
import { STATUS_BADGE_MAP } from "../../StudioShell";

function formatSaveClock(ts) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export default function StickyEditorialHeader({
  isNew = false,
  article,
  activeRevision,
  saveStatus, // { state, lastSavedAt, error, confirmedDraftVersion }
  isEditable,
  canEditRole,
  isReviewer,
  isPublisher,
  actionBusy,
  focusMode,
  onToggleFocusMode,
  sidebarCollapsed,
  onToggleSidebarCollapsed,
  inspectorOpen,
  onToggleInspector,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSaveDraft,
  onOpenPreview,
  onCreatePreviewLink,
  onSubmitReview,
  onStartWorkingDraft,
  onOpenRejectModal,
  onApprove,
  onOpenScheduleModal,
  onPublish,
  onOpenArchiveModal,
  onReopenDraft,
  onOpenShortcuts,
  onBackClick,
  canSwitchToLegacy = false,
  onSwitchToLegacy,
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  const renderSavePill = () => {
    const st = saveStatus?.state || "saved";
    if (st === "saving") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cms-text-secondary)]">
          <Loader2 className="w-3 h-3 animate-spin" /> Saving...
        </span>
      );
    }
    if (st === "dirty") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-800">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Unsaved changes
        </span>
      );
    }
    if (st === "offline") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
          <CloudOff className="w-3 h-3" /> Offline · Saved locally
        </span>
      );
    }
    if (st === "failed") {
      return (
        <button
          type="button"
          onClick={onSaveDraft}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full hover:bg-rose-100 cursor-pointer"
        >
          Save failed · Retry
        </button>
      );
    }
    if (st === "conflict") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-300 px-2 py-0.5 rounded-full">
          Conflict detected
        </span>
      );
    }
    const clock = formatSaveClock(saveStatus?.lastSavedAt);
    return (
      <span className="text-[11px] font-medium text-[var(--cms-text-muted)]">
        {isNew && !article?.id ? "New draft" : clock ? `Saved at ${clock}` : `Saved`}
      </span>
    );
  };

  return (
    <div className="sticky top-0 z-30 h-[52px] bg-[var(--cms-surface)]/95 backdrop-blur border-b border-[var(--cms-border)] px-3 sm:px-5 flex items-center justify-between gap-2">
      {/* Left Navigation & Status */}
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        {!focusMode && (
          <>
            <button
              type="button"
              onClick={onToggleSidebarCollapsed}
              title={sidebarCollapsed ? "Expand Studio navigation" : "Collapse Studio navigation"}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <Link
              href="/studio/articles"
              onClick={(e) => {
                if (onBackClick && !onBackClick()) e.preventDefault();
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#46583b] hover:underline no-underline flex-shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Articles</span>
            </Link>
            <span className="text-[var(--cms-border-strong)] hidden sm:inline">/</span>
          </>
        )}

        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border flex-shrink-0 ${
            STATUS_BADGE_MAP[article?.status || "DRAFT"] || "bg-gray-100"
          }`}
        >
          {article?.status || "DRAFT"}
        </span>

        {activeRevision && (
          <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] text-[10px] font-semibold text-[var(--cms-text-secondary)] flex-shrink-0">
            v{activeRevision.revision_number}
          </span>
        )}

        <div className="hidden sm:flex items-center pl-1 truncate">{renderSavePill()}</div>
      </div>

      {/* Right Actions Cluster */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {isEditable && (
          <div className="hidden md:flex items-center border-r border-[var(--cms-border)] pr-1.5 mr-0.5 gap-0.5">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="p-1.5 rounded-lg hover:bg-[var(--cms-surface-subtle)] disabled:opacity-35 text-[var(--cms-text-secondary)] cursor-pointer disabled:cursor-default"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="p-1.5 rounded-lg hover:bg-[var(--cms-surface-subtle)] disabled:opacity-35 text-[var(--cms-text-secondary)] cursor-pointer disabled:cursor-default"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenPreview}
          title="Responsive Preview (Desktop / Tablet / Mobile)"
          className="cms-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Preview</span>
        </button>

        <button
          type="button"
          onClick={onToggleFocusMode}
          title={focusMode ? "Exit Focus Mode (Ctrl+Shift+F)" : "Focus Mode (Ctrl+Shift+F)"}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition ${
            focusMode
              ? "bg-[#e8eedc] border-[#5b7349] text-[#1e2b18]"
              : "border-[var(--cms-border)] bg-[var(--cms-surface)] text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)]"
          }`}
        >
          {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          <span className="hidden xl:inline">{focusMode ? "Exit Focus" : "Focus"}</span>
        </button>

        {!focusMode && (
          <button
            type="button"
            onClick={onToggleInspector}
            title={inspectorOpen ? "Collapse Inspector" : "Expand Inspector"}
            aria-label={inspectorOpen ? "Collapse Inspector" : "Expand Inspector"}
            className={`p-1.5 rounded-lg border text-xs cursor-pointer transition ${
              inspectorOpen
                ? "border-[#c9d8b8] bg-[#f3f6ef] text-[#1e2b18]"
                : "border-[var(--cms-border)] bg-[var(--cms-surface)] text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)]"
            }`}
          >
            {inspectorOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          </button>
        )}

        {isEditable && (
          <>
            <button
              type="button"
              disabled={actionBusy || saveStatus?.state === "saving"}
              onClick={onSaveDraft}
              title="Save Draft (Ctrl+S)"
              className="cms-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Save Draft</span>
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={onSubmitReview}
              className="cms-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit</span>
            </button>
          </>
        )}

        {canEditRole && activeRevision?.is_frozen && article?.status !== "ARCHIVED" && (
          <button
            type="button"
            disabled={actionBusy}
            onClick={onStartWorkingDraft}
            className="cms-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" /> New Working Draft
          </button>
        )}

        {isReviewer && activeRevision?.workflow_status === "IN_REVIEW" && (
          <>
            <button
              type="button"
              disabled={actionBusy}
              onClick={onOpenRejectModal}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" /> Changes
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={onApprove}
              className="cms-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </button>
          </>
        )}

        {isPublisher &&
          activeRevision?.workflow_status === "APPROVED" &&
          article?.published_revision?.id !== activeRevision?.id && (
            <>
              <button
                type="button"
                disabled={actionBusy}
                onClick={onOpenScheduleModal}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-semibold cursor-pointer"
              >
                <CalendarClock className="w-3.5 h-3.5" /> Schedule
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={onPublish}
                className="cms-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" /> Publish
              </button>
            </>
          )}

        {article?.status === "ARCHIVED" && canEditRole && (
          <button
            type="button"
            disabled={actionBusy}
            onClick={onReopenDraft}
            className="cms-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reopen
          </button>
        )}

        {/* Overflow Additional Actions */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-label="Additional actions"
            className="p-1.5 rounded-lg border border-[var(--cms-border)] hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {moreOpen && (
            <div className="absolute right-0 mt-1.5 w-56 cms-card shadow-xl py-1.5 z-50 text-xs">
              {article?.status === "PUBLISHED" && article?.slug && (
                <Link
                  href={`/guides/${article.slug}`}
                  target="_blank"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--cms-surface-subtle)] no-underline text-inherit"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#5b7349]" /> View Live Guide
                </Link>
              )}
              {activeRevision?.id && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onCreatePreviewLink?.();
                  }}
                  className="w-full text-left flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#5b7349]" /> Open Private Share Link
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenShortcuts?.();
                }}
                className="w-full text-left flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#5b7349]" /> Keyboard Shortcuts
              </button>
              {canSwitchToLegacy && article?.id && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onSwitchToLegacy?.();
                  }}
                  className="w-full text-left flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Switch to Legacy Form View
                </button>
              )}
              {isPublisher && article?.status === "PUBLISHED" && (
                <>
                  <div className="my-1 border-t border-[var(--cms-border)]" />
                  <button
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      onOpenArchiveModal?.();
                    }}
                    className="w-full text-left flex items-center gap-2 px-3.5 py-2 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" /> Withdraw / Archive Guide
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
