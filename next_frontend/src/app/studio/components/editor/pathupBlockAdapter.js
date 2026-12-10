/**
 * Bidirectional adapter between Tiptap ProseMirror JSON documents and PathUp ArticleRevision.body_blocks
 * Supporting Schema v1 (7 legacy blocks), v2 (14 extended blocks), and v3 (divider, runs, alignment,
 * nested lists up to depth 4, and snapshot_meta) with deterministic block IDs and zero-loss unknown preservation.
 */

export const V1_BLOCK_TYPES = new Set([
  "section_heading",
  "paragraph",
  "list",
  "table",
  "callout",
  "image",
  "college_embed",
]);

export const V2_BLOCK_TYPES = new Set([
  "heading",
  "bullet_list",
  "ordered_list",
  "image_gallery",
  "video_embed",
  "comparison_table",
  "quotation",
  "faq",
  "college_card",
  "course_card",
  "data_chart",
  "related_articles",
  "cta",
  "table_of_contents",
]);

export const V3_BLOCK_TYPES = new Set(["divider"]);

export const V4_BLOCK_TYPES = new Set([
  "college_comparison",
  "fee_structure",
  "placement_stats",
  "cutoff_table",
  "admission_timeline",
  "eligibility_criteria",
  "entrance_exam",
  "scholarship_info",
  "source_reference",
]);

export const ALLOWED_BLOCK_TYPES = new Set([
  ...V1_BLOCK_TYPES,
  ...V2_BLOCK_TYPES,
  ...V3_BLOCK_TYPES,
  ...V4_BLOCK_TYPES,
]);

export const ALLOWED_MARK_TYPES = new Set([
  "bold",
  "italic",
  "underline",
  "strike",
  "code",
  "superscript",
  "subscript",
  "link",
  "cite",
]);

export const MAX_LIST_DEPTH = 4;

export function isSafeUrl(value, allowRelative = true) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (allowRelative && trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === "http:" || parsed.protocol === "https:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

export function createBlockId() {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return `blk-${globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 10)}`;
  }
  const rand = Math.random().toString(16).slice(2, 12).padEnd(10, "0");
  return `blk-${rand}`;
}

export function ensureValidBlockId(rawId, usedIds = null) {
  let cleaned =
    typeof rawId === "string" && rawId.trim()
      ? rawId.trim().replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 80)
      : createBlockId();
  if (usedIds) {
    while (usedIds.has(cleaned)) {
      cleaned = createBlockId();
    }
    usedIds.add(cleaned);
  }
  return cleaned;
}

export function runsToPlainText(runs) {
  if (!Array.isArray(runs)) return "";
  return runs.map((r) => (r && typeof r.text === "string" ? r.text : "")).join("").trim();
}

export function hasSchemaV3Features(blocks) {
  if (!Array.isArray(blocks)) return false;
  for (const blk of blocks) {
    if (!blk || typeof blk !== "object") continue;
    if (V3_BLOCK_TYPES.has(blk.type) || V4_BLOCK_TYPES.has(blk.type) || !ALLOWED_BLOCK_TYPES.has(blk.type)) return true;
    for (const k of ["runs", "item_runs", "header_runs", "row_runs", "nodes", "align", "has_header_row", "snapshot_meta", "extra", "options"]) {
      if (k in blk && blk[k] !== undefined) return true;
    }
    if (blk.type === "faq" && Array.isArray(blk.items)) {
      if (blk.items.some((it) => it && typeof it === "object" && "answer_runs" in it)) return true;
    }
  }
  return false;
}

export function hasSchemaV4Features(blocks) {
  if (!Array.isArray(blocks)) return false;
  for (const blk of blocks) {
    if (!blk || typeof blk !== "object") continue;
    if (V4_BLOCK_TYPES.has(blk.type)) return true;
    if (blk.type === "data_chart" && blk.options && typeof blk.options === "object") return true;
  }
  return false;
}

export function canEditInLegacyEditor(revision) {
  if (!revision || typeof revision !== "object") return true;
  if (revision.schema_capabilities && revision.schema_capabilities.legacy_editable === false) {
    return false;
  }
  if (Number(revision.block_schema_version || 1) >= 3) return false;
  return !hasSchemaV3Features(revision.body_blocks);
}

