"use client";

import React from "react";
import { NodeViewContent, NodeViewWrapper } from "@tiptap/react";
import { Quote } from "lucide-react";

export default function PathUpQuotationView({ node, updateAttributes, editor }) {
  const { attribution = "", source_url = "" } = node.attrs || {};
  const editable = editor?.isEditable !== false;

  return (
    <NodeViewWrapper
      as="figure"
      className="my-5 rounded-r-xl border-l-4 border-[#5b7349] bg-[var(--cms-surface-subtle)]/70 px-5 py-4"
      data-block-id={node.attrs?.blockId || ""}
    >
      <div className="flex items-start gap-2.5">
        <Quote className="w-4 h-4 text-[#5b7349] mt-1.5 flex-shrink-0" contentEditable={false} />
        <blockquote className="flex-1 min-w-0 italic text-[var(--cms-text-primary)]">
          <NodeViewContent className="outline-none" />
        </blockquote>
      </div>

      <figcaption
        contentEditable={false}
        className="mt-3 pl-6 flex flex-wrap items-center gap-2 text-xs text-[var(--cms-text-muted)]"
      >
        <input
          type="text"
          disabled={!editable}
          value={attribution}
          onChange={(e) => updateAttributes({ attribution: e.target.value })}
          placeholder="Attribution (e.g. NIRF 2026 Report)..."
          className="bg-transparent border-b border-transparent focus:border-[var(--cms-border-strong)] outline-none py-0.5 text-xs font-medium text-[var(--cms-text-secondary)] min-w-[180px]"
        />
        <input
          type="url"
          disabled={!editable}
          value={source_url}
          onChange={(e) => updateAttributes({ source_url: e.target.value })}
          placeholder="Optional source https://..."
          className="bg-transparent border-b border-transparent focus:border-[var(--cms-border-strong)] outline-none py-0.5 text-[11px] font-mono text-[var(--cms-text-muted)] flex-1 min-w-[160px]"
        />
      </figcaption>
    </NodeViewWrapper>
  );
}
