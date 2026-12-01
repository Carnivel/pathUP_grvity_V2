"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Copy, GraduationCap, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

export default function StudioLoginPage() {
  const router = useRouter();
  const [step, setStep] = useState("credentials"); // 'credentials' | 'mfa_setup' | 'mfa_challenge' | 'backup_codes'
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [enrollData, setEnrollData] = useState(null);
  const [backupCodes, setBackupCodes] = useState([]);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter both username and password.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await studioApi.login(username.trim(), password);
      if (res?.mfa_setup_required) {
        const enroll = await studioApi.enrollMfa(false);
        setEnrollData(enroll);
        setStep("mfa_setup");
      } else if (res?.mfa_challenge_required) {
        setStep("mfa_challenge");
      } else {
        router.replace("/studio/dashboard");
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMfaVerify = async (e) => {
    e.preventDefault();
    setError("");
    if (!totpCode.trim()) {
      setError("Enter your 6-digit authenticator code or recovery code.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await studioApi.verifyMfa(totpCode.trim());
      if (Array.isArray(res?.backup_codes) && res.backup_codes.length > 0) {
        setBackupCodes(res.backup_codes);
        setStep("backup_codes");
      } else {
        router.replace("/studio/dashboard");
      }
    } catch (err) {
      setError(err.message || "Verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopySecret = async () => {
    if (!enrollData?.secret) return;
    await navigator.clipboard?.writeText(enrollData.secret).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="cms-studio-root min-h-screen flex items-center justify-center px-4 py-12" style={{ background: "linear-gradient(155deg, #3D5233 0%, #2C3D24 100%)" }}>
      <div className="w-full max-w-md cms-card p-8 shadow-2xl">
        <div className="mb-6">
          <Link
            href="/guides"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B7349] hover:underline mb-4 no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Public Site
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#46583B] text-white flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1E2B18]">PathUp CMS Studio</h1>
              <p className="text-xs text-[#76846F]">Education Data &amp; Content Management</p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900 font-medium">
            {error}
          </div>
        )}

        {step === "credentials" && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label htmlFor="studio-username" className="block text-xs font-semibold uppercase tracking-wider text-[#51604A] mb-1.5">
                Staff Username
              </label>
              <input
                id="studio-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2.5 cms-input"
                placeholder="e.g. admin"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="studio-password" className="block text-xs font-semibold uppercase tracking-wider text-[#51604A]">
                  Password
                </label>
                <Link href="/studio/forgot-password" className="text-xs font-medium text-[#5B7349] hover:underline no-underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="studio-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 cms-input"
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 cms-btn-primary text-sm cursor-pointer disabled:opacity-60"
            >
              <Lock className="w-4 h-4" />
              {submitting ? "Verifying..." : "Sign In to Studio"}
            </button>
          </form>
        )}

        {step === "mfa_setup" && enrollData && (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <div className="rounded-xl bg-[#E8EEDC] border border-[#C9D8B8] p-3.5 text-xs text-[#1E2B18] space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#46583B]" />
                Two-Factor Setup Required
              </div>
              <p className="text-[#51604A]">
                Privileged PathUp CMS roles require TOTP MFA. Scan the QR code with Google Authenticator, Authy, or 1Password, then enter the 6-digit code.
              </p>
            </div>

            {enrollData.qr_svg && (
              <div className="flex flex-col items-center gap-2 p-4 bg-white rounded-xl border border-[#E5EAE0]">
                <div dangerouslySetInnerHTML={{ __html: enrollData.qr_svg }} />
                {enrollData.server_time_utc && (
                  <p className="text-[11px] text-[#76846F] text-center">
                    Server clock: <span className="font-mono">{enrollData.server_time_utc}</span> — ensure your device time is synced.
                  </p>
                )}
              </div>
            )}

            <div className="rounded-lg bg-[#F7F8F5] border border-[#E5EAE0] p-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase text-[#76846F]">Manual Setup Key</div>
                <div className="font-mono font-bold truncate">{enrollData.secret}</div>
              </div>
              <button
                type="button"
                onClick={handleCopySecret}
                className="cms-btn-secondary px-2.5 py-1 text-[11px] inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
              >
                <Copy className="w-3 h-3" /> {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <div>
              <label htmlFor="mfa-setup-code" className="block text-xs font-semibold uppercase text-[#51604A] mb-1.5">
                6-Digit Verification Code
              </label>
              <input
                id="mfa-setup-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="Enter 6-digit code"
                className="w-full px-3.5 py-2.5 cms-input font-mono text-center tracking-widest text-base"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full cms-btn-primary px-5 py-2.5 text-sm cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Activating MFA..." : "Activate MFA & Enter Studio"}
            </button>
          </form>
        )}

        {step === "mfa_challenge" && (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <div className="rounded-xl bg-[#E8EEDC] border border-[#C9D8B8] p-3.5 text-xs text-[#1E2B18] flex items-start gap-2">
              <KeyRound className="w-4 h-4 text-[#46583B] mt-0.5 flex-shrink-0" />
              <div>
                <div className="font-bold">Two-Factor Verification</div>
                <p className="text-[#51604A] mt-0.5">
                  Enter the 6-digit code from your authenticator app or an unused recovery code.
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="mfa-challenge-code" className="block text-xs font-semibold uppercase text-[#51604A] mb-1">
                Authenticator or Recovery Code
              </label>
              <input
                id="mfa-challenge-code"
                type="text"
                autoComplete="one-time-code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456 or A1B2-C3D4-E5F6"
                className="w-full px-3.5 py-2.5 cms-input font-mono text-center tracking-wider"
                required
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep("credentials");
                  setTotpCode("");
                  setError("");
                }}
                className="cms-btn-secondary px-4 py-2.5 text-xs cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 cms-btn-primary py-2.5 text-sm cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Verifying..." : "Verify & Continue"}
              </button>
            </div>
          </form>
        )}

        {step === "backup_codes" && (
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-950">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                MFA Enabled — Save Recovery Codes
              </div>
              <p className="mt-1">
                Store these single-use recovery codes safely. Each code can be used once if you lose your authenticator device.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#F7F8F5] border border-[#E5EAE0] font-mono text-xs">
              {backupCodes.map((code) => (
                <div key={code} className="px-2 py-1 bg-white rounded border border-[#E5EAE0] text-center">
                  {code}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => router.replace("/studio/dashboard")}
              className="w-full cms-btn-primary py-2.5 text-sm cursor-pointer"
            >
              I Have Saved My Codes → Enter Dashboard
            </button>
          </div>
        )}

        <p className="mt-6 text-[11px] text-[#76846F] leading-relaxed">
          Access is invite-only for authorized PathUp editorial and data operations staff. All sessions and actions are audited.
        </p>
      </div>
    </div>
  );
}
