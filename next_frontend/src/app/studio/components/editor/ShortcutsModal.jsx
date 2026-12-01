"use client";

import React from "react";
import { Keyboard, X } from "lucide-react";

const SHORTCUTS = [
  ["/", "Open block slash command menu"],
  ["> Space", "Create Quotation block"],
  ["Ctrl/Cmd + B / I / U", "Bold, Italic, Underline selection"],
  ["Ctrl/Cmd + Shift + X", "Strikethrough selection"],
  ["Ctrl/Cmd + K", "Global PathUp Studio search"],
  ["Ctrl/Cmd + S", "Manual Save Draft"],
  ["Ctrl/Cmd + Z / Y", "Undo & Redo"],
  ["Ctrl/Cmd + Shift + F", "Toggle Focus Mode"],
  ["Alt + ↑ / ↓", "Move current block up or down"],
  ["Ctrl/Cmd + Shift + D", "Duplicate current block"],
];

export default function ShortcutsModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-label="Editor keyboard shortcuts">
      <div className="cms-card w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-[var(--cms-border)] flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Keyboard className="w-4 h-4 text-[#5b7349]" /> Keyboard Shortcuts
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 divide-y divide-[var(--cms-border)] text-xs">
          {SHORTCUTS.map(([keys, desc]) => (
            <div key={keys} className="py-2 flex items-center justify-between gap-4">
              <span className="text-[var(--cms-text-secondary)]">{desc}</span>
              <kbd className="px-2 py-0.5 rounded border border-[var(--cms-border-strong)] bg-[var(--cms-surface-subtle)] font-mono text-[11px] font-semibold">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
