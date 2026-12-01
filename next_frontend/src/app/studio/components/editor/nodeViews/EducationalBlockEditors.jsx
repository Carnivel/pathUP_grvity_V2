"use client";

import React from "react";
import { Building2, GraduationCap, Plus, Trash2 } from "lucide-react";

function TextField({ label, value, onChange, disabled, placeholder = "", className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label className="block text-[10px] font-semibold text-[var(--cms-text-muted)] mb-1">
          {label}
        </label>
      )}
      <input
        type="text"
        disabled={disabled}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-2.5 py-1.5 cms-input text-xs"
      />
    </div>
  );
}

function StringListEditor({ label, items = [], onChange, disabled, placeholder = "Add item..." }) {
  const list = Array.isArray(items) ? items : [];
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold text-[var(--cms-text-muted)]">{label}</span>
        {disabled ? null : (
          <button
            type="button"
            onClick={() => onChange([...list, ""])}
            className="text-[10px] font-semibold text-[#46583b] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        )}
      </div>
      {list.map((val, idx) => (
        <div key={idx} className="flex items-center gap-1.5">
          <input
            type="text"
            disabled={disabled}
            value={val || ""}
            onChange={(e) => {
              const next = [...list];
              next[idx] = e.target.value;
              onChange(next);
            }}
            placeholder={placeholder}
            className="flex-1 px-2.5 py-1 cms-input text-xs"
          />
          {!disabled && (
            <button
              type="button"
              onClick={() => onChange(list.filter((_, i) => i !== idx))}
              className="p-1 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer"
              title="Remove"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function CoreEntityChip({ entityType, entityId, entity, onPick, onClear, editable }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--cms-border)] bg-[var(--cms-bg)] px-2.5 py-1.5">
      <div className="flex items-center gap-2 min-w-0">
        {entityType === "college" ? (
          <Building2 className="w-3.5 h-3.5 text-[#5b7349] flex-shrink-0" />
        ) : (
          <GraduationCap className="w-3.5 h-3.5 text-[#5b7349] flex-shrink-0" />
        )}
        <span className="text-xs font-semibold truncate">
          {entity ? entity.name : entityId ? `${entityType} #${entityId}` : `No ${entityType} linked (optional)`}
        </span>
      </div>
      {editable && (
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onPick} className="cms-btn-secondary px-2 py-0.5 text-[10px] cursor-pointer">
            {entityId ? "Change" : `Link ${entityType}`}
          </button>
          {entityId && onClear && (
            <button type="button" onClick={onClear} className="text-[10px] text-rose-700 hover:underline cursor-pointer">
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function EducationalBlockEditor({
  bType,
  payload,
  patchPayload,
  editable,
  collegesById = {},
  coursesById = {},
  onPickEntity,
}) {
  if (bType === "college_comparison") {
    const collegeIds = Array.isArray(payload.college_ids) ? payload.college_ids : [];
    const criteria = Array.isArray(payload.criteria) ? payload.criteria : [];
    return (
      <div className="space-y-3 text-xs">
        <TextField label="Comparison Title" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} placeholder="e.g. Top Kerala Engineering Colleges" />
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-[var(--cms-text-muted)]">Colleges ({collegeIds.length}/5)</span>
            {editable && collegeIds.length < 5 && (
              <button
                type="button"
                onClick={() =>
                  onPickEntity?.("college", (c) => {
                    if (!collegeIds.includes(c.id)) {
                      patchPayload({
                        college_ids: [...collegeIds, c.id],
                        criteria: criteria.map((cr) => ({ ...cr, values: [...(cr.values || []), ""] })),
                      });
                    }
                  })
                }
                className="cms-btn-secondary px-2 py-0.5 text-[10px] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add College
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {collegeIds.map((cid, idx) => (
              <span key={cid} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e8eedc] text-[#1e2b18] font-semibold">
                {collegesById[cid]?.name || `College #${cid}`}
                {editable && (
                  <button
                    type="button"
                    onClick={() =>
                      patchPayload({
                        college_ids: collegeIds.filter((id) => id !== cid),
                        criteria: criteria.map((cr) => ({
                          ...cr,
                          values: (cr.values || []).filter((_, vi) => vi !== idx),
                        })),
                      })
                    }
                    className="text-rose-700 hover:text-rose-900 cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-[var(--cms-text-muted)]">Comparison Criteria Rows</span>
            {editable && (
              <button
                type="button"
                onClick={() =>
                  patchPayload({
                    criteria: [...criteria, { label: "", values: collegeIds.map(() => "") }],
                  })
                }
                className="text-[10px] font-semibold text-[#46583b] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Row
              </button>
            )}
          </div>
          {criteria.map((cr, rIdx) => (
            <div key={rIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
              <input
                type="text"
                disabled={!editable}
                value={cr.label || ""}
                onChange={(e) => {
                  const next = [...criteria];
                  next[rIdx] = { ...cr, label: e.target.value };
                  patchPayload({ criteria: next });
                }}
                placeholder="Criterion (e.g. Annual Fee)"
                className="sm:col-span-4 px-2 py-1 cms-input"
              />
              <div className="sm:col-span-7 flex flex-wrap gap-1.5">
                {collegeIds.map((cid, cIdx) => (
                  <input
                    key={cid}
                    type="text"
                    disabled={!editable}
                    value={(cr.values || [])[cIdx] || ""}
                    onChange={(e) => {
                      const next = [...criteria];
                      const vals = [...(cr.values || [])];
                      vals[cIdx] = e.target.value;
                      next[rIdx] = { ...cr, values: vals };
                      patchPayload({ criteria: next });
                    }}
                    placeholder={collegesById[cid]?.name || `#${cid}`}
                    className="flex-1 min-w-[90px] px-2 py-1 cms-input"
                  />
                ))}
              </div>
              {editable && (
                <button
                  type="button"
                  onClick={() => patchPayload({ criteria: criteria.filter((_, i) => i !== rIdx) })}
                  className="sm:col-span-1 p-1 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
        <TextField label="Editorial Verdict" value={payload.verdict} onChange={(v) => patchPayload({ verdict: v })} disabled={!editable} placeholder="Concise recommendation..." />
      </div>
    );
  }

  if (bType === "fee_structure") {
    const items = Array.isArray(payload.items) ? payload.items : [];
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <TextField label="Title" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} className="sm:col-span-2" />
          <TextField label="Academic Year" value={payload.academic_year} onChange={(v) => patchPayload({ academic_year: v })} disabled={!editable} placeholder="2026-27" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <CoreEntityChip
            entityType="college"
            entityId={payload.college_id}
            entity={collegesById[payload.college_id]}
            editable={editable}
            onPick={() => onPickEntity?.("college", (c) => patchPayload({ college_id: c.id }))}
            onClear={() => patchPayload({ college_id: null })}
          />
          <CoreEntityChip
            entityType="course"
            entityId={payload.course_id}
            entity={coursesById[payload.course_id]}
            editable={editable}
            onPick={() => onPickEntity?.("course", (c) => patchPayload({ course_id: c.id }))}
            onClear={() => patchPayload({ course_id: null })}
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-[var(--cms-text-muted)]">Fee Components</span>
            {editable && (
              <button
                type="button"
                onClick={() => patchPayload({ items: [...items, { component: "", amount: "", period: "Annual", notes: "" }] })}
                className="text-[10px] font-semibold text-[#46583b] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Fee Row
              </button>
            )}
          </div>
          {items.map((it, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
              <input type="text" disabled={!editable} value={it.component || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...it, component: e.target.value }; patchPayload({ items: next }); }} placeholder="Component (Tuition)" className="sm:col-span-4 px-2 py-1 cms-input" />
              <input type="text" disabled={!editable} value={it.amount || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...it, amount: e.target.value }; patchPayload({ items: next }); }} placeholder="₹85,000" className="sm:col-span-3 px-2 py-1 cms-input" />
              <input type="text" disabled={!editable} value={it.period || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...it, period: e.target.value }; patchPayload({ items: next }); }} placeholder="Annual" className="sm:col-span-2 px-2 py-1 cms-input" />
              <input type="text" disabled={!editable} value={it.notes || ""} onChange={(e) => { const next = [...items]; next[idx] = { ...it, notes: e.target.value }; patchPayload({ items: next }); }} placeholder="Notes" className="sm:col-span-2 px-2 py-1 cms-input" />
              {editable && (
                <button type="button" onClick={() => patchPayload({ items: items.filter((_, i) => i !== idx) })} className="sm:col-span-1 p-1 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <TextField label="Total / Summary Note" value={payload.total_note} onChange={(v) => patchPayload({ total_note: v })} disabled={!editable} />
          <TextField label="Disclaimer" value={payload.disclaimer} onChange={(v) => patchPayload({ disclaimer: v })} disabled={!editable} />
        </div>
      </div>
    );
  }

  if (bType === "placement_stats") {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <TextField label="Title" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} className="sm:col-span-2" />
          <TextField label="Year" value={payload.year} onChange={(v) => patchPayload({ year: v })} disabled={!editable} placeholder="2026" />
        </div>
        <CoreEntityChip
          entityType="college"
          entityId={payload.college_id}
          entity={collegesById[payload.college_id]}
          editable={editable}
          onPick={() => onPickEntity?.("college", (c) => patchPayload({ college_id: c.id }))}
          onClear={() => patchPayload({ college_id: null })}
        />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <TextField label="Placement Rate" value={payload.placement_rate} onChange={(v) => patchPayload({ placement_rate: v })} disabled={!editable} placeholder="92%" />
          <TextField label="Avg Package" value={payload.average_package} onChange={(v) => patchPayload({ average_package: v })} disabled={!editable} placeholder="11.4 LPA" />
          <TextField label="Median Package" value={payload.median_package} onChange={(v) => patchPayload({ median_package: v })} disabled={!editable} placeholder="9.8 LPA" />
          <TextField label="Highest Package" value={payload.highest_package} onChange={(v) => patchPayload({ highest_package: v })} disabled={!editable} placeholder="42 LPA" />
        </div>
        <TextField
          label="Top Recruiters (comma separated)"
          value={(payload.top_recruiters || []).join(", ")}
          onChange={(v) => patchPayload({ top_recruiters: v.split(",").map((s) => s.trim()).filter(Boolean) })}
          disabled={!editable}
          placeholder="TCS, Infosys, Bosch"
        />
        <StringListEditor label="Key Highlights" items={payload.highlights} onChange={(v) => patchPayload({ highlights: v })} disabled={!editable} placeholder="Placement highlight..." />
      </div>
    );
  }

  if (bType === "cutoff_table") {
    const rows = Array.isArray(payload.rows) ? payload.rows : [];
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <TextField label="Title" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} className="sm:col-span-2" />
          <TextField label="Exam Name" value={payload.exam_name} onChange={(v) => patchPayload({ exam_name: v })} disabled={!editable} placeholder="KEAM" />
          <TextField label="Year" value={payload.year} onChange={(v) => patchPayload({ year: v })} disabled={!editable} placeholder="2026" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <CoreEntityChip
            entityType="college"
            entityId={payload.college_id}
            entity={collegesById[payload.college_id]}
            editable={editable}
            onPick={() => onPickEntity?.("college", (c) => patchPayload({ college_id: c.id }))}
            onClear={() => patchPayload({ college_id: null })}
          />
          <TextField label="Round Name" value={payload.round_name} onChange={(v) => patchPayload({ round_name: v })} disabled={!editable} placeholder="Round 1" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-[var(--cms-text-muted)]">Cutoff Rows</span>
            {editable && (
              <button
                type="button"
                onClick={() => patchPayload({ rows: [...rows, { branch_or_program: "", category: "General", quota: "State", opening_rank: "", closing_rank: "" }] })}
                className="text-[10px] font-semibold text-[#46583b] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Row
              </button>
            )}
          </div>
          {rows.map((r, idx) => (
            <div key={idx} className="grid grid-cols-2 sm:grid-cols-12 gap-1.5 items-center">
              <input type="text" disabled={!editable} value={r.branch_or_program || ""} onChange={(e) => { const next = [...rows]; next[idx] = { ...r, branch_or_program: e.target.value }; patchPayload({ rows: next }); }} placeholder="Branch" className="sm:col-span-4 px-2 py-1 cms-input" />
              <input type="text" disabled={!editable} value={r.category || ""} onChange={(e) => { const next = [...rows]; next[idx] = { ...r, category: e.target.value }; patchPayload({ rows: next }); }} placeholder="Category" className="sm:col-span-2 px-2 py-1 cms-input" />
              <input type="text" disabled={!editable} value={r.quota || ""} onChange={(e) => { const next = [...rows]; next[idx] = { ...r, quota: e.target.value }; patchPayload({ rows: next }); }} placeholder="Quota" className="sm:col-span-2 px-2 py-1 cms-input" />
              <input type="text" disabled={!editable} value={r.opening_rank || ""} onChange={(e) => { const next = [...rows]; next[idx] = { ...r, opening_rank: e.target.value }; patchPayload({ rows: next }); }} placeholder="Open" className="sm:col-span-1 px-2 py-1 cms-input" />
              <input type="text" disabled={!editable} value={r.closing_rank || ""} onChange={(e) => { const next = [...rows]; next[idx] = { ...r, closing_rank: e.target.value }; patchPayload({ rows: next }); }} placeholder="Close" className="sm:col-span-2 px-2 py-1 cms-input" />
              {editable && (
                <button type="button" onClick={() => patchPayload({ rows: rows.filter((_, i) => i !== idx) })} className="sm:col-span-1 p-1 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
        <TextField label="Cutoff Note" value={payload.note} onChange={(v) => patchPayload({ note: v })} disabled={!editable} />
      </div>
    );
  }

  if (bType === "admission_timeline") {
    const events = Array.isArray(payload.events) ? payload.events : [];
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <TextField label="Timeline Title" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} className="sm:col-span-2" />
          <TextField label="Academic Year" value={payload.academic_year} onChange={(v) => patchPayload({ academic_year: v })} disabled={!editable} placeholder="2026-27" />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-[var(--cms-text-muted)]">Milestones</span>
            {editable && (
              <button
                type="button"
                onClick={() => patchPayload({ events: [...events, { phase: "", date_label: "", status: "upcoming", description: "" }] })}
                className="text-[10px] font-semibold text-[#46583b] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Milestone
              </button>
            )}
          </div>
          {events.map((ev, idx) => (
            <div key={idx} className="rounded-lg border border-[var(--cms-border)] p-2 space-y-1.5 bg-[var(--cms-bg)]/50">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center">
                <input type="text" disabled={!editable} value={ev.phase || ""} onChange={(e) => { const next = [...events]; next[idx] = { ...ev, phase: e.target.value }; patchPayload({ events: next }); }} placeholder="Phase (e.g. Registration)" className="sm:col-span-5 px-2 py-1 cms-input font-semibold" />
                <input type="text" disabled={!editable} value={ev.date_label || ""} onChange={(e) => { const next = [...events]; next[idx] = { ...ev, date_label: e.target.value }; patchPayload({ events: next }); }} placeholder="May 1 – May 20, 2026" className="sm:col-span-4 px-2 py-1 cms-input" />
                <select disabled={!editable} value={ev.status || "upcoming"} onChange={(e) => { const next = [...events]; next[idx] = { ...ev, status: e.target.value }; patchPayload({ events: next }); }} className="sm:col-span-2 px-2 py-1 cms-input">
                  <option value="upcoming">Upcoming</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="tentative">Tentative</option>
                </select>
                {editable && (
                  <button type="button" onClick={() => patchPayload({ events: events.filter((_, i) => i !== idx) })} className="sm:col-span-1 p-1 text-[var(--cms-text-muted)] hover:text-rose-600 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <input type="text" disabled={!editable} value={ev.description || ""} onChange={(e) => { const next = [...events]; next[idx] = { ...ev, description: e.target.value }; patchPayload({ events: next }); }} placeholder="Details or required documents..." className="w-full px-2 py-1 cms-input" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (bType === "eligibility_criteria") {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <TextField label="Title" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} />
          <TextField label="Program Name" value={payload.program_name} onChange={(v) => patchPayload({ program_name: v })} disabled={!editable} placeholder="B.Tech / MBBS" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <TextField label="Min Qualification" value={payload.min_qualification} onChange={(v) => patchPayload({ min_qualification: v })} disabled={!editable} placeholder="10+2 PCM" />
          <TextField label="Min Percentage" value={payload.min_percentage} onChange={(v) => patchPayload({ min_percentage: v })} disabled={!editable} placeholder="45%" />
          <TextField label="Age Limit" value={payload.age_limit} onChange={(v) => patchPayload({ age_limit: v })} disabled={!editable} placeholder="17+ years" />
        </div>
        <TextField
          label="Accepted Entrance Exams (comma separated)"
          value={(payload.entrance_exams || []).join(", ")}
          onChange={(v) => patchPayload({ entrance_exams: v.split(",").map((s) => s.trim()).filter(Boolean) })}
          disabled={!editable}
          placeholder="KEAM, JEE Main"
        />
        <StringListEditor label="Eligibility Rules" items={payload.rules} onChange={(v) => patchPayload({ rules: v })} disabled={!editable} placeholder="Eligibility rule..." />
        <TextField label="Note" value={payload.note} onChange={(v) => patchPayload({ note: v })} disabled={!editable} />
      </div>
    );
  }

  if (bType === "entrance_exam") {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <TextField label="Exam Name" value={payload.exam_name} onChange={(v) => patchPayload({ exam_name: v })} disabled={!editable} placeholder="KEAM 2026" />
          <TextField label="Conducting Body" value={payload.conducting_body} onChange={(v) => patchPayload({ conducting_body: v })} disabled={!editable} placeholder="CEE Kerala" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <TextField label="Level" value={payload.exam_level} onChange={(v) => patchPayload({ exam_level: v })} disabled={!editable} placeholder="State / National" />
          <TextField label="Mode" value={payload.mode} onChange={(v) => patchPayload({ mode: v })} disabled={!editable} placeholder="CBT / Offline" />
          <TextField label="Duration" value={payload.duration} onChange={(v) => patchPayload({ duration: v })} disabled={!editable} placeholder="3 Hours" />
          <TextField label="Total Marks" value={payload.total_marks} onChange={(v) => patchPayload({ total_marks: v })} disabled={!editable} placeholder="600" />
        </div>
        <TextField label="Official Portal URL" value={payload.official_url} onChange={(v) => patchPayload({ official_url: v })} disabled={!editable} placeholder="https://cee.kerala.gov.in" />
        <StringListEditor label="Key Dates" items={payload.key_dates} onChange={(v) => patchPayload({ key_dates: v })} disabled={!editable} placeholder="e.g. Exam Date: April 2026" />
        <TextField label="Summary" value={payload.summary} onChange={(v) => patchPayload({ summary: v })} disabled={!editable} />
      </div>
    );
  }

  if (bType === "scholarship_info") {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <TextField label="Scholarship Name" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} />
          <TextField label="Provider" value={payload.provider} onChange={(v) => patchPayload({ provider: v })} disabled={!editable} placeholder="Govt of Kerala" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <TextField label="Benefit / Amount" value={payload.amount_or_benefit} onChange={(v) => patchPayload({ amount_or_benefit: v })} disabled={!editable} placeholder="Full Tuition Waiver" />
          <TextField label="Deadline" value={payload.deadline} onChange={(v) => patchPayload({ deadline: v })} disabled={!editable} placeholder="October 2026" />
        </div>
        <TextField label="Eligibility Summary" value={payload.eligibility} onChange={(v) => patchPayload({ eligibility: v })} disabled={!editable} />
        <TextField label="Application URL" value={payload.application_url} onChange={(v) => patchPayload({ application_url: v })} disabled={!editable} placeholder="https://..." />
        <StringListEditor label="Highlights" items={payload.highlights} onChange={(v) => patchPayload({ highlights: v })} disabled={!editable} placeholder="Document or benefit highlight..." />
      </div>
    );
  }

  if (bType === "source_reference") {
    return (
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <TextField label="Block Heading" value={payload.title} onChange={(v) => patchPayload({ title: v })} disabled={!editable} placeholder="Official Source" />
          <TextField label="Source Title" value={payload.source_title} onChange={(v) => patchPayload({ source_title: v })} disabled={!editable} placeholder="KEAM 2026 Prospectus" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <TextField label="Publisher" value={payload.publisher} onChange={(v) => patchPayload({ publisher: v })} disabled={!editable} placeholder="CEE Kerala" />
          <TextField label="Accessed Date" value={payload.accessed_at} onChange={(v) => patchPayload({ accessed_at: v })} disabled={!editable} placeholder="2026-12-01" />
          <TextField
            label="Linked Claim ID (optional)"
            value={payload.claim_id ? String(payload.claim_id) : ""}
            onChange={(v) => {
              const n = parseInt(v, 10);
              patchPayload({ claim_id: Number.isFinite(n) && n > 0 ? n : null });
            }}
            disabled={!editable}
            placeholder="e.g. 12"
          />
        </div>
        <TextField label="Source URL" value={payload.source_url} onChange={(v) => patchPayload({ source_url: v })} disabled={!editable} placeholder="https://..." />
        <TextField label="Note" value={payload.note} onChange={(v) => patchPayload({ note: v })} disabled={!editable} />
      </div>
    );
  }

  return null;
}
