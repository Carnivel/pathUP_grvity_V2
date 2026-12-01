"use client";
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ShieldAlert } from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

function NotificationsInner({ refreshSession }) {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filterUnread, setFilterUnread] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studioApi.listNotifications(filterUnread);
      setItems(res?.results || []);
      setUnreadCount(res?.unread_count || 0);
    } finally {
      setLoading(false);
    }
  }, [filterUnread]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkAll = async () => {
    await studioApi.markNotificationsRead({ all: true });
    await refreshSession();
    await load();
  };

  return (
    <div className="p-5 lg:p-7 max-w-4xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bell className="w-6 h-6 text-[#5B7349]" /> Notifications ({unreadCount} unread)
          </h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
            Real-time task assignments, emergency Super Admin overrides, and governance alerts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterUnread((v) => !v)}
            className="cms-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
          >
            {filterUnread ? "Showing Unread Only" : "Show All"}
          </button>
          <button
            type="button"
            onClick={handleMarkAll}
            className="cms-btn-primary px-3.5 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
          </button>
        </div>
      </div>

      <div className="cms-card divide-y divide-[var(--cms-border)]">
        {loading ? (
          <div className="p-8 text-center text-xs text-[var(--cms-text-muted)]">Loading notifications...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">No notifications in this inbox view.</div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`p-4 flex items-start justify-between gap-4 text-xs ${
                !n.is_read ? "bg-[#E8EEDC]/45" : ""
              }`}
            >
              <div className="space-y-1">
                <div className="font-bold flex items-center gap-2">
                  {n.severity === "critical" && <ShieldAlert className="w-4 h-4 text-rose-600" />}
                  <span>{n.title}</span>
                  {!n.is_read && <span className="px-1.5 py-0.5 rounded bg-[#5B7349] text-white text-[10px]">New</span>}
                </div>
                {n.body && <p className="text-[var(--cms-text-secondary)]">{n.body}</p>}
                <div className="text-[10px] text-[var(--cms-text-muted)]">
                  {n.category} · {new Date(n.created_at).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {n.link_path && (
                  <Link href={n.link_path} className="cms-btn-secondary px-2.5 py-1 text-[11px] no-underline">
                    Inspect
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={async () => {
                      await studioApi.markNotificationsRead({ ids: [n.id] });
                      await refreshSession();
                      await load();
                    }}
                    className="text-[11px] font-semibold text-[#5B7349] hover:underline cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function StudioNotificationsPage() {
  return <StudioShell>{({ refreshSession }) => <NotificationsInner refreshSession={refreshSession} />}</StudioShell>;
}
