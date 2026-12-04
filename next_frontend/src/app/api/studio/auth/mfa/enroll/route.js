import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "@/lib/cmsApi";
import { getActiveAccessToken, verifySameOriginAndCsrf } from "@/lib/studioServer";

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
    const backendRes = await pilotFetch(`${base}/cms/auth/mfa/enroll/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${access}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await backendRes.json().catch(() => ({}));
    return NextResponse.json(data, { status: backendRes.status });
  } catch (err) {
    return NextResponse.json({ code: "backend_unreachable", message: err.message }, { status: 502 });
  }
}