function normalizeInlineMarksForTiptap(marks = []) {
  if (!Array.isArray(marks)) return undefined;
  const out = [];
  for (const m of marks) {
    if (!m || !ALLOWED_MARK_TYPES.has(m.type)) continue;
    if (m.type === "link") {
      const href = String(m.attrs?.href || m.href || "").trim();
      if (!isSafeUrl(href, true)) continue;
      const isRel = href.startsWith("/");
      const target = m.attrs?.target === "_self" || isRel ? (m.attrs?.target || "_self") : "_blank";
      out.push({
        type: "link",
        attrs: {
          href,
          target,
          rel: target === "_blank" && !isRel ? "noopener noreferrer" : null,
        },
      });
    } else if (m.type === "cite") {
      const claimId = Number(m.attrs?.claim_id ?? m.claim_id);
      if (Number.isInteger(claimId) && claimId > 0) {
        out.push({ type: "cite", attrs: { claim_id: claimId } });
      }
    } else {
      out.push({ type: m.type });
    }
  }
  return out.length > 0 ? out : undefined;
}

function runsOrTextToTiptapInline(runs, plainText = "", lead = "") {
  const result = [];
  if (Array.isArray(runs) && runs.length > 0) {
    for (const run of runs) {
      if (!run || typeof run.text !== "string" || run.text.length === 0) continue;
      const marks = normalizeInlineMarksForTiptap(run.marks);
      const segments = run.text.split("\n");
      segments.forEach((seg, sIdx) => {
        if (seg.length > 0) {
          const textNode = { type: "text", text: seg };
          if (marks) textNode.marks = marks;
          result.push(textNode);
        }
        if (sIdx < segments.length - 1) {
          result.push({ type: "hardBreak" });
        }
      });
    }
    return result;
  }

  if (lead) {
    result.push({ type: "text", text: `${lead}${plainText ? " " : ""}`, marks: [{ type: "bold" }] });
  }
  if (plainText) {
    const str = String(plainText);
    const segments = str.split("\n");
    segments.forEach((seg, sIdx) => {
      if (seg.length > 0) {
        result.push({ type: "text", text: seg });
      }
      if (sIdx < segments.length - 1) {
        result.push({ type: "hardBreak" });
      }
    });
  }
  return result;
}

function tiptapContentToRuns(inlineContent = []) {
  if (!Array.isArray(inlineContent)) return { runs: [], text: "" };
  const runs = [];

  for (const node of inlineContent) {
    if (!node) continue;
    if (node.type === "hardBreak") {
      if (runs.length > 0 && !runs[runs.length - 1].marks) {
        runs[runs.length - 1].text += "\n";
      } else {
        runs.push({ text: "\n" });
      }
      continue;
    }
    if (node.type !== "text" || typeof node.text !== "string" || node.text.length === 0) continue;

    const cleanMarks = [];
    for (const m of node.marks || []) {
      if (!m || !ALLOWED_MARK_TYPES.has(m.type)) continue;
      if (m.type === "link") {
        const href = String(m.attrs?.href || "").trim();
        if (!isSafeUrl(href, true)) continue;
        const isRel = href.startsWith("/");
        const target = m.attrs?.target === "_self" || isRel ? (m.attrs?.target || "_self") : "_blank";
        cleanMarks.push({
          type: "link",
          attrs: {
            href: href.slice(0, 500),
            target,
            rel: target === "_blank" && !isRel ? "noopener noreferrer" : "",
          },
        });
      } else if (m.type === "cite") {
        const cid = Number(m.attrs?.claim_id);
        if (Number.isInteger(cid) && cid > 0) {
          cleanMarks.push({ type: "cite", attrs: { claim_id: cid } });
        }
      } else {
        cleanMarks.push({ type: m.type });
      }
    }

    const entry = { text: node.text };
    if (cleanMarks.length > 0) entry.marks = cleanMarks;

    // Coalesce identical consecutive mark signatures
    const prev = runs[runs.length - 1];
    if (prev && JSON.stringify(prev.marks || []) === JSON.stringify(entry.marks || [])) {
      prev.text += entry.text;
    } else {
      runs.push(entry);
    }
  }

  return {
    runs,
    text: runsToPlainText(runs),
  };
}

