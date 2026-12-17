"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Building2,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FilePlus2,
  ImagePlus,
  Info,
  Layers,
  ListTodo,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";

function formatRelativeTime(iso) {
  if (!iso) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  return `${days} day${days > 1 ? "s" : ""} ago`;
}

function CoverageRing({ percent = 0 }) {
  const radius = 50;
  const stroke = 14;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative w-32 h-32 flex items-center justify-center flex-shrink-0">
      <svg height={radius * 2 + 16} width={radius * 2 + 16} className="-rotate-90">
        <circle
          stroke="#E5EAE0"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius + 8}
          cy={radius + 8}
        />
        <circle
          stroke="#5D7648"
          fill="transparent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          style={{ strokeDashoffset, transition: "stroke-dashoffset 400ms ease" }}
          r={normalizedRadius}
          cx={radius + 8}
          cy={radius + 8}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold cms-tabular leading-none">{clamped}%</span>
        <span className="text-[11px] text-[var(--cms-text-muted)] mt-1">Coverage</span>
      </div>
    </div>
  );
}

function MiniCalendar({ deadlines = [], tasks = [] }) {
  const [cursor, setCursor] = useState(() => new Date());
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const today = new Date();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventDays = new Set();
  deadlines.forEach((d) => {
    const dt = new Date(d.date);
    if (dt.getFullYear() === year && dt.getMonth() === month) eventDays.add(dt.getDate());
  });
  tasks.forEach((t) => {
    if (t.due_date) {
      const dt = new Date(t.due_date);
      if (dt.getFullYear() === year && dt.getMonth() === month) eventDays.add(dt.getDate());
    }
  });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="text-[11px]">
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={() => setCursor(new Date(year, month - 1, 1))}
          className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="font-semibold text-xs">
          {cursor.toLocaleDateString("en-US", { month: "short", year: "numeric" })}
        </span>
        <button
          type="button"
          onClick={() => setCursor(new Date(year, month + 1, 1))}
          className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
          aria-label="Next month"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--cms-text-muted)] font-semibold mb-1">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {cells.map((day, idx) => {
          if (!day) return <div key={`e-${idx}`} />;
          const isToday =
            day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
          const hasEvent = eventDays.has(day);
          return (
            <div
              key={day}
              className={`h-6 flex items-center justify-center rounded-md cms-tabular relative ${
                isToday
                  ? "bg-[#46583B] text-white font-bold"
                  : hasEvent
                  ? "bg-[#E8EEDC] text-[#1E2B18] font-semibold"
                  : "text-[var(--cms-text-secondary)]"
              }`}
            >
              {day}
              {hasEvent && !isToday && (
                <span className="w-1 h-1 rounded-full bg-[#5B7349] absolute bottom-0.5" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const DEFAULT_WIDGETS = {
  coverage: true,
  weekly: true,
  regions: true,
  activity: true,
  review_queue: true,
  tasks: true,
};

function mergeV2CatalogSummary(res, v2Summary) {
  if (!res || !v2Summary) return res;
  const baseKpis = res.kpis || {};
  const v2Kpis = v2Summary.kpis || {};
  const publishedColleges = Math.max(baseKpis.published_colleges || 0, v2Kpis.committed_colleges || 0);
  const draftColleges = (baseKpis.draft_colleges || 0) + (v2Kpis.draft_colleges || 0);
  const totalColleges = publishedColleges + draftColleges;
  const totalCourses = Math.max(baseKpis.total_courses || 0, v2Kpis.committed_courses || 0);
  const totalOfferings = Math.max(baseKpis.total_offerings || 0, v2Kpis.committed_offerings || 0);
  const pendingProposals = v2Kpis.pending_proposals ?? 0;
  const pendingCorrections = (baseKpis.pending_corrections || 0) + (v2Kpis.pending_corrections || 0);
  const pendingReviews = (baseKpis.pending_reviews || 0) + pendingProposals + (v2Kpis.pending_corrections || 0);

  const baseCov = res.coverage || {};
  const v2Cov = v2Summary.coverage || {};
  const useV2Col = (v2Kpis.committed_colleges || 0) >= (baseKpis.published_colleges || 0);
  const useV2Off = (v2Kpis.committed_offerings || 0) >= (baseKpis.total_offerings || 0);
  const collegesPercent = useV2Col ? (v2Cov.colleges_percent ?? 0) : (baseCov.colleges_percent ?? 0);
  const coursesPercent = useV2Off ? (v2Cov.courses_percent ?? 0) : (baseCov.courses_percent ?? 0);
  const articlesPercent = baseCov.articles_percent ?? 0;
  const overallPercent = Math.round((collegesPercent + coursesPercent + articlesPercent) / 3);

  const seenIds = new Set();
  const mergedQueue = [...(res.review_queue || []), ...(v2Summary.review_queue || [])]
    .filter((item) => {
      if (!item?.id || seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    })
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))
    .slice(0, 8);

  const regionBreakdown =
    useV2Col && Array.isArray(v2Summary.region_breakdown) && v2Summary.region_breakdown.length > 0
      ? v2Summary.region_breakdown
      : res.region_breakdown;

  return {
    ...res,
    kpis: {
      ...baseKpis,
      total_colleges: totalColleges,
      published_colleges: publishedColleges,
      draft_colleges: draftColleges,
      total_courses: totalCourses,
      total_offerings: totalOfferings,
      offerings_with_fees: Math.max(baseKpis.offerings_with_fees || 0, v2Kpis.offerings_with_fees || 0),
      pending_proposals: pendingProposals,
      proposals_available: true,
      pending_corrections: pendingCorrections,
      pending_reviews: pendingReviews,
      draft_courses: v2Kpis.draft_courses || 0,
      draft_offerings: v2Kpis.draft_offerings || 0,
    },
    coverage: {
      ...baseCov,
      overall_percent: overallPercent,
      colleges_percent: collegesPercent,
      courses_percent: coursesPercent,
    },
    region_breakdown: regionBreakdown,
    review_queue: mergedQueue,
    pending_release_activation: Boolean(v2Summary.pending_release_activation),
  };
}

function DashboardInner({ user }) {
  const [data, setData] = useState(null);
  const [days, setDays] = useState("30");
  const [regionFilter, setRegionFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [widgets, setWidgets] = useState(() => ({
    ...DEFAULT_WIDGETS,
    ...(user.dashboard_layout?.widgets || {}),
  }));

  // Add Task Modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [taskPriority, setTaskPriority] = useState("medium");
  const [savingTask, setSavingTask] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ days });
      if (regionFilter) qs.set("region", regionFilter);
      const v2Qs = new URLSearchParams({ resource: "dashboard_summary" });
      if (regionFilter) v2Qs.set("region", regionFilter);
      const [res, v2Summary] = await Promise.all([
        studioApi.dashboard(qs.toString()),
        CORE_V2_PREVIEW ? studioApi.catalogV2(`?${v2Qs.toString()}`).catch(() => null) : Promise.resolve(null),
      ]);
      setData(mergeV2CatalogSummary(res, v2Summary));
    } catch (err) {
      setError(err.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [days, regionFilter]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const toggleWidget = async (key) => {
    const next = { ...widgets, [key]: !widgets[key] };
    setWidgets(next);
    try {
      await studioApi.updateProfile({ dashboard_layout: { widgets: next } });
    } catch {
      // keep optimistic UI
    }
  };

  const handleToggleTask = async (task) => {
    const nextStatus = task.status === "completed" ? "todo" : "completed";
    await studioApi.updateTask(task.id, { status: nextStatus }).catch(() => {});
    await loadDashboard();
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setSavingTask(true);
    try {
      await studioApi.createTask({
        title: taskTitle.trim(),
        due_date: taskDue || null,
        priority: taskPriority,
      });
      setTaskTitle("");
      setTaskDue("");
      setShowTaskModal(false);
      await loadDashboard();
    } catch (err) {
      setError(err.message || "Could not create task.");
    } finally {
      setSavingTask(false);
    }
  };

  const kpis = data?.kpis || {};
  const coverage = data?.coverage || {};
  const weekly = data?.weekly_publishing || [];
  const maxWeekly = Math.max(4, ...weekly.map((w) => (w.articles || 0) + (w.updates || 0)));
  const sysHealth = data?.system_health || { alerts: [], services: {} };

  return (
    <div className="p-5 lg:p-7 max-w-[1440px] mx-auto space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Overview of PathUp CMS — manage colleges, courses, content, and data quality across India.
          </p>
        </div>

        <div className="flex items-center gap-2.5 relative">
          <div className="inline-flex items-center gap-1.5 cms-card px-3 py-1.5 text-xs">
            <CalendarIcon className="w-3.5 h-3.5 text-[var(--cms-text-muted)]" />
            <select
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="bg-transparent font-medium focus:outline-none cursor-pointer"
              aria-label="Filter dashboard period"
            >
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="365">Last 365 Days</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setCustomizeOpen((v) => !v)}
            className="cms-btn-secondary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Customize
          </button>

          {customizeOpen && (
            <div className="absolute right-0 top-10 w-60 cms-card p-3 z-30 shadow-xl space-y-2 text-xs">
              <div className="font-bold pb-1 border-b border-[var(--cms-border)]">Visible Panels</div>
              {[
                { key: "coverage", label: "Data Coverage Ring" },
                { key: "weekly", label: "Weekly Publishing Chart" },
                { key: "regions", label: "Region Breakdown" },
                { key: "activity", label: "Recent Activity Feed" },
                { key: "review_queue", label: "Pending Review Queue" },
                { key: "tasks", label: "Tasks & Mini Calendar" },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between gap-2 cursor-pointer py-0.5">
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(widgets[item.key])}
                    onChange={() => toggleWidget(item.key)}
                    className="accent-[#5B7349]"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live System Alerts (Only rendered when real alerts exist) */}
      {(sysHealth.alerts || []).length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sysHealth.alerts.map((al, i) => (
            <div
              key={i}
              className={`rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between gap-3 ${
                al.status === "critical"
                  ? "bg-rose-50 border-rose-200 text-rose-900"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              <span className="flex items-center gap-2 font-medium">
                {al.status === "critical" ? <ShieldAlert className="w-4 h-4 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 flex-shrink-0" />}
                <strong>{al.service}:</strong> {al.message}
              </span>
              {al.service === "Account MFA" && (
                <Link href="/studio/security" className="font-bold underline whitespace-nowrap text-inherit">
                  Configure MFA →
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {data?.pending_release_activation && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-3">
          <span className="font-medium">
            Committed catalog changes are awaiting release preparation or activation to go live on the public site.
          </span>
          <Link href="/studio/catalog-v2/publication" className="font-bold underline whitespace-nowrap text-inherit">
            Manage releases →
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 font-medium">
          {error}
        </div>
      )}

      {/* Row 1: 4 Real KPI Cards matching Mockup 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: "Total Colleges",
            value: loading ? "…" : (kpis.total_colleges ?? 0).toLocaleString("en-IN"),
            sub: loading ? "Loading…" : `${kpis.published_colleges ?? 0} published · ${kpis.draft_colleges ?? 0} draft`,
            icon: Building2,
          },
          {
            label: "Total Courses",
            value: loading ? "…" : (kpis.total_courses ?? 0).toLocaleString("en-IN"),
            sub: loading
              ? "Loading…"
              : (kpis.draft_courses || kpis.draft_offerings)
                ? `${(kpis.total_offerings ?? 0).toLocaleString("en-IN")} offerings · ${kpis.draft_courses || kpis.draft_offerings} draft`
                : `${(kpis.total_offerings ?? 0).toLocaleString("en-IN")} college offerings`,
            icon: Layers,
          },
          {
            label: "Published Articles",
            value: loading ? "…" : (kpis.published_articles ?? 0).toLocaleString("en-IN"),
            sub: loading ? "Loading…" : `${kpis.published_articles_in_period ?? 0} published in last ${days}d`,
            icon: BookOpen,
          },
          {
            label: "Pending Reviews",
            value: loading ? "…" : (kpis.pending_reviews ?? 0).toLocaleString("en-IN"),
            sub: loading
              ? "Loading…"
              : kpis.pending_proposals === null || kpis.proposals_available === false
                ? `Proposals isolated · ${kpis.pending_claims ?? 0} claims`
                : `${kpis.pending_proposals ?? 0} data proposals · ${kpis.pending_claims ?? 0} claims`,
            icon: ShieldCheck,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="cms-card p-4 relative overflow-hidden">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#5B7349] text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[var(--cms-text-secondary)]">{card.label}</div>
                    <div className="text-2xl font-bold cms-tabular tracking-tight mt-0.5">{card.value}</div>
                  </div>
                </div>
                <Icon className="w-10 h-10 text-[#E5EAE0] -mr-1 -mt-1 flex-shrink-0" />
              </div>
              <div className="mt-3 pt-2 border-t border-[var(--cms-border)] text-[11px] font-medium text-[#5B7349] flex items-center gap-1">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{card.sub}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 2: Coverage Ring | Weekly Publishing Bar Chart | Region Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {widgets.coverage && (
          <div className="lg:col-span-4 cms-card p-5 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  Data Coverage <Info className="w-3.5 h-3.5 text-[var(--cms-text-muted)]" />
                </h2>
                <p className="text-[11px] text-[var(--cms-text-muted)]">Real field &amp; editorial completeness</p>
              </div>
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                className="cms-input px-2 py-1 text-xs"
                aria-label="Filter region"
              >
                <option value="">All Regions</option>
                {(data?.scope?.available_regions || []).map((reg) => (
                  <option key={reg} value={reg}>{reg}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-5 my-2">
              <CoverageRing percent={coverage.overall_percent || 0} />
              <div className="flex-1 space-y-2 text-xs">
                {[
                  { label: "Colleges", value: `${coverage.colleges_percent ?? 0}%`, dot: "#3D5233" },
                  { label: "Course Fees", value: `${coverage.courses_percent ?? 0}%`, dot: "#76945A" },
                  { label: "Articles", value: `${coverage.articles_percent ?? 0}%`, dot: "#B8CAA6" },
                  { label: "SEO Pages", value: "Phase 4", dot: "#E2E6DE" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[var(--cms-text-secondary)]">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: row.dot }} />
                      {row.label}
                    </span>
                    <span className="font-semibold cms-tabular">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[10px] text-[var(--cms-text-muted)] mt-2">{coverage.phase_note}</p>
          </div>
        )}

        {widgets.weekly && (
          <div className="lg:col-span-4 cms-card p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold">Content Publishing (Weekly)</h2>
              <p className="text-[11px] text-[var(--cms-text-muted)]">Articles &amp; audit activity over last 8 weeks</p>
            </div>

            <div className="mt-4 h-36 flex items-end justify-between gap-2 pt-4 border-b border-[var(--cms-border)]">
              {weekly.map((wk) => {
                const artH = Math.round(((wk.articles || 0) / maxWeekly) * 110);
                const updH = Math.round(((wk.updates || 0) / maxWeekly) * 110);
                return (
                  <div key={wk.label} className="flex-1 flex flex-col items-center justify-end gap-1 group">
                    <div className="w-full max-w-[26px] flex flex-col justify-end rounded-t overflow-hidden" title={`${wk.label}: ${wk.articles} published, ${wk.updates} events`}>
                      {updH > 0 && <div style={{ height: `${Math.max(4, updH)}px`, backgroundColor: "#B7C9A5" }} />}
                      {artH > 0 && <div style={{ height: `${Math.max(4, artH)}px`, backgroundColor: "#3D5233" }} />}
                      {artH === 0 && updH === 0 && <div className="h-[3px] bg-[#E5EAE0]" />}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-[var(--cms-text-muted)] mt-1.5 cms-tabular">
              {weekly.map((wk) => (
                <span key={wk.label} className="flex-1 text-center truncate">{wk.label}</span>
              ))}
            </div>
            <div className="flex items-center justify-center gap-4 text-[10px] text-[var(--cms-text-secondary)] mt-2">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#3D5233]" /> Published Articles</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#B7C9A5]" /> Team Updates</span>
            </div>
          </div>
        )}

        {widgets.regions && (
          <div className="lg:col-span-4 cms-card p-5 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                Region Breakdown <Info className="w-3.5 h-3.5 text-[var(--cms-text-muted)]" />
              </h2>
              <p className="text-[11px] text-[var(--cms-text-muted)]">Colleges &amp; offerings across key states</p>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="text-[11px] text-[var(--cms-text-muted)] border-b border-[var(--cms-border)]">
                    <th className="py-1.5 font-semibold">Region</th>
                    <th className="py-1.5 font-semibold text-right">Colleges</th>
                    <th className="py-1.5 font-semibold text-right">Courses</th>
                    <th className="py-1.5 font-semibold pl-3">Coverage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cms-border)]">
                  {(data?.region_breakdown || []).map((r) => (
                    <tr key={r.region}>
                      <td className="py-2.5 font-medium flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#5B7349]" /> {r.region}
                      </td>
                      <td className="py-2.5 text-right cms-tabular font-semibold">{r.colleges}</td>
                      <td className="py-2.5 text-right cms-tabular">{r.courses}</td>
                      <td className="py-2.5 pl-3 w-28">
                        <div className="text-[11px] font-semibold cms-tabular mb-1">{r.coverage}%</div>
                        <div className="h-1.5 w-full rounded-full bg-[#E5EAE0] overflow-hidden">
                          <div className="h-full bg-[#5D7648] rounded-full" style={{ width: `${r.coverage}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(data?.region_breakdown || []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-[var(--cms-text-muted)]">
                        No regional scope records available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Row 3: Recent Activity | Pending Review Queue | Quick Actions + Tasks & Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {widgets.activity && (
          <div className="lg:col-span-4 cms-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-[#5B7349]" /> Recent Activity
                </h2>
                <p className="text-[11px] text-[var(--cms-text-muted)]">Latest logged actions in PathUp CMS</p>
              </div>
              <Link href="/studio/audit-logs" className="text-xs font-semibold text-[#5B7349] hover:underline no-underline">
                View All →
              </Link>
            </div>

            <div className="divide-y divide-[var(--cms-border)]">
              {(data?.recent_activity || []).slice(0, 6).map((act) => (
                <div key={act.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      @{act.actor_username} · {act.action.replace(/_/g, " ")}
                    </div>
                    <div className="text-[11px] text-[var(--cms-text-muted)] truncate">
                      {act.reason || (act.article ? `Article #${act.article}` : (act.action?.startsWith("v2_") ? "Core V2 catalog" : "Studio action"))}
                    </div>
                  </div>
                  <span className="text-[11px] text-[var(--cms-text-muted)] whitespace-nowrap">
                    {formatRelativeTime(act.created_at)}
                  </span>
                </div>
              ))}
              {(data?.recent_activity || []).length === 0 && (
                <div className="py-6 text-center text-xs text-[var(--cms-text-muted)]">No activity recorded yet.</div>
              )}
            </div>
          </div>
        )}

        {widgets.review_queue && (
          <div className="lg:col-span-5 cms-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#5B7349]" /> Pending Review Queue
                </h2>
                <p className="text-[11px] text-[var(--cms-text-muted)]">Items waiting for editorial or reviewer verification</p>
              </div>
              <Link href={CORE_V2_PREVIEW ? "/studio/verification" : "/studio/articles?status=IN_REVIEW"} className="text-xs font-semibold text-[#5B7349] hover:underline no-underline">
                View All →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="text-[11px] text-[var(--cms-text-muted)] border-b border-[var(--cms-border)]">
                    <th className="py-1.5 font-semibold">Item</th>
                    <th className="py-1.5 font-semibold">Type</th>
                    <th className="py-1.5 font-semibold">Submitted By</th>
                    <th className="py-1.5 font-semibold text-right">Age</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cms-border)]">
                  {(data?.review_queue || []).map((qItem) => (
                    <tr key={qItem.id} className="hover:bg-[var(--cms-surface-subtle)]">
                      <td className="py-2.5 pr-2 font-medium max-w-[190px] truncate">
                        <Link href={qItem.href} className="text-inherit hover:text-[#5B7349] no-underline">
                          {qItem.title}
                        </Link>
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            qItem.type === "Article"
                              ? "bg-purple-50 text-purple-800 border border-purple-200"
                              : "bg-amber-50 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {qItem.type}
                        </span>
                      </td>
                      <td className="py-2.5 text-[var(--cms-text-secondary)] truncate max-w-[110px]">
                        {qItem.submitted_by}
                      </td>
                      <td className="py-2.5 text-right text-[var(--cms-text-muted)] whitespace-nowrap">
                        {formatRelativeTime(qItem.created_at)}
                      </td>
                    </tr>
                  ))}
                  {(data?.review_queue || []).length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-[var(--cms-text-muted)]">
                        All pending articles and corrections are caught up.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Right Column: Quick Actions + Tasks & Mini Calendar */}
        <div className="lg:col-span-3 space-y-4">
          <div className="cms-card p-4">
            <h2 className="text-sm font-bold flex items-center gap-1.5 mb-3">
              <Zap className="w-4 h-4 text-[#5B7349]" /> Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <Link href="/studio/articles?new=1" className="cms-btn-secondary p-2.5 flex items-center gap-2 no-underline">
                <FilePlus2 className="w-4 h-4 text-[#5B7349] flex-shrink-0" />
                <span className="truncate">Create Article</span>
              </Link>
              <Link href="/studio/media" className="cms-btn-secondary p-2.5 flex items-center gap-2 no-underline">
                <ImagePlus className="w-4 h-4 text-[#5B7349] flex-shrink-0" />
                <span className="truncate">Upload Media</span>
              </Link>
              <button
                type="button"
                onClick={() => setShowTaskModal(true)}
                className="cms-btn-secondary p-2.5 flex items-center gap-2 text-left cursor-pointer"
              >
                <ListTodo className="w-4 h-4 text-[#5B7349] flex-shrink-0" />
                <span className="truncate">Assign Task</span>
              </button>
              <Link href="/studio/colleges" className="cms-btn-secondary p-2.5 flex items-center gap-2 no-underline opacity-80">
                <Building2 className="w-4 h-4 text-[#76846F] flex-shrink-0" />
                <span className="truncate">Colleges</span>
              </Link>
            </div>
          </div>

          {widgets.tasks && (
            <div className="cms-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <CalendarIcon className="w-4 h-4 text-[#5B7349]" /> Tasks &amp; Schedule
                </h2>
                <button
                  type="button"
                  onClick={() => setShowTaskModal(true)}
                  className="text-xs font-semibold text-[#5B7349] hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <MiniCalendar deadlines={data?.scheduled_deadlines || []} tasks={data?.tasks || []} />

                <div className="border-t border-[var(--cms-border)] pt-2.5 space-y-1.5">
                  {(data?.tasks || []).slice(0, 5).map((task) => {
                    const done = task.status === "completed";
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleToggleTask(task)}
                        className="w-full flex items-start gap-2 text-left text-xs py-1 hover:bg-[var(--cms-surface-subtle)] rounded px-1.5 cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                            done
                              ? "bg-[#5B7349] border-[#5B7349] text-white"
                              : "border-[var(--cms-border-strong)] bg-white"
                          }`}
                        >
                          {done && <Check className="w-3 h-3" />}
                        </span>
                        <span className={done ? "line-through text-[var(--cms-text-muted)]" : "font-medium"}>
                          {task.title}
                        </span>
                      </button>
                    );
                  })}
                  {(data?.tasks || []).length === 0 && (
                    <div className="text-[11px] text-[var(--cms-text-muted)] text-center py-2">
                      No open editorial tasks assigned.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreateTask} className="cms-card max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">New Editorial Task</h3>
              <button type="button" onClick={() => setShowTaskModal(false)} className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Task Title</label>
              <input
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Verify 5 Kerala engineering guides"
                className="w-full px-3 py-2 cms-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Due Date</label>
                <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className="w-full px-3 py-2 cms-input" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Priority</label>
                <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)} className="w-full px-3 py-2 cms-input">
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowTaskModal(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={savingTask} className="cms-btn-primary px-4 py-2 text-xs cursor-pointer">
                {savingTask ? "Saving..." : "Create Task"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function StudioDashboardPage() {
  return <StudioShell>{({ user }) => <DashboardInner user={user} />}</StudioShell>;
}
