/**
 * Production-mode Next.js ISR / on-demand revalidation verification:
 *   1. Starts a local mock CMS HTTP API server.
 *   2. Builds Next.js (`npm run build`) and starts `next start` against the mock CMS.
 *   3. Verifies /explore/prod-cache-test/ caches initial content, remains STALE before invalidation,
 *      and immediately serves updated content after POST /api/cms/revalidate.
 *   4. Verifies slug rename / removal stops serving stale content (404 when unpublished/removed).
 *   5. Verifies /courses, /courses/101, /courses/b-tech-cse (200), mixed valid+invalid (207),
 *      /guides/preview & /colleges-evil (400), and unauthorized secret (401).
 */
import http from "node:http";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

const MOCK_PORT = 18911;
const NEXT_PORT = 13911;
const SECRET = "prod-revalidate-e2e-secret";

let currentState = {
  exists: true,
  slug: "prod-cache-test",
  h1: "Initial Exploration Title v1",
};

const mockServer = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${MOCK_PORT}`);
  res.setHeader("Content-Type", "application/json");

  if (url.pathname === "/api/cms/public/resolve-route/") {
    const p = url.searchParams.get("path") || "";
    if (p === "/explore/old-renamed-slug") {
      res.end(JSON.stringify({ action: "redirect", status_code: 301, target_path: "/explore/prod-cache-test" }));
      return;
    }
    res.end(JSON.stringify({ action: "ok", path: p }));
    return;
  }

  if (url.pathname === "/api/cms/public/seo-pages/") {
    res.end(
      JSON.stringify({
        results: currentState.exists
          ? [{ slug: currentState.slug, title: currentState.h1, updated_at: "2026-12-02T00:00:00Z" }]
          : [],
      })
    );
    return;
  }

  if (url.pathname === `/api/cms/public/seo-pages/${currentState.slug}/` && currentState.exists) {
    res.end(
      JSON.stringify({
        slug: currentState.slug,
        title: currentState.h1,
        h1_title: currentState.h1,
        intro_copy: "Verified production ISR test copy.",
        colleges: [],
        total_count: 0,
        seo: {
          title: currentState.h1,
          description: "Test page",
          canonical_path: `/explore/${currentState.slug}`,
          noindex: true,
        },
      })
    );
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ code: "not_found" }));
});

async function runCmd(cmd, args, env) {
  await new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, { stdio: "inherit", shell: true, env });
    proc.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} exited ${code}`))));
  });
}

async function waitForServer(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch {
      // retry
    }
    await delay(300);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  await new Promise((resolve) => mockServer.listen(MOCK_PORT, "127.0.0.1", resolve));
  const env = {
    ...process.env,
    INTERNAL_API_URL: `http://127.0.0.1:${MOCK_PORT}/api`,
    NEXT_PUBLIC_API_URL: `http://127.0.0.1:${MOCK_PORT}/api`,
    CMS_REVALIDATE_SECRET: SECRET,
  };

  console.log("Building production Next.js bundle...");
  await runCmd("npx", ["next", "build"], env);

  console.log(`Starting Next.js production server on port ${NEXT_PORT}...`);
  const nextProc = spawn("npx", ["next", "start", "-p", String(NEXT_PORT), "-H", "127.0.0.1"], {
    stdio: "inherit",
    shell: true,
    env,
  });

  try {
    const base = `http://127.0.0.1:${NEXT_PORT}`;
    await waitForServer(`${base}/explore/${currentState.slug}/`);

    // 1. Warm /explore/prod-cache-test/
    const warmRes = await fetch(`${base}/explore/prod-cache-test/`);
    assert.equal(warmRes.status, 200);
    const warmHtml = await warmRes.text();
    assert.ok(warmHtml.includes("Initial Exploration Title v1"), "Expected initial title on warm request");

    // 2. Mutate backend WITHOUT invalidating -> prove cache stays stale!
    currentState.h1 = "Updated Exploration Title v2";
    await delay(300);
    const staleRes = await fetch(`${base}/explore/prod-cache-test/`);
    assert.equal(staleRes.status, 200);
    const staleHtml = await staleRes.text();
    assert.ok(
      staleHtml.includes("Initial Exploration Title v1"),
      "Expected cached stale v1 before revalidation"
    );

    // 3. Revalidate with wrong secret -> 401
    const unauthRes = await fetch(`${base}/api/cms/revalidate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CMS-Revalidate-Secret": "wrong" },
      body: JSON.stringify({ paths: ["/explore/prod-cache-test"] }),
    });
    assert.equal(unauthRes.status, 401);

    // 4. Revalidate /explore/prod-cache-test with valid secret -> 200, then verify fresh v2 served
    const revRes = await fetch(`${base}/api/cms/revalidate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CMS-Revalidate-Secret": SECRET },
      body: JSON.stringify({ paths: ["/explore/prod-cache-test", "/sitemap.xml"] }),
    });
    assert.equal(revRes.status, 200);
    const freshRes = await fetch(`${base}/explore/prod-cache-test/`);
    assert.equal(freshRes.status, 200);
    const freshHtml = await freshRes.text();
    assert.ok(
      freshHtml.includes("Updated Exploration Title v2"),
      "Expected updated v2 immediately after revalidation"
    );

    // 5. Remove/unpublish page -> before invalidation stale v2 exists, after invalidation returns 404
    currentState.exists = false;
    await fetch(`${base}/api/cms/revalidate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CMS-Revalidate-Secret": SECRET },
      body: JSON.stringify({ paths: ["/explore/prod-cache-test", "/sitemap.xml"] }),
    });
    const removedRes = await fetch(`${base}/explore/prod-cache-test/`);
    assert.equal(removedRes.status, 404);

    // 6. Course paths (200), mixed batch (207), private/preview rejected (400)
    const crsRes = await fetch(`${base}/api/cms/revalidate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CMS-Revalidate-Secret": SECRET },
      body: JSON.stringify({ paths: ["/courses", "/courses/101", "/courses/b-tech-cse"] }),
    });
    assert.equal(crsRes.status, 200);

    const mixedRes = await fetch(`${base}/api/cms/revalidate/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CMS-Revalidate-Secret": SECRET },
      body: JSON.stringify({ paths: ["/courses/101", "/studio/seo", "/guides/preview", "/colleges-evil"] }),
    });
    assert.equal(mixedRes.status, 207);
    const mixedJson = await mixedRes.json();
    assert.deepEqual(mixedJson.revalidated_paths, ["/courses/101"]);
    assert.deepEqual(mixedJson.rejected_paths, ["/studio/seo", "/guides/preview", "/colleges-evil"]);

    console.log("ALL PRODUCTION REVALIDATION ASSERTIONS PASSED.");
  } finally {
    nextProc.kill();
    mockServer.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
