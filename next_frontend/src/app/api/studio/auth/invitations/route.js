import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "@/lib/cmsApi";
import { applyAuthCookies, generateCsrfToken } from "@/lib/studioServer";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") || "";
  const base = getBackendApiBase();
  try {
    const backendRes = await pilotFetch(`${base}/cms/auth/invitations/accept/?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    const data = await backendRes.json().catch(() => ({}));
    return NextResponse.json(data, { status: backendRes.status });
  } catch (err) {
    return NextResponse.json({ code: "backend_unreachable", message: err.message }, { status: 502 });
  }
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const base = getBackendApiBase();
  try {
    const backendRes = await pilotFetch(`${base}/cms/auth/invitations/accept/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
        mfa_required: Boolean(data.mfa_required),
        mfa_setup_required: Boolean(data.mfa_setup_required),
      },
      { status: 201 }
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
  } catch (err) {
    return NextResponse.json({ code: "backend_unreachable", message: err.message }, { status: 502 });
  }
}
