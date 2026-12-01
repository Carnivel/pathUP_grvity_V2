"use client";
import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  Building2,
  GraduationCap,
  Heading2,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Megaphone,
  MessageSquareQuote,
  Pilcrow,
  Plus,
  Quote,
  Search,
  Table2,
  Trash2,
  Video,
} from "lucide-react";
import { studioApi } from "@/lib/studioApi";

function makeNewBlock(type) {
  const id = `blk-${Math.random().toString(36).slice(2, 10)}`;
  switch (type) {
    case "section_heading":
      return { id, type, level: 2, text: "New Section Heading" };
    case "heading":
      return { id, type, level: 3, text: "Sub-Section Heading" };
    case "paragraph":
      return { id, type, lead: "", text: "" };
    case "list":
    case "bullet_list":
      return { id, type: "list", style: "bullet", items: ["First point"] };
    case "ordered_list":
      return { id, type: "ordered_list", items: ["Step 1"] };
    case "table":
    case "comparison_table":
      return { id, type, caption: "", headers: ["Column 1", "Column 2"], rows: [["", ""]] };
    case "callout":
      return { id, type, variant: "info", title: "Key Takeaway", text: "" };
    case "image":
      return { id, type, asset_id: null, url: "", alt: "", caption: "" };
    case "image_gallery":
      return { id, type, caption: "", items: [{ asset_id: null, url: "", alt: "", caption: "" }] };
    case "video_embed":
      return { id, type, url: "", title: "", caption: "" };
    case "quotation":
      return { id, type, text: "", attribution: "", source_url: "" };
    case "faq":
      return { id, type, title: "Frequently Asked Questions", items: [{ question: "", answer: "" }] };
    case "college_embed":
    case "college_card":
      return { id, type, college_id: "", note: "" };
    case "course_card":
      return { id, type, course_id: "", note: "" };
    case "data_chart":
      return { id, type, chart_type: "bar", title: "Key Comparison", labels: ["Category A", "Category B"], datasets: [{ label: "Count", values: [50, 80] }] };
    case "related_articles":
      return { id, type, title: "Related Reads", slugs: [""] };
    case "cta":
      return { id, type, title: "Compare Colleges Side-by-Side", description: "Check fees, placements, and cutoffs.", button_text: "Open Compare", button_url: "/compare", variant: "primary" };
    case "table_of_contents":
      return { id, type, title: "In This Guide", max_level: 3 };
    default:
      return { id, type: "paragraph", text: "" };
  }
}

const PALETTE_GROUPS = [
  { type: "section_heading", label: "H2/H3", icon: Heading2 },
  { type: "heading", label: "H2–H6", icon: Heading2 },
  { type: "paragraph", label: "Paragraph", icon: Pilcrow },
  { type: "list", label: "Bullets", icon: List },
  { type: "ordered_list", label: "Numbered", icon: ListOrdered },
  { type: "table", label: "Table", icon: Table2 },
  { type: "comparison_table", label: "Compare Table", icon: Table2 },
  { type: "callout", label: "Callout", icon: MessageSquareQuote },
  { type: "image", label: "Image", icon: ImageIcon },
  { type: "image_gallery", label: "Gallery", icon: Images },
  { type: "video_embed", label: "Video", icon: Video },
  { type: "quotation", label: "Quote", icon: Quote },
  { type: "faq", label: "FAQ Block", icon: HelpCircle },
  { type: "college_embed", label: "College", icon: Building2 },
  { type: "course_card", label: "Course", icon: GraduationCap },
  { type: "data_chart", label: "Chart", icon: BarChart3 },
  { type: "related_articles", label: "Related", icon: BookOpen },
  { type: "cta", label: "CTA Banner", icon: Megaphone },
  { type: "table_of_contents", label: "ToC", icon: ListTree },
];