function listNodesToTiptapListItems(block) {
  if (Array.isArray(block.nodes) && block.nodes.length > 0) {
    const buildNode = (n) => {
      const content = [
        {
          type: "paragraph",
          content: runsOrTextToTiptapInline(n.runs, n.text || ""),
        },
      ];
      if (Array.isArray(n.children) && n.children.length > 0) {
        content.push({
          type: block.type === "ordered_list" || block.style === "ordered" ? "orderedList" : "bulletList",
          content: n.children.map(buildNode),
        });
      }
      return { type: "listItem", content };
    };
    return block.nodes.map(buildNode);
  }

  const items = Array.isArray(block.items) ? block.items : [];
  const itemRuns = Array.isArray(block.item_runs) ? block.item_runs : [];
  if (items.length === 0 && itemRuns.length === 0) {
    return [{ type: "listItem", content: [{ type: "paragraph" }] }];
  }
  const len = Math.max(items.length, itemRuns.length);
  const out = [];
  for (let i = 0; i < len; i += 1) {
    const inline = runsOrTextToTiptapInline(itemRuns[i], items[i] || "");
    out.push({
      type: "listItem",
      content: [{ type: "paragraph", content: inline }],
    });
  }
  return out;
}

function tiptapListToCanonicalNodes(pmListNode, depth = 1) {
  const nodes = [];
  const flatItems = [];
  const flatRuns = [];
  let hasNested = depth > 1;

  for (const li of pmListNode.content || []) {
    if (!li || li.type !== "listItem") continue;
    let firstPara = null;
    const childLists = [];

    for (const child of li.content || []) {
      if (child.type === "paragraph" && !firstPara) {
        firstPara = child;
      } else if (child.type === "bulletList" || child.type === "orderedList") {
        childLists.push(child);
      }
    }

    const { runs, text } = tiptapContentToRuns(firstPara?.content || []);
    const hasText = Boolean(text && text.trim()) || runs.some((r) => Boolean(r?.text && r.text.trim()));
    const nodeObj = { text };
    if (runs.length > 0 && runs.some((r) => r.marks?.length > 0 || r.text.includes("\n"))) {
      nodeObj.runs = runs;
    }

    if (hasText) {
      flatItems.push(text);
      flatRuns.push(runs.length > 0 ? runs : text ? [{ text }] : []);
    }

    if (childLists.length > 0 && depth < MAX_LIST_DEPTH) {
      const childNodes = [];
      for (const cl of childLists) {
        const sub = tiptapListToCanonicalNodes(cl, depth + 1);
        childNodes.push(...sub.nodes);
        flatItems.push(...sub.flatItems);
        flatRuns.push(...sub.flatRuns);
      }
      if (childNodes.length > 0) {
        hasNested = true;
        nodeObj.children = childNodes;
      }
    }
    if (hasText || (nodeObj.children && nodeObj.children.length > 0)) {
      nodes.push(nodeObj);
    }
  }

  return { nodes, flatItems, flatRuns, hasNested };
}

/**
 * Convert persisted PathUp body_blocks[] into a Tiptap ProseMirror document JSON.
 * Returns { ok: boolean, doc: object | null, error?: string } — never silently drops blocks.
 */
