import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "@/lib/cmsApi";
import { applyAuthCookies, generateCsrfToken, getActiveAccessToken, verifySameOriginAndCsrf } from "@/lib/studioServer";

export async function POST(request) {
  const { access, csrf } = await getActiveAccessToken();
  const csrfCheck = verifySameOriginAndCsrf(request, csrf);
  if (!csrfCheck.ok) {
    return NextResponse.json({ code: "csrf_rejected", message: csrfCheck.reason }, { status: 403 });
  }
  if (!access) {
    return NextResponse.json({ code: "unauthenticated", message: "Studio sign-in required." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const base = getBackendApiBase();
  try {
    const backendRes = await pilotFetch(`${base}/cms/auth/mfa/verify/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access}`,
        ...(request.headers.get("x-forwarded-for") ? { "X-Forwarded-For": request.headers.get("x-forwarded-for") } : {}),
        ...(request.headers.get("user-agent") ? { "User-Agent": request.headers.get("user-agent") } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await backendRes.json().catch(() => ({}));
    if (!backendRes.ok) {
      return NextResponse.json(data, { status: backendRes.status });
    }

    const res = NextResponse.json(
      {
        user: data.user,
        backup_codes: data.backup_codes || null,
        mfa_verified: true,
      },
      { status: 200 }
    );
    applyAuthCookies(
      res,
      {
        access: data.access,
        refresh: data.refresh,
        csrfToken: csrf || generateCsrfToken(),
      },
      request
    );
    return res;
  } catch (err) {
    return NextResponse.json({ code: "backend_unreachable", message: err.message }, { status: 502 });
  }
}