export default function BlockEditor({ blocks = [], onChange, assets = [], disabled = false }) {
  const [collegeSearch, setCollegeSearch] = useState("");
  const [collegeResults, setCollegeResults] = useState([]);
  const [searchingColIdx, setSearchingColIdx] = useState(null);

  const [courseSearch, setCourseSearch] = useState("");
  const [courseResults, setCourseResults] = useState([]);
  const [searchingCrsIdx, setSearchingCrsIdx] = useState(null);

  const [linkQuery, setLinkQuery] = useState("");
  const [linkSuggestions, setLinkSuggestions] = useState([]);

  const addBlock = (type) => {
    if (disabled) return;
    onChange([...blocks, makeNewBlock(type)]);
  };

  const updateBlock = (index, patch) => {
    if (disabled) return;
    onChange(blocks.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  };

  const moveBlock = (index, dir) => {
    if (disabled) return;
    const target = index + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const removeBlock = (index) => {
    if (disabled) return;
    onChange(blocks.filter((_, i) => i !== index));
  };

  const handleCollegeSearch = async (idx, q) => {
    setSearchingColIdx(idx);
    setCollegeSearch(q);
    try {
      const res = await studioApi.searchCoreColleges(q);
      setCollegeResults(res?.results || []);
    } catch {
      setCollegeResults([]);
    }
  };

  const handleCourseSearch = async (idx, q) => {
    setSearchingCrsIdx(idx);
    setCourseSearch(q);
    try {
      const res = await studioApi.searchCoreCourses(q);
      setCourseResults(res?.results || []);
    } catch {
      setCourseResults([]);
    }
  };

  const handleSearchLinks = async (q) => {
    setLinkQuery(q);
    try {
      const res = await studioApi.getLinkSuggestions(q);
      setLinkSuggestions(res?.results || []);
    } catch {
      setLinkSuggestions([]);
    }
  };

  const clearedAssets = assets.filter((a) => a.asset_kind !== "pdf" && (a.status === "cleared" || a.status === "candidate"));

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1E2B18]">
            16-Block Structured Content Composer ({blocks.length})
          </h3>
          {!disabled && (
            <button
              type="button"
              onClick={() => handleSearchLinks(linkQuery)}
              className="cms-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 text-[11px] cursor-pointer"
            >
              <Link2 className="w-3 h-3" /> Internal Link Suggestions
            </button>
          )}
        </div>

        {!disabled && (
          <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)]">
            {PALETTE_GROUPS.map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.type}
                  type="button"
                  onClick={() => addBlock(btn.type)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[var(--cms-border)] hover:bg-[#46583B] hover:text-white text-[#1E2B18] text-[11px] font-semibold transition cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5" />
                  <Icon className="w-3 h-3" />
                  {btn.label}
                </button>
              );
            })}
          </div>
        )}

        {linkSuggestions.length > 0 && (
          <div className="rounded-xl border border-[#C9D8B8] bg-[#E8EEDC]/60 p-3 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#1E2B18]">Internal Link Suggestions (click Add to insert CTA link)</span>
              <input
                type="text"
                value={linkQuery}
                onChange={(e) => handleSearchLinks(e.target.value)}
                placeholder="Filter suggestions..."
                className="px-2.5 py-1 cms-input w-44 text-[11px]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {linkSuggestions.slice(0, 6).map((s, i) => (
                <div key={i} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-[#C9D8B8]">
                  <span className="truncate font-medium">{s.title} <code className="text-[10px] text-[var(--cms-text-muted)]">{s.url}</code></span>
                  <button
                    type="button"
                    onClick={() =>
                      onChange([
                        ...blocks,
                        { id: `blk-${Math.random().toString(36).slice(2, 10)}`, type: "cta", title: s.title, description: "", button_text: "Explore", button_url: s.url, variant: "subtle" },
                      ])
                    }
                    className="ml-2 px-2 py-0.5 rounded bg-[#46583B] text-white text-[10px] font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {blocks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--cms-border-strong)] bg-[var(--cms-surface-subtle)] p-8 text-center text-xs text-[var(--cms-text-muted)]">
          No blocks yet. Pick any of the 16 structured block types above to begin composing.
        </div>
      ) : (
        <div className="space-y-3">
          {blocks.map((block, idx) => (
            <div key={block.id || idx} className="rounded-xl border border-[var(--cms-border)] bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b border-[var(--cms-border)]">
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#E8EEDC] text-[#1E2B18]">
                  #{idx + 1} • {block.type.replace(/_/g, " ")}
                </span>
                {!disabled && (
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => moveBlock(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] disabled:opacity-30 cursor-pointer" aria-label="Move block up"><ArrowUp className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => moveBlock(idx, 1)} disabled={idx === blocks.length - 1} className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] disabled:opacity-30 cursor-pointer" aria-label="Move block down"><ArrowDown className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => removeBlock(idx)} className="p-1 rounded hover:bg-rose-50 text-rose-700 cursor-pointer" aria-label="Delete block"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                )}
              </div>

              {(block.type === "section_heading" || block.type === "heading") && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    disabled={disabled}
                    value={block.level || 2}
                    onChange={(e) => updateBlock(idx, { level: Number(e.target.value) })}
                    className="px-3 py-1.5 cms-input text-xs font-bold"
                  >
                    <option value={2}>H2 (ToC Section)</option>
                    <option value={3}>H3 (Sub-heading)</option>
                    {block.type === "heading" && (
                      <>
                        <option value={4}>H4</option>
                        <option value={5}>H5</option>
                        <option value={6}>H6</option>
                      </>
                    )}
                  </select>
                  <input disabled={disabled} type="text" value={block.text || ""} onChange={(e) => updateBlock(idx, { text: e.target.value })} placeholder="Heading text..." className="flex-1 px-3 py-1.5 cms-input text-sm font-bold" />
                </div>
              )}

              {block.type === "paragraph" && (
                <div className="space-y-2">
                  <input disabled={disabled} type="text" value={block.lead || ""} onChange={(e) => updateBlock(idx, { lead: e.target.value })} placeholder="Optional bold lead-in..." className="w-full px-3 py-1.5 cms-input text-xs font-semibold" />
                  <textarea disabled={disabled} rows={3} value={block.text || ""} onChange={(e) => updateBlock(idx, { text: e.target.value })} placeholder="Paragraph copy..." className="w-full px-3 py-2 cms-input text-xs" />
                </div>
              )}

              {(block.type === "list" || block.type === "bullet_list" || block.type === "ordered_list") && (
                <div className="space-y-2">
                  {block.type === "list" && (
                    <select disabled={disabled} value={block.style || "bullet"} onChange={(e) => updateBlock(idx, { style: e.target.value })} className="px-3 py-1.5 cms-input text-xs font-bold">
                      <option value="bullet">Bulleted List</option>
                      <option value="ordered">Numbered List</option>
                    </select>
                  )}
                  <textarea
                    disabled={disabled}
                    rows={4}
                    value={(block.items || []).join("\n")}
                    onChange={(e) => updateBlock(idx, { items: e.target.value.split("\n") })}
                    placeholder="One item per line..."
                    className="w-full px-3 py-2 cms-input text-xs"
                  />
                </div>
              )}

              {block.type === "callout" && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <select disabled={disabled} value={block.variant || "info"} onChange={(e) => updateBlock(idx, { variant: e.target.value })} className="px-3 py-1.5 cms-input text-xs font-bold">
                      <option value="info">Info</option>
                      <option value="tip">Tip</option>
                      <option value="warning">Warning</option>
                    </select>
                    <input disabled={disabled} type="text" value={block.title || ""} onChange={(e) => updateBlock(idx, { title: e.target.value })} placeholder="Callout title..." className="flex-1 px-3 py-1.5 cms-input text-xs font-semibold" />
                  </div>
                  <textarea disabled={disabled} rows={2} value={block.text || ""} onChange={(e) => updateBlock(idx, { text: e.target.value })} placeholder="Message..." className="w-full px-3 py-1.5 cms-input text-xs" />
                </div>
              )}

              {(block.type === "table" || block.type === "comparison_table") && (
                <div className="space-y-2 text-xs">
                  <input disabled={disabled} type="text" value={block.caption || ""} onChange={(e) => updateBlock(idx, { caption: e.target.value })} placeholder="Caption (optional)" className="w-full px-3 py-1.5 cms-input" />
                  <input
                    disabled={disabled}
                    type="text"
                    value={(block.headers || []).join(", ")}
                    onChange={(e) => {
                      const headers = e.target.value.split(",").map((h) => h.trim()).filter(Boolean);
                      const cols = Math.max(1, headers.length);
                      const fixedRows = (block.rows || []).map((r) => Array.from({ length: cols }, (_, c) => r[c] || ""));
                      updateBlock(idx, { headers: headers.length ? headers : ["Column 1"], rows: fixedRows });
                    }}
                    placeholder="Comma-separated headers"
                    className="w-full px-3 py-1.5 cms-input font-semibold"
                  />
                  {(block.rows || []).map((row, rIdx) => (
                    <div key={rIdx} className="flex gap-1.5 items-center">
                      {(block.headers || []).map((_, cIdx) => (
                        <input
                          key={cIdx}
                          disabled={disabled}
                          type="text"
                          value={row[cIdx] || ""}
                          onChange={(e) => updateBlock(idx, { rows: block.rows.map((r, ri) => (ri === rIdx ? r.map((cell, ci) => (ci === cIdx ? e.target.value : cell)) : r)) })}
                          className="flex-1 px-2.5 py-1 cms-input"
                        />
                      ))}
                      {!disabled && (
                        <button type="button" onClick={() => updateBlock(idx, { rows: block.rows.filter((_, ri) => ri !== rIdx) })} className="p-1 text-rose-700 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </div>
                  ))}
                  {!disabled && (
                    <button type="button" onClick={() => updateBlock(idx, { rows: [...(block.rows || []), (block.headers || []).map(() => "")] })} className="font-bold text-[#46583B] hover:underline cursor-pointer">
                      + Add Row
                    </button>
                  )}
                </div>
              )}

              {block.type === "image" && (
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      disabled={disabled}
                      value={block.asset_id || ""}
                      onChange={(e) => {
                        const aid = e.target.value ? Number(e.target.value) : null;
                        const found = assets.find((a) => a.id === aid);
                        updateBlock(idx, { asset_id: aid, asset_version_id: found?.current_version_id || null, url: found ? found.url : block.url, alt: found?.alt_text || block.alt || "" });
                      }}
                      className="px-3 py-1.5 cms-input"
                    >
                      <option value="">Select managed asset...</option>
                      {clearedAssets.map((a) => (
                        <option key={a.id} value={a.id}>{a.title} (v{a.current_version_number || 1} • {a.status})</option>
                      ))}
                    </select>
                    <input disabled={disabled} type="text" value={block.url || ""} onChange={(e) => updateBlock(idx, { url: e.target.value, asset_id: null, asset_version_id: null })} placeholder="Or https:// image URL" className="px-3 py-1.5 cms-input" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input disabled={disabled} type="text" value={block.alt || ""} onChange={(e) => updateBlock(idx, { alt: e.target.value })} placeholder="Required alt text" className="px-3 py-1.5 cms-input" />
                    <input disabled={disabled} type="text" value={block.caption || ""} onChange={(e) => updateBlock(idx, { caption: e.target.value })} placeholder="Optional caption" className="px-3 py-1.5 cms-input" />
                  </div>
                </div>
              )}

              {block.type === "image_gallery" && (
                <div className="space-y-2 text-xs">
                  <input disabled={disabled} type="text" value={block.caption || ""} onChange={(e) => updateBlock(idx, { caption: e.target.value })} placeholder="Gallery caption" className="w-full px-3 py-1.5 cms-input" />
                  {(block.items || []).map((it, gi) => (
                    <div key={gi} className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2 rounded-lg bg-[var(--cms-surface-subtle)]">
                      <select
                        disabled={disabled}
                        value={it.asset_id || ""}
                        onChange={(e) => {
                          const aid = e.target.value ? Number(e.target.value) : null;
                          const found = assets.find((a) => a.id === aid);
                          updateBlock(idx, {
                            items: block.items.map((x, k) => (k === gi ? { ...x, asset_id: aid, asset_version_id: found?.current_version_id || null, url: found?.url || x.url, alt: found?.alt_text || x.alt } : x)),
                          });
                        }}
                        className="px-2.5 py-1 cms-input"
                      >
                        <option value="">Asset...</option>
                        {clearedAssets.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                      </select>
                      <input disabled={disabled} type="text" value={it.alt || ""} onChange={(e) => updateBlock(idx, { items: block.items.map((x, k) => (k === gi ? { ...x, alt: e.target.value } : x)) })} placeholder="Alt text *" className="px-2.5 py-1 cms-input" />
                      <input disabled={disabled} type="text" value={it.caption || ""} onChange={(e) => updateBlock(idx, { items: block.items.map((x, k) => (k === gi ? { ...x, caption: e.target.value } : x)) })} placeholder="Caption" className="px-2.5 py-1 cms-input" />
                    </div>
                  ))}
                  {!disabled && (
                    <button type="button" onClick={() => updateBlock(idx, { items: [...(block.items || []), { asset_id: null, url: "", alt: "", caption: "" }] })} className="font-bold text-[#46583B] hover:underline cursor-pointer">
                      + Add Gallery Image
                    </button>
                  )}
                </div>
              )}

              {block.type === "video_embed" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input disabled={disabled} type="url" value={block.url || ""} onChange={(e) => updateBlock(idx, { url: e.target.value })} placeholder="https://www.youtube.com/watch?v=..." className="px-3 py-1.5 cms-input" />
                  <input disabled={disabled} type="text" value={block.title || ""} onChange={(e) => updateBlock(idx, { title: e.target.value })} placeholder="Video title" className="px-3 py-1.5 cms-input" />
                </div>
              )}

              {block.type === "quotation" && (
                <div className="space-y-2 text-xs">
                  <textarea disabled={disabled} rows={2} value={block.text || ""} onChange={(e) => updateBlock(idx, { text: e.target.value })} placeholder="Quoted statement..." className="w-full px-3 py-1.5 cms-input" />
                  <div className="grid grid-cols-2 gap-2">
                    <input disabled={disabled} type="text" value={block.attribution || ""} onChange={(e) => updateBlock(idx, { attribution: e.target.value })} placeholder="Attribution (e.g. NIRF 2026)" className="px-3 py-1.5 cms-input" />
                    <input disabled={disabled} type="url" value={block.source_url || ""} onChange={(e) => updateBlock(idx, { source_url: e.target.value })} placeholder="Source URL" className="px-3 py-1.5 cms-input" />
                  </div>
                </div>
              )}

              {block.type === "faq" && (
                <div className="space-y-2 text-xs">
                  <input disabled={disabled} type="text" value={block.title || ""} onChange={(e) => updateBlock(idx, { title: e.target.value })} placeholder="FAQ heading" className="w-full px-3 py-1.5 cms-input font-semibold" />
                  {(block.items || []).map((f, fi) => (
                    <div key={fi} className="p-2.5 rounded-lg bg-[var(--cms-surface-subtle)] space-y-1.5">
                      <input disabled={disabled} type="text" value={f.question || ""} onChange={(e) => updateBlock(idx, { items: block.items.map((x, k) => (k === fi ? { ...x, question: e.target.value } : x)) })} placeholder="Question" className="w-full px-2.5 py-1 cms-input font-semibold" />
                      <textarea disabled={disabled} rows={2} value={f.answer || ""} onChange={(e) => updateBlock(idx, { items: block.items.map((x, k) => (k === fi ? { ...x, answer: e.target.value } : x)) })} placeholder="Answer" className="w-full px-2.5 py-1 cms-input" />
                    </div>
                  ))}
                  {!disabled && (
                    <button type="button" onClick={() => updateBlock(idx, { items: [...(block.items || []), { question: "", answer: "" }] })} className="font-bold text-[#46583B] hover:underline cursor-pointer">
                      + Add FAQ Item
                    </button>
                  )}
                </div>
              )}

              {(block.type === "college_embed" || block.type === "college_card") && (
                <div className="space-y-2 text-xs">
                  <div className="flex gap-2 items-center">
                    <input disabled={disabled} type="number" value={block.college_id || ""} onChange={(e) => updateBlock(idx, { college_id: e.target.value ? Number(e.target.value) : "" })} placeholder="College ID" className="w-32 px-3 py-1.5 cms-input font-mono" />
                    {!disabled && (
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input type="text" value={searchingColIdx === idx ? collegeSearch : ""} onChange={(e) => handleCollegeSearch(idx, e.target.value)} placeholder="Search Core colleges..." className="w-full pl-8 pr-3 py-1.5 cms-input" />
                      </div>
                    )}
                  </div>
                  {searchingColIdx === idx && collegeResults.length > 0 && (
                    <div className="max-h-32 overflow-y-auto rounded-lg border border-[var(--cms-border)] divide-y">
                      {collegeResults.map((c) => (
                        <button key={c.id} type="button" onClick={() => { updateBlock(idx, { college_id: c.id }); setCollegeResults([]); setSearchingColIdx(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[var(--cms-active-surface)] flex justify-between cursor-pointer">
                          <span className="font-semibold">{c.name}</span>
                          <span>#{c.id} • {c.city}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <input disabled={disabled} type="text" value={block.note || ""} onChange={(e) => updateBlock(idx, { note: e.target.value })} placeholder="Editorial highlight note" className="w-full px-3 py-1.5 cms-input" />
                </div>
              )}

              {block.type === "course_card" && (
                <div className="space-y-2 text-xs">
                  <div className="flex gap-2 items-center">
                    <input disabled={disabled} type="number" value={block.course_id || ""} onChange={(e) => updateBlock(idx, { course_id: e.target.value ? Number(e.target.value) : "" })} placeholder="Course ID" className="w-32 px-3 py-1.5 cms-input font-mono" />
                    {!disabled && (
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input type="text" value={searchingCrsIdx === idx ? courseSearch : ""} onChange={(e) => handleCourseSearch(idx, e.target.value)} placeholder="Search Core courses..." className="w-full pl-8 pr-3 py-1.5 cms-input" />
                      </div>
                    )}
                  </div>
                  {searchingCrsIdx === idx && courseResults.length > 0 && (
                    <div className="max-h-32 overflow-y-auto rounded-lg border border-[var(--cms-border)] divide-y">
                      {courseResults.map((c) => (
                        <button key={c.id} type="button" onClick={() => { updateBlock(idx, { course_id: c.id }); setCourseResults([]); setSearchingCrsIdx(null); }} className="w-full text-left px-3 py-1.5 hover:bg-[var(--cms-active-surface)] flex justify-between cursor-pointer">
                          <span className="font-semibold">{c.name}</span>
                          <span>#{c.id}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <input disabled={disabled} type="text" value={block.note || ""} onChange={(e) => updateBlock(idx, { note: e.target.value })} placeholder="Course context note" className="w-full px-3 py-1.5 cms-input" />
                </div>
              )}

              {block.type === "data_chart" && (
                <div className="space-y-2 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <input disabled={disabled} type="text" value={block.title || ""} onChange={(e) => updateBlock(idx, { title: e.target.value })} placeholder="Chart title" className="px-3 py-1.5 cms-input" />
                    <select disabled={disabled} value={block.chart_type || "bar"} onChange={(e) => updateBlock(idx, { chart_type: e.target.value })} className="px-3 py-1.5 cms-input">
                      <option value="bar">Bar Chart</option>
                      <option value="line">Line Series</option>
                      <option value="pie">Share Chart</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      disabled={disabled}
                      type="text"
                      value={(block.labels || []).join(", ")}
                      onChange={(e) => updateBlock(idx, { labels: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                      placeholder="Labels (comma-separated)"
                      className="px-3 py-1.5 cms-input"
                    />
                    <input
                      disabled={disabled}
                      type="text"
                      value={((block.datasets || [])[0]?.values || []).join(", ")}
                      onChange={(e) =>
                        updateBlock(idx, {
                          datasets: [{ label: (block.datasets || [])[0]?.label || "Value", values: e.target.value.split(",").map((n) => Number(n.trim()) || 0) }],
                        })
                      }
                      placeholder="Numeric values (comma-separated)"
                      className="px-3 py-1.5 cms-input"
                    />
                  </div>
                </div>
              )}

              {block.type === "related_articles" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input disabled={disabled} type="text" value={block.title || ""} onChange={(e) => updateBlock(idx, { title: e.target.value })} placeholder="Heading" className="px-3 py-1.5 cms-input" />
                  <input disabled={disabled} type="text" value={(block.slugs || []).join(", ")} onChange={(e) => updateBlock(idx, { slugs: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Comma-separated guide slugs" className="px-3 py-1.5 cms-input font-mono" />
                </div>
              )}

              {block.type === "cta" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <input disabled={disabled} type="text" value={block.title || ""} onChange={(e) => updateBlock(idx, { title: e.target.value })} placeholder="Banner headline" className="px-3 py-1.5 cms-input font-semibold" />
                  <input disabled={disabled} type="text" value={block.button_text || ""} onChange={(e) => updateBlock(idx, { button_text: e.target.value })} placeholder="Button text" className="px-3 py-1.5 cms-input" />
                  <input disabled={disabled} type="text" value={block.button_url || ""} onChange={(e) => updateBlock(idx, { button_url: e.target.value })} placeholder="/compare or https://..." className="px-3 py-1.5 cms-input font-mono" />
                  <input disabled={disabled} type="text" value={block.description || ""} onChange={(e) => updateBlock(idx, { description: e.target.value })} placeholder="Supporting subtext" className="px-3 py-1.5 cms-input" />
                </div>
              )}

              {block.type === "table_of_contents" && (
                <div className="flex gap-2 text-xs">
                  <input disabled={disabled} type="text" value={block.title || ""} onChange={(e) => updateBlock(idx, { title: e.target.value })} placeholder="ToC title" className="flex-1 px-3 py-1.5 cms-input" />
                  <select disabled={disabled} value={block.max_level || 3} onChange={(e) => updateBlock(idx, { max_level: Number(e.target.value) })} className="px-3 py-1.5 cms-input">
                    <option value={2}>H2 only</option>
                    <option value={3}>H2 &amp; H3</option>
                    <option value={4}>H2–H4</option>
                  </select>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
