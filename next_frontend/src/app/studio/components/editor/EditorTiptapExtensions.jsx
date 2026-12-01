"use client";

import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Superscript from "@tiptap/extension-superscript";
import Subscript from "@tiptap/extension-subscript";
import { Placeholder, CharacterCount } from "@tiptap/extensions";
import Suggestion from "@tiptap/suggestion";
import { Extension, Mark, Node, mergeAttributes, wrappingInputRule } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { ReactNodeViewRenderer } from "@tiptap/react";
import PathUpQuotationView from "./nodeViews/PathUpQuotationView";
import PathUpCalloutView from "./nodeViews/PathUpCalloutView";
import PathUpStructuredBlockView from "./nodeViews/PathUpStructuredBlockView";
import PathUpUnsupportedView from "./nodeViews/PathUpUnsupportedView";
import { MAX_LIST_DEPTH, createBlockId, isSafeUrl } from "./pathupBlockAdapter";

export const TOP_LEVEL_BLOCK_TYPES = new Set([
  "heading",
  "paragraph",
  "bulletList",
  "orderedList",
  "horizontalRule",
  "pathupQuotation",
  "pathupCallout",
  "pathupStructuredBlock",
  "pathupUnsupportedBlock",
]);

/**
 * Custom Citation Mark rendering inline source markers `[1]` tied cleanly to ClaimEvidence.id.
 */
export const CiteMark = Mark.create({
  name: "cite",
  inclusive: false,
  addAttributes() {
    return {
      claim_id: {
        default: null,
        parseHTML: (el) => {
          const val = el.getAttribute("data-cite-id");
          return val ? Number(val) : null;
        },
        renderHTML: (attrs) => (attrs.claim_id ? { "data-cite-id": String(attrs.claim_id) } : {}),
      },
    };
  },
  parseHTML() {
    return [{ tag: "sup[data-cite-id]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "sup",
      mergeAttributes(HTMLAttributes, {
        class:
          "inline-flex items-center rounded bg-[#e8eedc] px-1 mx-0.5 text-[11px] font-semibold text-[#1e2b18] cursor-pointer",
      }),
      0,
    ];
  },
});

/**
 * Quotation block node preserving rich inline formatting + attribution + source_url.
 */
export const PathUpQuotationNode = Node.create({
  name: "pathupQuotation",
  group: "block",
  content: "paragraph+",
  defining: true,
  draggable: true,
  addAttributes() {
    return {
      blockId: { default: null },
      attribution: { default: "" },
      source_url: { default: "" },
      extra: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "blockquote[data-pathup-quote]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["blockquote", mergeAttributes(HTMLAttributes, { "data-pathup-quote": "1" }), 0];
  },
  addInputRules() {
    return [wrappingInputRule({ find: /^\s*>\s$/, type: this.type })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(PathUpQuotationView);
  },
});

/**
 * Callout block node supporting info / warning / tip variants with inline rich prose.
 */
export const PathUpCalloutNode = Node.create({
  name: "pathupCallout",
  group: "block",
  content: "paragraph+",
  defining: true,
  draggable: true,
  addAttributes() {
    return {
      blockId: { default: null },
      variant: { default: "info" },
      title: { default: "" },
      extra: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: "aside[data-pathup-callout]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["aside", mergeAttributes(HTMLAttributes, { "data-pathup-callout": "1" }), 0];
  },
  addNodeView() {
    return ReactNodeViewRenderer(PathUpCalloutView);
  },
});

/**
 * Structured atom NodeView wrapping PathUp tables, media, FAQs, Core cards, charts, CTAs, TOC.
 */
export const PathUpStructuredBlockNode = Node.create({
  name: "pathupStructuredBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return {
      blockId: { default: null },
      blockType: { default: "callout" },
      payload: { default: {} },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-pathup-structured]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-pathup-structured": "1" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(PathUpStructuredBlockView);
  },
});

/**
 * Read-only preservation NodeView for unrecognized future schema blocks.
 */
export const PathUpUnsupportedBlockNode = Node.create({
  name: "pathupUnsupportedBlock",
  group: "block",
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      blockId: { default: null },
      blockType: { default: "unknown" },
      rawBlock: { default: {} },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-pathup-unsupported]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-pathup-unsupported": "1" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(PathUpUnsupportedView);
  },
});

