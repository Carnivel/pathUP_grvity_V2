import { NextResponse } from "next/server";

export function proxy(request) {
  const { pathname } = request.nextUrl;
  const response = NextResponse.next();

  if (
    pathname.startsWith("/studio") ||
    pathname.startsWith("/guides/preview") ||
    pathname.startsWith("/preview")
  ) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
  }

  return response;
}

export const config = {
  matcher: ["/studio", "/studio/:path*", "/guides/preview/:path*", "/preview/:path*"],
};
