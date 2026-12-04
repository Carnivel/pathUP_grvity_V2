import { timingSafeEqual } from "node:crypto";
import http from "node:http";
import { setTimeout as retryAfter } from "node:timers/promises";
import next from "next";

const port = 3100;
const authority = `127.0.0.1:${port}`;
const bridge = process.env.PATHUP_V2_PILOT_BRIDGE_SECRET;
const basic = process.env.PATHUP_V2_PILOT_GATEWAY_AUTH;
const revalidate = process.env.CMS_REVALIDATE_SECRET;

if (!bridge || bridge.length < 50 || !basic || basic.length < 50 || !revalidate || revalidate.length < 50 ||
    new Set([bridge, basic, revalidate]).size !== 3 ||
    process.env.INTERNAL_API_URL !== "http://127.0.0.1:18100/api" ||
    process.env.NEXT_PUBLIC_API_URL !== `http://${authority}/pilot-backend/api`) {
  throw new Error("The private pilot gateway configuration is missing or invalid");
}

const safeEqual = (value, expected) => {
  const given = Buffer.from(value || "");
  const want = Buffer.from(expected);
  return given.length === want.length && timingSafeEqual(given, want);
};

const browsePages = new Set([
  "about", "admissions", "ambassador", "campus", "careers", "colleges", "compare", "courses",
  "exams", "explore", "fee-atlas", "guides", "predictor", "scholarships", "solutions", "tools",
  "universities",
]);
const browseAssets = new Set([
  "/favicon.ico", "/file.svg", "/globe.svg", "/new_logo.png", "/next.svg", "/react.svg",
  "/robots.txt", "/sitemap.xml", "/vercel.svg", "/window.svg",
]);
const catalogRead = /^\/pilot-backend\/api\/(?:colleges(?:\/[a-z0-9_-]+)?|seo\/(?:courses|states|cities|top-colleges)(?:\/[^/]+)?|insights\/fee-atlas|predictor|v2\/catalog\/(?:scopes|scholarships|career-courses|(?:exams|universities)(?:\/[a-z0-9_-]+)?))\/?$/;

function isLocalBrowseRequest(req, url) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  const rawPath = req.url.split("?")[0];
  if (rawPath.includes("//") || /%(?:25|2e|2f|5c|00)|(?:^|\/)\.{1,2}(?:\/|$)/i.test(rawPath)) return false;
  const path = url.pathname;
  if (catalogRead.test(path) || path.startsWith("/_next/static/")) return true;
  if (path === "/_next/image" || path === "/_next/image/") {
    return browseAssets.has(url.searchParams.get("url"));
  }
  if (path === "/" || browseAssets.has(path.replace(/\/$/, ""))) return true;
  if (!/^\/[a-z0-9-]+(?:\/[a-z0-9._-]+)*\/?$/i.test(path)) return false;
  const [, section, child] = path.split("/");
  return browsePages.has(section) && !(section === "guides" && child?.toLowerCase() === "preview");
}

const app = next({ dev: process.env.PATHUP_V2_PRIVATE_PILOT === "rehearsal", hostname: "127.0.0.1", port });
await app.prepare();
const handle = app.getRequestHandler();

async function waitForRuntime() {
  const deadline = performance.now() + 30_000;
  while (performance.now() < deadline) {
    let response;
    try {
      response = await fetch("http://127.0.0.1:18100/api/health/", {
        headers: { "X-PathUp-Pilot-Bridge": bridge },
        redirect: "manual",
        signal: AbortSignal.timeout(1_000),
      });
    } catch (error) {
      if (error.cause?.code !== "ECONNREFUSED" && error.name !== "TimeoutError") throw error;
      await retryAfter(200);
      continue;
    }
    if (response.status !== 200 || (await response.json()).database !== "ready") {
      throw new Error(`Private Django runtime health check returned HTTP ${response.status}`);
    }
    return;
  }
  throw new Error("Private Django runtime did not become ready on 127.0.0.1:18100");
}

await waitForRuntime();

function finish(response, status, reason) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(reason);
}

function forward(req, res, url) {
  const path = url.pathname.slice("/pilot-backend".length);
  if (!path.startsWith("/api/") || path.startsWith("/api/cms/") ||
      path.startsWith("/api/campus/") || /%(?:2e|2f|5c)/i.test(path)) {
    return finish(res, 404, "Pilot endpoint unavailable");
  }
  const headers = Object.fromEntries(["accept", "content-type", "content-length", "origin", "referer"]
    .filter((key) => req.headers[key] !== undefined).map((key) => [key, req.headers[key]]));
  headers["X-PathUp-Pilot-Bridge"] = bridge;
  const backend = http.request({
    hostname: "127.0.0.1", port: 18100, method: req.method, path: path + url.search, headers, timeout: 30000,
  }, (result) => {
    for (const name of ["content-type", "location", "x-pathup-release", "x-pathup-catalog"]) {
      if (result.headers[name]) res.setHeader(name, result.headers[name]);
    }
    res.writeHead(result.statusCode);
    result.pipe(res);
  });
  backend.on("timeout", () => backend.destroy(Object.assign(new Error("Upstream timeout"), { code: "ETIMEDOUT" })));
  backend.on("error", (error) => {
    const code = /^[A-Z0-9_]+$/.test(error.code) ? error.code : "UNKNOWN";
    console.error(`Private Django bridge connection failed at 127.0.0.1:18100 (${code})`);
    if (res.headersSent) res.destroy();
    else finish(res, 502, "Pilot backend unavailable");
  });
  req.pipe(backend);
}

http.createServer((req, res) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("Cache-Control", "private, no-store");
  if (req.socket.remoteAddress !== "127.0.0.1" || req.headers.host !== authority ||
      !req.url.startsWith("/") || req.url.startsWith("//") || req.url.includes("\\")) {
    return finish(res, 403, "Pilot access denied");
  }
  const url = new URL(req.url, `http://${authority}`);
  const localRevalidation = req.method === "POST" && url.pathname === "/api/cms/revalidate/" &&
    safeEqual(req.headers["x-cms-revalidate-secret"], revalidate);
  if (!localRevalidation && !isLocalBrowseRequest(req, url) &&
      !safeEqual(req.headers.authorization, `Basic ${basic}`)) {
    res.setHeader("WWW-Authenticate", 'Basic realm="PathUp private pilot"');
    return finish(res, 401, "Pilot authentication required");
  }
  delete req.headers.authorization;
  delete req.headers["x-pathup-pilot-bridge"];
  if (url.pathname === "/robots.txt" || url.pathname === "/robots.txt/") {
    return finish(res, 200, "User-agent: *\nDisallow: /\n");
  }
  if (url.pathname.startsWith("/pilot-backend/")) return forward(req, res, url);
  handle(req, res).catch(() => {
    if (res.headersSent) res.destroy();
    else finish(res, 500, "Pilot request failed");
  });
}).listen(port, "127.0.0.1");
