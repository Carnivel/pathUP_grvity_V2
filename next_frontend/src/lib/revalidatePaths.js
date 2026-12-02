export const MAX_REVALIDATE_ITEMS = 50;

const EXACT_ALLOWED_PATHS = new Set([
  "/",
  "/colleges",
  "/courses",
  "/guides",
  "/compare",
  "/fee-atlas",
  "/predictor",
  "/sitemap.xml",
]);

const DYNAMIC_PREFIXES = ["/colleges/", "/courses/", "/guides/", "/explore/"];
const SLUG_RE = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/i;

export function validatePublicRevalidatePath(rawPath) {
  if (typeof rawPath !== "string") return null;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/")) return null;
  if (/[?#%\s]/.test(trimmed) || trimmed.includes("..")) return null;

  let normalized = trimmed.replace(/\/{2,}/g, "/");
  if (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }

  if (EXACT_ALLOWED_PATHS.has(normalized)) {
    return normalized;
  }

  for (const prefix of DYNAMIC_PREFIXES) {
    if (normalized.startsWith(prefix)) {
      const remainder = normalized.slice(prefix.length);
      if (!remainder || remainder.includes("/")) return null;
      if (prefix === "/guides/" && remainder.toLowerCase() === "preview") return null;
      if (!SLUG_RE.test(remainder)) return null;
      return normalized;
    }
  }

  return null;
}
