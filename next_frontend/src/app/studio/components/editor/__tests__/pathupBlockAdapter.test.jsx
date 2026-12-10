import React from "react";
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import {
  ALLOWED_BLOCK_TYPES,
  canEditInLegacyEditor,
  computeBodyWordCount,
  computeReadingTime,
  hasSchemaV3Features,
  pathupBlocksToTiptapDoc,
  tiptapDocToPathupBlocks,
} from "../pathupBlockAdapter";
import RichTextRenderer from "../../../../components/guides/RichTextRenderer";

describe("PathUp Article Editor V2 Block Adapter (Schema v1 / v2 / v3)", () => {
  it("keeps a verified card and omits blank paragraphs created around it", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "paragraph" },
        { type: "pathupStructuredBlock", attrs: { blockId: "catalog", blockType: "course_card",
          payload: { type: "course_card", catalog_reference: "signed-fixture" } } },
        { type: "paragraph" },
      ],
    };
    expect(tiptapDocToPathupBlocks(doc)).toEqual([
      { id: "catalog", type: "course_card", catalog_reference: "signed-fixture" },
    ]);
  });

  it("supports all 31 formalized block keys (v1+v2+v3+v4 P1)", () => {
    expect(ALLOWED_BLOCK_TYPES.size).toBe(31);
    expect(ALLOWED_BLOCK_TYPES.has("divider")).toBe(true);
    expect(ALLOWED_BLOCK_TYPES.has("college_embed")).toBe(true);
    expect(ALLOWED_BLOCK_TYPES.has("college_card")).toBe(true);
  });

  it("preserves legacy v1 blocks losslessly on round-trip", () => {
    const v1Blocks = [
      { id: "v1-h2", type: "section_heading", level: 2, text: "Eligibility", anchor: "eligibility" },
      { id: "v1-p1", type: "paragraph", lead: "Minimum Marks:", text: "Candidates need 50% aggregate." },
      { id: "v1-l1", type: "list", style: "ordered", items: ["Step 1", "Step 2"] },
      { id: "v1-t1", type: "table", caption: "Fees", headers: ["Course", "Fee"], rows: [["B.Tech", "Rs 75k"]] },
      { id: "v1-c1", type: "callout", variant: "info", title: "Note", text: "Official KEAM dates apply." },
      { id: "v1-i1", type: "image", asset_id: 12, url: "/media/cet.jpg", alt: "CET Block" },
      { id: "v1-ce", type: "college_embed", college_id: 5, note: "Top college" },
    ];

    const res = pathupBlocksToTiptapDoc(v1Blocks);
    expect(res.ok).toBe(true);
    const out = tiptapDocToPathupBlocks(res.doc);

    expect(out).toHaveLength(7);
    expect(out[0]).toMatchObject({ id: "v1-h2", type: "section_heading", level: 2, text: "Eligibility", anchor: "eligibility" });
    expect(out[1].id).toBe("v1-p1");
    expect(out[1].text).toBe("Minimum Marks: Candidates need 50% aggregate.");
    expect(out[1].runs[0].marks).toEqual([{ type: "bold" }]);
    expect(out[2]).toMatchObject({ id: "v1-l1", type: "list", style: "ordered", items: ["Step 1", "Step 2"] });
    expect(out[3]).toMatchObject({ id: "v1-t1", type: "table", headers: ["Course", "Fee"], rows: [["B.Tech", "Rs 75k"]] });
    expect(out[4]).toMatchObject({ id: "v1-c1", type: "callout", variant: "info", title: "Note", text: "Official KEAM dates apply." });
    expect(out[5]).toMatchObject({ id: "v1-i1", type: "image", asset_id: 12, alt: "CET Block" });
    expect(out[6]).toMatchObject({ id: "v1-ce", type: "college_embed", college_id: 5, note: "Top college" });
  });

  it("preserves all v2 blocks, comparison highlight, and rich formatting round-trip", () => {
    const v2AndV3Blocks = [
      { id: "b-toc", type: "table_of_contents", title: "In This Guide", max_level: 3 },
      { id: "b-h4", type: "heading", level: 4, text: "Deep Analysis", anchor: "deep-analysis", align: "center" },
      {
        id: "b-p-rich",
        type: "paragraph",
        align: "left",
        runs: [
          { text: "Formatted ", marks: [{ type: "bold" }, { type: "italic" }] },
          { text: "u", marks: [{ type: "underline" }] },
          { text: " s", marks: [{ type: "strike" }] },
          { text: " x^2", marks: [{ type: "superscript" }] },
          { text: " H2O", marks: [{ type: "subscript" }] },
          { text: " code()", marks: [{ type: "code" }] },
          { text: " portal", marks: [{ type: "link", attrs: { href: "https://cee.kerala.gov.in", target: "_blank", rel: "noopener noreferrer" } }] },
          { text: "[1]", marks: [{ type: "cite", attrs: { claim_id: 99 } }] },
        ],
      },
      { id: "b-div", type: "divider", style: "dashed" },
      {
        id: "b-nested",
        type: "bullet_list",
        items: ["Parent", "Child A", "Grandchild"],
        nodes: [{ text: "Parent", children: [{ text: "Child A", children: [{ text: "Grandchild" }] }] }],
      },
      { id: "b-comp", type: "comparison_table", caption: "Compare", headers: ["Param", "A", "B"], rows: [["NAAC", "A++", "A+"]], highlight_col: 1 },
      { id: "b-gal", type: "image_gallery", caption: "Gallery", items: [{ asset_id: 1, alt: "A" }] },
      { id: "b-vid", type: "video_embed", url: "https://www.youtube.com/watch?v=abc", title: "Tour" },
      { id: "b-qt", type: "quotation", text: "Official quote", attribution: "AISHE", source_url: "https://aishe.gov.in" },
      { id: "b-faq", type: "faq", title: "FAQs", items: [{ question: "When?", answer: "June 2026." }] },
      { id: "b-cc", type: "college_card", college_id: 10, note: "Verified" },
      { id: "b-crs", type: "course_card", course_id: 22, note: "4 Years" },
      { id: "b-cht", type: "data_chart", chart_type: "line", title: "Trends", labels: ["2024", "2025"], datasets: [{ label: "Seats", values: [60, 120] }] },
      { id: "b-rel", type: "related_articles", title: "More", slugs: ["keam-guide"] },
      { id: "b-cta", type: "cta", title: "Compare Now", description: "Desc", button_text: "Open", button_url: "/compare", variant: "outline" },
    ];

    const res = pathupBlocksToTiptapDoc(v2AndV3Blocks);
    expect(res.ok).toBe(true);
    const out = tiptapDocToPathupBlocks(res.doc);
    expect(out).toHaveLength(15);

    const richPara = out.find((b) => b.id === "b-p-rich");
    expect(richPara.runs.some((r) => r.marks?.some((m) => m.type === "cite" && m.attrs.claim_id === 99))).toBe(true);
    expect(richPara.runs.some((r) => r.marks?.some((m) => m.type === "superscript"))).toBe(true);

    const nested = out.find((b) => b.id === "b-nested");
    expect(nested.items).toEqual(["Parent", "Child A", "Grandchild"]);
    expect(nested.nodes[0].children[0].children[0].text).toBe("Grandchild");

    expect(out.find((b) => b.id === "b-div")).toMatchObject({ id: "b-div", type: "divider", style: "dashed" });
    expect(out.find((b) => b.id === "b-comp")).toMatchObject({ highlight_col: 1, caption: "Compare" });
    expect(hasSchemaV3Features(out)).toBe(true);
    expect(canEditInLegacyEditor({ block_schema_version: 3, body_blocks: out })).toBe(false);
    expect(canEditInLegacyEditor({ block_schema_version: 2, body_blocks: [{ id: "1", type: "paragraph", text: "Plain" }] })).toBe(true);
  });

  it("preserves unknown blocks read-only verbatim and rejects unsafe links", () => {
    const blocksWithFutureAndXss = [
      { id: "blk-future", type: "future_p1_cutoff", exam: "KEAM", rows: [1, 2] },
      {
        id: "blk-xss",
        type: "paragraph",
        runs: [{ text: "Danger", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }],
      },
    ];
    const res = pathupBlocksToTiptapDoc(blocksWithFutureAndXss);
    expect(res.ok).toBe(true);
    const out = tiptapDocToPathupBlocks(res.doc);
    expect(out[0]).toEqual(blocksWithFutureAndXss[0]);
    expect(out[1].runs).toBeUndefined();
    expect(out[1].text).toBe("Danger");

    // Corrupted payload triggers safe read-only abort instead of throwing/dropping
    const corrupt = pathupBlocksToTiptapDoc({ broken: true });
    expect(corrupt.ok).toBe(false);
    expect(corrupt.doc).toBeNull();
  });

  it("de-duplicates duplicate block IDs cleanly on split/clone and handles 9000+ words fast", () => {
    const docWithDupId = {
      type: "doc",
      content: [
        { type: "paragraph", attrs: { blockId: "blk-same" }, content: [{ type: "text", text: "First half" }] },
        { type: "paragraph", attrs: { blockId: "blk-same" }, content: [{ type: "text", text: "Second half" }] },
      ],
    };
    const out = tiptapDocToPathupBlocks(docWithDupId);
    expect(out[0].id).toBe("blk-same");
    expect(out[1].id).not.toBe("blk-same");
    expect(out[1].id.startsWith("blk-")).toBe(true);

    const chunk = Array.from({ length: 30 }, () => "word").join(" ");
    const hugeBlocks = Array.from({ length: 300 }, (_, idx) => ({
      id: `blk-${idx}`,
      type: "paragraph",
      text: chunk,
    }));
    const t0 = performance.now();
    const tDoc = pathupBlocksToTiptapDoc(hugeBlocks);
    const back = tiptapDocToPathupBlocks(tDoc.doc);
    const elapsedMs = performance.now() - t0;
    expect(back).toHaveLength(300);
    expect(computeBodyWordCount(back)).toBe(9000);
    expect(computeReadingTime(back)).toBe("45 min read");
    expect(elapsedMs).toBeLessThan(200);
  });

  it("drops empty leaf items inside pasted nested lists so backend blocks validation never rejects them", () => {
    const docWithEmptyNestedLi = {
      type: "doc",
      content: [
        {
          type: "bulletList",
          attrs: { blockId: "blk-nested" },
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "Admission:" }] },
                {
                  type: "bulletList",
                  content: [
                    { type: "listItem", content: [{ type: "paragraph" }] },
                    {
                      type: "listItem",
                      content: [{ type: "paragraph", content: [{ type: "text", text: "CUET and Class 12 marks" }] }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    const out = tiptapDocToPathupBlocks(docWithEmptyNestedLi);
    expect(out).toHaveLength(1);
    expect(out[0].nodes).toHaveLength(1);
    expect(out[0].nodes[0].text).toBe("Admission:");
    expect(out[0].nodes[0].children).toEqual([{ text: "CUET and Class 12 marks" }]);
  });

  it("skips empty pasted headings, whitespace-only formatted paragraphs, and completely empty lists", () => {
    const docWithEmptyPastedNodes = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [] },
        { type: "paragraph", content: [{ type: "text", text: "   ", marks: [{ type: "bold" }] }] },
        { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph" }] }] },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Key Summary" }] },
        { type: "paragraph", content: [{ type: "text", text: "Valid body paragraph." }] },
      ],
    };
    const out = tiptapDocToPathupBlocks(docWithEmptyPastedNodes);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ type: "heading", text: "Key Summary" });
    expect(out[1]).toMatchObject({ type: "paragraph", text: "Valid body paragraph." });
  });
});

describe("RichTextRenderer XSS Safety", () => {
  it("renders typed React formatting marks and strips unsafe hrefs without dangerouslySetInnerHTML", () => {
    const { container } = render(
      <RichTextRenderer
        runs={[
          { text: "Bold", marks: [{ type: "bold" }] },
          { text: " Safe", marks: [{ type: "link", attrs: { href: "https://pathup.in/colleges" } }] },
          { text: " Blocked", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] },
          { text: "[1]", marks: [{ type: "cite", attrs: { claim_id: 7 } }] },
        ]}
      />
    );
    expect(container.querySelector("strong")?.textContent).toBe("Bold");
    const links = Array.from(container.querySelectorAll("a"));
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute("href")).toBe("https://pathup.in/colleges");
    expect(links[0].getAttribute("rel")).toBe("noopener noreferrer");
    expect(container.querySelector("sup[data-cite-id='7']")?.textContent).toBe("[1]");
    expect(container.textContent).toContain("Blocked");
  });
});
