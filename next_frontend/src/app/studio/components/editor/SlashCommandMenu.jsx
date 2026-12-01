"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Building2,
  Columns2,
  GraduationCap,
  Heading2,
  Heading3,
  Heading4,
  HelpCircle,
  Image as ImageIcon,
  Images,
  List,
  ListOrdered,
  ListTree,
  Megaphone,
  Minus,
  Pilcrow,
  Quote,
  Table,
  Video,
} from "lucide-react";
import { createBlockId } from "./pathupBlockAdapter";

export const SLASH_COMMAND_ITEMS = [
  // Text & Structure
  {
    id: "paragraph",
    group: "Text & Structure",
    label: "Paragraph",
    description: "Plain body text with inline formatting",
    keywords: "text p paragraph body",
    Icon: Pilcrow,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    id: "h2",
    group: "Text & Structure",
    label: "Heading 2",
    description: "Major article section heading",
    keywords: "h2 heading title section",
    Icon: Heading2,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run(),
  },
  {
    id: "h3",
    group: "Text & Structure",
    label: "Heading 3",
    description: "Subsection heading",
    keywords: "h3 subheading",
    Icon: Heading3,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run(),
  },
  {
    id: "h4",
    group: "Text & Structure",
    label: "Heading 4",
    description: "Compact topic heading",
    keywords: "h4 minor heading",
    Icon: Heading4,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHeading({ level: 4 }).run(),
  },
  {
    id: "bullet_list",
    group: "Text & Structure",
    label: "Bulleted List",
    description: "Nestable bullet points up to 4 levels",
    keywords: "ul bullet list points",
    Icon: List,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    id: "ordered_list",
    group: "Text & Structure",
    label: "Numbered List",
    description: "Ordered steps or ranked list",
    keywords: "ol numbered list steps",
    Icon: ListOrdered,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    id: "quotation",
    group: "Text & Structure",
    label: "Quotation",
    description: "Quoted statement with source attribution",
    keywords: "quote blockquote cite",
    Icon: Quote,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setNode("pathupQuotation").run(),
  },
  {
    id: "callout",
    group: "Text & Structure",
    label: "Callout Box",
    description: "Highlighted info, tip, or warning note",
    keywords: "callout note alert tip warning",
    Icon: AlertTriangle,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setNode("pathupCallout", { variant: "info", title: "" }).run(),
  },
  {
    id: "divider",
    group: "Text & Structure",
    label: "Horizontal Divider",
    description: "Clean visual section separator",
    keywords: "hr divider separator line",
    Icon: Minus,
    run: ({ editor, range }) => editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
  // Media & Structured Blocks
  {
    id: "image",
    group: "Media & Structured",
    label: "Image",
    description: "Pick from Media Library or upload image",
    keywords: "image photo picture img media",
    Icon: ImageIcon,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "image",
            payload: { type: "image", asset_id: null, url: "", alt: "", caption: "", align: "center" },
          },
        })
        .run(),
  },
  {
    id: "image_gallery",
    group: "Media & Structured",
    label: "Image Gallery",
    description: "Multi-image campus or guide strip",
    keywords: "gallery photos images carousel",
    Icon: Images,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "image_gallery",
            payload: { type: "image_gallery", caption: "", items: [] },
          },
        })
        .run(),
  },
  {
    id: "video_embed",
    group: "Media & Structured",
    label: "Video Embed",
    description: "YouTube or Vimeo educational video",
    keywords: "video youtube vimeo embed",
    Icon: Video,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "video_embed",
            payload: { type: "video_embed", url: "", title: "", caption: "" },
          },
        })
        .run(),
  },
  {
    id: "table",
    group: "Data & Tables",
    label: "Data Table",
    description: "Interactive rows, columns, and spreadsheet paste",
    keywords: "table grid matrix data",
    Icon: Table,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "table",
            payload: { type: "table", caption: "", headers: ["Item", "Details"], rows: [["", ""]] },
          },
        })
        .run(),
  },
  {
    id: "comparison_table",
    group: "Data & Tables",
    label: "Comparison Table",
    description: "Side-by-side table with highlighted column",
    keywords: "compare comparison table highlight",
    Icon: Columns2,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "comparison_table",
            payload: {
              type: "comparison_table",
              caption: "",
              headers: ["Criteria", "Option A", "Option B"],
              rows: [["", "", ""]],
              highlight_col: 1,
            },
          },
        })
        .run(),
  },
  {
    id: "data_chart",
    group: "Data & Tables",
    label: "Data Chart",
    description: "Bar, line, or pie chart from series values",
    keywords: "chart graph bar line pie stats",
    Icon: BarChart3,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "data_chart",
            payload: {
              type: "data_chart",
              chart_type: "bar",
              title: "Comparison Chart",
              labels: ["2024", "2025"],
              datasets: [{ label: "Metric", values: [70, 88] }],
            },
          },
        })
        .run(),
  },
  {
    id: "faq",
    group: "Data & Tables",
    label: "FAQ Accordion",
    description: "Inline Q&A block rendered in guide body",
    keywords: "faq questions answers accordion",
    Icon: HelpCircle,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "faq",
            payload: { type: "faq", title: "Key Questions", items: [{ question: "", answer: "" }] },
          },
        })
        .run(),
  },
  // PathUp Core & Navigation
  {
    id: "college_card",
    group: "PathUp & Navigation",
    label: "College Card",
    description: "Embed verified Core College summary card",
    keywords: "college university institution card embed",
    Icon: Building2,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "college_card",
            payload: { type: "college_card", college_id: null, note: "" },
          },
        })
        .run(),
  },
  {
    id: "course_card",
    group: "PathUp & Navigation",
    label: "Course Card",
    description: "Embed verified Core Course pathway card",
    keywords: "course degree program card",
    Icon: GraduationCap,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "course_card",
            payload: { type: "course_card", course_id: null, note: "" },
          },
        })
        .run(),
  },
  {
    id: "related_articles",
    group: "PathUp & Navigation",
    label: "Related Guides",
    description: "Curated internal links to published guides",
    keywords: "related articles guides links",
    Icon: BookOpen,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "related_articles",
            payload: { type: "related_articles", title: "Related Guides", slugs: [] },
          },
        })
        .run(),
  },
  {
    id: "cta",
    group: "PathUp & Navigation",
    label: "Call To Action (CTA)",
    description: "Clean action card linking to PathUp tools",
    keywords: "cta button banner action",
    Icon: Megaphone,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "cta",
            payload: {
              type: "cta",
              title: "Explore Verified Colleges",
              description: "",
              button_text: "Compare Options",
              button_url: "/colleges",
              variant: "primary",
            },
          },
        })
        .run(),
  },
  {
    id: "table_of_contents",
    group: "PathUp & Navigation",
    label: "Table of Contents",
    description: "Auto-generated section outline card",
    keywords: "toc contents outline headings",
    Icon: ListTree,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: "table_of_contents",
            payload: { type: "table_of_contents", title: "In This Guide", max_level: 3 },
          },
        })
        .run(),
  },
  // Educational & Data (P1)
  ...[
    {
      id: "college_comparison",
      label: "College Comparison",
      description: "Side-by-side Core college comparison matrix",
      keywords: "compare colleges matrix p1",
      Icon: Columns2,
      payload: { type: "college_comparison", title: "College Comparison", college_ids: [], criteria: [{ label: "Annual Fee", values: [] }], verdict: "" },
    },
    {
      id: "fee_structure",
      label: "Fee Structure",
      description: "Itemized tuition, hostel & annual fee breakdown",
      keywords: "fee tuition hostel cost p1",
      Icon: Table,
      payload: { type: "fee_structure", title: "Fee Structure", academic_year: "2026-27", items: [{ component: "Tuition Fee", amount: "", period: "Annual", notes: "" }], total_note: "", disclaimer: "" },
    },
    {
      id: "placement_stats",
      label: "Placement Stats",
      description: "Placement rate, median/highest package & recruiters",
      keywords: "placement salary package recruiters p1",
      Icon: BarChart3,
      payload: { type: "placement_stats", title: "Placement Highlights", year: "2026", placement_rate: "", average_package: "", highest_package: "", median_package: "", top_recruiters: [], highlights: [] },
    },
    {
      id: "cutoff_table",
      label: "Cutoff Table",
      description: "Opening & closing exam rank cutoffs by category",
      keywords: "cutoff rank keam jee neet p1",
      Icon: Table,
      payload: { type: "cutoff_table", title: "Cutoff Ranks", exam_name: "", year: "2026", round_name: "Round 1", rows: [{ branch_or_program: "", category: "General", quota: "State", opening_rank: "", closing_rank: "" }], note: "" },
    },
    {
      id: "admission_timeline",
      label: "Admission Timeline",
      description: "Chronological counselling & application milestones",
      keywords: "timeline schedule dates counselling p1",
      Icon: ListOrdered,
      payload: { type: "admission_timeline", title: "Admission Timeline", academic_year: "2026-27", events: [{ phase: "Application Opens", date_label: "", status: "upcoming", description: "" }] },
    },
    {
      id: "eligibility_criteria",
      label: "Eligibility Criteria",
      description: "Qualification, percentage, age & exam requirements",
      keywords: "eligibility criteria qualification p1",
      Icon: GraduationCap,
      payload: { type: "eligibility_criteria", title: "Eligibility Criteria", program_name: "", min_qualification: "", min_percentage: "", age_limit: "", entrance_exams: [], rules: [""], note: "" },
    },
    {
      id: "entrance_exam",
      label: "Entrance Exam Card",
      description: "Exam conducting body, mode, marks & official link",
      keywords: "exam entrance pattern dates p1",
      Icon: BookOpen,
      payload: { type: "entrance_exam", exam_name: "", conducting_body: "", exam_level: "", mode: "", duration: "", total_marks: "", official_url: "", key_dates: [], summary: "" },
    },
    {
      id: "scholarship_info",
      label: "Scholarship Info",
      description: "Scholarship provider, benefit, eligibility & deadline",
      keywords: "scholarship grant waiver aid p1",
      Icon: Megaphone,
      payload: { type: "scholarship_info", title: "", provider: "", amount_or_benefit: "", eligibility: "", deadline: "", application_url: "", highlights: [] },
    },
    {
      id: "source_reference",
      label: "Source Reference",
      description: "Structured bibliographic citation linked to claim",
      keywords: "source reference citation bibliography p1",
      Icon: BookOpen,
      payload: { type: "source_reference", title: "Official Source", source_title: "", publisher: "", source_url: "", accessed_at: "", note: "" },
    },
  ].map((item) => ({
    id: item.id,
    group: "Educational & Data (P1)",
    label: item.label,
    description: item.description,
    keywords: item.keywords,
    Icon: item.Icon,
    run: ({ editor, range }) =>
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "pathupStructuredBlock",
          attrs: {
            blockId: createBlockId(),
            blockType: item.id,
            payload: item.payload,
          },
        })
        .run(),
  })),
];

