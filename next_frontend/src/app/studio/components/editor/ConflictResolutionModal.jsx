"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, Copy, RefreshCw, X } from "lucide-react";

/**
 * 409 Conflict Resolution dialog preventing silent overwrites.
 * Preserves local unsaved changes, displays meaningful comparison vs latest server revision,
 * and lets the author copy local JSON/text safely before loading server state.
 */
export default function ConflictResolutionModal({
  open,
  conflictDetails,
  localSnapshot,
  onReloadServer,
  onClose,
}) {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const serverBlocks = Array.isArray(conflictDetails?.body_blocks) ? conflictDetails.body_blocks : [];
  const localBlocks = Array.isArray(localSnapshot?.body_blocks) ? localSnapshot.body_blocks : [];

  const handleCopyLocal = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          {
            title: localSnapshot?.title || "",
            proposed_slug: localSnapshot?.proposed_slug || "",
            description: localSnapshot?.description || "",
            body_blocks: localBlocks,
          },
          null,
          2
        )
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Revision conflict detected">
      <div className="cms-card w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border-rose-300">
        <div className="px-5 py-4 border-b border-rose-200 bg-rose-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-rose-950">
            <AlertTriangle className="w-5 h-5 text-rose-700 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-bold">
                Draft Conflict Detected (Server is at draft v{conflictDetails?.server_draft_version ?? "?"})
              </h3>
              <p className="text-[11px] text-rose-800">
                Another session modified this revision. Your unsaved local draft is preserved below so nothing is lost.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-2">
            <div className="font-bold text-amber-950">Your Unsaved Local Draft (v{conflictDetails?.client_draft_version ?? "?"})</div>
            <div>
              <span className="text-[10px] uppercase text-[var(--cms-text-muted)] block">Title</span>
              <div className="font-semibold">{localSnapshot?.title || "—"}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--cms-text-muted)] block">Slug</span>
              <div className="font-mono">{localSnapshot?.proposed_slug || "—"}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--cms-text-muted)] block">Blocks ({localBlocks.length})</span>
              <div className="max-h-44 overflow-y-auto space-y-1 mt-1 bg-white rounded-lg p-2 border border-amber-200/70 font-mono text-[10px]">
                {localBlocks.map((b, i) => (
                  <div key={b.id || i} className="truncate">
                    [{i + 1}] {b.type}: {b.text || b.title || b.caption || b.alt || "(structured)"}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/50 p-3.5 space-y-2">
            <div className="font-bold text-[var(--cms-text-primary)]">
              Latest Server Draft (v{conflictDetails?.server_draft_version ?? "?"})
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--cms-text-muted)] block">Title</span>
              <div className="font-semibold">{conflictDetails?.title || "—"}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--cms-text-muted)] block">Slug</span>
              <div className="font-mono">{conflictDetails?.proposed_slug || "—"}</div>
            </div>
            <div>
              <span className="text-[10px] uppercase text-[var(--cms-text-muted)] block">Blocks ({serverBlocks.length})</span>
              <div className="max-h-44 overflow-y-auto space-y-1 mt-1 bg-white rounded-lg p-2 border border-[var(--cms-border)] font-mono text-[10px]">
                {serverBlocks.map((b, i) => (
                  <div key={b.id || i} className="truncate">
                    [{i + 1}] {b.type}: {b.text || b.title || b.caption || b.alt || "(structured)"}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/40 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={handleCopyLocal}
            className="cms-btn-secondary px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied Local Draft JSON" : "Copy Unsaved Draft JSON"}
          </button>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="cms-btn-secondary px-3 py-1.5 cursor-pointer">
              Keep Comparing
            </button>
            <button
              type="button"
              onClick={onReloadServer}
              className="cms-btn-primary px-4 py-1.5 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Load Latest Server Revision
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
