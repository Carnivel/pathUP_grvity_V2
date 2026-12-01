import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ALLOWED_BLOCK_TYPES,
  V4_BLOCK_TYPES,
  computeBodyWordCount,
  hasSchemaV4Features,
  pathupBlocksToTiptapDoc,
  tiptapDocToPathupBlocks,
} from "../pathupBlockAdapter";
import { ARTICLE_STARTER_PRESETS } from "../articleTemplates";
import SvgDataChart from "../../../../components/guides/SvgDataChart";

describe("Article Editor V2 P1 Features", () => {
  it("supports all 9 P1 educational block types in adapter round-trip and word counting", () => {
    expect(V4_BLOCK_TYPES.size).toBe(9);
    expect(ALLOWED_BLOCK_TYPES.size).toBe(31);

    const p1Blocks = [
      { id: "b1", type: "college_comparison", title: "NIT vs CET", college_ids: [1, 2], criteria: [{ label: "Fees", values: ["1L", "2L"] }], verdict: "CET wins" },
      { id: "b2", type: "fee_structure", title: "B.Tech Fees", academic_year: "2026-27", items: [{ component: "Tuition", amount: "85000", period: "Annual" }] },
      { id: "b3", type: "placement_stats", title: "Placements", year: "2026", placement_rate: "92%", top_recruiters: ["TCS", "Bosch"] },
      { id: "b4", type: "cutoff_table", title: "KEAM Cutoff", exam_name: "KEAM", year: "2026", rows: [{ branch_or_program: "CSE", closing_rank: "890" }] },
      { id: "b5", type: "admission_timeline", title: "Timeline", events: [{ phase: "Apply", date_label: "May 2026", status: "active" }] },
      { id: "b6", type: "eligibility_criteria", title: "Eligibility", rules: ["10+2 PCM with 45%"] },
      { id: "b7", type: "entrance_exam", exam_name: "KEAM 2026", conducting_body: "CEE Kerala", mode: "CBT" },
      { id: "b8", type: "scholarship_info", title: "e-Grantz", provider: "Kerala Govt", amount_or_benefit: "Full Waiver" },
      { id: "b9", type: "source_reference", title: "Source", source_title: "KEAM Prospectus", publisher: "CEE Kerala" },
    ];

    expect(hasSchemaV4Features(p1Blocks)).toBe(true);
    const converted = pathupBlocksToTiptapDoc(p1Blocks);
    expect(converted.ok).toBe(true);
    const roundTripped = tiptapDocToPathupBlocks(converted.doc);
    expect(roundTripped).toHaveLength(9);
    expect(roundTripped.map((b) => b.type)).toEqual(p1Blocks.map((b) => b.type));
    expect(computeBodyWordCount(p1Blocks)).toBeGreaterThan(25);
  });

  it("provides advanced educational starter templates", () => {
    const ids = ARTICLE_STARTER_PRESETS.map((p) => p.id);
    expect(ids).toContain("fee_and_scholarship");
    expect(ids).toContain("placement_and_cutoffs");
    expect(ids).toContain("admission_timeline_eligibility");
  });

  it("renders interactive multi-series SvgDataChart with series toggles and stacked bar switch", () => {
    render(
      <SvgDataChart
        chartType="bar"
        title="Placement Trends"
        labels={["2024", "2025"]}
        datasets={[
          { label: "CSE", values: [92, 95] },
          { label: "ECE", values: [84, 88] },
        ]}
        options={{ unit: "%", subtitle: "Campus placements" }}
      />
    );
    expect(screen.getByText("Campus placements")).toBeTruthy();
    const stackedBtn = screen.getByRole("button", { name: /Grouped/i });
    fireEvent.click(stackedBtn);
    expect(screen.getByRole("button", { name: /Stacked/i })).toBeTruthy();

    const cseToggle = screen.getByRole("button", { name: "CSE" });
    fireEvent.click(cseToggle);
    expect(cseToggle.getAttribute("aria-pressed")).toBe("false");
  });
});
