"use client";
import React, { useState } from "react";
import Link from "next/link";
import { Lock, Save, ShieldCheck, User } from "lucide-react";
import StudioShell, { ROLE_LABELS } from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

function ProfileContent({ user, refreshSession }) {
  const [firstName, setFirstName] = useState(user.first_name || "");
  const [lastName, setLastName] = useState(user.last_name || "");
  const [themePref, setThemePref] = useState(user.theme_preference || "light");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setSaving(true);
    try {
      const payload = {
        first_name: firstName,
        last_name: lastName,
        theme_preference: themePref,
      };
      if (newPassword) {
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }
      await studioApi.updateProfile(payload);
      setCurrentPassword("");
      setNewPassword("");
      await refreshSession();
      setMsg("Profile preferences updated.");
    } catch (error) {
      setErr(error.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Profile &amp; Preferences</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-1">Manage your identity, display theme, and password.</p>
        </div>
        <Link href="/studio/security" className="cms-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 no-underline">
          <Lock className="w-3.5 h-3.5" /> Sessions &amp; MFA Security
        </Link>
      </div>

      {msg && <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-2.5 text-xs font-semibold text-[#1E2B18]">{msg}</div>}
      {err && <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-900">{err}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="cms-card p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#46583B] text-white font-bold flex items-center justify-center">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm">{user.full_name}</div>
              <div className="text-xs text-[var(--cms-text-muted)]">@{user.username}</div>
            </div>
          </div>
          <div className="border-t border-[var(--cms-border)] pt-3 space-y-2 text-xs">
            <div>
              <div className="text-[11px] font-semibold uppercase text-[var(--cms-text-muted)]">Assigned Roles</div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {(user.roles || []).map((r) => (
                  <span key={r} className="px-2 py-0.5 rounded bg-[#E8EEDC] text-[#1E2B18] font-semibold text-[11px]">
                    {ROLE_LABELS[r] || r}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase text-[var(--cms-text-muted)]">Regional Scope</div>
              <div className="font-semibold mt-0.5 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#5B7349]" />
                {user.scope?.label || "All Regions"}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="md:col-span-2 cms-card p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">First Name</label>
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-3 py-2 cms-input" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Last Name</label>
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-3 py-2 cms-input" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--cms-text-secondary)] mb-1">Studio Appearance</label>
            <select value={themePref} onChange={(e) => setThemePref(e.target.value)} className="w-full px-3 py-2 cms-input">
              <option value="light">Olive &amp; Sage Light Mode</option>
              <option value="dark">Forest Dark Mode</option>
            </select>
          </div>

          <div className="border-t border-[var(--cms-border)] pt-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--cms-text-secondary)]">
              Change Password (optional — signs out other sessions)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full px-3 py-2 cms-input"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New strong password"
                className="w-full px-3 py-2 cms-input"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="cms-btn-primary px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
              <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function StudioProfilePage() {
  return <StudioShell>{({ user, refreshSession }) => <ProfileContent user={user} refreshSession={refreshSession} />}</StudioShell>;
}
