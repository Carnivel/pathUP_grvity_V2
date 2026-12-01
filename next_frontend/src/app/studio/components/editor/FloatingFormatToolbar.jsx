"use client";

import React, { useEffect, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookMarked,
  Code,
  Eraser,
  Italic,
  Link2,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
  Unlink,
} from "lucide-react";
import { studioApi } from "@/lib/studioApi";
import { isSafeUrl } from "./pathupBlockAdapter";

export default function FloatingFormatToolbar({ editor, claims = [], editable = true }) {
  const [coords, setCoords] = useState(null);
  const [linkMode, setLinkMode] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkSuggestions, setLinkSuggestions] = useState([]);
  const [linkError, setLinkError] = useState("");
  const [citeMode, setCiteMode] = useState(false);

  useEffect(() => {
    if (!editor || !editable) {
      return undefined;
    }

    const updateToolbar = () => {
      const { state, view } = editor;
      const { selection } = state;
      if (selection.empty || selection.node || !editor.isFocused) {
        if (!linkMode && !citeMode) setCoords(null);
        return;
      }
      // Show only for inline text selections
      const text = state.doc.textBetween(selection.from, selection.to, " ");
      if (!text.trim()) {
        if (!linkMode && !citeMode) setCoords(null);
        return;
      }
      try {
        const start = view.coordsAtPos(selection.from);
        const end = view.coordsAtPos(selection.to);
        const midX = (start.left + end.right) / 2;
        setCoords({
          top: Math.max(12, start.top - 48),
          left: Math.min(Math.max(16, midX - 210), Math.max(16, window.innerWidth - 440)),
        });
      } catch {
        setCoords(null);
      }
    };

    editor.on("selectionUpdate", updateToolbar);
    editor.on("blur", () => {
      if (!linkMode && !citeMode) {
        setTimeout(() => {
          if (!editor.isFocused && !linkMode && !citeMode) setCoords(null);
        }, 120);
      }
    });
    return () => {
      editor.off("selectionUpdate", updateToolbar);
    };
  }, [editor, editable, linkMode, citeMode]);

  useEffect(() => {
    if (!linkMode) return undefined;
    const q = linkUrl.trim();
    if (q.startsWith("http") || q.startsWith("/")) {
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await studioApi.getLinkSuggestions(q);
        setLinkSuggestions(res?.results || []);
      } catch {
        setLinkSuggestions([]);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [linkMode, linkUrl]);

  const trimmedLinkQuery = linkUrl.trim();
  const visibleLinkSuggestions =
    trimmedLinkQuery.startsWith("http") || trimmedLinkQuery.startsWith("/") ? [] : linkSuggestions;

  if (!editor || !coords || !editable) return null;

  const currentHeadingValue = editor.isActive("heading", { level: 2 })
    ? "h2"
    : editor.isActive("heading", { level: 3 })
    ? "h3"
    : editor.isActive("heading", { level: 4 })
    ? "h4"
    : editor.isActive("heading", { level: 5 })
    ? "h5"
    : editor.isActive("heading", { level: 6 })
    ? "h6"
    : "p";

  const handleApplyLink = (href) => {
    const clean = (href || "").trim();
    if (!isSafeUrl(clean, true)) {
      setLinkError("Enter a valid https:// URL or internal /path.");
      return;
    }
    setLinkError("");
    const isInternal = clean.startsWith("/");
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({
        href: clean,
        target: isInternal ? "_self" : "_blank",
        rel: isInternal ? null : "noopener noreferrer",
      })
      .run();
    setLinkMode(false);
    setLinkUrl("");
  };

  const btnCls = (active) =>
    `p-1.5 rounded hover:bg-white/15 transition cursor-pointer ${active ? "bg-[#a3b18a]/35 text-white" : "text-[#eef3e6]"}`;

  return (
    <div
      style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
      onMouseDown={(e) => e.preventDefault()}
      className="fixed z-50 rounded-xl bg-[#1e2b18] text-white shadow-xl border border-white/15 p-1 flex flex-col gap-1 max-w-[94vw]"
      role="toolbar"
      aria-label="Inline text formatting"
    >
      <div className="flex flex-wrap items-center gap-0.5 text-xs">
        <select
          aria-label="Block text style"
          value={currentHeadingValue}
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "p") editor.chain().focus().setParagraph().run();
            else editor.chain().focus().setHeading({ level: Number(val.slice(1)) }).run();
          }}
          className="bg-white/10 text-[#eef3e6] text-[11px] font-semibold rounded px-1.5 py-1 outline-none mr-1 cursor-pointer"
        >
          <option value="p" className="text-slate-900">Paragraph</option>
          <option value="h2" className="text-slate-900">Heading 2</option>
          <option value="h3" className="text-slate-900">Heading 3</option>
          <option value="h4" className="text-slate-900">Heading 4</option>
          <option value="h5" className="text-slate-900">Heading 5</option>
          <option value="h6" className="text-slate-900">Heading 6</option>
        </select>

        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} title="Bold (Ctrl+B)" className={btnCls(editor.isActive("bold"))}>
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic (Ctrl+I)" className={btnCls(editor.isActive("italic"))}>
          <Italic className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} title="Underline (Ctrl+U)" className={btnCls(editor.isActive("underline"))}>
          <Underline className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough" className={btnCls(editor.isActive("strike"))}>
          <Strikethrough className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleCode().run()} title="Inline Code" className={btnCls(editor.isActive("code"))}>
          <Code className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleSuperscript().run()} title="Superscript" className={btnCls(editor.isActive("superscript"))}>
          <Superscript className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleSubscript().run()} title="Subscript" className={btnCls(editor.isActive("subscript"))}>
          <Subscript className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-white/15 mx-0.5" />

        <button type="button" onClick={() => editor.chain().focus().setTextAlign("left").run()} title="Align Left" className={btnCls(editor.isActive({ textAlign: "left" }))}>
          <AlignLeft className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("center").run()} title="Align Center" className={btnCls(editor.isActive({ textAlign: "center" }))}>
          <AlignCenter className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("right").run()} title="Align Right" className={btnCls(editor.isActive({ textAlign: "right" }))}>
          <AlignRight className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-white/15 mx-0.5" />

        <button
          type="button"
          onClick={() => {
            setLinkUrl(editor.getAttributes("link")?.href || "");
            setLinkMode((v) => !v);
            setCiteMode(false);
            setLinkError("");
          }}
          title="Add or Edit Link"
          className={btnCls(editor.isActive("link") || linkMode)}
        >
          <Link2 className="w-3.5 h-3.5" />
        </button>
        {editor.isActive("link") && (
          <button
            type="button"
            onClick={() => editor.chain().focus().unsetLink().run()}
            title="Remove Link"
            className={btnCls(false)}
          >
            <Unlink className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setCiteMode((v) => !v);
            setLinkMode(false);
          }}
          title="Link Revision Citation Claim"
          className={btnCls(editor.isActive("cite") || citeMode)}
        >
          <BookMarked className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().unsetAllMarks().run()}
          title="Clear Formatting"
          className={btnCls(false)}
        >
          <Eraser className="w-3.5 h-3.5" />
        </button>
      </div>

      {linkMode && (
        <div className="p-2 bg-[#2b3c23] rounded-lg space-y-1.5 text-xs" onMouseDown={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-1.5">
            <input
              autoFocus
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApplyLink(linkUrl);
                } else if (e.key === "Escape") {
                  setLinkMode(false);
                }
              }}
              placeholder="Paste URL (https://...) or search guides/colleges..."
              className="flex-1 bg-white text-slate-900 rounded px-2 py-1 text-xs outline-none min-w-[240px]"
            />
            <button
              type="button"
              onClick={() => handleApplyLink(linkUrl)}
              className="px-2.5 py-1 rounded bg-[#5b7349] hover:bg-[#6e8a58] font-semibold cursor-pointer"
            >
              Apply
            </button>
          </div>
          {linkError && <div className="text-[11px] text-rose-200">{linkError}</div>}
          {visibleLinkSuggestions.length > 0 && (
            <div className="max-h-36 overflow-y-auto divide-y divide-white/10 rounded bg-[#1e2b18]/90">
              {visibleLinkSuggestions.map((s, i) => (
                <button
                  key={`${s.url}-${i}`}
                  type="button"
                  onClick={() => handleApplyLink(s.url)}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-white/10 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="truncate">{s.title}</span>
                  <span className="text-[10px] text-[#a3b18a] uppercase flex-shrink-0">{s.kind}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {citeMode && (
        <div className="p-2 bg-[#2b3c23] rounded-lg space-y-1 text-xs max-w-sm" onMouseDown={(e) => e.stopPropagation()}>
          <div className="text-[11px] font-semibold text-[#dce6d0]">Attach Citation Claim (Current Revision)</div>
          {claims.length === 0 ? (
            <div className="text-[11px] text-white/75">No claims added yet. Add a source in the Sources inspector tab first.</div>
          ) : (
            <div className="max-h-36 overflow-y-auto space-y-1">
              {claims.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    editor.chain().focus().setMark("cite", { claim_id: c.id }).run();
                    setCiteMode(false);
                  }}
                  className="w-full text-left px-2 py-1 rounded bg-white/10 hover:bg-white/20 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="truncate">{c.claim_statement}</span>
                  <span className="text-[10px] font-mono text-[#a3b18a]">#{c.id}</span>
                </button>
              ))}
              {editor.isActive("cite") && (
                <button
                  type="button"
                  onClick={() => {
                    editor.chain().focus().unsetMark("cite").run();
                    setCiteMode(false);
                  }}
                  className="w-full text-center px-2 py-1 rounded bg-rose-700/80 hover:bg-rose-700 text-[11px] cursor-pointer"
                >
                  Remove Citation Marker
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
