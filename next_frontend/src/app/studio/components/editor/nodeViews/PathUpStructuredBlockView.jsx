"use client";

import React, { createContext, useContext } from "react";
import { NodeViewWrapper } from "@tiptap/react";
import {
  Building2,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Link2,
  ListTree,
  Megaphone,
  MessageSquare,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import TableBlockEditor from "./TableBlockEditor";
import ChartBlockEditor from "./ChartBlockEditor";
import EducationalBlockEditor from "./EducationalBlockEditors";
import { V4_BLOCK_TYPES } from "../pathupBlockAdapter";

export const EditorNodeContext = createContext({
  assetsById: {},
  collegesById: {},
  coursesById: {},
  onPickMedia: () => {},
  onPickEntity: () => {},
  onOpenBlockComments: null,
});

export function useEditorNodeContext() {
  return useContext(EditorNodeContext);
}

const BLOCK_BADGE_MAP = {
  image: "Image",
  image_gallery: "Image Gallery",
  video_embed: "Video Embed",
  table: "Data Table",
  comparison_table: "Comparison Table",
  faq: "FAQ Block",
  college_embed: "Verified College Card",
  college_card: "Verified College Card",
  course_card: "Core Course Card",
  data_chart: "Data Chart",
  related_articles: "Related Guides",
  cta: "Call To Action",
  table_of_contents: "Table of Contents",
  college_comparison: "College Comparison",
  fee_structure: "Fee Structure",
  placement_stats: "Placement Stats",
  cutoff_table: "Cutoff Table",
  admission_timeline: "Admission Timeline",
  eligibility_criteria: "Eligibility Criteria",
  entrance_exam: "Entrance Exam",
  scholarship_info: "Scholarship Info",
  source_reference: "Source Reference",
};

export default function PathUpStructuredBlockView({ node, updateAttributes, deleteNode, editor, selected }) {
  const payload = node.attrs?.payload || { type: node.attrs?.blockType || "paragraph" };
  const bType = payload.type;
  const editable = editor?.isEditable !== false;
  const { assetsById, collegesById, coursesById, onPickMedia, onPickEntity, onOpenBlockComments } = useEditorNodeContext();

  const patchPayload = (patch) => {
    updateAttributes({
      payload: { ...payload, ...patch },
    });
  };

  return (
    <NodeViewWrapper
      as="div"
      data-block-id={node.attrs?.blockId || payload.id || ""}
      data-block-type={bType}
      contentEditable={false}
      className={`my-5 rounded-xl border transition bg-[var(--cms-surface)] p-4 ${
        selected
          ? "border-[#5b7349] ring-2 ring-[#5b7349]/20"
          : "border-[var(--cms-border)] hover:border-[var(--cms-border-strong)]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[var(--cms-border)] text-[11px]">
        <span className="font-bold uppercase tracking-wider text-[#5b7349]">
          {BLOCK_BADGE_MAP[bType] || bType}
        </span>
        <div className="flex items-center gap-1">
          {onOpenBlockComments && (node.attrs?.blockId || payload.id) && (
            <button
              type="button"
              onClick={() => onOpenBlockComments(node.attrs?.blockId || payload.id)}
              title="Comment on this block"
              className="text-[var(--cms-text-muted)] hover:text-[#46583b] p-1 rounded cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </button>
          )}
          {editable && (
            <button
              type="button"
              onClick={deleteNode}
              title="Remove block"
              className="text-[var(--cms-text-muted)] hover:text-rose-600 p-1 rounded cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {(bType === "table" || bType === "comparison_table") && (
        <TableBlockEditor payload={payload} onChange={patchPayload} editable={editable} />
      )}

      {bType === "data_chart" && (
        <ChartBlockEditor payload={payload} onChange={patchPayload} editable={editable} />
      )}

      {bType === "image" && (() => {
        const asset = payload.asset_id ? assetsById[payload.asset_id] : null;
        const previewUrl = asset?.url || payload.url || "";
        return (
          <div className="space-y-3 text-xs">
            {previewUrl ? (
              <div className="rounded-lg overflow-hidden bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] max-h-80 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt={payload.alt || asset?.alt_text || "Image"} className="max-h-80 w-auto object-contain" />
              </div>
            ) : (
              <div className="rounded-lg border-2 border-dashed border-[var(--cms-border-strong)] py-8 text-center text-[var(--cms-text-muted)]">
                <ImageIcon className="w-6 h-6 mx-auto mb-1.5 opacity-60" />
                <div>No image selected yet.</div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <div className="sm:col-span-5">
                <input
                  type="text"
                  disabled={!editable}
                  value={payload.alt || ""}
                  onChange={(e) => patchPayload({ alt: e.target.value })}
                  placeholder="Accessible alt text (required to publish)..."
                  className={`w-full px-3 py-1.5 cms-input ${
                    !payload.alt?.trim() ? "border-amber-400 bg-amber-50/40" : ""
                  }`}
                />
              </div>
              <div className="sm:col-span-4">
                <input
                  type="text"
                  disabled={!editable}
                  value={payload.caption || ""}
                  onChange={(e) => patchPayload({ caption: e.target.value })}
                  placeholder="Caption (optional)..."
                  className="w-full px-3 py-1.5 cms-input"
                />
              </div>
              <div className="sm:col-span-3 flex items-center gap-1.5 justify-end">
                <select
                  disabled={!editable}
                  value={payload.align || "center"}
                  onChange={(e) => patchPayload({ align: e.target.value })}
                  className="px-2 py-1.5 cms-input"
                >
                  <option value="center">Center</option>
                  <option value="wide">Wide</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
                {editable && (
                  <button
                    type="button"
                    onClick={() =>
                      onPickMedia((selectedAsset) =>
                        patchPayload({
                          asset_id: selectedAsset.id,
                          asset_version_id: selectedAsset.current_version_id || undefined,
                          url: selectedAsset.url || "",
                          alt: payload.alt || selectedAsset.alt_text || selectedAsset.title || "",
                          caption: payload.caption || selectedAsset.caption || "",
                        })
                      )
                    }
                    className="cms-btn-secondary px-2.5 py-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {previewUrl ? "Replace" : "Choose Image"}
                  </button>
                )}
              </div>
            </div>

            {!payload.asset_id && editable && (
              <input
                type="url"
                value={payload.url || ""}
                onChange={(e) => patchPayload({ url: e.target.value })}
                placeholder="Or paste safe image URL (https://...)..."
                className="w-full px-3 py-1.5 cms-input font-mono text-[11px]"
              />
            )}
          </div>
        );
      })()}

      {bType === "image_gallery" && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {(payload.items || []).map((item, idx) => {
              const asset = item.asset_id ? assetsById[item.asset_id] : null;
              const src = asset?.url || item.url || "";
              return (
                <div key={idx} className="rounded-lg border border-[var(--cms-border)] p-2 space-y-1.5 bg-[var(--cms-bg)]/40">
                  <div className="aspect-video rounded overflow-hidden bg-[var(--cms-surface-subtle)] flex items-center justify-center">
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt={item.alt || "Gallery item"} className="w-full h-full object-cover" />
                    ) : (
                      <Images className="w-5 h-5 opacity-40" />
                    )}
                  </div>
                  <input
                    type="text"
                    disabled={!editable}
                    value={item.alt || ""}
                    onChange={(e) => {
                      const next = [...(payload.items || [])];
                      next[idx] = { ...item, alt: e.target.value };
                      patchPayload({ items: next });
                    }}
                    placeholder="Alt text..."
                    className="w-full px-2 py-1 cms-input text-[11px]"
                  />
                  {editable && (
                    <button
                      type="button"
                      onClick={() => patchPayload({ items: (payload.items || []).filter((_, i) => i !== idx) })}
                      className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {editable && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onPickMedia((selectedAsset) =>
                    patchPayload({
                      items: [
                        ...(payload.items || []),
                        {
                          asset_id: selectedAsset.id,
                          asset_version_id: selectedAsset.current_version_id || undefined,
                          url: selectedAsset.url || "",
                          alt: selectedAsset.alt_text || selectedAsset.title || "",
                          caption: selectedAsset.caption || "",
                        },
                      ],
                    })
                  )
                }
                className="cms-btn-secondary px-3 py-1.5 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Gallery Image
              </button>
              <input
                type="text"
                value={payload.caption || ""}
                onChange={(e) => patchPayload({ caption: e.target.value })}
                placeholder="Gallery caption (optional)..."
                className="flex-1 min-w-[180px] px-3 py-1.5 cms-input"
              />
            </div>
          )}
        </div>
      )}

      {bType === "video_embed" && (
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[#5b7349]" />
            <input
              type="url"
              disabled={!editable}
              value={payload.url || ""}
              onChange={(e) => patchPayload({ url: e.target.value })}
              placeholder="YouTube or Vimeo URL (https://www.youtube.com/watch?v=...)..."
              className="flex-1 px-3 py-1.5 cms-input font-mono"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              disabled={!editable}
              value={payload.title || ""}
              onChange={(e) => patchPayload({ title: e.target.value })}
              placeholder="Video title..."
              className="px-3 py-1.5 cms-input"
            />
            <input
              type="text"
              disabled={!editable}
              value={payload.caption || ""}
              onChange={(e) => patchPayload({ caption: e.target.value })}
              placeholder="Caption (optional)..."
              className="px-3 py-1.5 cms-input"
            />
          </div>
        </div>
      )}

      {bType === "faq" && (
        <div className="space-y-2.5 text-xs">
          <input
            type="text"
            disabled={!editable}
            value={payload.title || ""}
            onChange={(e) => patchPayload({ title: e.target.value })}
            placeholder="FAQ section heading (optional)..."
            className="w-full px-3 py-1.5 cms-input font-semibold"
          />
          {(payload.items || []).map((item, idx) => (
            <div key={idx} className="rounded-lg border border-[var(--cms-border)] p-3 space-y-2 bg-[var(--cms-bg)]/40">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-3.5 h-3.5 text-[#5b7349] flex-shrink-0" />
                <input
                  type="text"
                  disabled={!editable}
                  value={item.question || ""}
                  onChange={(e) => {
                    const next = [...(payload.items || [])];
                    next[idx] = { ...item, question: e.target.value };
                    patchPayload({ items: next });
                  }}
                  placeholder={`Question ${idx + 1}...`}
                  className="flex-1 px-2.5 py-1.5 cms-input font-semibold"
                />
                {editable && (
                  <button
                    type="button"
                    onClick={() => patchPayload({ items: (payload.items || []).filter((_, i) => i !== idx) })}
                    className="text-rose-600 p-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <textarea
                rows={2}
                disabled={!editable}
                value={item.answer || ""}
                onChange={(e) => {
                  const next = [...(payload.items || [])];
                  next[idx] = { ...item, answer: e.target.value };
                  patchPayload({ items: next });
                }}
                placeholder="Clear factual answer..."
                className="w-full px-2.5 py-1.5 cms-input"
              />
            </div>
          ))}
          {editable && (
            <button
              type="button"
              onClick={() =>
                patchPayload({
                  items: [...(payload.items || []), { question: "", answer: "" }],
                })
              }
              className="cms-btn-secondary px-3 py-1.5 inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Question
            </button>
          )}
        </div>
      )}

      {(bType === "college_embed" || bType === "college_card") && (() => {
        const col = payload.college_id ? collegesById[payload.college_id] : null;
        return (
          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/70 p-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Building2 className="w-5 h-5 text-[#5b7349] flex-shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-[var(--cms-text-primary)] truncate">
                    {payload.catalog_label || (col ? col.name : payload.college_id ? `College #${payload.college_id}` : "No college linked")}
                  </div>
                  <div className="text-[11px] text-[var(--cms-text-muted)]">
                    {col
                      ? `${[col.city, col.state, col.ownership_type].filter(Boolean).join(" · ")}${col.rating ? ` · ★ ${col.rating}` : ""}`
                      : "Read-only verified record from PathUp Core"}
                  </div>
                </div>
              </div>
              {editable && (
                <button
                  type="button"
                  onClick={() =>
                    onPickEntity("college", (chosen) =>
                      patchPayload({
                        college_id: chosen.id,
                        catalog_reference: chosen.catalog_reference || null,
                        catalog_label: chosen.catalog_reference ? chosen.name : null,
                        snapshot_meta: chosen.catalog_reference ? null : {
                          entity_type: "college",
                          entity_id: chosen.id,
                          verification_status: chosen.status || "verified",
                        },
                      })
                    )
                  }
                  className="cms-btn-secondary px-3 py-1.5 cursor-pointer"
                >
                  {payload.college_id || payload.catalog_reference ? "Change College" : "Select College"}
                </button>
              )}
            </div>
            <input
              type="text"
              disabled={!editable}
              value={payload.note || ""}
              onChange={(e) => patchPayload({ note: e.target.value })}
              placeholder="Editorial highlight note (e.g. NIRF Top 50 government institute)..."
              className="w-full px-3 py-1.5 cms-input"
            />
          </div>
        );
      })()}

      {bType === "course_card" && (() => {
        const crs = payload.course_id ? coursesById[payload.course_id] : null;
        return (
          <div className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/70 p-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <GraduationCap className="w-5 h-5 text-[#5b7349] flex-shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-[var(--cms-text-primary)] truncate">
                    {payload.catalog_label || (crs ? crs.name : payload.course_id ? `Course #${payload.course_id}` : "No course linked")}
                  </div>
                  <div className="text-[11px] text-[var(--cms-text-muted)]">
                    {crs
                      ? [crs.stream, crs.duration_years ? `${crs.duration_years} yrs` : null].filter(Boolean).join(" · ")
                      : "Read-only template from PathUp Core"}
                  </div>
                </div>
              </div>
              {editable && (
                <button
                  type="button"
                  onClick={() =>
                    onPickEntity("course", (chosen) =>
                      patchPayload({
                        course_id: chosen.id,
                        catalog_reference: chosen.catalog_reference || null,
                        catalog_label: chosen.catalog_reference ? chosen.name : null,
                        snapshot_meta: chosen.catalog_reference ? null : { entity_type: "course", entity_id: chosen.id },
                      })
                    )
                  }
                  className="cms-btn-secondary px-3 py-1.5 cursor-pointer"
                >
                  {payload.course_id || payload.catalog_reference ? "Change Course" : "Select Course"}
                </button>
              )}
            </div>
            <input
              type="text"
              disabled={!editable}
              value={payload.note || ""}
              onChange={(e) => patchPayload({ note: e.target.value })}
              placeholder="Editorial pathway note (optional)..."
              className="w-full px-3 py-1.5 cms-input"
            />
          </div>
        );
      })()}

      {bType === "related_articles" && (
        <div className="space-y-2 text-xs">
          <input
            type="text"
            disabled={!editable}
            value={payload.title || ""}
            onChange={(e) => patchPayload({ title: e.target.value })}
            placeholder="Block heading (e.g. Related Guides)..."
            className="w-full px-3 py-1.5 cms-input font-semibold"
          />
          <div className="flex flex-wrap gap-1.5">
            {(payload.slugs || []).map((slug) => (
              <span
                key={slug}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e8eedc] text-[#1e2b18] font-mono text-[11px]"
              >
                <Link2 className="w-3 h-3" /> {slug}
                {editable && (
                  <button
                    type="button"
                    onClick={() => patchPayload({ slugs: (payload.slugs || []).filter((s) => s !== slug) })}
                    className="hover:text-rose-700 cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
            {editable && (
              <button
                type="button"
                onClick={() =>
                  onPickEntity("guide", (g) => {
                    const slug = g.slug;
                    if (slug && !(payload.slugs || []).includes(slug)) {
                      patchPayload({ slugs: [...(payload.slugs || []), slug] });
                    }
                  })
                }
                className="cms-btn-secondary px-2.5 py-1 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Published Guide
              </button>
            )}
          </div>
        </div>
      )}

      {bType === "cta" && (
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#5b7349]" />
            <input
              type="text"
              disabled={!editable}
              value={payload.title || ""}
              onChange={(e) => patchPayload({ title: e.target.value })}
              placeholder="CTA Headline..."
              className="flex-1 px-3 py-1.5 cms-input font-semibold"
            />
            <select
              disabled={!editable}
              value={payload.variant || "primary"}
              onChange={(e) => patchPayload({ variant: e.target.value })}
              className="px-2.5 py-1.5 cms-input"
            >
              <option value="primary">Primary Green</option>
              <option value="outline">Outline</option>
              <option value="subtle">Subtle Sage</option>
            </select>
          </div>
          <input
            type="text"
            disabled={!editable}
            value={payload.description || ""}
            onChange={(e) => patchPayload({ description: e.target.value })}
            placeholder="Supporting description (optional)..."
            className="w-full px-3 py-1.5 cms-input"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              disabled={!editable}
              value={payload.button_text || ""}
              onChange={(e) => patchPayload({ button_text: e.target.value })}
              placeholder="Button label (e.g. Compare Colleges)"
              className="px-3 py-1.5 cms-input"
            />
            <div className="relative flex items-center">
              <input
                type="text"
                disabled={!editable}
                value={payload.button_url || ""}
                onChange={(e) => patchPayload({ button_url: e.target.value })}
                placeholder="/colleges or https://..."
                className="w-full px-3 py-1.5 cms-input font-mono pr-8"
              />
              <ExternalLink className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute right-2.5" />
            </div>
          </div>
        </div>
      )}

      {bType === "table_of_contents" && (
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <ListTree className="w-4 h-4 text-[#5b7349]" />
          <input
            type="text"
            disabled={!editable}
            value={payload.title || "In This Guide"}
            onChange={(e) => patchPayload({ title: e.target.value })}
            placeholder="TOC Title"
            className="flex-1 min-w-[160px] px-3 py-1.5 cms-input font-semibold"
          />
          <select
            disabled={!editable}
            value={payload.max_level || 3}
            onChange={(e) => patchPayload({ max_level: Number(e.target.value) })}
            className="px-2.5 py-1.5 cms-input"
          >
            <option value={2}>Include H2 only</option>
            <option value={3}>Include H2 – H3</option>
            <option value={4}>Include H2 – H4</option>
          </select>
        </div>
      )}

      {V4_BLOCK_TYPES.has(bType) && (
        <EducationalBlockEditor
          bType={bType}
          payload={payload}
          patchPayload={patchPayload}
          editable={editable}
          collegesById={collegesById}
          coursesById={coursesById}
          onPickEntity={onPickEntity}
        />
      )}
    </NodeViewWrapper>
  );
}
