import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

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
  const slugs = Array.isArray(body.slugs) ? body.slugs : [];

  revalidatePath("/guides");
  revalidatePath("/sitemap.xml");
  for (const slug of slugs) {
    if (typeof slug === "string" && slug.trim()) {
      revalidatePath(`/guides/${slug.trim()}`);
    }
  }

  return NextResponse.json({ revalidated: true, slugs });
}
