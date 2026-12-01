"use client";

import React from "react";
import { NodeViewWrapper } from "@tiptap/react";
import { Lock } from "lucide-react";

/**
 * Non-destructive read-only fallback block preserving unknown or future schema types verbatim.
 */
export default function PathUpUnsupportedView({ node }) {
  const { blockType = "unknown", rawBlock = {} } = node.attrs || {};

  return (
    <NodeViewWrapper
      className="my-4 rounded-xl border border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-950 select-none"
      data-block-id={node.attrs?.blockId || ""}
      contentEditable={false}
    >
      <div className="flex items-center justify-between gap-2 font-semibold">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-amber-700" />
          Preserved Read-Only Block: <code className="font-mono">{blockType}</code>
        </span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-900">Schema Protected</span>
      </div>
      <p className="mt-1 text-[11px] text-amber-900/80">
        This block belongs to a newer or external schema version and is preserved intact on save.
      </p>
      <pre className="mt-2 max-h-28 overflow-auto rounded bg-white/80 p-2 font-mono text-[10px] border border-amber-200">
        {JSON.stringify(rawBlock, null, 2)}
      </pre>
    </NodeViewWrapper>
  );
}
