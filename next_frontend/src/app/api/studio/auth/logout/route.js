import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "@/lib/cmsApi";
import { clearAuthCookies, getActiveAccessToken } from "@/lib/studioServer";

export async function POST() {
  const { access, refresh } = await getActiveAccessToken();
  const base = getBackendApiBase();

  if (access || refresh) {
    try {
      await pilotFetch(`${base}/cms/auth/logout/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(access ? { Authorization: `Bearer ${access}` } : {}),
        },
        body: JSON.stringify({ refresh }),
        cache: "no-store",
      });
    } catch {
      // Clear local cookies regardless of backend reachability
    }
  }

  const res = NextResponse.json({ ok: true });
  clearAuthCookies(res);
  return res;
}
