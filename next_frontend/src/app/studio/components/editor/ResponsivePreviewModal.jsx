"use client";

import React, { useMemo, useState } from "react";
import { Monitor, Share2, Smartphone, Tablet, X } from "lucide-react";
import GuideArticleView from "../../../components/guides/GuideArticleView";

/**
 * Responsive Viewport Preview using exact public GuideArticleView parity + optional Share Token launch.
 */
export default function ResponsivePreviewModal({
  open,
  onClose,
  article,
  activeRevision,
  form,
  assets = [],
  categories = [],
  authors = [],
  resolvedColleges = [],
  resolvedCourses = [],
  onOpenPrivateToken,
}) {
  const [viewport, setViewport] = useState("desktop");

  const previewGuide = useMemo(() => {
    if (!form) return null;
    const assetsMap = Object.fromEntries((assets || []).map((a) => [a.id, a]));
    const colsMap = Object.fromEntries((resolvedColleges || []).map((c) => [c.id, c]));
    const crsMap = Object.fromEntries((resolvedCourses || []).map((c) => [c.id, c]));

    const cat = categories.find((c) => String(c.id) === String(form.category_id));
    const auth = authors.find((a) => String(a.id) === String(form.author_profile_id));
    const coverAsset = form.featured_asset_id ? assetsMap[Number(form.featured_asset_id)] : null;

    const enrichedBlocks = (form.body_blocks || []).map((blk) => {
      if (!blk || typeof blk !== "object") return blk;
      if (blk.type === "image" && blk.asset_id && assetsMap[blk.asset_id]) {
        const a = assetsMap[blk.asset_id];
        return { ...blk, url: a.url || blk.url, alt: blk.alt || a.alt_text };
      }
      if (blk.catalog_reference) {
        const field = blk.type === "course_card" ? "course" : "college";
        return { ...blk, [field]: { name: blk.catalog_label || "Verified catalog reference", available: false } };
      }
      if ((blk.type === "college_card" || blk.type === "college_embed") && blk.college_id) {
        return {
          ...blk,
          college: colsMap[blk.college_id] || {
            id: blk.college_id,
            name: `College #${blk.college_id}`,
            slug: null,
            available: false,
          },
        };
      }
      if (blk.type === "course_card" && blk.course_id) {
        return {
          ...blk,
          course: crsMap[blk.course_id] || {
            id: blk.course_id,
            name: `Course #${blk.course_id}`,
            slug: null,
            available: true,
          },
        };
      }
      return blk;
    });

    return {
      slug: form.proposed_slug || article?.slug || "draft-preview",
      revision_number: activeRevision?.revision_number || 1,
      workflow_status: activeRevision?.workflow_status || "DRAFT",
      title: form.title || "Untitled Article Draft",
      description: form.description || "",
      reading_time: form.reading_time || "1 min read",
      category: cat ? { name: cat.name, slug: cat.slug } : null,
      author: {
        name: auth?.display_name || "PathUp Editorial Team",
        role_title: auth?.role_title || "",
        bio: auth?.bio || "",
        avatar: auth?.avatar || "",
      },
      featured_image: coverAsset?.url || form.featured_image_url || "",
      featured_image_alt: coverAsset?.alt_text || form.title || "Cover image",
      body_blocks: enrichedBlocks,
      faqs: form.faqs || [],
      related_colleges: resolvedColleges,
      related_courses: resolvedCourses,
      related_guides: [],
      verified_claims: activeRevision?.claims || [],
      is_preview: true,
    };
  }, [form, article, activeRevision, assets, categories, authors, resolvedColleges, resolvedCourses]);

  if (!open || !previewGuide) return null;

  const frameWidth =
    viewport === "mobile" ? "max-w-[390px]" : viewport === "tablet" ? "max-w-[768px]" : "max-w-[1160px]";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/75 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Article responsive preview">
      <div className="h-12 bg-[#1e2b18] text-white px-4 flex items-center justify-between gap-3 flex-shrink-0">
        <div className="text-xs font-bold">Responsive Public Preview</div>

        <div className="inline-flex items-center rounded-lg bg-white/10 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setViewport("desktop")}
            className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
              viewport === "desktop" ? "bg-[#5b7349] text-white" : "text-white/75 hover:text-white"
            }`}
          >
            <Monitor className="w-3.5 h-3.5" /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport("tablet")}
            className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
              viewport === "tablet" ? "bg-[#5b7349] text-white" : "text-white/75 hover:text-white"
            }`}
          >
            <Tablet className="w-3.5 h-3.5" /> Tablet
          </button>
          <button
            type="button"
            onClick={() => setViewport("mobile")}
            className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
              viewport === "mobile" ? "bg-[#5b7349] text-white" : "text-white/75 hover:text-white"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" /> Mobile
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeRevision?.id && (
            <button
              type="button"
              onClick={() => onOpenPrivateToken?.(activeRevision.id)}
              className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" /> Open Share URL
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close preview" className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className={`mx-auto ${frameWidth} rounded-2xl overflow-hidden shadow-2xl bg-white transition-all duration-200`}>
          <GuideArticleView guide={previewGuide} embeddedPreview />
        </div>
      </div>
    </div>
  );
}
