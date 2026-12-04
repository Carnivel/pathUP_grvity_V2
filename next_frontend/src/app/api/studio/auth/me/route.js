import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "@/lib/cmsApi";
import {
  applyAuthCookies,
  clearAuthCookies,
  generateCsrfToken,
  getActiveAccessToken,
  refreshCmsTokens,
} from "@/lib/studioServer";

export async function GET(request) {
  const base = getBackendApiBase();
  let { access, refresh, csrf } = await getActiveAccessToken();
  let rotated = null;

  if (!access && refresh) {
    const refreshed = await refreshCmsTokens(refresh);
    if (refreshed?.access) {
      access = refreshed.access;
      rotated = refreshed;
    }
  }

  if (!access) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  try {
    let backendRes = await pilotFetch(`${base}/cms/auth/me/`, {
      headers: { Authorization: `Bearer ${access}` },
      cache: "no-store",
    });

    if (backendRes.status === 401 && refresh && !rotated) {
      const refreshed = await refreshCmsTokens(refresh);
      if (refreshed?.access) {
        rotated = refreshed;
        backendRes = await pilotFetch(`${base}/cms/auth/me/`, {
          headers: { Authorization: `Bearer ${refreshed.access}` },
          cache: "no-store",
        });
      }
    }

    if (!backendRes.ok) {
      const failRes = NextResponse.json({ user: null }, { status: 401 });
      clearAuthCookies(failRes);
      return failRes;
    }

    const data = await backendRes.json();
    const res = NextResponse.json(
      {
        user: data.user,
        auth: data.auth || { mfa_ok: true, token_type: "access" },
        unread_notifications_count: data.unread_notifications_count || 0,
      },
      { status: 200 }
    );
    const nextCsrf = csrf || generateCsrfToken();
    if (rotated) {
      applyAuthCookies(res, { ...rotated, csrfToken: nextCsrf }, request);
    } else if (!csrf) {
      applyAuthCookies(res, { csrfToken: nextCsrf }, request);
    }
    return res;
  } catch {
    return NextResponse.json({ code: "backend_unreachable", user: null }, { status: 502 });
  }
}
