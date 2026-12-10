"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  Layers,
  Plus,
  Search,
  ShieldAlert,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";
import Records from "../catalog-v2/Records";

const QUICK_DEGREES = ["B.Tech", "BBA", "BCA", "MBA", "M.Tech", "MBBS", "B.Des"];
const QUICK_STATES = ["Kerala", "Karnataka", "Tamil Nadu"];

function formatFeeDisplay(row) {
  if (row.tuition_status === "confirmed_zero") return "₹0 (Free)";
  if (row.tuition_status !== "known" || row.tuition_fee == null) return "Not Disclosed";
  const periodLabel =
    row.fee_billing_period === "per_semester"
      ? "/ sem"
      : row.fee_billing_period === "total_program"
      ? "/ total"
      : "/ yr";
  return `₹${Math.round(row.tuition_fee).toLocaleString("en-IN")} ${periodLabel}`;
}

function CoursesDirectoryContent({ user }) {
  const router = useRouter();
  const [mode, setMode] = useState("offerings"); // 'offerings' | 'templates'
  const [rows, setRows] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [kpis, setKpis] = useState({});
  const [popularByRegion, setPopularByRegion] = useState({});
  const [facets, setFacets] = useState({ degrees: [], streams: [] });
  const [activeRegionTab, setActiveRegionTab] = useState("Kerala");

  const [q, setQ] = useState("");
  const [degreeFilter, setDegreeFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [missingFeeOnly, setMissingFeeOnly] = useState(false);
  const [sortBy, setSortBy] = useState("updated");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [streamFilter, setStreamFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: "", text: "" });

  // Add Course Template Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCourse, setNewCourse] = useState({
    degree_name: "",
    specialization_name: "",
    stream_name: "Engineering",
    duration_years: "4.0",
    overview_summary: "",
    eligibility_summary: "",
  });
  const [dupMatches, setDupMatches] = useState([]);
  const [savingNew, setSavingNew] = useState(false);

  // Bulk Import Modal (Dry-run -> Stage Proposals)
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [sourceLabel, setSourceLabel] = useState("keam_2026_upload");
  const [importPreview, setImportPreview] = useState(null);
  const [importBatches, setImportBatches] = useState([]);
  const [importing, setImporting] = useState(false);

  const userRoles = user?.roles || [];
  const isGlobalEditor =
    Boolean(user?.is_superuser || user?.scope?.all_states) &&
    userRoles.some((r) => ["data_editor", "publisher", "super_admin"].includes(r));

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("mode", mode);
      params.set("limit", String(pageSize));
      params.set("offset", String((page - 1) * pageSize));
      params.set("sort", sortBy);
      if (q.trim()) params.set("q", q.trim());
      if (degreeFilter) params.set("degree", degreeFilter);
      if (stateFilter) params.set("state", stateFilter);
      if (streamFilter) params.set("stream", streamFilter);
      if (missingFeeOnly) params.set("missing_fee", "true");

      const res = await studioApi.listStudioCourses(params.toString());
      setRows(res?.results || []);
      setTotalCount(res?.count || 0);
      setKpis(res?.kpis || {});
      setPopularByRegion(res?.popular_by_region || {});
      setFacets(res?.facets || { degrees: [], streams: [] });
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Failed to load courses catalog." });
    } finally {
      setLoading(false);
    }
  }, [mode, page, sortBy, q, degreeFilter, stateFilter, streamFilter, missingFeeOnly]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  useEffect(() => {
    if (!showAddModal) return;
    const deg = newCourse.degree_name.trim();
    const spec = newCourse.specialization_name.trim();
    if (!deg || !spec) {
      setDupMatches([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await studioApi.checkCourseDuplicates(
          `degree=${encodeURIComponent(deg)}&specialization=${encodeURIComponent(spec)}`
        );
        setDupMatches(res?.matches || []);
      } catch {
        setDupMatches([]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [showAddModal, newCourse.degree_name, newCourse.specialization_name]);

  const handleCreateCourseProposal = async (e) => {
    e.preventDefault();
    setSavingNew(true);
    setBanner({ type: "", text: "" });
    try {
      const created = await studioApi.createDataProposal({
        target_type: "course",
        action: "create",
        title: `Create Course Template: ${newCourse.degree_name} ${newCourse.specialization_name}`,
        proposed_payload: {
          degree_name: newCourse.degree_name.trim(),
          specialization_name: newCourse.specialization_name.trim(),
          stream_name: newCourse.stream_name.trim() || "General",
          duration_years: newCourse.duration_years || "4.0",
          overview_summary: newCourse.overview_summary,
          eligibility_summary: newCourse.eligibility_summary,
        },
      });
      setShowAddModal(false);
      setBanner({
        type: "success",
        text: `Draft Course Proposal #${created.id} created cleanly. Submit in Verification Queue when ready.`,
      });
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Could not create course proposal." });
    } finally {
      setSavingNew(false);
    }
  };

  const openImportModal = async () => {
    setShowImportModal(true);
    setImportPreview(null);
    setImportFile(null);
    try {
      const b = await studioApi.listImportBatches();
      setImportBatches(b?.results || []);
    } catch {
      setImportBatches([]);
    }
  };

  const handleImportPreview = async (e) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      fd.append("mode", "preview");
      const res = await studioApi.previewBulkImport(fd);
      setImportPreview(res);
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Import preview failed." });
    } finally {
      setImporting(false);
    }
  };

  const handleImportStage = async () => {
    if (!importFile) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      fd.append("mode", "stage");
      fd.append("source_label", sourceLabel || "studio_csv_import");
      const res = await studioApi.stageBulkImport(fd);
      setShowImportModal(false);
      setBanner({
        type: "success",
        text: `Staged ${res.staged_count} DataProposal(s) (Batch ${res.batch_id}) into Verification Queue. Live records untouched!`,
      });
      router.push("/studio/verification");
    } catch (err) {
      setBanner({ type: "error", text: err.message || "Staged import failed." });
    } finally {
      setImporting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const regionStats = popularByRegion[activeRegionTab] || [];

  return (
    <div className="p-5 lg:p-7 max-w-[1440px] mx-auto space-y-5">
      {/* Page Title & Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Browse, govern, and stage course templates &amp; college offerings ({kpis.mapped_public_count || 0} public mappings • {kpis.alias_count || 0} aliases).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openImportModal}
            className="cms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Bulk Import CSV/XLSX
          </button>
          <a
            href={studioApi.exportCoursesCsvUrl()}
            className="cms-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs no-underline text-inherit"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
          {isGlobalEditor && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="cms-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Course
            </button>
          )}
        </div>
      </div>

      {banner.text && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            banner.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : "bg-[#E8EEDC] border-[#C9D8B8] text-[#1E2B18]"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* 4-Card KPI Strip (Mockup 4) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="cms-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E8EEDC] text-[#46583B] flex items-center justify-center flex-shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[var(--cms-text-muted)]">Total Course Offerings</div>
            <div className="text-2xl font-bold cms-tabular">{(kpis.total_offerings ?? 0).toLocaleString("en-IN")}</div>
            <div className="text-[11px] text-[#5B7349] font-medium">{kpis.total_templates ?? 0} shared Course templates</div>
          </div>
        </div>

        <div className="cms-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#E8EEDC] text-[#46583B] flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[var(--cms-text-muted)]">Updated Last 30 Days</div>
            <div className="text-2xl font-bold cms-tabular">{(kpis.new_this_month ?? 0).toLocaleString("en-IN")}</div>
            <div className="text-[11px] text-[var(--cms-text-muted)]">Across active regional colleges</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setMode("offerings");
            setMissingFeeOnly((v) => !v);
            setPage(1);
          }}
          className="cms-card p-4 flex items-center gap-3.5 text-left hover:border-[#A3B18A] transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[var(--cms-text-muted)]">Missing / Unknown Fee Data</div>
            <div className="text-2xl font-bold cms-tabular">{(kpis.missing_fee_data ?? 0).toLocaleString("en-IN")}</div>
            <div className="text-[11px] text-amber-800 font-semibold">Click to filter unverified fees</div>
          </div>
        </button>

        <div className="cms-card p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-[var(--cms-text-muted)]">Verified Fee Schedules</div>
            <div className="text-2xl font-bold cms-tabular">{(kpis.verified_courses ?? 0).toLocaleString("en-IN")}</div>
            <div className="text-[11px] text-emerald-700 font-semibold">Known + Evidence-backed Zero</div>
          </div>
        </div>
      </div>

      {/* Quick Filters Bar */}
      <div className="cms-card p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[var(--cms-text-muted)] mr-1">Quick Filters:</span>
          {QUICK_DEGREES.map((deg) => (
            <button
              key={deg}
              type="button"
              onClick={() => {
                setDegreeFilter(degreeFilter === deg ? "" : deg);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full font-semibold border transition cursor-pointer ${
                degreeFilter === deg
                  ? "bg-[#46583B] text-white border-[#46583B]"
                  : "bg-[var(--cms-surface-subtle)] border-[var(--cms-border)] hover:border-[#A3B18A]"
              }`}
            >
              {deg}
            </button>
          ))}
          <span className="text-[var(--cms-border-strong)] mx-1">|</span>
          {QUICK_STATES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setMode("offerings");
                setStateFilter(stateFilter === st ? "" : st);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full font-semibold border transition cursor-pointer ${
                stateFilter === st
                  ? "bg-[#E8EEDC] text-[#1E2B18] border-[#5B7349]"
                  : "bg-white border-[var(--cms-border)] hover:border-[#A3B18A]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setMoreFiltersOpen((v) => !v)}
          className="cms-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
        >
          <Filter className="w-3.5 h-3.5" /> More Filters
        </button>
      </div>

      {moreFiltersOpen && (
        <div className="cms-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold uppercase text-[10px] text-[var(--cms-text-muted)] mb-1">View Mode</label>
            <select value={mode} onChange={(e) => { setMode(e.target.value); setPage(1); }} className="w-full px-3 py-1.5 cms-input">
              <option value="offerings">College Course Offerings</option>
              <option value="templates">Shared Course Templates</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold uppercase text-[10px] text-[var(--cms-text-muted)] mb-1">Stream</label>
            <select value={streamFilter} onChange={(e) => { setStreamFilter(e.target.value); setPage(1); }} className="w-full px-3 py-1.5 cms-input">
              <option value="">All Streams</option>
              {(facets.streams || []).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold uppercase text-[10px] text-[var(--cms-text-muted)] mb-1">Degree</label>
            <select value={degreeFilter} onChange={(e) => { setDegreeFilter(e.target.value); setPage(1); }} className="w-full px-3 py-1.5 cms-input">
              <option value="">All Degrees</option>
              {(facets.degrees || []).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 font-semibold cursor-pointer pb-1.5">
              <input type="checkbox" checked={missingFeeOnly} onChange={(e) => setMissingFeeOnly(e.target.checked)} />
              Missing Fees Only
            </label>
          </div>
        </div>
      )}

      {/* Main Split Grid: Table + Regional Insights Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-9 cms-card overflow-hidden">
          <div className="p-4 border-b border-[var(--cms-border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">
                {mode === "templates" ? "Shared Course Templates" : "Course Records"} ({totalCount.toLocaleString("en-IN")})
              </h2>
              <p className="text-[11px] text-[var(--cms-text-muted)]">
                Click any course to open the 8-tab Shared Course Workbench or inspect college offerings.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="inline-flex rounded-lg border border-[var(--cms-border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => { setMode("offerings"); setPage(1); }}
                  className={`px-3 py-1.5 font-semibold cursor-pointer ${mode === "offerings" ? "bg-[#46583B] text-white" : "bg-white"}`}
                >
                  Offerings
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("templates"); setPage(1); }}
                  className={`px-3 py-1.5 font-semibold cursor-pointer ${mode === "templates" ? "bg-[#46583B] text-white" : "bg-white"}`}
                >
                  Templates
                </button>
              </div>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-1.5 cms-input">
                <option value="updated">Sort: Last Updated</option>
                <option value="name">Sort: Course Name</option>
                {mode === "offerings" ? (
                  <>
                    <option value="fee_low">Sort: Fee Low → High</option>
                    <option value="fee_high">Sort: Fee High → Low</option>
                  </>
                ) : (
                  <option value="offerings">Sort: Most Offered</option>
                )}
              </select>
            </div>
          </div>

          <div className="p-3.5 border-b border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/40">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--cms-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Search by course name, specialization, or college..."
                className="w-full pl-9 pr-4 py-2 cms-input text-xs"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">Loading course records...</div>
          ) : rows.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">No matching course records found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] uppercase tracking-wider text-[10px] text-[var(--cms-text-secondary)]">
                    <th className="px-4 py-3 font-bold">Course Name</th>
                    <th className="px-3 py-3 font-bold">Degree</th>
                    <th className="px-3 py-3 font-bold">Specialization</th>
                    {mode === "offerings" ? (
                      <>
                        <th className="px-3 py-3 font-bold">College</th>
                        <th className="px-3 py-3 font-bold">State</th>
                        <th className="px-3 py-3 font-bold">Duration</th>
                        <th className="px-3 py-3 font-bold">Fees</th>
                        <th className="px-3 py-3 font-bold">Status</th>
                      </>
                    ) : (
                      <>
                        <th className="px-3 py-3 font-bold">Stream</th>
                        <th className="px-3 py-3 font-bold">Duration</th>
                        <th className="px-3 py-3 font-bold">Offerings</th>
                        <th className="px-3 py-3 font-bold">Missing Fees</th>
                        <th className="px-3 py-3 font-bold">Version</th>
                      </>
                    )}
                    <th className="px-4 py-3 font-bold text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cms-border)]">
                  {rows.map((r) => {
                    const targetCourseId = mode === "templates" ? r.id : r.course_id;
                    return (
                      <tr key={r.id} className="hover:bg-[var(--cms-surface-subtle)]/60 transition">
                        <td className="px-4 py-3 font-bold text-[var(--cms-text-primary)]">
                          <Link href={`/studio/courses/${targetCourseId}/edit`} className="hover:text-[#5B7349] no-underline text-inherit">
                            {r.course_name || r.name}
                          </Link>
                        </td>
                        <td className="px-3 py-3">
                          <span className="px-2 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-semibold">
                            {r.degree || "—"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-[var(--cms-text-secondary)]">{r.specialization || "—"}</td>
                        {mode === "offerings" ? (
                          <>
                            <td className="px-3 py-3">
                              <Link href={`/studio/colleges/${r.college_id}/edit`} className="inline-flex items-center gap-1 hover:underline no-underline text-[#3D5233] font-medium">
                                <Building2 className="w-3.5 h-3.5 flex-shrink-0" />
                                <span className="truncate max-w-[190px]">{r.college_name}</span>
                              </Link>
                            </td>
                            <td className="px-3 py-3">
                              <span className="px-2 py-0.5 rounded bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)]">
                                {r.college_state || "—"}
                              </span>
                            </td>
                            <td className="px-3 py-3">{r.duration_years ? `${r.duration_years} Yrs` : "—"}</td>
                            <td className="px-3 py-3 font-semibold cms-tabular">{formatFeeDisplay(r)}</td>
                            <td className="px-3 py-3">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                  r.status === "Verified"
                                    ? "bg-[#E8EEDC] text-[#1E2B18] border-[#C9D8B8]"
                                    : "bg-amber-50 text-amber-900 border-amber-200"
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-3 py-3">{r.stream || "—"}</td>
                            <td className="px-3 py-3">{r.duration_years} Yrs</td>
                            <td className="px-3 py-3 font-bold cms-tabular">{r.offering_count}</td>
                            <td className="px-3 py-3 font-bold cms-tabular text-amber-800">{r.missing_fee_count}</td>
                            <td className="px-3 py-3 font-mono">v{r.version}</td>
                          </>
                        )}
                        <td className="px-4 py-3 text-right">
                          <Link
                            href={`/studio/courses/${targetCourseId}/edit`}
                            className="cms-btn-secondary px-2.5 py-1 text-[11px] no-underline"
                          >
                            Inspect →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="px-4 py-3 border-t border-[var(--cms-border)] flex items-center justify-between text-xs text-[var(--cms-text-muted)]">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cms-btn-secondary px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="cms-btn-secondary px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Right Rail: Popular Courses by Region + Insights */}
        <aside className="xl:col-span-3 space-y-4">
          <div className="cms-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#46583B]" /> Popular Courses by Region
              </div>
            </div>
            <div className="grid grid-cols-3 rounded-lg bg-[var(--cms-surface-subtle)] p-1 text-[11px] font-semibold">
              {QUICK_STATES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setActiveRegionTab(st)}
                  className={`py-1 rounded-md transition cursor-pointer ${
                    activeRegionTab === st ? "bg-[#46583B] text-white" : "text-[var(--cms-text-secondary)]"
                  }`}
                >
                  {st === "Tamil Nadu" ? "TN" : st}
                </button>
              ))}
            </div>
            <div className="space-y-2.5 text-xs">
              {regionStats.length === 0 ? (
                <p className="text-[var(--cms-text-muted)] text-[11px]">No listings recorded yet in {activeRegionTab}.</p>
              ) : (
                regionStats.map((item, idx) => (
                  <div key={item.degree} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>{idx + 1}. {item.degree}</span>
                      <span className="cms-tabular">{item.total} ({item.share_pct}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--cms-surface-subtle)] overflow-hidden">
                      <div className="h-full bg-[#5B7349] rounded-full" style={{ width: `${Math.max(8, item.share_pct)}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="cms-card p-4 space-y-3 text-xs">
            <div className="font-bold flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4 text-[#46583B]" /> Course Insights
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--cms-surface-subtle)]">
              <div className="font-semibold">Shared Template Governance</div>
              <p className="text-[11px] text-[var(--cms-text-muted)] mt-0.5">
                {kpis.total_templates ?? 0} global Course templates link {kpis.mapped_public_count ?? 0} public SEO mappings (/courses/1..78).
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
              <div className="font-semibold">{kpis.missing_fee_data ?? 0} offerings need verified fee data</div>
              <p className="text-[11px] mt-0.5">
                Use Bulk Import or Verification Queue to stage academic-year fee updates cleanly.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Add Course Template Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateCourseProposal} className="cms-card max-w-lg w-full p-6 space-y-4 text-xs shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Propose New Shared Course Template</h2>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold uppercase mb-1">Degree *</label>
                <input required type="text" value={newCourse.degree_name} onChange={(e) => setNewCourse((f) => ({ ...f, degree_name: e.target.value }))} placeholder="e.g. B.Tech" className="w-full px-3 py-2 cms-input" />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">Specialization *</label>
                <input required type="text" value={newCourse.specialization_name} onChange={(e) => setNewCourse((f) => ({ ...f, specialization_name: e.target.value }))} placeholder="e.g. Robotics" className="w-full px-3 py-2 cms-input" />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">Stream</label>
                <input type="text" value={newCourse.stream_name} onChange={(e) => setNewCourse((f) => ({ ...f, stream_name: e.target.value }))} className="w-full px-3 py-2 cms-input" />
              </div>
              <div>
                <label className="block font-semibold uppercase mb-1">Duration (Years)</label>
                <input type="number" step="0.5" value={newCourse.duration_years} onChange={(e) => setNewCourse((f) => ({ ...f, duration_years: e.target.value }))} className="w-full px-3 py-2 cms-input" />
              </div>
            </div>
            {dupMatches.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-950 space-y-1">
                <div className="font-bold flex items-center gap-1"><ShieldAlert className="w-4 h-4" /> Potential Duplicate Course Found</div>
                {dupMatches.map((m) => (
                  <div key={m.id}>• #{m.id} {m.name} ({m.reason})</div>
                ))}
              </div>
            )}
            <div>
              <label className="block font-semibold uppercase mb-1">Eligibility Summary</label>
              <textarea rows={2} value={newCourse.eligibility_summary} onChange={(e) => setNewCourse((f) => ({ ...f, eligibility_summary: e.target.value }))} className="w-full px-3 py-2 cms-input" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="cms-btn-secondary px-4 py-2 cursor-pointer">Cancel</button>
              <button type="submit" disabled={savingNew} className="cms-btn-primary px-5 py-2 cursor-pointer disabled:opacity-60">
                {savingNew ? "Creating..." : "Create Draft Proposal"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk CSV / Excel Dry-Run & Staged Proposal Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <div className="cms-card max-w-2xl w-full p-6 space-y-4 text-xs shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-[#46583B]" /> Governed Bulk CSV / Excel Import
              </h2>
              <button type="button" onClick={() => setShowImportModal(false)} className="p-1 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-[var(--cms-text-muted)]">
              Studio bulk imports ALWAYS run a dry-run check first and stage <strong>DataProposals</strong> into Verification Queue. Live published colleges and verified fees are never overwritten automatically.
            </p>
            <form onSubmit={handleImportPreview} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  required
                  onChange={(e) => { setImportFile(e.target.files?.[0] || null); setImportPreview(null); }}
                  className="cms-input px-3 py-2"
                />
                <input
                  type="text"
                  value={sourceLabel}
                  onChange={(e) => setSourceLabel(e.target.value)}
                  placeholder="Source batch label (e.g. aicte_2026)"
                  className="cms-input px-3 py-2"
                />
              </div>
              <button type="submit" disabled={!importFile || importing} className="cms-btn-secondary px-4 py-2 font-semibold cursor-pointer disabled:opacity-50">
                {importing ? "Validating..." : "Run Dry-Run Validation"}
              </button>
            </form>

            {importPreview && (
              <div className="rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)] p-4 space-y-3">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-white p-2 rounded border"><div className="text-[10px] text-[var(--cms-text-muted)]">Rows</div><div className="font-bold text-sm">{importPreview.total_rows}</div></div>
                  <div className="bg-white p-2 rounded border"><div className="text-[10px] text-[var(--cms-text-muted)]">Valid</div><div className="font-bold text-sm text-emerald-700">{importPreview.valid_count}</div></div>
                  <div className="bg-white p-2 rounded border"><div className="text-[10px] text-[var(--cms-text-muted)]">Protected Live</div><div className="font-bold text-sm text-amber-800">{importPreview.protected_live_count}</div></div>
                  <div className="bg-white p-2 rounded border"><div className="text-[10px] text-[var(--cms-text-muted)]">Errors</div><div className="font-bold text-sm text-rose-700">{importPreview.error_count}</div></div>
                </div>
                {importPreview.duplicate_warnings?.length > 0 && (
                  <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 space-y-1 max-h-28 overflow-y-auto">
                    {importPreview.duplicate_warnings.map((w, i) => <div key={i}>• {w}</div>)}
                  </div>
                )}
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={importing || importPreview.valid_count === 0}
                    onClick={handleImportStage}
                    className="cms-btn-primary px-5 py-2 cursor-pointer disabled:opacity-50"
                  >
                    {importing ? "Staging..." : `Stage ${importPreview.valid_count} Proposal(s) to Review`}
                  </button>
                </div>
              </div>
            )}

            {importBatches.length > 0 && (
              <div className="pt-3 border-t border-[var(--cms-border)]">
                <div className="font-bold mb-2">Recent Import Batches</div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {importBatches.map((b) => (
                    <div key={b.id} className="flex items-center justify-between px-3 py-1.5 rounded bg-[var(--cms-surface-subtle)]">
                      <span><strong>{b.batch_id}</strong> • {b.source_label}</span>
                      <span>{b.staged_proposals_count} staged ({b.uploaded_by || "cli"})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudioCoursesPage() {
  if (CORE_V2_PREVIEW) return <StudioShell><Records section="courses" /></StudioShell>;
  return <StudioShell>{({ user }) => <CoursesDirectoryContent user={user} />}</StudioShell>;
}
