export function pilotFetch(url, options = {}) {
  const secret = typeof window === "undefined" ? process.env.PATHUP_V2_PILOT_BRIDGE_SECRET : "";
  if (!secret) return fetch(url, options);

  const target = new URL(url);
  const rehearsal = process.env.PATHUP_V2_PRIVATE_PILOT === "rehearsal" &&
    process.env.INTERNAL_API_URL === "http://127.0.0.1:18200/api";
  if (target.origin === "http://127.0.0.1:3100" && target.pathname.startsWith("/pilot-backend/api/")) {
    target.port = "18100";
    target.pathname = target.pathname.slice("/pilot-backend".length);
  }
  if (rehearsal && ["http://localhost:3200", "http://127.0.0.1:3200"].includes(target.origin) &&
      target.pathname.startsWith("/pilot-backend/api/")) {
    target.hostname = "127.0.0.1";
    target.port = "18200";
    target.pathname = target.pathname.slice("/pilot-backend".length);
  }
  const allowedPorts = rehearsal ? /^1820[0-6]$/ : /^1810[0-6]$/;
  if (target.protocol !== "http:" || target.hostname !== "127.0.0.1" ||
      !allowedPorts.test(target.port) || !target.pathname.startsWith("/api/") ||
      target.username || target.password) {
    throw new Error("Private pilot backend destination is outside the loopback allowlist");
  }
  const headers = new Headers(options.headers);
  headers.set("X-PathUp-Pilot-Bridge", secret);
  return fetch(target, { ...options, headers, redirect: "manual" });
}