/**
 * Assigns deterministic unique `blockId` across all top-level blocks (preserving reorder/merge IDs,
 * regenerating cloned/split duplicates) and caps list nesting at depth 4.
 */
export const BlockIdAndDepthExtension = Extension.create({
  name: "pathupBlockIntegrity",
  addGlobalAttributes() {
    return [
      {
        types: ["heading", "paragraph", "bulletList", "orderedList", "horizontalRule"],
        attributes: {
          blockId: {
            default: null,
            parseHTML: (el) => el.getAttribute("data-block-id") || null,
            renderHTML: (attrs) => (attrs.blockId ? { "data-block-id": attrs.blockId } : {}),
          },
          originalType: { default: null },
          anchor: { default: "" },
          dividerStyle: { default: "solid" },
          extra: { default: null },
        },
      },
    ];
  },
  addProseMirrorPlugins() {
    const pluginKey = new PluginKey("pathupBlockIdAndDepth");
    return [
      new Plugin({
        key: pluginKey,
        appendTransaction(transactions, _oldState, newState) {
          if (!transactions.some((tr) => tr.docChanged)) return null;
          const tr = newState.tr;
          let modified = false;
          const seenIds = new Set();

          newState.doc.forEach((node, pos) => {
            if (!TOP_LEVEL_BLOCK_TYPES.has(node.type.name)) return;
            const curId = node.attrs?.blockId;
            if (!curId || seenIds.has(curId)) {
              const freshId = createBlockId();
              seenIds.add(freshId);
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, blockId: freshId });
              modified = true;
            } else {
              seenIds.add(curId);
            }
          });

          return modified ? tr : null;
        },
        filterTransaction(tr) {
          if (!tr.docChanged) return true;
          // Enforce list nesting ceiling <= MAX_LIST_DEPTH (4)
          let maxDepth = 0;
          const walk = (node, listDepth) => {
            const nextDepth =
              node.type.name === "bulletList" || node.type.name === "orderedList"
                ? listDepth + 1
                : listDepth;
            if (nextDepth > maxDepth) maxDepth = nextDepth;
            if (maxDepth > MAX_LIST_DEPTH) return;
            node.content.forEach((child) => walk(child, nextDepth));
          };
          walk(tr.doc, 0);
          return maxDepth <= MAX_LIST_DEPTH;
        },
      }),
    ];
  },
});

export function moveTopLevelBlock(editor, fromIndex, direction) {
  if (!editor || !editor.isEditable) return false;
  const doc = editor.state.doc;
  const count = doc.childCount;
  const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1;
  if (fromIndex < 0 || fromIndex >= count || toIndex < 0 || toIndex >= count) return false;

  const nodes = [];
  for (let i = 0; i < count; i += 1) nodes.push(doc.child(i));
  const [moved] = nodes.splice(fromIndex, 1);
  nodes.splice(toIndex, 0, moved);

  const tr = editor.state.tr.replaceWith(0, doc.content.size, nodes);
  editor.view.dispatch(tr);
  return true;
}

export function reorderTopLevelBlockTo(editor, fromIndex, targetIndex) {
  if (!editor || !editor.isEditable) return false;
  const doc = editor.state.doc;
  const count = doc.childCount;
  if (fromIndex === targetIndex || fromIndex < 0 || fromIndex >= count || targetIndex < 0 || targetIndex >= count) {
    return false;
  }
  const nodes = [];
  for (let i = 0; i < count; i += 1) nodes.push(doc.child(i));
  const [moved] = nodes.splice(fromIndex, 1);
  nodes.splice(targetIndex, 0, moved);
  const tr = editor.state.tr.replaceWith(0, doc.content.size, nodes);
  editor.view.dispatch(tr);
  return true;
}

export function duplicateTopLevelBlock(editor, index) {
  if (!editor || !editor.isEditable) return false;
  const doc = editor.state.doc;
  if (index < 0 || index >= doc.childCount) return false;
  const node = doc.child(index);
  const json = JSON.parse(JSON.stringify(node.toJSON()));
  const freshId = createBlockId();
  json.attrs = { ...(json.attrs || {}), blockId: freshId };
  if (json.attrs.payload && typeof json.attrs.payload === "object") {
    json.attrs.payload = { ...json.attrs.payload, id: freshId };
  }

  let insertPos = 0;
  for (let i = 0; i <= index; i += 1) insertPos += doc.child(i).nodeSize;
  editor.chain().focus().insertContentAt(insertPos, json).run();
  return true;
}

