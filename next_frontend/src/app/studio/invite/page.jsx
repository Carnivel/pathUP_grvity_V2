"use client";
import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, UserPlus } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

function InviteAcceptInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [invite, setInvite] = useState(null);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("Invitation token is missing.");
      setLoading(false);
      return;
    }
    studioApi
      .inspectInvitation(token)
      .then((res) => {
        const inv = res?.invitation;
        setInvite(inv);
        setUsername(inv?.username_suggestion || "");
        setFullName(inv?.full_name || "");
      })
      .catch((err) => setError(err.message || "Invalid or expired invitation."))
      .finally(() => setLoading(false));
  }, [token]);

  const handleAccept = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await studioApi.acceptInvitation({
        token,
        username: username.trim(),
        full_name: fullName.trim(),
        password,
      });
      if (res?.mfa_required) {
        router.replace("/studio/login");
      } else {
        router.replace("/studio/dashboard");
      }
    } catch (err) {
      setError(err.message || "Could not complete invitation.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cms-studio-root min-h-screen flex items-center justify-center px-4 py-12" style={{ background: "linear-gradient(155deg, #3D5233 0%, #2C3D24 100%)" }}>
      <div className="w-full max-w-md cms-card p-8 shadow-2xl space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#46583B] text-white flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#1E2B18]">Accept PathUp CMS Invite</h1>
            <p className="text-xs text-[#76846F]">Complete account setup for your assigned scope</p>
          </div>
        </div>

        {loading ? (
          <div className="text-xs text-[#76846F] py-6 text-center">Validating invitation...</div>
        ) : error && !invite ? (
          <div className="space-y-4">
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-900">
              {error}
            </div>
            <Link href="/studio/login" className="block text-center cms-btn-secondary py-2 text-xs no-underline">
              Go to Studio Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleAccept} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-900">{error}</div>
            )}

            <div className="rounded-xl bg-[#E8EEDC] border border-[#C9D8B8] p-3.5 text-xs space-y-1">
              <div className="font-semibold flex items-center gap-1.5 text-[#1E2B18]">
                <ShieldCheck className="w-4 h-4 text-[#46583B]" /> Assigned Access
              </div>
              <div>Email: <strong>{invite?.email}</strong></div>
              <div>Roles: <strong>{(invite?.roles || []).join(", ")}</strong></div>
              <div>Regions: <strong>{invite?.all_states ? "All Regions" : (invite?.allowed_states || []).join(", ")}</strong></div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#51604A] mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 cms-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#51604A] mb-1">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3.5 py-2 cms-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-[#51604A] mb-1">Set Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2 cms-input"
              />
            </div>

            <button type="submit" disabled={submitting} className="w-full cms-btn-primary py-2.5 text-sm cursor-pointer">
              {submitting ? "Activating Account..." : "Create Account & Enter Studio"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function StudioInvitePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading invite...</div>}>
      <InviteAcceptInner />
    </Suspense>
  );
}
