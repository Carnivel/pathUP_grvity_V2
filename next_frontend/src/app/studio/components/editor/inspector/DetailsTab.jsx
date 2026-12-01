"use client";

import React, { useState } from "react";
import { Building2, GraduationCap, RotateCcw, Search, Star } from "lucide-react";
import { studioApi } from "@/lib/studioApi";
import { computeReadingTime } from "../pathupBlockAdapter";

const CONTENT_TYPES = [
  { value: "guide", label: "Educational Guide" },
  { value: "comparison", label: "Course / College Comparison" },
  { value: "exam_explainer", label: "Entrance Exam Explainer" },
  { value: "admission_timeline", label: "Admissions Timeline" },
  { value: "scholarship_guide", label: "Scholarship Guide" },
  { value: "announcement", label: "News & Announcement" },
];

export default function DetailsTab({
  article,
  form,
  isEditable,
  categories = [],
  authors = [],
  tags = [],
  resolvedColleges = [],
  resolvedCourses = [],
  onPatchForm,
  onToggleTag,
  onLinkCollege,
  onUnlinkCollege,
  onLinkCourse,
  onUnlinkCourse,
  onUpdateArticleMeta,
}) {
  const [collegeQuery, setCollegeQuery] = useState("");
  const [collegeHits, setCollegeHits] = useState([]);
  const [courseQuery, setCourseQuery] = useState("");
  const [courseHits, setCourseHits] = useState([]);

  const autoReadTime = computeReadingTime(form?.body_blocks || [], form?.faqs || []);

  return (
    <div className="space-y-4 text-xs">
      {article?.id && (
        <div className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/50 p-3 space-y-2.5">
          <div>
            <label className="block font-semibold text-[var(--cms-text-secondary)] mb-1">Article Type</label>
            <select
              disabled={!isEditable}
              value={article.content_type || "guide"}
              onChange={(e) => onUpdateArticleMeta?.({ content_type: e.target.value })}
              className="w-full px-2.5 py-1.5 cms-input"
            >
              {CONTENT_TYPES.map((ct) => (
                <option key={ct.value} value={ct.value}>
                  {ct.label}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center justify-between gap-2 cursor-pointer pt-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--cms-text-primary)]">
              <Star className="w-3.5 h-3.5 text-amber-500" /> Featured Article
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(article.is_featured)}
              data-checked={Boolean(article.is_featured)}
              onClick={() => onUpdateArticleMeta?.({ is_featured: !article.is_featured })}
              className="cms-switch"
            >
              <span className="cms-switch-thumb" />
            </button>
          </label>
        </div>
      )}

      <div>
        <label className="block font-semibold text-[var(--cms-text-secondary)] mb-1">Category</label>
        <select
          disabled={!isEditable}
          value={form?.category_id || ""}
          onChange={(e) => onPatchForm({ category_id: e.target.value })}
          className="w-full px-2.5 py-1.5 cms-input"
        >
          <option value="">Uncategorized</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block font-semibold text-[var(--cms-text-secondary)] mb-1">Author Byline</label>
        <select
          disabled={!isEditable}
          value={form?.author_profile_id || ""}
          onChange={(e) => onPatchForm({ author_profile_id: e.target.value })}
          className="w-full px-2.5 py-1.5 cms-input"
        >
          <option value="">PathUp Editorial Team</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.display_name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="font-semibold text-[var(--cms-text-secondary)]">Reading Time</label>
          {isEditable && (
            <button
              type="button"
              onClick={() => onPatchForm({ reading_time: autoReadTime })}
              className="inline-flex items-center gap-1 text-[10px] text-[#46583b] hover:underline cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" /> Auto ({autoReadTime})
            </button>
          )}
        </div>
        <input
          type="text"
          disabled={!isEditable}
          value={form?.reading_time || ""}
          onChange={(e) => onPatchForm({ reading_time: e.target.value })}
          className="w-full px-2.5 py-1.5 cms-input"
        />
      </div>

      <div>
        <div className="font-semibold text-[var(--cms-text-secondary)] mb-1.5">Tags</div>
        <div className="flex flex-wrap gap-1.5">
          {tags
            .filter((t) => !t.merged_into)
            .map((tag) => {
              const selected = (form?.tag_ids || []).includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  disabled={!isEditable}
                  onClick={() => onToggleTag(tag.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                    selected
                      ? "bg-[#46583b] text-white border-[#46583b]"
                      : "bg-[var(--cms-surface-subtle)] border-[var(--cms-border)] hover:border-[var(--cms-border-strong)]"
                  }`}
                >
                  #{tag.name}
                </button>
              );
            })}
        </div>
      </div>

      {/* Core Linked Colleges */}
      <div className="pt-2 border-t border-[var(--cms-border)] space-y-2">
        <div className="font-semibold text-[var(--cms-text-secondary)] flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-[#5b7349]" /> Linked Core Colleges
        </div>
        {isEditable && (
          <div className="relative">
            <Search className="w-3 h-3 text-[var(--cms-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={collegeQuery}
              onChange={async (e) => {
                const q = e.target.value;
                setCollegeQuery(q);
                if (q.trim().length >= 2) {
                  const res = await studioApi.searchCoreColleges(q).catch(() => null);
                  setCollegeHits(res?.results || []);
                } else {
                  setCollegeHits([]);
                }
              }}
              placeholder="Search Core college..."
              className="w-full pl-7 pr-2.5 py-1.5 cms-input"
            />
          </div>
        )}
        {collegeHits.length > 0 && (
          <div className="border border-[var(--cms-border)] rounded-lg divide-y max-h-32 overflow-y-auto bg-[var(--cms-surface)]">
            {collegeHits.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onLinkCollege?.(c);
                  setCollegeHits([]);
                  setCollegeQuery("");
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[var(--cms-active-surface)] cursor-pointer text-[11px]"
              >
                + {c.name} ({c.state})
              </button>
            ))}
          </div>
        )}
        <div className="space-y-1">
          {resolvedColleges.map((c) => (
            <div key={c.id} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--cms-surface-subtle)] text-[11px]">
              <span className="truncate font-medium">{c.name}</span>
              {isEditable && (
                <button type="button" onClick={() => onUnlinkCollege?.(c.id)} className="text-rose-700 hover:underline ml-2 cursor-pointer">
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Core Linked Courses */}
      <div className="pt-2 border-t border-[var(--cms-border)] space-y-2">
        <div className="font-semibold text-[var(--cms-text-secondary)] flex items-center gap-1.5">
          <GraduationCap className="w-3.5 h-3.5 text-[#5b7349]" /> Linked Core Courses
        </div>
        {isEditable && (
          <div className="relative">
            <Search className="w-3 h-3 text-[var(--cms-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={courseQuery}
              onChange={async (e) => {
                const q = e.target.value;
                setCourseQuery(q);
                if (q.trim().length >= 2) {
                  const res = await studioApi.searchCoreCourses(q).catch(() => null);
                  setCourseHits(res?.results || []);
                } else {
                  setCourseHits([]);
                }
              }}
              placeholder="Search Core course..."
              className="w-full pl-7 pr-2.5 py-1.5 cms-input"
            />
          </div>
        )}
        {courseHits.length > 0 && (
          <div className="border border-[var(--cms-border)] rounded-lg divide-y max-h-32 overflow-y-auto bg-[var(--cms-surface)]">
            {courseHits.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  onLinkCourse?.(c);
                  setCourseHits([]);
                  setCourseQuery("");
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[var(--cms-active-surface)] cursor-pointer text-[11px]"
              >
                + {c.name}
              </button>
            ))}
          </div>
        )}
        <div className="space-y-1">
          {resolvedCourses.map((c) => (
            <div key={c.id} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--cms-surface-subtle)] text-[11px]">
              <span className="truncate font-medium">{c.name}</span>
              {isEditable && (
                <button type="button" onClick={() => onUnlinkCourse?.(c.id)} className="text-rose-700 hover:underline ml-2 cursor-pointer">
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
