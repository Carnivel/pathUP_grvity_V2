export function pilotFetch(url, options = {}) {
  const secret = typeof window === "undefined" ? process.env.PATHUP_V2_PILOT_BRIDGE_SECRET : "";
  if (!secret) return fetch(url, options);

  const target = new URL(url);
  if (target.origin === "http://127.0.0.1:3100" && target.pathname.startsWith("/pilot-backend/api/")) {
    target.port = "18100";
    target.pathname = target.pathname.slice("/pilot-backend".length);
  }
  if (target.protocol !== "http:" || target.hostname !== "127.0.0.1" ||
      !/^(1810[0-6])$/.test(target.port) || !target.pathname.startsWith("/api/") ||
      target.username || target.password) {
    throw new Error("Private pilot backend destination is outside the loopback allowlist");
  }
  const headers = new Headers(options.headers);
  headers.set("X-PathUp-Pilot-Bridge", secret);
  return fetch(target, { ...options, headers, redirect: "manual" });
}
