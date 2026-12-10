import { pilotFetch } from "@/lib/pilotFetch";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getBackendApiBase } from "./cmsApi";

export const ACCESS_COOKIE = "pathup_cms_access";
export const REFRESH_COOKIE = "pathup_cms_refresh";
export const CSRF_COOKIE = "pathup_cms_csrf";

const ALLOWED_PROXY_ROOTS = new Set([
  "dashboard",
  "search",
  "profile",
  "security",
  "tasks",
  "notifications",
  "audit-logs",
  "settings",
  "articles",
  "revisions",
  "claims",
  "comments",
  "assets",
  "categories",
  "tags",
  "authors",
  "core-references",
  "users",
  "preview-grants",
  "colleges",
  "courses",
  "imports",
  "link-suggestions",
  "proposals",
  "corrections",
  "outbox",
  "seo",
  "pages",
  "integrations",
]);

function isHttpsRequest(request) {
  if (!request) return false;
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim().toLowerCase() === "https";
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function generateCsrfToken() {
  return crypto.randomBytes(24).toString("hex");
}

export function applyAuthCookies(response, { access, refresh, csrfToken = "" }, request = null) {
  const secureCookie = isHttpsRequest(request);
  if (access) {
    response.cookies.set(ACCESS_COOKIE, access, {
      httpOnly: true,
      sameSite: "lax",
      secure: secureCookie,
      path: "/",
      maxAge: 60 * 60,
    });
  }
  if (refresh !== undefined) {
    if (refresh) {
      response.cookies.set(REFRESH_COOKIE, refresh, {
        httpOnly: true,
        sameSite: "lax",
        secure: secureCookie,
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    } else {
      response.cookies.delete(REFRESH_COOKIE);
    }
  }
  if (csrfToken) {
    response.cookies.set(CSRF_COOKIE, csrfToken, {
      httpOnly: false, // Read by Studio client fetch wrapper to send X-PathUp-Studio-CSRF header
      sameSite: "lax",
      secure: secureCookie,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  return response;
}

export function clearAuthCookies(response) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  response.cookies.delete(CSRF_COOKIE);
  return response;
}

export function verifySameOriginAndCsrf(request, cookieCsrf = "") {
  const method = request.method.toUpperCase();
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return { ok: true };
  }

  const reqUrl = new URL(request.url);
  const expectedHost = (request.headers.get("x-forwarded-host") || request.headers.get("host") || reqUrl.host || "").toLowerCase();
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== expectedHost) {
        return { ok: false, reason: "Cross-origin mutation blocked by Studio proxy." };
      }
    } catch {
      return { ok: false, reason: "Malformed Origin header." };
    }
  } else if (referer) {
    try {
      const refHost = new URL(referer).host.toLowerCase();
      if (refHost !== expectedHost) {
        return { ok: false, reason: "Cross-origin Referer blocked by Studio proxy." };
      }
    } catch {
      return { ok: false, reason: "Malformed Referer header." };
    }
  }

  const headerCsrf = request.headers.get("x-pathup-studio-csrf") || "";
  if (cookieCsrf && headerCsrf) {
    const a = Buffer.from(cookieCsrf, "utf8");
    const b = Buffer.from(headerCsrf, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { ok: false, reason: "Invalid Studio CSRF token." };
    }
    return { ok: true };
  }

  // Fallback for internal server tests calling with explicit custom header matching Origin
  if (request.headers.get("x-requested-with") === "PathUp-Studio" && (origin || referer)) {
    return { ok: true };
  }

  if (cookieCsrf && !headerCsrf) {
    return { ok: false, reason: "Missing X-PathUp-Studio-CSRF header." };
  }

  return { ok: true };
}

export async function refreshCmsTokens(refreshToken) {
  if (!refreshToken) return null;
  const base = getBackendApiBase();
  try {
    const res = await pilotFetch(`${base}/cms/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh: refreshToken }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function getActiveAccessToken() {
  const store = await cookies();
  return {
    access: store.get(ACCESS_COOKIE)?.value || "",
    refresh: store.get(REFRESH_COOKIE)?.value || "",
    csrf: store.get(CSRF_COOKIE)?.value || "",
  };
}

function isBinaryDownloadResponse(backendRes) {
  const ct = (backendRes.headers.get("content-type") || "").toLowerCase();
  const cd = (backendRes.headers.get("content-disposition") || "").toLowerCase();
  return (
    cd.includes("attachment") ||
    ct.startsWith("text/csv") ||
    ct.startsWith("application/pdf") ||
    ct.startsWith("application/vnd.openxmlformats-officedocument.") ||
    ct.startsWith("application/octet-stream") ||
    ct.startsWith("application/zip")
  );
}

function sanitizeDisposition(rawHeader) {
  if (!rawHeader) return 'attachment; filename="export.bin"';
  return rawHeader.replace(/[\r\n]/g, "").slice(0, 200);
}

export async function forwardStudioRequest(request, subPath) {
  const cleanSegments = (Array.isArray(subPath) ? subPath : [subPath])
    .filter(Boolean)
    .map((seg) => String(seg));

  if (
    cleanSegments.length === 0 ||
    cleanSegments.some((seg) => seg === ".." || seg === "." || seg.includes("\\") || seg.includes("://"))
  ) {
    return NextResponse.json({ code: "bad_path", message: "Invalid proxy path." }, { status: 400 });
  }

  const catalogPreview = cleanSegments[0] === "catalog-v2" && process.env.NEXT_PUBLIC_PATHUP_CORE_V2 === "1";
  if (!ALLOWED_PROXY_ROOTS.has(cleanSegments[0]) && !catalogPreview) {
    return NextResponse.json({ code: "not_found", message: "Unknown Studio API route." }, { status: 404 });
  }

  const base = getBackendApiBase();
  const governanceOffset = process.env.PATHUP_V2_PRIVATE_PILOT === "rehearsal" &&
    base === "http://127.0.0.1:18200/api" ? 18200 : base === "http://127.0.0.1:18100/api" ? 18100 : null;
  if (catalogPreview && (governanceOffset === null || process.env.PATHUP_V2_GOVERNANCE_SPLIT !== "1")) {
    return NextResponse.json({ code: "catalog_configuration", message: "The catalog governance services are not configured for this Studio environment." }, { status: 503 });
  }
  const urlObj = new URL(request.url);
  const query = urlObj.search || "";
  const joinedPath = cleanSegments.join("/");

  let { access, refresh, csrf } = await getActiveAccessToken();
  const csrfCheck = verifySameOriginAndCsrf(request, csrf);
  if (!csrfCheck.ok) {
    return NextResponse.json({ code: "csrf_rejected", message: csrfCheck.reason }, { status: 403 });
  }

  if (!access && refresh) {
    const refreshed = await refreshCmsTokens(refresh);
    if (refreshed?.access) {
      access = refreshed.access;
      refresh = refreshed.refresh || refresh;
    }
  }

  if (!access) {
    return NextResponse.json(
      { code: "unauthenticated", message: "CMS Studio sign-in required." },
      { status: 401 }
    );
  }

  const method = request.method.toUpperCase();
  const contentType = request.headers.get("content-type") || "";
  let bodyPayload = undefined;
  const extraHeaders = {};
  const xff = request.headers.get("x-forwarded-for");
  if (xff) extraHeaders["X-Forwarded-For"] = xff;

  if (!["GET", "HEAD", "DELETE"].includes(method)) {
    if (contentType.includes("multipart/form-data")) {
      bodyPayload = await request.formData();
    } else {
      const rawText = await request.text();
      if (rawText) {
        bodyPayload = rawText;
        extraHeaders["Content-Type"] = "application/json";
      }
    }
  }

  let targetBase = base;
  if (catalogPreview) {
    if (cleanSegments.length > 2 || (cleanSegments[1] && !/^[1-9][0-9]*$/.test(cleanSegments[1]))) {
      return NextResponse.json({ code: "bad_path", message: "Unknown catalog operation path." }, { status: 404 });
    }
    const rolePorts = new Map([
      ["create", 18102], ["edit", 18102], ["submit", 18102], ["reconcile", 18102],
      ["review", 18103], ["review_source", 18103], ["publish", 18104], ["owner_direct_publish", 18104], ["activate", 18104], ["register_source", 18104], ["register_locator", 18104],
      ["prepare", 18105], ["deliver", 18106],
    ]);
    let port = method === "GET" ? (cleanSegments.length === 1 && urlObj.searchParams.get("resource") === "publication_status"
      ? 18106 : 18102) : undefined;
    if (method === "POST" && typeof bodyPayload === "string") {
      try {
        port = rolePorts.get(JSON.parse(bodyPayload)?.operation);
      } catch {
        return NextResponse.json({ code: "bad_payload", message: "Send a catalog operation as JSON." }, { status: 400 });
      }
    }
    if (!port) return NextResponse.json({ code: "bad_operation", message: "Choose a supported catalog operation." }, { status: 400 });
    targetBase = `http://127.0.0.1:${governanceOffset + (port - 18100)}/api`;
  }
  const targetUrl = `${targetBase}/cms/studio/${joinedPath}/${query}`.replace(/\/+\?/, "/?").replace(/([^:]\/)\/+/g, "$1");

  const performFetch = (bearerToken) =>
    pilotFetch(targetUrl, {
      method,
      headers: {
        ...extraHeaders,
        Authorization: `Bearer ${bearerToken}`,
      },
      body: bodyPayload,
      cache: "no-store",
      redirect: catalogPreview ? "manual" : "follow",
    });

  let backendRes;
  try {
    backendRes = await performFetch(access);
  } catch {
    return NextResponse.json(
      { code: "backend_unreachable", message: catalogPreview
        ? "The required catalog service is unreachable. Try again once the service is running."
        : "The Studio backend is unreachable." },
      { status: 502 }
    );
  }

  let rotatedTokens = null;
  if (backendRes.status === 401 && refresh && !(bodyPayload instanceof FormData)) {
    const refreshed = await refreshCmsTokens(refresh);
    if (refreshed?.access) {
      rotatedTokens = refreshed;
      backendRes = await performFetch(refreshed.access);
    }
  }

  if (backendRes.status === 204) {
    const emptyRes = new NextResponse(null, { status: 204 });
    if (rotatedTokens) applyAuthCookies(emptyRes, rotatedTokens, request);
    return emptyRes;
  }

  if (backendRes.ok && isBinaryDownloadResponse(backendRes)) {
    const headers = new Headers();
    headers.set("Content-Type", backendRes.headers.get("content-type") || "application/octet-stream");
    headers.set("Content-Disposition", sanitizeDisposition(backendRes.headers.get("content-disposition")));
    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Content-Type-Options", "nosniff");
    const streamRes = new NextResponse(backendRes.body, {
      status: backendRes.status,
      headers,
    });
    if (rotatedTokens) applyAuthCookies(streamRes, rotatedTokens, request);
    return streamRes;
  }

  const data = await backendRes.json().catch(() => ({
    code: "invalid_response",
    message: `Unexpected backend response (${backendRes.status})`,
  }));

  const nextRes = NextResponse.json(data, { status: backendRes.status });
  const verifiedRole = backendRes.headers.get("X-PathUp-Process-Role");
  if (catalogPreview && /^(editor|reviewer|publisher|prepare|projector)$/.test(verifiedRole || "")) {
    nextRes.headers.set("X-PathUp-Process-Role", verifiedRole);
  }
  if (rotatedTokens) {
    applyAuthCookies(nextRes, rotatedTokens, request);
  } else if (backendRes.status === 401) {
    clearAuthCookies(nextRes);
  }
  return nextRes;
}