export function pathupBlocksToTiptapDoc(bodyBlocks) {
  if (bodyBlocks !== undefined && bodyBlocks !== null && !Array.isArray(bodyBlocks)) {
    return { ok: false, error: "Article body_blocks payload is corrupted (not an array).", doc: null };
  }
  const source = Array.isArray(bodyBlocks) ? bodyBlocks : [];
  if (source.length === 0) {
    return {
      ok: true,
      doc: {
        type: "doc",
        content: [{ type: "paragraph", attrs: { blockId: createBlockId() } }],
      },
    };
  }

  const usedIds = new Set();
  const content = [];

  try {
    for (let i = 0; i < source.length; i += 1) {
      const blk = source[i];
      if (!blk || typeof blk !== "object") {
        return { ok: false, error: `Block at index ${i} is malformed.`, doc: null };
      }

      const blockId = ensureValidBlockId(blk.id, usedIds);
      const bType = blk.type;
      const extra = blk.extra && typeof blk.extra === "object" ? blk.extra : null;

      if (bType === "section_heading" || bType === "heading") {
        const inline = runsOrTextToTiptapInline(blk.runs, blk.text || "");
        const attrs = {
          level: Math.min(6, Math.max(2, Number(blk.level || 2))),
          blockId,
          originalType: bType,
          anchor: blk.anchor || "",
          textAlign: blk.align || "left",
          extra,
        };
        const node = { type: "heading", attrs };
        if (inline.length > 0) node.content = inline;
        content.push(node);
      } else if (bType === "paragraph") {
        const inline = runsOrTextToTiptapInline(blk.runs, blk.text || "", blk.lead || "");
        const node = {
          type: "paragraph",
          attrs: {
            blockId,
            textAlign: blk.align || "left",
            extra,
          },
        };
        if (inline.length > 0) node.content = inline;
        content.push(node);
      } else if (bType === "list" || bType === "bullet_list" || bType === "ordered_list") {
        const isOrdered = bType === "ordered_list" || (bType === "list" && blk.style === "ordered");
        content.push({
          type: isOrdered ? "orderedList" : "bulletList",
          attrs: {
            blockId,
            originalType: bType,
            extra,
          },
          content: listNodesToTiptapListItems(blk),
        });
      } else if (bType === "divider") {
        content.push({
          type: "horizontalRule",
          attrs: {
            blockId,
            dividerStyle: blk.style || "solid",
            extra,
          },
        });
      } else if (bType === "quotation") {
        const inline = runsOrTextToTiptapInline(blk.runs, blk.text || "");
        content.push({
          type: "pathupQuotation",
          attrs: {
            blockId,
            attribution: blk.attribution || "",
            source_url: blk.source_url || "",
            extra,
          },
          content: [
            {
              type: "paragraph",
              ...(inline.length > 0 ? { content: inline } : {}),
            },
          ],
        });
      } else if (bType === "callout") {
        const inline = runsOrTextToTiptapInline(blk.runs, blk.text || "");
        content.push({
          type: "pathupCallout",
          attrs: {
            blockId,
            variant: blk.variant || "info",
            title: blk.title || "",
            extra,
          },
          content: [
            {
              type: "paragraph",
              ...(inline.length > 0 ? { content: inline } : {}),
            },
          ],
        });
      } else if (
        bType === "table" ||
        bType === "comparison_table" ||
        bType === "image" ||
        bType === "image_gallery" ||
        bType === "video_embed" ||
        bType === "faq" ||
        bType === "college_embed" ||
        bType === "college_card" ||
        bType === "course_card" ||
        bType === "data_chart" ||
        bType === "related_articles" ||
        bType === "cta" ||
        bType === "table_of_contents" ||
        V4_BLOCK_TYPES.has(bType)
      ) {
        content.push({
          type: "pathupStructuredBlock",
          attrs: {
            blockId,
            blockType: bType,
            payload: { ...blk, id: blockId },
          },
        });
      } else {
        // Unrecognized future schema block preserved read-only verbatim
        content.push({
          type: "pathupUnsupportedBlock",
          attrs: {
            blockId,
            blockType: String(bType || "unknown"),
            rawBlock: { ...blk, id: blockId },
          },
        });
      }
    }
    return { ok: true, doc: { type: "doc", content } };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || "Failed to parse revision blocks safely.",
      doc: null,
    };
  }
}

function hasAnyRichMark(runs) {
  if (!Array.isArray(runs)) return false;
  return runs.some((r) => (r.marks && r.marks.length > 0) || (typeof r.text === "string" && r.text.includes("\n")));
}

/**
 * Convert Tiptap ProseMirror JSON back into canonical PathUp body_blocks[] array.
 */
