import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "@/lib/cmsApi";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const action = body.action === "confirm" ? "confirm" : "request";
  const base = getBackendApiBase();
  try {
    const backendRes = await pilotFetch(`${base}/cms/auth/password-reset/${action}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await backendRes.json().catch(() => ({}));
    return NextResponse.json(data, { status: backendRes.status });
  } catch (err) {
    return NextResponse.json({ code: "backend_unreachable", message: err.message }, { status: 502 });
  }
}
