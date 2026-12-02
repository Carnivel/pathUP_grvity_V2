"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Webhook,
  Zap,
} from "lucide-react";
import { studioApi } from "@/lib/studioApi";

const TABS = [
  { id: "outbox", label: "Outbox & Dead-Letter Queue", icon: Activity },
  { id: "search", label: "Search & Cache", icon: Search },
  { id: "webhooks", label: "Webhooks", icon: Webhook },
];

const OUTBOX_STATUS_TABS = ["ALL", "PENDING", "PROCESSING", "FAILED", "DEAD_LETTER", "SUCCEEDED"];

const STATUS_BADGE = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  PROCESSING: "bg-blue-50 text-blue-800 border-blue-200",
  SUCCEEDED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  FAILED: "bg-orange-50 text-orange-800 border-orange-200",
  DEAD_LETTER: "bg-rose-50 text-rose-800 border-rose-200",
  queued: "bg-amber-50 text-amber-800 border-amber-200",
  running: "bg-blue-50 text-blue-800 border-blue-200",
  swapping: "bg-indigo-50 text-indigo-800 border-indigo-200",
  succeeded: "bg-emerald-50 text-emerald-800 border-emerald-200",
  failed: "bg-rose-50 text-rose-800 border-rose-200",
};

export default function StudioIntegrationsPage() {
  const [activeTab, setActiveTab] = useState("outbox");
  const [banner, setBanner] = useState(null);

  // Outbox state
  const [outboxStatusFilter, setOutboxStatusFilter] = useState("ALL");
  const [outboxCounts, setOutboxCounts] = useState({
    PENDING: 0,
    PROCESSING: 0,
    FAILED: 0,
    DEAD_LETTER: 0,
    SUCCEEDED: 0,
  });
  const [outboxEvents, setOutboxEvents] = useState([]);
  const [loadingOutbox, setLoadingOutbox] = useState(true);
  const [busyAction, setBusyAction] = useState("");
  const [expandedEventId, setExpandedEventId] = useState(null);

  // Search & Cache state
  const [meiliData, setMeiliData] = useState(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [revalidateInput, setRevalidateInput] = useState("/colleges\n/sitemap.xml");
  const [revalidateResult, setRevalidateResult] = useState(null);

  // Webhooks state
  const [webhooksData, setWebhooksData] = useState({ supported_events: [], endpoints: [], recent_deliveries: [] });
  const [loadingWebhooks, setLoadingWebhooks] = useState(false);
  const [newWhName, setNewWhName] = useState("");
  const [newWhUrl, setNewWhUrl] = useState("");
  const [newWhEvents, setNewWhEvents] = useState(["college.published", "article.published", "seo_page.published"]);
  const [revealedSecret, setRevealedSecret] = useState(null);
  const [selectedWhDeliveries, setSelectedWhDeliveries] = useState(null);

  const loadOutbox = useCallback(async (statusFilter = outboxStatusFilter) => {
    setLoadingOutbox(true);
    try {
      const filterParam = statusFilter === "ALL" ? "" : statusFilter;
      const data = await studioApi.listIntegrationOutbox(filterParam, 50);
      setOutboxCounts(data.counts || {});
      setOutboxEvents(data.events || []);
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to load Delivery Outbox." });
    } finally {
      setLoadingOutbox(false);
    }
  }, [outboxStatusFilter]);

  const loadMeili = useCallback(async () => {
    setLoadingSearch(true);
    try {
      const data = await studioApi.getMeilisearchStatus();
      setMeiliData(data);
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to load Meilisearch status." });
    } finally {
      setLoadingSearch(false);
    }
  }, []);

  const loadWebhooks = useCallback(async () => {
    setLoadingWebhooks(true);
    try {
      const data = await studioApi.listWebhooks();
      setWebhooksData(data);
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to load webhooks." });
    } finally {
      setLoadingWebhooks(false);
    }
  }, []);

  useEffect(() => {
    loadOutbox(outboxStatusFilter);
  }, [outboxStatusFilter, loadOutbox]);

  useEffect(() => {
    if (activeTab === "search") {
      loadMeili();
    } else if (activeTab === "webhooks") {
      loadWebhooks();
    }
  }, [activeTab, loadMeili, loadWebhooks]);

  const handleRetryEvent = async (eventId) => {
    setBusyAction(`retry-${eventId}`);
    setBanner(null);
    try {
      const res = await studioApi.retryOutboxEvent(eventId);
      setBanner({
        type: res.status === "SUCCEEDED" || res.queued ? "success" : "warning",
        text: res.queued
          ? `Event #${eventId} queued for retry (${res.mode}).`
          : `Event #${eventId} inline retry finished with status: ${res.status}.`,
      });
      await loadOutbox(outboxStatusFilter);
    } catch (err) {
      setBanner({ type: "error", text: err?.message || `Retry failed for event #${eventId}.` });
    } finally {
      setBusyAction("");
    }
  };

  const handleSweep = async () => {
    setBusyAction("sweep");
    setBanner(null);
    try {
      const res = await studioApi.runIntegrationOutboxSweep(25);
      const partialNote = res.failed || res.dead_lettered ? "warning" : "success";
      setBanner({
        type: partialNote,
        text:
          `Sweep processed ${res.processed}: ${res.succeeded} succeeded, ` +
          `${res.failed} failed, ${res.dead_lettered} dead-lettered` +
          (res.stopped_early ? " (stopped early at batch budget; remaining queued)" : "") +
          (res.has_more ? " — more due events remain." : "."),
      });
      await loadOutbox(outboxStatusFilter);
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to execute outbox sweep." });
    } finally {
      setBusyAction("");
    }
  };

  const handleReplayDLQ = async () => {
    setBusyAction("dlq");
    setBanner(null);
    try {
      const res = await studioApi.replayDeadLetterOutbox({ limit: 25 });
      if (res.queued_count === 0) {
        setBanner({ type: "info", text: "No DEAD_LETTER events to replay." });
      } else if (res.mode === "inline" && res.results) {
        setBanner({
          type: res.results.failed > 0 ? "warning" : "success",
          text: `Replayed ${res.queued_count} dead-letter event(s) inline: ${res.results.succeeded} succeeded, ${res.results.failed} failed. Remaining DLQ: ${res.remaining_dead_letters}.`,
        });
      } else {
        setBanner({
          type: "success",
          text: `Queued ${res.queued_count} dead-letter event(s) for replay (${res.mode}). Remaining DLQ: ${res.remaining_dead_letters}.`,
        });
      }
      await loadOutbox(outboxStatusFilter);
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Dead-letter replay failed." });
    } finally {
      setBusyAction("");
    }
  };

  const handleTriggerReindex = async () => {
    setBusyAction("reindex");
    setBanner(null);
    try {
      const res = await studioApi.triggerMeilisearchReindex();
      setBanner({
        type: "success",
        text: `Meilisearch rebuild job #${res.job?.id} queued cleanly.`,
      });
      await loadMeili();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to queue Meilisearch rebuild." });
    } finally {
      setBusyAction("");
    }
  };

  const handleRevalidatePaths = async (e) => {
    e.preventDefault();
    const paths = revalidateInput
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (paths.length === 0) return;

    setBusyAction("revalidate");
    setBanner(null);
    setRevalidateResult(null);
    try {
      const res = await studioApi.triggerNextRevalidate({ paths });
      setRevalidateResult(res);
      setBanner({
        type: res.partial ? "warning" : "success",
        text: res.partial
          ? `Partially revalidated (${res.revalidated_paths?.length || 0} ok, ${res.rejected_paths?.length || 0} rejected).`
          : `Revalidated ${res.revalidated_paths?.length || 0} public path(s).`,
      });
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Next.js cache revalidation failed." });
    } finally {
      setBusyAction("");
    }
  };

  const handleCreateWebhook = async (e) => {
    e.preventDefault();
    setBusyAction("wh-create");
    setBanner(null);
    setRevealedSecret(null);
    try {
      const created = await studioApi.createWebhook({
        name: newWhName.trim(),
        url: newWhUrl.trim(),
        events: newWhEvents,
      });
      setRevealedSecret({
        endpointName: created.name,
        secret: created.signing_secret,
      });
      setNewWhName("");
      setNewWhUrl("");
      setBanner({ type: "success", text: `Webhook endpoint '${created.name}' created.` });
      await loadWebhooks();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to create webhook endpoint." });
    } finally {
      setBusyAction("");
    }
  };

  const handleToggleWebhook = async (ep) => {
    setBusyAction(`wh-toggle-${ep.id}`);
    setBanner(null);
    try {
      await studioApi.updateWebhook(ep.id, { is_active: !ep.is_active });
      await loadWebhooks();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to update endpoint." });
    } finally {
      setBusyAction("");
    }
  };

  const handleRotateWebhookSecret = async (ep) => {
    setBusyAction(`wh-rotate-${ep.id}`);
    setBanner(null);
    setRevealedSecret(null);
    try {
      const res = await studioApi.rotateWebhookSecret(ep.id);
      setRevealedSecret({ endpointName: res.name, secret: res.signing_secret });
      setBanner({ type: "success", text: `Rotated signing secret for '${ep.name}'. Copy it now — it will not be shown again.` });
      await loadWebhooks();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to rotate signing secret." });
    } finally {
      setBusyAction("");
    }
  };

  const handleTestWebhook = async (ep) => {
    setBusyAction(`wh-test-${ep.id}`);
    setBanner(null);
    try {
      const deliv = await studioApi.testWebhook(ep.id);
      setBanner({
        type: deliv.status === "SUCCEEDED" ? "success" : "warning",
        text: `Test delivery ${deliv.delivery_id} finished as ${deliv.status}${deliv.last_status_code ? ` (HTTP ${deliv.last_status_code})` : ""}.`,
      });
      await loadWebhooks();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Webhook test delivery failed." });
    } finally {
      setBusyAction("");
    }
  };

  const handleDeleteWebhook = async (ep) => {
    setBusyAction(`wh-del-${ep.id}`);
    setBanner(null);
    try {
      await studioApi.deleteWebhook(ep.id);
      if (selectedWhDeliveries?.endpoint?.id === ep.id) setSelectedWhDeliveries(null);
      await loadWebhooks();
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to delete endpoint." });
    } finally {
      setBusyAction("");
    }
  };

  const handleInspectDeliveries = async (ep) => {
    setBusyAction(`wh-deliv-${ep.id}`);
    try {
      const data = await studioApi.listWebhookDeliveries(ep.id);
      setSelectedWhDeliveries(data);
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Failed to load delivery history." });
    } finally {
      setBusyAction("");
    }
  };

  const handleRetryDelivery = async (deliveryId) => {
    setBusyAction(`wh-retry-${deliveryId}`);
    setBanner(null);
    try {
      const res = await studioApi.retryWebhookDelivery(deliveryId);
      setBanner({
        type: "success",
        text: `Delivery ${deliveryId} queued for retry (${res.mode}).`,
      });
      await loadWebhooks();
      if (selectedWhDeliveries?.endpoint?.id) {
        const refreshed = await studioApi.listWebhookDeliveries(selectedWhDeliveries.endpoint.id);
        setSelectedWhDeliveries(refreshed);
      }
    } catch (err) {
      setBanner({ type: "error", text: err?.message || "Retry failed." });
    } finally {
      setBusyAction("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--cms-text)] tracking-tight">
            Integrations &amp; Delivery Operations
          </h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-1">
            Monitor the transactional delivery outbox, trigger zero-downtime Meilisearch index rebuilds, and purge public Next.js cache paths.
          </p>
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center justify-between gap-3 ${
            banner.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : banner.type === "warning"
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : banner.type === "info"
                  ? "bg-slate-50 border-slate-200 text-slate-800"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="text-[11px] font-bold underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--cms-border)] pb-3">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                active
                  ? "bg-[#46583B] text-white shadow-sm"
                  : "bg-white text-[var(--cms-text-muted)] border border-[var(--cms-border)] hover:text-[var(--cms-text)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Outbox & Dead-Letter Queue */}
      {activeTab === "outbox" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { key: "PENDING", label: "Pending" },
              { key: "PROCESSING", label: "Processing" },
              { key: "FAILED", label: "Failed" },
              { key: "DEAD_LETTER", label: "Dead Letter" },
              { key: "SUCCEEDED", label: "Succeeded" },
            ].map((item) => (
              <div key={item.key} className="cms-card p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cms-text-muted)]">
                  {item.label}
                </div>
                <div className="text-2xl font-extrabold text-[var(--cms-text)] mt-1 cms-tabular">
                  {outboxCounts[item.key] ?? 0}
                </div>
              </div>
            ))}
          </div>

          <div className="cms-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {OUTBOX_STATUS_TABS.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOutboxStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition ${
                    outboxStatusFilter === st
                      ? "bg-[#46583B] text-white"
                      : "bg-[var(--cms-surface-muted)] text-[var(--cms-text-muted)] hover:text-[var(--cms-text)]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyAction !== ""}
                onClick={() => loadOutbox(outboxStatusFilter)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--cms-border)] bg-white text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingOutbox ? "animate-spin" : ""}`} />
                Refresh
              </button>
              <button
                type="button"
                disabled={busyAction !== ""}
                onClick={handleSweep}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#46583B] text-white text-xs font-semibold hover:bg-[#38472e] disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                {busyAction === "sweep" ? "Sweeping..." : "Run Retry Sweep"}
              </button>
              <button
                type="button"
                disabled={busyAction !== "" || (outboxCounts.DEAD_LETTER || 0) === 0}
                onClick={handleReplayDLQ}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {busyAction === "dlq" ? "Replaying..." : "Replay Dead Letters"}
              </button>
            </div>
          </div>

          <div className="cms-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--cms-surface-muted)] text-[var(--cms-text-muted)] uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">ID / Event</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Attempts</th>
                    <th className="px-4 py-3">Initiated By / Lease</th>
                    <th className="px-4 py-3">Last Error</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cms-border)]">
                  {loadingOutbox ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[var(--cms-text-muted)]">
                        Loading outbox events...
                      </td>
                    </tr>
                  ) : outboxEvents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-[var(--cms-text-muted)]">
                        No DeliveryOutboxEvent records match this filter.
                      </td>
                    </tr>
                  ) : (
                    outboxEvents.map((ev) => {
                      const canRetry =
                        ev.status === "FAILED" ||
                        ev.status === "DEAD_LETTER" ||
                        (ev.status === "PROCESSING" &&
                          (!ev.lease_expires_at || new Date(ev.lease_expires_at) <= new Date()));
                      const isExpanded = expandedEventId === ev.id;
                      return (
                        <tr key={ev.id} className="hover:bg-slate-50/60 align-top">
                          <td className="px-4 py-3">
                            <div className="font-bold text-[var(--cms-text)]">
                              #{ev.id} · {ev.event_type}
                            </div>
                            <div className="text-[11px] text-[var(--cms-text-muted)] font-mono truncate max-w-[260px]">
                              {ev.dedupe_key || JSON.stringify(ev.payload)}
                            </div>
                            {ev.attempt_logs?.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setExpandedEventId(isExpanded ? null : ev.id)}
                                className="text-[11px] text-[#46583B] font-semibold mt-1 underline"
                              >
                                {isExpanded ? "Hide" : "View"} attempt history ({ev.attempt_logs.length})
                              </button>
                            )}
                            {isExpanded && (
                              <div className="mt-2 space-y-1 bg-slate-50 border border-slate-200 rounded p-2 text-[10px]">
                                {ev.attempt_logs.map((att, i) => (
                                  <div key={i} className="flex flex-col border-b last:border-b-0 border-slate-200 pb-1 last:pb-0">
                                    <span className="font-semibold">
                                      Attempt #{att.attempt_number} · {att.status} ({att.trigger_source}
                                      {att.initiated_by_username ? ` by ${att.initiated_by_username}` : ""})
                                    </span>
                                    {att.error_message && (
                                      <span className="text-rose-700 break-all">{att.error_message}</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_BADGE[ev.status] || ""}`}>
                              {ev.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 cms-tabular">
                            {ev.attempts} / {ev.max_attempts}
                          </td>
                          <td className="px-4 py-3 text-[11px] text-[var(--cms-text-muted)]">
                            <div>Actor: {ev.last_initiated_by_username || "system"}</div>
                            {ev.lease_expires_at && (
                              <div>Lease: {new Date(ev.lease_expires_at).toLocaleTimeString()}</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-[11px] text-rose-700 max-w-[260px] break-words">
                            {ev.last_error || "—"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              disabled={!canRetry || busyAction !== ""}
                              onClick={() => handleRetryEvent(ev.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--cms-border)] bg-white text-[11px] font-semibold hover:bg-slate-50 disabled:opacity-40"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Retry Event
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Search & Cache */}
      {activeTab === "search" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Meilisearch Index Panel */}
          <div className="cms-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-[#46583B]" />
                <h2 className="text-sm font-bold text-[var(--cms-text)]">Meilisearch Index (`colleges`)</h2>
              </div>
              <button
                type="button"
                onClick={loadMeili}
                disabled={loadingSearch}
                className="text-xs font-semibold text-[#46583B] underline"
              >
                {loadingSearch ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {meiliData && (
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[var(--cms-surface-muted)]">
                  <div className="text-[10px] uppercase text-[var(--cms-text-muted)] font-semibold">Health</div>
                  <div className="font-bold mt-1 flex items-center gap-1">
                    {meiliData.meilisearch?.connected ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    )}
                    {meiliData.meilisearch?.connected ? "Connected" : "Offline"}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--cms-surface-muted)]">
                  <div className="text-[10px] uppercase text-[var(--cms-text-muted)] font-semibold">Indexed Docs</div>
                  <div className="font-bold mt-1 cms-tabular">{meiliData.meilisearch?.number_of_documents ?? 0}</div>
                </div>
                <div className="p-3 rounded-lg bg-[var(--cms-surface-muted)]">
                  <div className="text-[10px] uppercase text-[var(--cms-text-muted)] font-semibold">Published DB</div>
                  <div className="font-bold mt-1 cms-tabular">{meiliData.published_db_count ?? 0}</div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={busyAction !== ""}
              onClick={handleTriggerReindex}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#46583B] text-white text-xs font-semibold hover:bg-[#38472e] disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyAction === "reindex" ? "animate-spin" : ""}`} />
              {busyAction === "reindex" ? "Queueing Atomic Swap Rebuild..." : "Rebuild Colleges Index (Atomic Swap)"}
            </button>

            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold text-[var(--cms-text)]">Recent Rebuild Jobs</h3>
              {!meiliData?.jobs?.length ? (
                <p className="text-xs text-[var(--cms-text-muted)]">No Meilisearch rebuild jobs recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {meiliData.jobs.map((job) => (
                    <div key={job.id} className="p-3 rounded-lg border border-[var(--cms-border)] text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">
                          Job #{job.id} ({job.trigger_source})
                        </span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_BADGE[job.status] || ""}`}>
                          {job.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--cms-text-muted)] flex flex-wrap gap-x-3">
                        <span>Docs: {job.indexed_documents} / {job.total_documents}</span>
                        {job.initiated_by_username && <span>By: {job.initiated_by_username}</span>}
                        {job.swap_task_uid && <span>Swap Task: #{job.swap_task_uid}</span>}
                      </div>
                      {job.error_message && (
                        <div className="text-[11px] text-rose-700 break-words">{job.error_message}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Next.js Cache Revalidation Panel */}
          <div className="cms-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-[#46583B]" />
              <h2 className="text-sm font-bold text-[var(--cms-text)]">On-Demand Next.js Cache Revalidation</h2>
            </div>
            <p className="text-xs text-[var(--cms-text-muted)]">
              Enter up to 50 public paths (one per line or comma-separated). Allowed: <code>/</code>, <code>/colleges</code>, <code>/colleges/&lt;slug&gt;</code>, <code>/courses</code>, <code>/courses/&lt;id-or-slug&gt;</code>, <code>/guides</code>, <code>/guides/&lt;slug&gt;</code>, <code>/explore/&lt;slug&gt;</code>, <code>/compare</code>, <code>/fee-atlas</code>, <code>/predictor</code>, <code>/sitemap.xml</code>.
            </p>
            <form onSubmit={handleRevalidatePaths} className="space-y-3">
              <textarea
                rows={5}
                value={revalidateInput}
                onChange={(e) => setRevalidateInput(e.target.value)}
                className="cms-input w-full px-3 py-2 font-mono text-xs"
                placeholder="/explore/top-engineering-colleges&#10;/courses/101&#10;/sitemap.xml"
              />
              <button
                type="submit"
                disabled={busyAction !== ""}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#46583B] text-white text-xs font-semibold hover:bg-[#38472e] disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                {busyAction === "revalidate" ? "Purging Next.js Cache..." : "Purge Selected Public Paths"}
              </button>
            </form>

            {revalidateResult && (
              <div className="p-3 rounded-lg bg-[var(--cms-surface-muted)] text-xs space-y-1">
                <div className="font-bold">Revalidation Summary</div>
                <div>Revalidated: {(revalidateResult.revalidated_paths || []).join(", ") || "None"}</div>
                {revalidateResult.rejected_paths?.length > 0 && (
                  <div className="text-rose-700 font-semibold">
                    Rejected: {revalidateResult.rejected_paths.join(", ")}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Webhooks (Milestone 2) */}
      {activeTab === "webhooks" && (
        <div className="space-y-6">
          {revealedSecret && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-xs space-y-1.5">
              <div className="font-bold text-amber-900">
                One-Time Signing Secret for {revealedSecret.endpointName}
              </div>
              <p className="text-amber-800">
                Copy this HMAC signing secret now. For security, it cannot be viewed again.
              </p>
              <div className="font-mono bg-white px-3 py-2 rounded border border-amber-200 select-all text-amber-950 break-all">
                {revealedSecret.secret}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Create Endpoint Form */}
            <form onSubmit={handleCreateWebhook} className="lg:col-span-4 cms-card p-5 space-y-3 text-xs">
              <h2 className="text-sm font-bold text-[var(--cms-text)] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#46583B]" /> Add Webhook Endpoint
              </h2>
              <div>
                <label className="block font-semibold mb-1">Endpoint Name</label>
                <input
                  type="text"
                  required
                  value={newWhName}
                  onChange={(e) => setNewWhName(e.target.value)}
                  placeholder="CDN / Partner Hook"
                  className="cms-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Destination URL (HTTPS)</label>
                <input
                  type="url"
                  required
                  value={newWhUrl}
                  onChange={(e) => setNewWhUrl(e.target.value)}
                  placeholder="https://hooks.example.com/pathup"
                  className="cms-input w-full px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1.5">Subscribed Events</label>
                <div className="space-y-1.5">
                  {(webhooksData.supported_events?.length
                    ? webhooksData.supported_events
                    : ["college.published", "article.published", "seo_page.published"]
                  ).map((evName) => (
                    <label key={evName} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newWhEvents.includes(evName)}
                        onChange={(e) =>
                          setNewWhEvents((prev) =>
                            e.target.checked ? [...prev, evName] : prev.filter((x) => x !== evName)
                          )
                        }
                      />
                      <span className="font-mono">{evName}</span>
                    </label>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={busyAction !== "" || newWhEvents.length === 0}
                className="w-full py-2.5 rounded-lg bg-[#46583B] text-white font-semibold hover:bg-[#38472e] disabled:opacity-50"
              >
                {busyAction === "wh-create" ? "Creating..." : "Create Endpoint"}
              </button>
            </form>

            {/* Endpoints List */}
            <div className="lg:col-span-8 cms-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--cms-text)]">Configured Webhook Endpoints</h2>
                <button type="button" onClick={loadWebhooks} className="text-xs font-semibold text-[#46583B] underline">
                  {loadingWebhooks ? "Refreshing..." : "Refresh"}
                </button>
              </div>
              {webhooksData.endpoints?.length === 0 ? (
                <p className="text-xs text-[var(--cms-text-muted)]">No webhook endpoints configured yet.</p>
              ) : (
                <div className="space-y-3">
                  {webhooksData.endpoints.map((ep) => (
                    <div key={ep.id} className="p-4 rounded-xl border border-[var(--cms-border)] text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[var(--cms-text)] flex items-center gap-2">
                            {ep.name}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                ep.is_active
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                  : "bg-slate-100 text-slate-600 border-slate-200"
                              }`}
                            >
                              {ep.is_active ? "Active" : "Disabled"}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[var(--cms-text-muted)] break-all">{ep.url}</div>
                        </div>
                        <div className="text-[11px] font-mono text-[var(--cms-text-muted)]">{ep.secret_preview}</div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(ep.events || []).map((ev) => (
                          <span key={ev} className="px-2 py-0.5 rounded bg-[var(--cms-surface-muted)] font-mono text-[10px]">
                            {ev}
                          </span>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busyAction !== ""}
                          onClick={() => handleTestWebhook(ep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--cms-border)] bg-white font-semibold hover:bg-slate-50"
                        >
                          <Send className="w-3 h-3" /> Send Test
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== ""}
                          onClick={() => handleInspectDeliveries(ep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--cms-border)] bg-white font-semibold hover:bg-slate-50"
                        >
                          Deliveries
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== ""}
                          onClick={() => handleRotateWebhookSecret(ep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--cms-border)] bg-white font-semibold hover:bg-slate-50"
                        >
                          <KeyRound className="w-3 h-3" /> Rotate Secret
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== ""}
                          onClick={() => handleToggleWebhook(ep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--cms-border)] bg-white font-semibold hover:bg-slate-50"
                        >
                          {ep.is_active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          disabled={busyAction !== ""}
                          onClick={() => handleDeleteWebhook(ep)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-200 text-rose-700 bg-rose-50 font-semibold hover:bg-rose-100"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Delivery Logs Table */}
          <div className="cms-card p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--cms-text)]">
                {selectedWhDeliveries
                  ? `Deliveries for ${selectedWhDeliveries.endpoint?.name}`
                  : "Recent Webhook Deliveries (All Endpoints)"}
              </h3>
              {selectedWhDeliveries && (
                <button
                  type="button"
                  onClick={() => setSelectedWhDeliveries(null)}
                  className="text-xs font-semibold text-[#46583B] underline"
                >
                  Show All Recent
                </button>
              )}
            </div>
            {(() => {
              const rows = selectedWhDeliveries
                ? selectedWhDeliveries.deliveries || []
                : webhooksData.recent_deliveries || [];
              if (rows.length === 0) {
                return <p className="text-[var(--cms-text-muted)]">No deliveries recorded yet.</p>;
              }
              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--cms-surface-muted)] text-[10px] uppercase text-[var(--cms-text-muted)]">
                      <tr>
                        <th className="px-3 py-2">Delivery ID / Event</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Attempts / HTTP</th>
                        <th className="px-3 py-2">Last Error / Response</th>
                        <th className="px-3 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--cms-border)]">
                      {rows.map((wd) => (
                        <tr key={wd.delivery_id}>
                          <td className="px-3 py-2.5">
                            <div className="font-bold">{wd.event_name}</div>
                            <div className="font-mono text-[10px] text-[var(--cms-text-muted)]">{wd.delivery_id}</div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${STATUS_BADGE[wd.status] || ""}`}>
                              {wd.status}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 cms-tabular">
                            {wd.attempts}x {wd.last_status_code ? `· HTTP ${wd.last_status_code}` : ""}
                          </td>
                          <td className="px-3 py-2.5 text-[11px] text-rose-700 max-w-[280px] break-words">
                            {wd.last_error || wd.attempt_logs?.[0]?.response_snippet || "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              disabled={busyAction !== "" || wd.status === "SUCCEEDED"}
                              onClick={() => handleRetryDelivery(wd.delivery_id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--cms-border)] bg-white text-[11px] font-semibold hover:bg-slate-50 disabled:opacity-40"
                            >
                              <RotateCcw className="w-3 h-3" /> Retry
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
