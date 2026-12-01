const RECOVERY_PREFIX = "pathup_editor_recovery:v1:";
export const DEFAULT_RECOVERY_TTL_MS = 24 * 60 * 60 * 1000;

export function buildRecoveryKey(userId, articleId, revisionId) {
  if (!userId) return null;
  const uid = String(userId).trim();
  const aid = String(articleId || "new").trim();
  const rid = String(revisionId || "new").trim();
  if (!uid || !aid || !rid) return null;
  return `${RECOVERY_PREFIX}${uid}:${aid}:${rid}`;
}

function getStorage() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function purgeExpiredRecoverySnapshots(now = Date.now()) {
  const storage = getStorage();
  if (!storage) return 0;
  let removed = 0;
  try {
    const keys = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith(RECOVERY_PREFIX)) keys.push(k);
    }
    for (const k of keys) {
      try {
        const raw = storage.getItem(k);
        if (!raw) {
          storage.removeItem(k);
          removed += 1;
          continue;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.expiresAt !== "number" || parsed.expiresAt <= now) {
          storage.removeItem(k);
          removed += 1;
        }
      } catch {
        storage.removeItem(k);
        removed += 1;
      }
    }
  } catch {
    // Ignore storage iteration restrictions
  }
  return removed;
}

/**
 * Stores strictly non-secret editorial recovery state scoped to (userId, articleId, revisionId) with TTL.
 */
export function saveRecoverySnapshot({ userId, articleId, revisionId, payload, now = Date.now(), ttlMs = DEFAULT_RECOVERY_TTL_MS }) {
  const key = buildRecoveryKey(userId, articleId, revisionId);
  const storage = getStorage();
  if (!key || !storage || !payload || typeof payload !== "object") return false;

  // Strictly allowlist content fields; never persist auth tokens, CSRF, passwords, or session metadata
  const sanitized = {
    userId: String(userId),
    articleId: String(articleId || "new"),
    revisionId: String(revisionId || "new"),
    title: typeof payload.title === "string" ? payload.title : "",
    description: typeof payload.description === "string" ? payload.description : "",
    proposed_slug: typeof payload.proposed_slug === "string" ? payload.proposed_slug : "",
    body_blocks: Array.isArray(payload.body_blocks) ? payload.body_blocks : [],
    faqs: Array.isArray(payload.faqs) ? payload.faqs : [],
    baseDraftVersion: Number.isInteger(payload.baseDraftVersion) ? payload.baseDraftVersion : null,
    savedAt: now,
    expiresAt: now + ttlMs,
  };

  try {
    storage.setItem(key, JSON.stringify(sanitized));
    return true;
  } catch {
    // Attempt cleanup of expired recovery entries once on storage quota pressure
    purgeExpiredRecoverySnapshots(now);
    try {
      storage.setItem(key, JSON.stringify(sanitized));
      return true;
    } catch {
      return false;
    }
  }
}

export function readRecoverySnapshot({ userId, articleId, revisionId, now = Date.now() }) {
  const key = buildRecoveryKey(userId, articleId, revisionId);
  const storage = getStorage();
  if (!key || !storage) return null;

  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      String(parsed.userId) !== String(userId) ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= now
    ) {
      storage.removeItem(key);
      return null;
    }
    return {
      title: typeof parsed.title === "string" ? parsed.title : "",
      description: typeof parsed.description === "string" ? parsed.description : "",
      proposed_slug: typeof parsed.proposed_slug === "string" ? parsed.proposed_slug : "",
      body_blocks: Array.isArray(parsed.body_blocks) ? parsed.body_blocks : [],
      faqs: Array.isArray(parsed.faqs) ? parsed.faqs : [],
      baseDraftVersion: Number.isInteger(parsed.baseDraftVersion) ? parsed.baseDraftVersion : null,
      savedAt: typeof parsed.savedAt === "number" ? parsed.savedAt : now,
    };
  } catch {
    try {
      storage.removeItem(key);
    } catch {
      // Ignore cleanup error
    }
    return null;
  }
}

export function clearRecoverySnapshot({ userId, articleId, revisionId }) {
  const key = buildRecoveryKey(userId, articleId, revisionId);
  const storage = getStorage();
  if (!key || !storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

export function clearAllRecoverySnapshots() {
  const storage = getStorage();
  if (!storage) return;
  try {
    const toDelete = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith("pathup_editor_recovery:")) toDelete.push(k);
    }
    toDelete.forEach((k) => storage.removeItem(k));
  } catch {
    // Ignore cleanup errors
  }
}