export function tiptapDocToPathupBlocks(doc, { trimEmptyTrailingParagraphs = true } = {}) {
  if (!doc || !Array.isArray(doc.content)) return [];
  const usedIds = new Set();
  const nodes = [...doc.content];

  if (trimEmptyTrailingParagraphs) {
    while (nodes.length > 1) {
      const last = nodes[nodes.length - 1];
      if (last?.type === "paragraph") {
        const { text } = tiptapContentToRuns(last.content || []);
        if (!text) {
          nodes.pop();
          continue;
        }
      }
      break;
    }
  }

  const blocks = [];
  for (const node of nodes) {
    if (!node) continue;
    const blockId = ensureValidBlockId(node.attrs?.blockId, usedIds);
    const extra = node.attrs?.extra || undefined;

    if (node.type === "heading") {
      const level = Math.min(6, Math.max(2, Number(node.attrs?.level || 2)));
      const origType = node.attrs?.originalType;
      const bType = origType === "section_heading" && level <= 3 ? "section_heading" : "heading";
      const { runs, text } = tiptapContentToRuns(node.content || []);
      if (!text.trim() && !extra) {
        continue;
      }
      const out = {
        id: blockId,
        type: bType,
        level,
        text,
        anchor: node.attrs?.anchor || "",
      };
      if (hasAnyRichMark(runs)) out.runs = runs;
      if (node.attrs?.textAlign && node.attrs.textAlign !== "left") out.align = node.attrs.textAlign;
      if (extra) out.extra = extra;
      blocks.push(out);
    } else if (node.type === "paragraph") {
      const { runs, text } = tiptapContentToRuns(node.content || []);
      // Skip empty or whitespace-only paragraphs (including pasted empty bold/span tags).
      if (!text.trim() && !extra) {
        continue;
      }
      const out = {
        id: blockId,
        type: "paragraph",
        text,
      };
      if (hasAnyRichMark(runs)) out.runs = runs;
      if (node.attrs?.textAlign && node.attrs.textAlign !== "left") out.align = node.attrs.textAlign;
      if (extra) out.extra = extra;
      blocks.push(out);
    } else if (node.type === "bulletList" || node.type === "orderedList") {
      const isOrdered = node.type === "orderedList";
      const origType = node.attrs?.originalType;
      let bType = origType;
      if (bType !== "list") {
        bType = isOrdered ? "ordered_list" : "bullet_list";
      }
      const parsed = tiptapListToCanonicalNodes(node, 1);
      if (parsed.flatItems.length === 0 && !extra) {
        continue;
      }
      const out = {
        id: blockId,
        type: bType,
        items: parsed.flatItems.length > 0 ? parsed.flatItems : [""],
      };
      if (bType === "list") out.style = isOrdered ? "ordered" : "bullet";
      if (parsed.hasNested && parsed.nodes.length > 0) out.nodes = parsed.nodes;
      if (parsed.flatRuns.some((r) => hasAnyRichMark(r))) out.item_runs = parsed.flatRuns;
      if (extra) out.extra = extra;
      blocks.push(out);
    } else if (node.type === "horizontalRule") {
      const out = {
        id: blockId,
        type: "divider",
        style: node.attrs?.dividerStyle || "solid",
      };
      if (extra) out.extra = extra;
      blocks.push(out);
    } else if (node.type === "blockquote" || node.type === "pathupQuotation") {
      const paras = (node.content || []).filter((c) => c.type === "paragraph");
      const combinedRuns = [];
      paras.forEach((p, idx) => {
        const { runs } = tiptapContentToRuns(p.content || []);
        combinedRuns.push(...runs);
        if (idx < paras.length - 1) combinedRuns.push({ text: "\n" });
      });
      const text = runsToPlainText(combinedRuns);
      const out = {
        id: blockId,
        type: "quotation",
        text,
        attribution: node.attrs?.attribution || "",
        source_url: node.attrs?.source_url || "",
      };
      if (hasAnyRichMark(combinedRuns)) out.runs = combinedRuns;
      if (extra) out.extra = extra;
      blocks.push(out);
    } else if (node.type === "pathupCallout") {
      const paras = (node.content || []).filter((c) => c.type === "paragraph");
      const combinedRuns = [];
      paras.forEach((p, idx) => {
        const { runs } = tiptapContentToRuns(p.content || []);
        combinedRuns.push(...runs);
        if (idx < paras.length - 1) combinedRuns.push({ text: "\n" });
      });
      const text = runsToPlainText(combinedRuns);
      const out = {
        id: blockId,
        type: "callout",
        variant: node.attrs?.variant || "info",
        title: node.attrs?.title || "",
        text,
      };
      if (hasAnyRichMark(combinedRuns)) out.runs = combinedRuns;
      if (extra) out.extra = extra;
      blocks.push(out);
    } else if (node.type === "pathupStructuredBlock") {
      const payload = node.attrs?.payload ? { ...node.attrs.payload } : { type: node.attrs?.blockType };
      payload.id = blockId;
      blocks.push(payload);
    } else if (node.type === "pathupUnsupportedBlock") {
      if (node.attrs?.rawBlock && typeof node.attrs.rawBlock === "object") {
        blocks.push({ ...node.attrs.rawBlock, id: blockId });
      }
    }
  }

  return blocks;
}

