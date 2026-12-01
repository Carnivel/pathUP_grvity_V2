"use client";
import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, KeyRound, MailCheck } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

export default function StudioForgotPasswordPage() {
  const [identifier, setIdentifier] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState("request"); // 'request' | 'confirm' | 'done'
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await studioApi.requestPasswordReset(identifier.trim());
      setMessage(res?.message || "If an active account matches, instructions have been issued.");
      setStep("confirm");
    } catch (err) {
      setError(err.message || "Could not process request.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await studioApi.confirmPasswordReset(token.trim(), newPassword);
      setMessage(res?.message || "Password updated cleanly.");
      setStep("done");
    } catch (err) {
      setError(err.message || "Reset confirmation failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="cms-studio-root min-h-screen flex items-center justify-center px-4 py-12" style={{ background: "linear-gradient(155deg, #3D5233 0%, #2C3D24 100%)" }}>
      <div className="w-full max-w-md cms-card p-8 shadow-2xl space-y-5">
        <Link href="/studio/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B7349] hover:underline no-underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Studio Sign In
        </Link>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E8EEDC] text-[#3D5233] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#1E2B18]">Staff Password Recovery</h1>
            <p className="text-xs text-[#76846F]">Resets revoke all active JWT sessions automatically.</p>
          </div>
        </div>

        {message && (
          <div className="rounded-lg bg-[#E8EEDC] border border-[#C9D8B8] px-3.5 py-2.5 text-xs text-[#1E2B18] flex items-start gap-2">
            <MailCheck className="w-4 h-4 text-[#46583B] flex-shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}
        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900">
            {error}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#51604A] mb-1">Username or Work Email</label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-3.5 py-2.5 cms-input"
                placeholder="editor@pathup.in"
              />
            </div>
            <button type="submit" disabled={busy} className="w-full cms-btn-primary py-2.5 text-sm cursor-pointer">
              {busy ? "Sending..." : "Request Reset Token"}
            </button>
            <button
              type="button"
              onClick={() => setStep("confirm")}
              className="w-full text-xs text-[#5B7349] font-semibold hover:underline cursor-pointer"
            >
              Already have a reset token? Enter it here
            </button>
          </form>
        )}

        {step === "confirm" && (
          <form onSubmit={handleConfirm} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-[#51604A] mb-1">Reset Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-3.5 py-2.5 cms-input font-mono text-xs"
                placeholder="Paste reset token..."
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-[#51604A] mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 cms-input"
                placeholder="Strong password (min 8 chars)"
              />
            </div>
            <button type="submit" disabled={busy} className="w-full cms-btn-primary py-2.5 text-sm cursor-pointer">
              {busy ? "Updating..." : "Update Password & Revoke Sessions"}
            </button>
          </form>
        )}

        {step === "done" && (
          <Link href="/studio/login" className="block text-center cms-btn-primary py-2.5 text-sm no-underline">
            Return to Sign In
          </Link>
        )}
      </div>
    </div>
  );
}
