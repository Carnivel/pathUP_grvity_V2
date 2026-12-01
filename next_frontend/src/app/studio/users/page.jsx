"use client";
import React, { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Bell,
  Copy,
  KeyRound,
  Lock,
  MapPin,
  MoreVertical,
  Search,
  Settings2,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import StudioShell, { ROLE_LABELS } from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

const MATRIX_COLUMNS = [
  { key: "colleges", label: "Colleges" },
  { key: "courses", label: "Courses" },
  { key: "articles", label: "Articles" },
  { key: "seo_pages", label: "SEO Pages" },
  { key: "verification", label: "Verification" },
  { key: "settings", label: "Settings" },
];

const WORKFLOW_STEPS = [
  { step: 1, label: "Draft", desc: "Content or proposal created & scoped by Author / Editor." },
  { step: 2, label: "Review", desc: "Submitted frozen snapshot to Data Reviewer / Manager." },
  { step: 3, label: "Approval", desc: "Verified citations & approved by Reviewer (or audited Super Admin override)." },
  { step: 4, label: "Publish", desc: "Locked & promoted live exclusively by Publisher (non-self-submitted)." },
];

function UsersAndSettingsInner({ user }) {
  const [activeTab, setActiveTab] = useState("users"); // 'users' | 'roles' | 'permissions' | 'workflow' | 'notifications' | 'integrations'
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Filters
  const [searchQ, setSearchQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("");

  // Edit User Modal
  const [editingUser, setEditingUser] = useState(null);
  const [editRoles, setEditRoles] = useState([]);
  const [editAllStates, setEditAllStates] = useState(true);
  const [editStates, setEditStates] = useState([]);
  const [editReason, setEditReason] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);

  // Invite User Modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteFullName, setInviteFullName] = useState("");
  const [inviteRoles, setInviteRoles] = useState(["data_editor"]);
  const [inviteAllStates, setInviteAllStates] = useState(false);
  const [inviteStates, setInviteStates] = useState(["Kerala"]);
  const [createdInviteLink, setCreatedInviteLink] = useState("");

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const qs = new URLSearchParams();
      if (searchQ.trim()) qs.set("q", searchQ.trim());
      if (roleFilter) qs.set("role", roleFilter);
      if (regionFilter) qs.set("region", regionFilter);
      const res = await studioApi.listStudioUsers(qs.toString());
      setPayload(res);
    } catch (error) {
      setErr(error.message || "Super Admin access required.");
    } finally {
      setLoading(false);
    }
  }, [searchQ, roleFilter, regionFilter]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const openEditModal = (u) => {
    setEditingUser(u);
    setEditRoles(u.roles || []);
    setEditAllStates(Boolean(u.scope?.all_states));
    setEditStates(u.scope?.allowed_states || []);
    setEditReason("");
    setOpenMenuId(null);
  };

  const handleSaveUserEdit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await studioApi.updateStudioUser({
        user_id: editingUser.id,
        roles: editRoles,
        all_states: editAllStates,
        allowed_states: editAllStates ? [] : editStates,
        reason: editReason || "Updated via Users & Roles settings",
      });
      setEditingUser(null);
      setMsg(`Updated roles & scope for @${editingUser.username}. Sessions rotated if permissions changed.`);
      await loadDirectory();
    } catch (error) {
      setErr(error.message || "Could not update user.");
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const res = await studioApi.inviteStudioUser({
        email: inviteEmail.trim(),
        full_name: inviteFullName.trim(),
        roles: inviteRoles,
        all_states: inviteAllStates,
        allowed_states: inviteAllStates ? [] : inviteStates,
      });
      setCreatedInviteLink(`${window.location.origin}${res.accept_path}`);
      setInviteEmail("");
      setInviteFullName("");
      await loadDirectory();
    } catch (error) {
      setErr(error.message || "Invitation failed.");
    }
  };

  const handleMatrixToggle = async (roleKey, colKey) => {
    const curMatrix = payload?.role_matrix || {};
    const curRow = curMatrix[roleKey] || {};
    const nextMatrix = {
      ...curMatrix,
      [roleKey]: { ...curRow, [colKey]: !curRow[colKey] },
    };
    try {
      await studioApi.updateStudioSettings({
        role_matrix: nextMatrix,
        reason: `Toggled ${roleKey}.${colKey} in Permission Matrix`,
      });
      setMsg(`Updated permission flag for ${ROLE_LABELS[roleKey] || roleKey}.`);
      await loadDirectory();
    } catch (error) {
      setErr(error.message || "Permission update blocked by policy.");
    }
  };

  const handleNotifPrefToggle = async (prefKey) => {
    const curNotifs = payload?.settings?.notifications || {};
    const nextNotifs = { ...curNotifs, [prefKey]: !curNotifs[prefKey] };
    await studioApi.updateStudioSettings({ settings: { notifications: nextNotifs } });
    await loadDirectory();
  };

  const summary = payload?.summary || {};
  const usersList = payload?.results || [];
  const roleDefs = payload?.role_definitions || [];
  const roleMatrix = payload?.role_matrix || {};
  const notifPrefs = payload?.settings?.notifications || {};
  const statesCatalog = payload?.states_catalog || ["Kerala", "Karnataka", "Tamil Nadu"];

  return (
    <div className="p-5 lg:p-7 max-w-[1440px] mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users &amp; Roles / Settings</h1>
        <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
          Team access management — manage users, regional permissions, workflows, notifications, and system integrations.
        </p>
      </div>

      {/* Screen 10 Sub-Tabs Bar */}
      <div className="cms-card p-1.5 flex flex-wrap gap-1">
        {[
          { id: "users", label: "Users", icon: Users },
          { id: "roles", label: "Roles", icon: ShieldCheck },
          { id: "permissions", label: "Permissions", icon: Lock },
          { id: "workflow", label: "Workflow", icon: Settings2 },
          { id: "notifications", label: "Notifications", icon: Bell },
          { id: "integrations", label: "Integrations", icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                active ? "bg-[#E8EEDC] text-[#1E2B18]" : "text-[var(--cms-text-secondary)] hover:bg-[var(--cms-surface-subtle)]"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          );
        })}
      </div>

      {msg && <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-2.5 text-xs font-semibold text-[#1E2B18]">{msg}</div>}
      {err && <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-900">{err}</div>}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: "Total Users", value: summary.total_users ?? 0, sub: "Authorized CMS accounts", icon: Users },
          { label: "Active Users", value: summary.active_users ?? 0, sub: `${summary.mfa_enabled_users ?? 0} MFA enrolled`, icon: UserCheck },
          { label: "Roles", value: summary.roles_count ?? 8, sub: "Enforced DB + RBAC groups", icon: ShieldCheck },
          { label: "Active Permissions", value: summary.custom_permissions_count ?? 0, sub: "Regional & action scoped", icon: KeyRound },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="cms-card p-4 relative overflow-hidden">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#5B7349] text-white flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-[var(--cms-text-secondary)]">{kpi.label}</div>
                    <div className="text-2xl font-bold cms-tabular">{kpi.value}</div>
                  </div>
                </div>
                <Icon className="w-9 h-9 text-[#E5EAE0]" />
              </div>
              <div className="mt-2.5 pt-2 border-t border-[var(--cms-border)] text-[11px] font-medium text-[#5B7349]">
                {kpi.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Split: User Management Table + Role Definitions */}
      {(activeTab === "users" || activeTab === "roles") && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {activeTab === "users" && (
            <div className="xl:col-span-8 cms-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#5B7349]" /> User Management
                  </h2>
                  <p className="text-[11px] text-[var(--cms-text-muted)]">Invite staff, assign roles, and enforce regional permissions.</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--cms-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={searchQ}
                      onChange={(e) => setSearchQ(e.target.value)}
                      placeholder="Search users..."
                      className="cms-input pl-8 pr-2.5 py-1.5 text-xs w-40"
                    />
                  </div>
                  <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="cms-input px-2.5 py-1.5 text-xs">
                    <option value="">All Roles</option>
                    {roleDefs.map((r) => (
                      <option key={r.key} value={r.key}>{r.label}</option>
                    ))}
                  </select>
                  <select value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="cms-input px-2.5 py-1.5 text-xs">
                    <option value="">All Regions</option>
                    {statesCatalog.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setCreatedInviteLink("");
                      setInviteOpen(true);
                    }}
                    className="cms-btn-primary px-3 py-1.5 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add User
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--cms-surface-subtle)] border-y border-[var(--cms-border)] text-[var(--cms-text-secondary)]">
                      <th className="py-2.5 px-3 font-semibold">User</th>
                      <th className="py-2.5 px-3 font-semibold">Roles</th>
                      <th className="py-2.5 px-3 font-semibold">Email</th>
                      <th className="py-2.5 px-3 font-semibold">Region</th>
                      <th className="py-2.5 px-3 font-semibold">MFA</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                      <th className="py-2.5 px-2 text-right font-semibold" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--cms-border)]">
                    {loading ? (
                      <tr><td colSpan={7} className="py-8 text-center text-[var(--cms-text-muted)]">Loading directory...</td></tr>
                    ) : usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-[var(--cms-surface-subtle)]/60">
                        <td className="py-3 px-3">
                          <div className="font-semibold flex items-center gap-1.5">
                            <span>{u.full_name}</span>
                            {u.id === user.id && <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E8EEDC] text-[#1E2B18]">You</span>}
                          </div>
                          <div className="text-[11px] text-[var(--cms-text-muted)]">@{u.username}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1 max-w-[180px]">
                            {(u.roles || []).slice(0, 3).map((r) => (
                              <span key={r} className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8EEDC] text-[#1E2B18]">
                                {ROLE_LABELS[r] || r}
                              </span>
                            ))}
                            {(u.roles || []).length > 3 && (
                              <span className="text-[10px] text-[var(--cms-text-muted)]">+{u.roles.length - 3}</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[var(--cms-text-secondary)]">{u.email || "—"}</td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            <MapPin className="w-3 h-3 text-[#5B7349]" /> {u.scope?.label || "All Regions"}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.mfa_enabled ? "bg-emerald-50 text-emerald-800" : u.mfa_required ? "bg-amber-50 text-amber-800" : "bg-stone-100 text-stone-600"}`}>
                            {u.mfa_enabled ? "Verified" : u.mfa_required ? "Pending" : "Off"}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${u.is_active ? "bg-[#E8EEDC] text-[#1E2B18]" : "bg-stone-200 text-stone-700"}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? "bg-[#5B7349]" : "bg-stone-500"}`} />
                            {u.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right relative whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setOpenMenuId(openMenuId === u.id ? null : u.id)}
                            className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-[var(--cms-border)] cursor-pointer shrink-0"
                            aria-label={`Manage ${u.username}`}
                          >
                            <MoreVertical className="w-4 h-4 shrink-0" />
                          </button>
                          {openMenuId === u.id && (
                            <div className="absolute right-4 top-10 w-44 cms-card py-1 z-30 shadow-lg text-left">
                              <button
                                type="button"
                                onClick={() => openEditModal(u)}
                                className="w-full px-3 py-1.5 hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                              >
                                Edit Roles &amp; Region
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  setOpenMenuId(null);
                                  await studioApi.adminUserSecurityAction(u.id, "revoke-sessions", "Admin forced logout");
                                  setMsg(`All sessions revoked for @${u.username}.`);
                                }}
                                className="w-full px-3 py-1.5 hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
                              >
                                Force Revoke Sessions
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  setOpenMenuId(null);
                                  await studioApi.adminUserSecurityAction(u.id, "reset-mfa", "Admin MFA reset");
                                  setMsg(`MFA reset & sessions revoked for @${u.username}.`);
                                  await loadDirectory();
                                }}
                                className="w-full px-3 py-1.5 text-rose-700 hover:bg-rose-50 cursor-pointer"
                              >
                                Reset User MFA
                              </button>
                              {u.id !== user.id && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setOpenMenuId(null);
                                    await studioApi.updateStudioUser({
                                      user_id: u.id,
                                      is_active: !u.is_active,
                                      reason: u.is_active ? "Suspended in Studio" : "Reactivated in Studio",
                                    });
                                    await loadDirectory();
                                  }}
                                  className="w-full px-3 py-1.5 text-amber-800 hover:bg-amber-50 cursor-pointer"
                                >
                                  {u.is_active ? "Suspend Account" : "Reactivate Account"}
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Roles Cards Grid */}
          <div className={`${activeTab === "roles" ? "xl:col-span-12" : "xl:col-span-4"} cms-card p-5 space-y-3`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">Roles</h2>
                <p className="text-[11px] text-[var(--cms-text-muted)]">8 governance roles enforced across APIs</p>
              </div>
            </div>
            <div className={`grid gap-2.5 ${activeTab === "roles" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" : "grid-cols-1 sm:grid-cols-2"}`}>
              {roleDefs.map((r) => (
                <div
                  key={r.key}
                  onClick={() => setRoleFilter(roleFilter === r.key ? "" : r.key)}
                  className={`rounded-xl border p-3 cursor-pointer transition ${
                    roleFilter === r.key
                      ? "bg-[#E8EEDC] border-[#5B7349]"
                      : "bg-[var(--cms-bg)] border-[var(--cms-border)] hover:border-[#A3B18A]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-bold text-xs">
                    <span>{r.label}</span>
                    {r.mfa_required && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#46583B] text-white">MFA</span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--cms-text-muted)] mt-1 line-clamp-2">{r.description}</p>
                  <div className="text-[11px] font-semibold text-[#5B7349] mt-2">
                    {r.user_count} user{r.user_count === 1 ? "" : "s"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Governance Row: Permissions Matrix + Notification Prefs + Workflow Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {(activeTab === "users" || activeTab === "permissions") && (
          <div className={`${activeTab === "permissions" ? "lg:col-span-12" : "lg:col-span-5"} cms-card p-5 space-y-3`}>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#5B7349]" /> Role Permissions Matrix
              </h2>
              <p className="text-[11px] text-[var(--cms-text-muted)]">
                Module access toggles (non-overridable 4-eyes &amp; analyst locks are enforced server-side).
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  <tr className="border-b border-[var(--cms-border)] text-[var(--cms-text-secondary)]">
                    <th className="py-2 pr-2 font-semibold">Role</th>
                    {MATRIX_COLUMNS.map((col) => (
                      <th key={col.key} className="py-2 px-1.5 text-center font-semibold">{col.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--cms-border)]">
                  {roleDefs.map((r) => {
                    const row = roleMatrix[r.key] || {};
                    return (
                      <tr key={r.key}>
                        <td className="py-2.5 pr-2 font-semibold whitespace-nowrap">{r.label}</td>
                        {MATRIX_COLUMNS.map((col) => {
                          const checked = Boolean(row[col.key]);
                          const locked =
                            r.key === "super_admin" ||
                            (r.key === "analyst" && col.key !== "seo_pages") ||
                            (col.key === "settings" && r.key !== "super_admin");
                          return (
                            <td key={col.key} className="py-2.5 px-1.5 text-center">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={checked}
                                disabled={locked}
                                data-checked={checked ? "true" : "false"}
                                onClick={() => handleMatrixToggle(r.key, col.key)}
                                className="cms-switch"
                                title={locked ? "Locked by security policy" : `Toggle ${r.label} access to ${col.label}`}
                              >
                                <span className="cms-switch-thumb" />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(activeTab === "users" || activeTab === "notifications") && (
          <div className={`${activeTab === "notifications" ? "lg:col-span-12" : "lg:col-span-4"} cms-card p-5 space-y-3`}>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-[#5B7349]" /> Notification Preferences
              </h2>
              <p className="text-[11px] text-[var(--cms-text-muted)]">Configure team notification triggers and security alerts.</p>
            </div>
            <div className="divide-y divide-[var(--cms-border)] text-xs">
              {[
                { key: "content_updates", title: "Content Updates", desc: "New, updated, or archived articles and guides." },
                { key: "review_approval", title: "Review & Approval", desc: "When revisions enter review, request fixes, or clear." },
                { key: "verification_alerts", title: "Verification Alerts", desc: "Claims, overrides, or correction reports queued." },
                { key: "user_access_changes", title: "User & Access Changes", desc: "Invites, role edits, MFA resets, and overrides." },
                { key: "weekly_summary", title: "Weekly Summary Digest", desc: "Weekly summary of publishing & pending tasks." },
              ].map((item) => {
                const checked = Boolean(notifPrefs[item.key]);
                return (
                  <div key={item.key} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold">{item.title}</div>
                      <div className="text-[11px] text-[var(--cms-text-muted)]">{item.desc}</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={checked}
                      data-checked={checked ? "true" : "false"}
                      onClick={() => handleNotifPrefToggle(item.key)}
                      className="cms-switch"
                    >
                      <span className="cms-switch-thumb" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {(activeTab === "users" || activeTab === "workflow") && (
          <div className={`${activeTab === "workflow" ? "lg:col-span-12" : "lg:col-span-3"} cms-card p-5 space-y-3`}>
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <Settings2 className="w-4 h-4 text-[#5B7349]" /> Workflow Rules
              </h2>
              <p className="text-[11px] text-[var(--cms-text-muted)]">Enforced separation of duties across editorial &amp; data flows.</p>
            </div>

            <div className="space-y-3 pt-1">
              {WORKFLOW_STEPS.map((st) => (
                <div key={st.step} className="flex items-start gap-2.5 text-xs">
                  <div className="w-6 h-6 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-bold flex items-center justify-center flex-shrink-0 text-[11px]">
                    {st.step}
                  </div>
                  <div>
                    <div className="font-bold">{st.label}</div>
                    <p className="text-[11px] text-[var(--cms-text-muted)] leading-snug">{st.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--cms-border)] pt-3 space-y-1.5 text-[11px] text-[var(--cms-text-secondary)]">
              <div>• <strong>Data Reviewer Publish:</strong> Locked Off (Requires Publisher)</div>
              <div>• <strong>SEO Live Publish:</strong> Routed via Publisher</div>
              <div>• <strong>Super Admin Override:</strong> Reason + Peer Alert Logged</div>
            </div>
          </div>
        )}

        {activeTab === "integrations" && (
          <div className="lg:col-span-12 cms-card p-6 space-y-3">
            <h2 className="text-sm font-bold">System Integrations Status (Phase 1 Scope)</h2>
            <p className="text-xs text-[var(--cms-text-muted)]">
              Full outbox replay, Search Console/GA4 OAuth connectors, and webhook retry management activate in Phase 5. Live DB, Redis, and MFA security status is monitored in real time on the Dashboard.
            </p>
          </div>
        )}
      </div>

      {/* Edit User Roles & Scope Modal */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveUserEdit} className="cms-card max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Edit Access · @{editingUser.username}</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-xs font-semibold mb-2">Assigned Roles</div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {roleDefs.map((r) => {
                  const checked = editRoles.includes(r.key);
                  return (
                    <label key={r.key} className="flex items-center gap-2 p-2 rounded-lg border border-[var(--cms-border)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={editingUser.is_superuser}
                        onChange={() =>
                          setEditRoles((prev) => (checked ? prev.filter((k) => k !== r.key) : [...prev, r.key]))
                        }
                        className="accent-[#5B7349]"
                      />
                      <span className="font-medium">{r.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editAllStates}
                  onChange={(e) => setEditAllStates(e.target.checked)}
                  className="accent-[#5B7349]"
                />
                All Regions (Unrestricted State Scope)
              </label>
              {!editAllStates && (
                <div className="flex flex-wrap gap-2 p-3 rounded-lg bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] text-xs">
                  {statesCatalog.map((st) => {
                    const checked = editStates.includes(st);
                    return (
                      <label key={st} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditStates((prev) => (checked ? prev.filter((x) => x !== st) : [...prev, st]))
                          }
                          className="accent-[#5B7349]"
                        />
                        <span>{st}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Audit Reason</label>
              <input
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="Reason logged in audit trail..."
                className="w-full px-3 py-2 cms-input"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingUser(null)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="cms-btn-primary px-4 py-2 text-xs cursor-pointer">Save &amp; Apply</button>
            </div>
          </form>
        </div>
      )}

      {/* Invite User Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 bg-black/45 z-50 flex items-center justify-center p-4">
          <form onSubmit={handleInviteSubmit} className="cms-card max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Invite CMS Staff Member</h3>
              <button type="button" onClick={() => setInviteOpen(false)} className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {createdInviteLink ? (
              <div className="space-y-3 text-xs">
                <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] p-3 text-[#1E2B18] font-semibold">
                  Single-use invitation generated (valid for 72 hours).
                </div>
                <div className="flex gap-2">
                  <input readOnly value={createdInviteLink} className="flex-1 px-3 py-2 cms-input font-mono text-[11px]" />
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(createdInviteLink)}
                    className="cms-btn-secondary px-3 py-2 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
                <div className="flex justify-end">
                  <button type="button" onClick={() => setInviteOpen(false)} className="cms-btn-primary px-4 py-2 cursor-pointer">Done</button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Work Email *</label>
                    <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="w-full px-3 py-2 cms-input" placeholder="riya@pathup.in" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Full Name</label>
                    <input value={inviteFullName} onChange={(e) => setInviteFullName(e.target.value)} className="w-full px-3 py-2 cms-input" placeholder="Riya Menon" />
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold mb-1.5">Assign Roles *</div>
                  <div className="grid grid-cols-2 gap-1.5 text-xs">
                    {roleDefs.map((r) => {
                      const checked = inviteRoles.includes(r.key);
                      return (
                        <label key={r.key} className="flex items-center gap-2 p-1.5 rounded border border-[var(--cms-border)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setInviteRoles((prev) => (checked ? prev.filter((k) => k !== r.key) : [...prev, r.key]))
                            }
                            className="accent-[#5B7349]"
                          />
                          <span>{r.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center gap-2 font-semibold cursor-pointer">
                    <input type="checkbox" checked={inviteAllStates} onChange={(e) => setInviteAllStates(e.target.checked)} className="accent-[#5B7349]" />
                    Grant Global (All States) Scope
                  </label>
                  {!inviteAllStates && (
                    <div className="flex flex-wrap gap-2 p-2.5 rounded-lg bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)]">
                      {statesCatalog.map((st) => {
                        const checked = inviteStates.includes(st);
                        return (
                          <label key={st} className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setInviteStates((prev) => (checked ? prev.filter((x) => x !== st) : [...prev, st]))
                              }
                              className="accent-[#5B7349]"
                            />
                            <span>{st}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setInviteOpen(false)} className="cms-btn-secondary px-4 py-2 text-xs cursor-pointer">Cancel</button>
                  <button type="submit" className="cms-btn-primary px-4 py-2 text-xs cursor-pointer">Create Invite Link</button>
                </div>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

export default function StudioUsersPage() {
  return <StudioShell>{({ user }) => <UsersAndSettingsInner user={user} />}</StudioShell>;
}
