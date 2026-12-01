"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Globe, History, Lock, Settings, ShieldCheck, Users } from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

function SettingsInner({ user }) {
  const [settingsData, setSettingsData] = useState(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-27");

  const isAdmin =
    user.is_superuser || (user.roles || []).includes("super_admin") || (user.roles || []).includes("cms_admin");

  useEffect(() => {
    studioApi.getStudioSettings().then((res) => {
      setSettingsData(res);
      setAcademicYear(res?.settings?.site?.default_academic_year || "2026-27");
    }).catch(() => {});
  }, []);

  const handleSaveSite = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const nextSite = {
        ...(settingsData?.settings?.site || {}),
        default_academic_year: academicYear,
      };
      const res = await studioApi.updateStudioSettings({ settings: { site: nextSite }, reason: "Updated Studio site cycle settings" });
      setSettingsData(res);
      setMsg("Studio workspace settings saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-5 lg:p-7 max-w-5xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#5B7349]" /> Studio Governance &amp; Settings
        </h1>
        <p className="text-xs text-[var(--cms-text-muted)] mt-0.5">
          Site cycle defaults, enforced SEO canonical policy, and administrative consoles.
        </p>
      </div>

      {msg && <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-2.5 text-xs font-semibold text-[#1E2B18]">{msg}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/studio/security" className="cms-card p-5 hover:border-[#A3B18A] transition no-underline text-inherit">
          <Lock className="w-5 h-5 text-[#5B7349] mb-2" />
          <div className="font-bold text-sm">Sessions &amp; TOTP MFA</div>
          <p className="text-xs text-[var(--cms-text-muted)] mt-1">Manage active JWT sessions, recovery codes, and authenticator device.</p>
        </Link>
        <Link href="/studio/audit-logs" className="cms-card p-5 hover:border-[#A3B18A] transition no-underline text-inherit">
          <History className="w-5 h-5 text-[#5B7349] mb-2" />
          <div className="font-bold text-sm">Audit Logs &amp; CSV Export</div>
          <p className="text-xs text-[var(--cms-text-muted)] mt-1">Inspect immutable editorial and security audit events.</p>
        </Link>
        {isAdmin && (
          <Link href="/studio/users" className="cms-card p-5 hover:border-[#A3B18A] transition no-underline text-inherit">
            <Users className="w-5 h-5 text-[#5B7349] mb-2" />
            <div className="font-bold text-sm">Users, Roles &amp; Permissions</div>
            <p className="text-xs text-[var(--cms-text-muted)] mt-1">Configure 8 governance roles, regional state boundaries, and workflow rules.</p>
          </Link>
        )}
      </div>

      <form onSubmit={handleSaveSite} className="cms-card p-6 space-y-4">
        <h2 className="text-sm font-bold flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#5B7349]" /> Platform Canonicals &amp; Admission Cycle Policy
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">Default Academic Cycle</label>
            <input
              value={academicYear}
              disabled={!isAdmin}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 cms-input disabled:opacity-60"
            />
          </div>
          <div className="rounded-xl bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] p-3.5 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#5B7349]" /> Locked URL &amp; Governance Policies
            </div>
            <div>• Course Canonicals: Numeric IDs `/courses/[1..78]/` (`trailingSlash: true`)</div>
            <div>• Guide Previews: Expiring token w/ `X-Robots-Tag: noindex, nofollow`</div>
            <div>• Reviewer Rule: Separate `Publisher` required to push live</div>
          </div>
        </div>

        {isAdmin && (
          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="cms-btn-primary px-4 py-2 text-xs cursor-pointer">
              {saving ? "Saving..." : "Save Site Defaults"}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

export default function StudioSettingsPage() {
  return <StudioShell>{({ user }) => <SettingsInner user={user} />}</StudioShell>;
}