export default function SlashCommandMenu({ state, onClose }) {
  const [nav, setNav] = useState({ key: "", idx: 0 });
  const menuRef = useRef(null);

  const filtered = useMemo(() => {
    const q = (state?.query || "").trim().toLowerCase();
    if (!q) return SLASH_COMMAND_ITEMS;
    return SLASH_COMMAND_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [state?.query]);

  const navKey = `${state?.open ? 1 : 0}:${state?.query || ""}`;
  const activeIdx =
    nav.key === navKey && filtered.length ? Math.min(nav.idx, filtered.length - 1) : 0;

  // Expose imperative keyboard handler for Suggestion plugin cleanly
  useEffect(() => {
    if (!state?.open || !state.registerKeyHandler) return undefined;
    return state.registerKeyHandler((event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setNav((prev) => {
          const cur = prev.key === navKey ? prev.idx : 0;
          return { key: navKey, idx: filtered.length ? (cur + 1) % filtered.length : 0 };
        });
        return true;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setNav((prev) => {
          const cur = prev.key === navKey ? prev.idx : 0;
          return { key: navKey, idx: filtered.length ? (cur - 1 + filtered.length) % filtered.length : 0 };
        });
        return true;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        const chosen = filtered[activeIdx];
        if (chosen && state.editor) {
          chosen.run({ editor: state.editor, range: state.range });
          onClose();
        }
        return true;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return true;
      }
      return false;
    });
  }, [state, filtered, activeIdx, navKey, onClose]);

  if (!state?.open || !state?.coords) return null;

  const top = Math.min(window.innerHeight - 360, state.coords.bottom + 6);
  const left = Math.min(window.innerWidth - 320, Math.max(12, state.coords.left));

  return (
    <div
      ref={menuRef}
      role="listbox"
      aria-label="Insert block menu"
      style={{ top: `${Math.max(12, top)}px`, left: `${left}px` }}
      className="fixed z-50 w-72 max-h-80 overflow-y-auto rounded-xl border border-[var(--cms-border-strong)] bg-[var(--cms-surface)] shadow-xl p-1.5 text-xs"
    >
      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--cms-text-muted)]">
        Insert Block {state.query ? `— "${state.query}"` : ""}
      </div>
      {filtered.length === 0 ? (
        <div className="px-3 py-4 text-center text-[var(--cms-text-muted)]">No matching blocks.</div>
      ) : (
        filtered.map((item, idx) => {
          const Icon = item.Icon;
          const active = idx === activeIdx;
          return (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={active}
              onMouseEnter={() => setNav({ key: navKey, idx })}
              onMouseDown={(e) => {
                e.preventDefault();
                item.run({ editor: state.editor, range: state.range });
                onClose();
              }}
              className={`w-full text-left flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition cursor-pointer ${
                active
                  ? "bg-[#e8eedc] text-[#1e2b18]"
                  : "text-[var(--cms-text-primary)] hover:bg-[var(--cms-surface-subtle)]"
              }`}
            >
              <div className="w-7 h-7 rounded-md border border-[var(--cms-border)] bg-[var(--cms-surface)] flex items-center justify-center flex-shrink-0 text-[#5b7349]">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold truncate">{item.label}</div>
                <div className="text-[10px] text-[var(--cms-text-muted)] truncate">{item.description}</div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
