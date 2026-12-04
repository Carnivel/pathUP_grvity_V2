import { pilotFetch } from "@/lib/pilotFetch";
import { NextResponse } from "next/server";

function getBackendBase() {
  const raw = (process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");
  return raw.endsWith("/api") ? raw : `${raw}/api`;
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/studio") ||
    pathname.startsWith("/guides/preview") ||
    pathname.startsWith("/preview")
  ) {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  }

  if (pathname.startsWith("/guides/") || pathname.startsWith("/explore/")) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 900);
      const res = await pilotFetch(
        `${getBackendBase()}/cms/public/resolve-route/?path=${encodeURIComponent(pathname)}`,
        { signal: controller.signal, cache: "no-store" }
      );
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data.action === "redirect" && data.target_path) {
          const targetUrl = new URL(data.target_path, request.url);
          return NextResponse.redirect(targetUrl, data.status_code === 302 ? 302 : 301);
        }
        if (data.action === "gone") {
          return new NextResponse("410 Gone — This page has been withdrawn.", {
            status: 410,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "X-Robots-Tag": "noindex, nofollow",
            },
          });
        }
      }
    } catch {
      // Fail open on timeout/outage so public pages stay fast
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/studio",
    "/studio/:path*",
    "/guides/preview/:path*",
    "/preview/:path*",
    "/guides/:path*",
    "/explore/:path*",
  ],
};
