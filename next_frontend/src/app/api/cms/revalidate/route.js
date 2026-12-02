import crypto from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { MAX_REVALIDATE_ITEMS, validatePublicRevalidatePath } from "@/lib/revalidatePaths";

function safeEqual(a, b) {
  const bufA = Buffer.from(a || "", "utf8");
  const bufB = Buffer.from(b || "", "utf8");
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request) {
  const expectedSecret = process.env.CMS_REVALIDATE_SECRET || "";
  const providedSecret = request.headers.get("x-cms-revalidate-secret") || "";

  if (!expectedSecret || !safeEqual(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const rawSlugs = Array.isArray(body.slugs) ? body.slugs : [];
  const rawPaths = Array.isArray(body.paths) ? body.paths : [];

  const totalCount = rawSlugs.length + rawPaths.length;
  if (totalCount === 0) {
    return NextResponse.json(
      { revalidated: false, partial: false, error: "Provide paths or slugs to revalidate.", revalidated_paths: [], rejected_paths: [] },
      { status: 400 }
    );
  }
  if (totalCount > MAX_REVALIDATE_ITEMS) {
    return NextResponse.json(
      { revalidated: false, partial: false, error: `Maximum ${MAX_REVALIDATE_ITEMS} paths allowed per request.`, revalidated_paths: [], rejected_paths: [] },
      { status: 400 }
    );
  }

  const candidates = [];
  if (rawSlugs.length > 0) {
    candidates.push("/guides", "/sitemap.xml");
    for (const slug of rawSlugs) {
      if (typeof slug === "string" && slug.trim()) {
        candidates.push(`/guides/${slug.trim()}`);
      } else {
        candidates.push(String(slug ?? ""));
      }
    }
  }
  for (const p of rawPaths) {
    candidates.push(p);
  }

  const revalidatedPaths = [];
  const rejectedPaths = [];
  const seenValid = new Set();

  for (const raw of candidates) {
    const valid = validatePublicRevalidatePath(raw);
    if (valid) {
      if (!seenValid.has(valid)) {
        seenValid.add(valid);
        revalidatedPaths.push(valid);
      }
    } else {
      rejectedPaths.push(typeof raw === "string" ? raw : String(raw ?? ""));
    }
  }

  for (const path of revalidatedPaths) {
    revalidatePath(path);
    if (path !== "/" && !path.endsWith(".xml")) {
      revalidatePath(`${path}/`);
    }
    if (path.startsWith("/explore/")) {
      const exploreSlug = path.slice("/explore/".length);
      revalidateTag(`seo-page:${exploreSlug}`, { expire: 0 });
    } else if (path === "/sitemap.xml") {
      revalidateTag("seo-pages", { expire: 0 });
    }
  }

  if (revalidatedPaths.length === 0) {
    return NextResponse.json(
      { revalidated: false, partial: false, error: "No valid public paths.", revalidated_paths: [], rejected_paths: rejectedPaths },
      { status: 400 }
    );
  }

  if (rejectedPaths.length > 0) {
    return NextResponse.json(
      { revalidated: false, partial: true, revalidated_paths: revalidatedPaths, rejected_paths: rejectedPaths },
      { status: 207 }
    );
  }

  return NextResponse.json({
    revalidated: true,
    partial: false,
    revalidated_paths: revalidatedPaths,
    rejected_paths: [],
  });
}
