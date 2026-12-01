"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  duplicateTopLevelBlock,
  moveTopLevelBlock,
  reorderTopLevelBlockTo,
} from "./EditorTiptapExtensions";

export default function BlockGutterControls({ editor, containerRef, editable = true }) {
  const [hoveredBlock, setHoveredBlock] = useState(null); // { index, top, type, count }
  const [menuOpen, setMenuOpen] = useState(false);
  const dragFromRef = useRef(null);

  useEffect(() => {
    const container = containerRef?.current;
    if (!container || !editor || !editable) return undefined;

    const getTopBlocks = () => {
      const pm = container.querySelector(".ProseMirror");
      if (!pm) return [];
      return Array.from(pm.children);
    };

    const handleMouseMove = (e) => {
      if (menuOpen) return;
      const children = getTopBlocks();
      const cRect = container.getBoundingClientRect();
      for (let i = 0; i < children.length; i += 1) {
        const rect = children[i].getBoundingClientRect();
        if (e.clientY >= rect.top - 6 && e.clientY <= rect.bottom + 6) {
          setHoveredBlock({
            index: i,
            top: rect.top - cRect.top,
            count: children.length,
            type: editor.state.doc.child(i)?.type?.name || "paragraph",
          });
          return;
        }
      }
    };

    const handleDragOver = (e) => {
      if (dragFromRef.current === null) return;
      e.preventDefault();
    };

    const handleDrop = (e) => {
      const fromIdx = dragFromRef.current;
      dragFromRef.current = null;
      if (fromIdx === null) return;
      const children = getTopBlocks();
      for (let i = 0; i < children.length; i += 1) {
        const rect = children[i].getBoundingClientRect();
        if (e.clientY <= rect.top + rect.height / 2) {
          e.preventDefault();
          reorderTopLevelBlockTo(editor, fromIdx, i > fromIdx ? i - 1 : i);
          return;
        }
      }
      if (children.length > 0) {
        e.preventDefault();
        reorderTopLevelBlockTo(editor, fromIdx, children.length - 1);
      }
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("dragover", handleDragOver);
    container.addEventListener("drop", handleDrop);
    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("dragover", handleDragOver);
      container.removeEventListener("drop", handleDrop);
    };
  }, [editor, containerRef, editable, menuOpen]);

  if (!editor || !editable || !hoveredBlock) return null;

  const focusBlockAt = (idx) => {
    const doc = editor.state.doc;
    if (idx < 0 || idx >= doc.childCount) return 0;
    let pos = 0;
    for (let i = 0; i < idx; i += 1) pos += doc.child(i).nodeSize;
    return pos;
  };

  const handleInsertBelow = () => {
    const doc = editor.state.doc;
    const idx = hoveredBlock.index;
    let pos = 0;
    for (let i = 0; i <= idx && i < doc.childCount; i += 1) pos += doc.child(i).nodeSize;
    editor.chain().focus().insertContentAt(pos, { type: "paragraph", content: [{ type: "text", text: "/" }] }).run();
    setMenuOpen(false);
  };

  const handleConvert = (target) => {
    const pos = focusBlockAt(hoveredBlock.index);
    const chain = editor.chain().setTextSelection(pos + 1).focus();
    if (target === "p") chain.setParagraph().run();
    else if (target === "h2") chain.setHeading({ level: 2 }).run();
    else if (target === "h3") chain.setHeading({ level: 3 }).run();
    else if (target === "quote") chain.setNode("pathupQuotation").run();
    else if (target === "callout") chain.setNode("pathupCallout", { variant: "info" }).run();
    setMenuOpen(false);
  };

  const handleDeleteBlock = () => {
    const doc = editor.state.doc;
    const idx = hoveredBlock.index;
    if (idx < 0 || idx >= doc.childCount) return;
    const from = focusBlockAt(idx);
    const size = doc.child(idx).nodeSize;
    editor.chain().focus().deleteRange({ from, to: from + size }).run();
    setMenuOpen(false);
    setHoveredBlock(null);
  };

  const isTextConvertible = hoveredBlock.type === "paragraph" || hoveredBlock.type === "heading";

  return (
    <div
      style={{ top: `${Math.max(0, hoveredBlock.top + 2)}px` }}
      className="hidden md:flex items-center gap-0.5 absolute -left-12 z-20 select-none"
    >
      <button
        type="button"
        onClick={handleInsertBelow}
        title="Insert block below (/)"
        aria-label="Insert block below"
        className="w-6 h-6 rounded hover:bg-[var(--cms-surface-subtle)] text-[var(--cms-text-muted)] hover:text-[#1e2b18] flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>

      <div className="relative">
        <button
          type="button"
          draggable
          onDragStart={(e) => {
            dragFromRef.current = hoveredBlock.index;
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", String(hoveredBlock.index));
          }}
          onDragEnd={() => {
            dragFromRef.current = null;
          }}
          onClick={() => setMenuOpen((v) => !v)}
          title="Drag to reorder or click for block actions"
          aria-label="Block menu and drag handle"
          className="w-6 h-6 rounded hover:bg-[var(--cms-surface-subtle)] text-[var(--cms-text-muted)] hover:text-[#1e2b18] flex items-center justify-center cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>

        {menuOpen && (
          <div className="absolute left-0 top-7 w-48 cms-card shadow-xl py-1 z-50 text-xs">
            <button
              type="button"
              disabled={hoveredBlock.index === 0}
              onClick={() => {
                moveTopLevelBlock(editor, hoveredBlock.index, "up");
                setMenuOpen(false);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[var(--cms-surface-subtle)] disabled:opacity-40 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2"><ArrowUp className="w-3.5 h-3.5" /> Move Up</span>
              <span className="text-[10px] text-[var(--cms-text-muted)]">Alt+↑</span>
            </button>
            <button
              type="button"
              disabled={hoveredBlock.index >= hoveredBlock.count - 1}
              onClick={() => {
                moveTopLevelBlock(editor, hoveredBlock.index, "down");
                setMenuOpen(false);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[var(--cms-surface-subtle)] disabled:opacity-40 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2"><ArrowDown className="w-3.5 h-3.5" /> Move Down</span>
              <span className="text-[10px] text-[var(--cms-text-muted)]">Alt+↓</span>
            </button>
            <button
              type="button"
              onClick={() => {
                duplicateTopLevelBlock(editor, hoveredBlock.index);
                setMenuOpen(false);
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2"><Copy className="w-3.5 h-3.5" /> Duplicate</span>
              <span className="text-[10px] text-[var(--cms-text-muted)]">⌘⇧D</span>
            </button>

            {isTextConvertible && (
              <>
                <div className="my-1 border-t border-[var(--cms-border)]" />
                <div className="px-3 py-1 text-[10px] font-bold uppercase text-[var(--cms-text-muted)] flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> Convert To
                </div>
                <button type="button" onClick={() => handleConvert("p")} className="w-full text-left px-3 py-1 hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                  Paragraph
                </button>
                <button type="button" onClick={() => handleConvert("h2")} className="w-full text-left px-3 py-1 hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                  Heading 2
                </button>
                <button type="button" onClick={() => handleConvert("h3")} className="w-full text-left px-3 py-1 hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                  Heading 3
                </button>
                <button type="button" onClick={() => handleConvert("quote")} className="w-full text-left px-3 py-1 hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                  Quotation
                </button>
                <button type="button" onClick={() => handleConvert("callout")} className="w-full text-left px-3 py-1 hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                  Callout Box
                </button>
              </>
            )}

            <div className="my-1 border-t border-[var(--cms-border)]" />
            <button
              type="button"
              onClick={handleDeleteBlock}
              className="w-full px-3 py-1.5 flex items-center gap-2 text-rose-700 hover:bg-rose-50 font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Block
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
