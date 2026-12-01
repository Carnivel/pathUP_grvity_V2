"use client";
import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Laptop, LogOut, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import StudioShell from "../StudioShell";
import { studioApi } from "@/lib/studioApi";

function SecurityContent({ refreshSession }) {
  const [data, setData] = useState(null);
  const [enrollData, setEnrollData] = useState(null);
  const [otpCode, setOtpCode] = useState("");
  const [backupCodes, setBackupCodes] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const loadSecurity = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studioApi.listSessions();
      setData(res);
    } catch (e) {
      setErr(e.message || "Could not load security records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSecurity();
  }, [loadSecurity]);

  const handleStartMfaSetup = async () => {
    setErr("");
    try {
      const res = await studioApi.enrollMfa(true);
      setEnrollData(res);
    } catch (e) {
      setErr(e.message || "Could not initialize MFA setup.");
    }
  };

  const handleConfirmMfa = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      const res = await studioApi.verifyMfa(otpCode.trim(), true);
      setBackupCodes(res?.backup_codes || null);
      setEnrollData(null);
      setOtpCode("");
      setMsg("TOTP Multi-Factor Authentication activated.");
      await refreshSession();
      await loadSecurity();
    } catch (e) {
      setErr(e.message || "Verification failed.");
    }
  };

  const handleRevokeSession = async (sid) => {
    await studioApi.revokeSession(sid);
    setMsg("Session revoked cleanly.");
    await loadSecurity();
  };

  const handleRevokeAll = async () => {
    const res = await studioApi.revokeAllOtherSessions(true);
    setMsg(`Signed out ${res?.revoked_count ?? 0} other session(s).`);
    await loadSecurity();
  };

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Security, Active Sessions &amp; MFA</h1>
          <p className="text-xs text-[var(--cms-text-muted)] mt-1">
            Durable database-backed session revocation remains enforced even during Redis cache outages.
          </p>
        </div>
        <button type="button" onClick={handleRevokeAll} className="cms-btn-secondary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
          <LogOut className="w-3.5 h-3.5" /> Sign Out All Other Sessions
        </button>
      </div>

      {msg && <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] px-4 py-2.5 text-xs font-semibold text-[#1E2B18]">{msg}</div>}
      {err && <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-900">{err}</div>}

      {/* MFA Panel */}
      <div className="cms-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#E8EEDC] text-[#3D5233] flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm flex items-center gap-2">
                TOTP Multi-Factor Authentication
                {data?.user?.mfa_enabled ? (
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-[#E8EEDC] text-[#1E2B18] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-[#5B7349]" /> Enabled
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-amber-50 text-amber-900 border border-amber-200 inline-flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" /> Not Enrolled
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--cms-text-muted)]">
                Required for Super Admin, Publisher, Data Reviewer, and SEO Manager roles.
              </p>
            </div>
          </div>
          {!enrollData && (
            <button type="button" onClick={handleStartMfaSetup} className="cms-btn-primary px-3.5 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> {data?.user?.mfa_enabled ? "Rotate TOTP Secret" : "Enroll Authenticator"}
            </button>
          )}
        </div>

        {enrollData && (
          <form onSubmit={handleConfirmMfa} className="border-t border-[var(--cms-border)] pt-4 flex flex-col sm:flex-row gap-5 items-start">
            {enrollData.qr_svg && (
              <div className="p-2 bg-white rounded-xl border border-[var(--cms-border)]" dangerouslySetInnerHTML={{ __html: enrollData.qr_svg }} />
            )}
            <div className="flex-1 space-y-3 text-xs">
              <div>
                <div className="font-bold">Manual Secret Key:</div>
                <div className="font-mono bg-[var(--cms-surface-subtle)] px-3 py-1.5 rounded border border-[var(--cms-border)] mt-1">{enrollData.secret}</div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="px-3 py-2 cms-input font-mono w-44"
                />
                <button type="submit" className="cms-btn-primary px-4 py-2 text-xs cursor-pointer">Verify &amp; Save</button>
                <button type="button" onClick={() => setEnrollData(null)} className="cms-btn-secondary px-3 py-2 text-xs cursor-pointer">Cancel</button>
              </div>
            </div>
          </form>
        )}

        {backupCodes && (
          <div className="border-t border-[var(--cms-border)] pt-4 text-xs space-y-2">
            <div className="font-bold text-emerald-800">New Single-Use Recovery Codes (save immediately):</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono">
              {backupCodes.map((c) => (
                <div key={c} className="px-2 py-1 rounded bg-[var(--cms-surface-subtle)] border border-[var(--cms-border)] text-center">{c}</div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Active Sessions */}
      <div className="cms-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--cms-border)] flex items-center gap-2 font-bold text-sm">
          <Laptop className="w-4 h-4 text-[#5B7349]" /> Registered Studio Sessions
        </div>
        {loading ? (
          <div className="p-6 text-xs text-[var(--cms-text-muted)]">Loading sessions...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--cms-surface-subtle)] border-b border-[var(--cms-border)] text-[var(--cms-text-secondary)]">
                  <th className="px-4 py-3 font-semibold">Session</th>
                  <th className="px-4 py-3 font-semibold">IP &amp; Device</th>
                  <th className="px-4 py-3 font-semibold">MFA</th>
                  <th className="px-4 py-3 font-semibold">Last Seen</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--cms-border)]">
                {(data?.sessions || []).map((s) => {
                  const isCurrent = s.session_id === data?.current_session_id;
                  return (
                    <tr key={s.session_id}>
                      <td className="px-4 py-3 font-mono">
                        {s.session_id.slice(0, 8)}…
                        {isCurrent && <span className="ml-2 px-1.5 py-0.5 rounded bg-[#E8EEDC] text-[#1E2B18] font-sans font-semibold text-[10px]">Current</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{s.ip_address || "127.0.0.1"}</div>
                        <div className="text-[11px] text-[var(--cms-text-muted)] max-w-xs truncate">{s.user_agent || "Browser client"}</div>
                      </td>
                      <td className="px-4 py-3">{s.is_mfa_verified ? "Verified" : "Pending"}</td>
                      <td className="px-4 py-3 text-[var(--cms-text-muted)]">{new Date(s.last_seen_at).toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3">
                        {s.is_active ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#E8EEDC] text-[#1E2B18] font-semibold">Active</span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">{s.revoked_reason || "Revoked"}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {s.is_active && !isCurrent && (
                          <button type="button" onClick={() => handleRevokeSession(s.session_id)} className="text-rose-700 font-semibold hover:underline cursor-pointer">
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Login Events */}
      <div className="cms-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--cms-border)] flex items-center gap-2 font-bold text-sm">
          <ShieldCheck className="w-4 h-4 text-[#5B7349]" /> Recent Sign-In &amp; MFA Events
        </div>
        <div className="divide-y divide-[var(--cms-border)] text-xs">
          {(data?.login_events || []).map((ev) => (
            <div key={ev.id} className="px-5 py-2.5 flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-semibold">{ev.event_type.replace(/_/g, " ")}</span>
                <span className="text-[var(--cms-text-muted)] ml-2">IP: {ev.ip_address || "local"}</span>
              </div>
              <span className="text-[var(--cms-text-muted)]">{new Date(ev.created_at).toLocaleString("en-IN")}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function StudioSecurityPage() {
  return <StudioShell>{({ refreshSession }) => <SecurityContent refreshSession={refreshSession} />}</StudioShell>;
}
