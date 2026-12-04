"use client";

import React, { useEffect, useState } from "react";
import { Building2, BookOpen, GraduationCap, Search, X } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

/**
 * Unified searchable picker for PathUp Core Colleges, Core Courses, and Published Guides.
 */
export default function EntityPickerModal({
  open,
  kind = "college", // 'college' | 'course' | 'guide'
  onClose,
  onSelect,
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setUnavailable(false);
      try {
        if (kind === "college") {
          const res = await studioApi.searchCoreColleges(query.trim(), { versionBound: true });
          if (active) setResults(res?.results || []);
        } else if (kind === "course") {
          const res = await studioApi.searchCoreCourses(query.trim(), { versionBound: true });
          if (active) setResults(res?.results || []);
        } else {
          const res = await studioApi.getLinkSuggestions(query.trim(), "guide");
          if (active) setResults(res?.results || []);
        }
      } catch {
        if (active) {
          setResults([]);
          setUnavailable(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, kind, query]);

  if (!open) return null;

  const title =
    kind === "college"
      ? "Insert Verified Core College Card"
      : kind === "course"
      ? "Insert Core Course Card"
      : "Select Related Published Guide";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="cms-card w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--cms-border)]">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--cms-text-primary)]">
            {kind === "college" && <Building2 className="w-4 h-4 text-[#5B7349]" />}
            {kind === "course" && <GraduationCap className="w-4 h-4 text-[#5B7349]" />}
            {kind === "guide" && <BookOpen className="w-4 h-4 text-[#5B7349]" />}
            <span>{title}</span>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[var(--cms-border)]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              autoFocus
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${kind}s...`}
              className="w-full pl-8 pr-3 py-2 cms-input text-xs"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loading ? (
            <div className="py-8 text-center text-xs text-[var(--cms-text-muted)]">Searching PathUp registry...</div>
          ) : unavailable ? (
            <div role="status" className="py-8 text-center text-xs text-[var(--cms-text-muted)]">The reference search is temporarily unavailable.</div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--cms-text-muted)]">No matching records found.</div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id || item.slug || idx}
                type="button"
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[var(--cms-surface-subtle)] border border-transparent hover:border-[var(--cms-border)] flex items-center justify-between gap-2 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--cms-text-primary)] truncate">
                    {item.name || item.title}
                  </div>
                  <div className="text-[11px] text-[var(--cms-text-muted)] truncate">
                    {kind === "college"
                      ? [item.city, item.state, item.ownership_type].filter(Boolean).join(" · ")
                      : kind === "course"
                      ? `${item.duration_years || ""} yrs · ${item.slug || ""}`
                      : item.url || item.slug}
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#E8EEDC] text-[#1E2B18] flex-shrink-0">
                  Select
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
