import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "@/lib/cmsApi";
import { applyAuthCookies, generateCsrfToken } from "@/lib/studioServer";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const base = getBackendApiBase();

  let backendRes;
  try {
    backendRes = await pilotFetch(`${base}/cms/auth/login/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(request.headers.get("x-forwarded-for") ? { "X-Forwarded-For": request.headers.get("x-forwarded-for") } : {}),
        ...(request.headers.get("user-agent") ? { "User-Agent": request.headers.get("user-agent") } : {}),
      },
      body: JSON.stringify({
        username: body.username || "",
        password: body.password || "",
        ...(body.totp_code ? { totp_code: body.totp_code } : {}),
      }),
      cache: "no-store",
    });
  } catch (err) {
    return NextResponse.json(
      { code: "backend_unreachable", message: `Cannot reach CMS backend: ${err.message}` },
      { status: 502 }
    );
  }

  const data = await backendRes.json().catch(() => ({}));
  if (!backendRes.ok) {
    return NextResponse.json(
      {
        code: data.code || (backendRes.status === 429 ? "rate_limited" : "login_failed"),
        message: data.message || data.detail || "Authentication failed.",
      },
      { status: backendRes.status }
    );
  }

  const res = NextResponse.json(
    {
      user: data.user,
      mfa_required: Boolean(data.mfa_required),
      mfa_setup_required: Boolean(data.mfa_setup_required),
      mfa_challenge_required: Boolean(data.mfa_challenge_required),
      token_type: data.token_type || "access",
    },
    { status: 200 }
  );
  applyAuthCookies(
    res,
    {
      access: data.access,
      refresh: data.refresh || "",
      csrfToken: generateCsrfToken(),
    },
    request
  );
  return res;
}
