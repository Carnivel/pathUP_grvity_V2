"use client";

import React from "react";
import { NodeViewContent, NodeViewWrapper } from "@tiptap/react";
import { AlertTriangle, Info, Lightbulb } from "lucide-react";

const VARIANT_STYLES = {
  info: {
    wrap: "bg-[#f3f6ef] border-[#c9d8b8] text-[#1e2b18]",
    badge: "bg-[#e8eedc] text-[#3d5233]",
    Icon: Info,
    label: "Info",
  },
  warning: {
    wrap: "bg-amber-50/85 border-amber-200 text-amber-950",
    badge: "bg-amber-100 text-amber-900",
    Icon: AlertTriangle,
    label: "Warning",
  },
  tip: {
    wrap: "bg-emerald-50/80 border-emerald-200 text-emerald-950",
    badge: "bg-emerald-100 text-emerald-900",
    Icon: Lightbulb,
    label: "Tip",
  },
};

export default function PathUpCalloutView({ node, updateAttributes, editor }) {
  const variant = VARIANT_STYLES[node.attrs?.variant] ? node.attrs.variant : "info";
  const cfg = VARIANT_STYLES[variant];
  const Icon = cfg.Icon;
  const editable = editor?.isEditable !== false;

  return (
    <NodeViewWrapper
      as="aside"
      className={`my-5 rounded-xl border px-4 py-3.5 transition ${cfg.wrap}`}
      data-block-id={node.attrs?.blockId || ""}
    >
      <div contentEditable={false} className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Icon className="w-4 h-4 flex-shrink-0" />
          <input
            type="text"
            disabled={!editable}
            value={node.attrs?.title || ""}
            onChange={(e) => updateAttributes({ title: e.target.value })}
            placeholder="Callout heading (optional)..."
            className="w-full bg-transparent text-xs font-bold outline-none placeholder:font-normal placeholder:opacity-65"
          />
        </div>
        {editable && (
          <div className="inline-flex rounded-md border border-black/10 overflow-hidden text-[10px] font-semibold">
            {["info", "tip", "warning"].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => updateAttributes({ variant: v })}
                className={`px-2 py-0.5 capitalize cursor-pointer ${
                  variant === v ? "bg-[#46583b] text-white" : "bg-white/60 hover:bg-white text-[var(--cms-text-secondary)]"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="pl-6 text-[15px] leading-relaxed">
        <NodeViewContent className="outline-none" />
      </div>
    </NodeViewWrapper>
  );
}
