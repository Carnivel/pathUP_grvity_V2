"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, History, Search, ShieldAlert } from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";
import { CORE_V2_PREVIEW } from "@/lib/catalogMode";

function AuditLogsInner() {
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [q, setQ] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const buildQuery = useCallback(() => {
    const qs = new URLSearchParams();
    if (q.trim()) qs.set("q", q.trim());
    if (actionFilter) qs.set("action", actionFilter);
    if (actorFilter.trim()) qs.set("actor", actorFilter.trim());
    if (dateFrom) qs.set("date_from", dateFrom);
    if (dateTo) qs.set("date_to", dateTo);
    return qs.toString();
  }, [q, actionFilter, actorFilter, dateFrom, dateTo]);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await studioApi.listAuditLogs(buildQuery());
      setLogs(res?.results || []);
      setActions(res?.available_actions || []);
    } catch (err) {
      setError(err.message || "Audit log access denied for your role.");
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const csvUrl = studioApi.exportAuditLogsCsvUrl(buildQuery());

  return (
    <div className="p-5 lg:p-7 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-[#5B7349]" /> System &amp; Editorial Audit Logs
          </h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Append-only trail covering editorial transitions, overrides, role edits, MFA changes, and CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CORE_V2_PREVIEW && <Link href="/studio/catalog-v2/publication" className="cms-btn-secondary px-3.5 py-2 text-xs">Catalog publication history</Link>}
          <a href={csvUrl} className="cms-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 no-underline">
            <Download className="w-3.5 h-3.5" /> Export Formula-Safe CSV
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="cms-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reason or slug..." className="cms-input w-full pl-8 pr-3 py-2" />
        </div>
        <input value={actorFilter} onChange={(e) => setActorFilter(e.target.value)} placeholder="Filter actor username..." className="cms-input px-3 py-2" />
        <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="cms-input px-3 py-2">
          <option value="">All Actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="cms-input px-3 py-2" aria-label="From date" />
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="cms-input px-3 py-2" aria-label="To date" />
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-900 font-semibold">
          {error}
        </div>
      )}

      <div className="cms-card overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-[var(--cms-text-secondary)]">
              <th className="px-4 py-3 font-semibold">Timestamp</th>
              <th className="px-4 py-3 font-semibold">Actor</th>
              <th className="px-4 py-3 font-semibold">Action</th>
              <th className="px-4 py-3 font-semibold">Target</th>
              <th className="px-4 py-3 font-semibold">Reason / Details</th>
              <th className="px-4 py-3 font-semibold">Severity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--cms-border)]">
            {loading ? (
              <tr><td colSpan={6} className="py-8 text-center text-[var(--cms-text-muted)]">Loading audit trail...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center text-[var(--cms-text-muted)]">No matching audit log entries.</td></tr>
            ) : (
              logs.map((log) => {
                const severity = log.metadata?.severity || "INFO";
                return (
                  <tr key={log.id} className="hover:bg-[var(--cms-surface-subtle)]/50">
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--cms-text-muted)] cms-tabular">
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">@{log.actor_username}</div>
                      <div className="text-[10px] text-[var(--cms-text-muted)]">{log.actor_role}</div>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold">{log.action}</td>
                    <td className="px-4 py-3">
                      {log.article ? `Article #${log.article}${log.revision ? ` (rev ${log.revision})` : ""}` : "System / Access"}
                    </td>
                    <td className="px-4 py-3 max-w-md">
                      <div>{log.reason || "—"}</div>
                      {Object.keys(log.metadata || {}).length > 0 && (
                        <div className="text-[10px] font-mono text-[var(--cms-text-muted)] truncate mt-0.5">
                          {JSON.stringify(log.metadata)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {severity === "CRITICAL" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 font-bold text-[10px]">
                          <ShieldAlert className="w-3 h-3" /> CRITICAL
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] text-[10px] font-semibold">
                          INFO
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function StudioAuditLogsPage() {
  return <StudioShell>{() => <AuditLogsInner />}</StudioShell>;
}