export function findTopLevelIndexAtSelection(state) {
  const { $from } = state.selection;
  if ($from.depth === 0) {
    // NodeSelection on atom block sits at depth 0
    const idx = $from.index(0);
    return Math.min(state.doc.childCount - 1, Math.max(0, idx));
  }
  return $from.index(0);
}

/**
 * Keyboard shortcuts for moving & duplicating blocks cleanly without mouse drag.
 */
export const KeyboardBlockShortcuts = Extension.create({
  name: "pathupBlockKeyboardShortcuts",
  addKeyboardShortcuts() {
    return {
      "Alt-ArrowUp": ({ editor }) => {
        const idx = findTopLevelIndexAtSelection(editor.state);
        return moveTopLevelBlock(editor, idx, "up");
      },
      "Alt-ArrowDown": ({ editor }) => {
        const idx = findTopLevelIndexAtSelection(editor.state);
        return moveTopLevelBlock(editor, idx, "down");
      },
      "Mod-Shift-d": ({ editor }) => {
        const idx = findTopLevelIndexAtSelection(editor.state);
        return duplicateTopLevelBlock(editor, idx);
      },
    };
  },
});

export function createSlashCommandExtension(slashBridgeRef = null) {
  return Extension.create({
    name: "pathupSlashCommand",
    addStorage() {
      return { handlers: null };
    },
    addCommands() {
      return {
        setPathUpSlashHandlers:
          (handlers) =>
          ({ editor }) => {
            if (editor?.storage?.pathupSlashCommand) {
              editor.storage.pathupSlashCommand.handlers = handlers;
            }
            return true;
          },
      };
    },
    addProseMirrorPlugins() {
      return [
        Suggestion({
          editor: this.editor,
          char: "/",
          allowSpaces: false,
          startOfLine: false,
          allow: ({ state, range }) => {
            const $from = state.doc.resolve(range.from);
            const parent = $from.parent;
            return parent.type.name === "paragraph";
          },
          items: ({ query }) => query,
          render: () => {
            let currentEditor = null;
            return {
              onStart: (props) => {
                currentEditor = props.editor;
                const h = currentEditor?.storage?.pathupSlashCommand?.handlers || slashBridgeRef?.current;
                h?.onOpen?.(props);
              },
              onUpdate: (props) => {
                currentEditor = props.editor || currentEditor;
                const h = currentEditor?.storage?.pathupSlashCommand?.handlers || slashBridgeRef?.current;
                h?.onUpdate?.(props);
              },
              onKeyDown: (props) => {
                const h = currentEditor?.storage?.pathupSlashCommand?.handlers || slashBridgeRef?.current;
                return Boolean(h?.onKeyDown?.(props));
              },
              onExit: (props) => {
                const h = (props?.editor || currentEditor)?.storage?.pathupSlashCommand?.handlers || slashBridgeRef?.current;
                h?.onClose?.();
                currentEditor = null;
              },
            };
          },
        }),
      ];
    },
  });
}

export function buildPathUpEditorExtensions(slashBridgeRef) {
  return [
    StarterKit.configure({
      blockquote: false,
      codeBlock: false,
      heading: { levels: [2, 3, 4, 5, 6] },
      dropcursor: { color: "#5b7349", width: 2 },
      link: {
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        validate: (href) => isSafeUrl(href, true),
        HTMLAttributes: {
          class: "underline decoration-[#5b7349]/50 underline-offset-2 text-[#46583b]",
        },
      },
    }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Superscript,
    Subscript,
    CiteMark,
    Placeholder.configure({
      includeChildren: false,
      placeholder: ({ node }) => {
        if (node.type.name === "heading") {
          return `Heading ${node.attrs?.level || 2}...`;
        }
        return "Start writing, or type / to insert a block...";
      },
    }),
    CharacterCount,
    PathUpQuotationNode,
    PathUpCalloutNode,
    PathUpStructuredBlockNode,
    PathUpUnsupportedBlockNode,
    BlockIdAndDepthExtension,
    KeyboardBlockShortcuts,
    createSlashCommandExtension(slashBridgeRef),
  ];
}