export function computeBodyWordCount(blocks, faqs = []) {
  const parts = [];
  const walkNodes = (nodes) => {
    for (const n of nodes || []) {
      if (!n || typeof n !== "object") continue;
      if (n.text) parts.push(String(n.text));
      if (Array.isArray(n.children)) walkNodes(n.children);
    }
  };
  for (const b of blocks || []) {
    if (!b || typeof b !== "object") continue;
    for (const key of [
      "text", "lead", "title", "description", "caption", "attribution",
      "verdict", "summary", "eligibility", "exam_name", "conducting_body",
      "program_name", "provider", "source_title", "publisher", "note",
      "disclaimer", "total_note",
    ]) {
      if (b[key]) parts.push(String(b[key]));
    }
    for (const lk of ["rules", "highlights", "top_recruiters", "key_dates", "entrance_exams"]) {
      if (Array.isArray(b[lk])) parts.push(...b[lk].map(String));
    }
    if (Array.isArray(b.criteria)) {
      for (const cr of b.criteria) {
        if (cr && typeof cr === "object") {
          if (cr.label) parts.push(String(cr.label));
          if (Array.isArray(cr.values)) parts.push(...cr.values.map(String));
        }
      }
    }
    if (Array.isArray(b.events)) {
      for (const ev of b.events) {
        if (ev && typeof ev === "object") {
          for (const ek of ["phase", "date_label", "description"]) {
            if (ev[ek]) parts.push(String(ev[ek]));
          }
        }
      }
    }
    if (Array.isArray(b.headers)) parts.push(...b.headers.map(String));
    if (Array.isArray(b.rows)) {
      for (const row of b.rows) {
        if (Array.isArray(row)) parts.push(...row.map(String));
        else if (row && typeof row === "object") parts.push(...Object.values(row).map(String));
      }
    }
    if (Array.isArray(b.nodes)) {
      walkNodes(b.nodes);
    } else if (Array.isArray(b.items)) {
      for (const it of b.items) {
        if (typeof it === "string") parts.push(it);
        else if (it && typeof it === "object") {
          for (const ik of ["question", "answer", "caption", "component", "amount", "period", "notes"]) {
            if (it[ik]) parts.push(String(it[ik]));
          }
        }
      }
    }
  }
  for (const faq of faqs || []) {
    if (faq && typeof faq === "object") {
      if (faq.question) parts.push(String(faq.question));
      if (faq.answer) parts.push(String(faq.answer));
    }
  }
  return parts
    .join(" ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function computeReadingTime(blocks, faqs = []) {
  const words = computeBodyWordCount(blocks, faqs);
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

export function extractHeadingOutline(blocks = []) {
  const outline = [];
  for (const b of blocks || []) {
    if (!b || (b.type !== "heading" && b.type !== "section_heading")) continue;
    outline.push({
      id: b.id,
      level: Number(b.level || 2),
      text: b.text || "(Untitled section)",
      anchor: b.anchor || "",
    });
  }
  return outline;
}
