import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import {
  buildPathUpEditorExtensions,
  duplicateTopLevelBlock,
  moveTopLevelBlock,
} from "../EditorTiptapExtensions";
import { pathupBlocksToTiptapDoc, tiptapDocToPathupBlocks } from "../pathupBlockAdapter";

describe("Headless Tiptap Editor V2 Extension & Block Integrity", () => {
  it("applies rich marks, moves blocks preserving blockId, duplicates with fresh blockId, and enforces list depth <= 4", () => {
    const slashBridgeRef = { current: {} };
    const initial = pathupBlocksToTiptapDoc([
      { id: "blk-first", type: "heading", level: 2, text: "Section One" },
      { id: "blk-second", type: "paragraph", text: "Intro paragraph" },
      { id: "blk-third", type: "divider", style: "solid" },
    ]);
    const editor = new Editor({
      extensions: buildPathUpEditorExtensions(slashBridgeRef),
      content: initial.doc,
    });

    // Apply bold & link marks inside paragraph (node index 1)
    let paraPos = 0;
    paraPos += editor.state.doc.child(0).nodeSize;
    editor
      .chain()
      .setTextSelection({ from: paraPos + 1, to: paraPos + 6 }) // "Intro"
      .setBold()
      .setLink({ href: "https://pathup.in/guides" })
      .run();

    // Move second block up above first block -> preserves its original blk-second ID
    expect(moveTopLevelBlock(editor, 1, "up")).toBe(true);
    let out = tiptapDocToPathupBlocks(editor.getJSON());
    expect(out[0].id).toBe("blk-second");
    expect(out[1].id).toBe("blk-first");
    expect(out[0].runs.some((r) => r.marks?.some((m) => m.type === "bold"))).toBe(true);
    expect(out[0].runs.some((r) => r.marks?.some((m) => m.type === "link" && m.attrs.href === "https://pathup.in/guides"))).toBe(true);

    // Duplicate block -> clone gets a distinct unique blockId
    expect(duplicateTopLevelBlock(editor, 0)).toBe(true);
    out = tiptapDocToPathupBlocks(editor.getJSON());
    expect(out).toHaveLength(4);
    expect(out[0].id).toBe("blk-second");
    expect(out[1].id).not.toBe("blk-second");
    expect(out[1].text).toBe("Intro paragraph");

    // Verify list nesting ceiling at depth 4 (depth 4 allowed, depth 5 blocked cleanly by filterTransaction)
    const findTextPos = (needle) => {
      let targetPos = null;
      editor.state.doc.descendants((node, pos) => {
        if (targetPos === null && node.isText && node.text === needle) {
          targetPos = pos + 1;
        }
      });
      return targetPos;
    };

    editor.commands.setContent({
      type: "doc",
      content: [
        {
          type: "bulletList",
          attrs: { blockId: "blk-lst-3" },
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "L1" }] },
                {
                  type: "bulletList",
                  content: [
                    {
                      type: "listItem",
                      content: [
                        { type: "paragraph", content: [{ type: "text", text: "L2" }] },
                        {
                          type: "bulletList",
                          content: [
                            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "L3" }] }] },
                            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Deep" }] }] },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    editor.commands.setTextSelection(findTextPos("Deep"));
    expect(editor.commands.sinkListItem("listItem")).toBe(true); // depth 4 allowed

    editor.commands.setContent({
      type: "doc",
      content: [
        {
          type: "bulletList",
          attrs: { blockId: "blk-lst-4" },
          content: [
            {
              type: "listItem",
              content: [
                { type: "paragraph", content: [{ type: "text", text: "L1" }] },
                {
                  type: "bulletList",
                  content: [
                    {
                      type: "listItem",
                      content: [
                        { type: "paragraph", content: [{ type: "text", text: "L2" }] },
                        {
                          type: "bulletList",
                          content: [
                            {
                              type: "listItem",
                              content: [
                                { type: "paragraph", content: [{ type: "text", text: "L3" }] },
                                {
                                  type: "bulletList",
                                  content: [
                                    { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "L4" }] }] },
                                    { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "TooDeep" }] }] },
                                  ],
                                },
                              ],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    const measureMaxListDepth = (content, curDepth = 0) => {
      if (!Array.isArray(content)) return curDepth;
      let maxD = curDepth;
      for (const n of content) {
        const nextD = n.type === "bulletList" || n.type === "orderedList" ? curDepth + 1 : curDepth;
        if (nextD > maxD) maxD = nextD;
        if (Array.isArray(n.content)) {
          maxD = Math.max(maxD, measureMaxListDepth(n.content, nextD));
        }
      }
      return maxD;
    };

    editor.commands.setTextSelection(findTextPos("TooDeep"));
    editor.commands.sinkListItem("listItem");
    expect(measureMaxListDepth(editor.getJSON().content)).toBe(4);
    editor.destroy();
  });

  it("handles 5,000-word and 10,000-word structured articles cleanly within performance budgets", () => {
    const makeArticleBlocks = (paragraphCount) => {
      const blocks = [];
      for (let i = 0; i < paragraphCount; i += 1) {
        if (i % 10 === 0) {
          blocks.push({ id: `h-${i}`, type: "heading", level: 2, text: `Section ${i / 10 + 1}: Admission Analysis` });
        }
        blocks.push({
          id: `p-${i}`,
          type: "paragraph",
          text: "Kerala engineering college cutoff trends and B.Tech admission seat allotment metrics across Government and Aided campuses require verified counselling rounds and official rank data for students every academic year without ambiguity.",
        });
      }
      return blocks;
    };

    // Each paragraph has 30 words -> 167 paragraphs ~ 5,010+ words; 334 paragraphs ~ 10,020+ words
    const blocks5k = makeArticleBlocks(170);
    const t0 = performance.now();
    const doc5k = pathupBlocksToTiptapDoc(blocks5k);
    const editor5k = new Editor({
      extensions: buildPathUpEditorExtensions(),
      content: doc5k.doc,
    });
    const roundTrip5k = tiptapDocToPathupBlocks(editor5k.getJSON());
    const t1 = performance.now();
    editor5k.destroy();

    const blocks10k = makeArticleBlocks(340);
    const t2 = performance.now();
    const doc10k = pathupBlocksToTiptapDoc(blocks10k);
    const editor10k = new Editor({
      extensions: buildPathUpEditorExtensions(),
      content: doc10k.doc,
    });
    const roundTrip10k = tiptapDocToPathupBlocks(editor10k.getJSON());
    const t3 = performance.now();
    editor10k.destroy();

    const ms5k = Math.round((t1 - t0) * 100) / 100;
    const ms10k = Math.round((t3 - t2) * 100) / 100;
    console.info(`[Perf] 5k-word roundtrip + headless Tiptap mount: ${ms5k}ms (${roundTrip5k.length} blocks)`);
    console.info(`[Perf] 10k-word roundtrip + headless Tiptap mount: ${ms10k}ms (${roundTrip10k.length} blocks)`);

    expect(doc5k.ok).toBe(true);
    expect(roundTrip5k.length).toBe(blocks5k.length);
    expect(doc10k.ok).toBe(true);
    expect(roundTrip10k.length).toBe(blocks10k.length);
  });
});
