import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SerializedSaveController } from "../useSerializedAutosave";
import {
  buildRecoveryKey,
  clearAllRecoverySnapshots,
  clearRecoverySnapshot,
  purgeExpiredRecoverySnapshots,
  readRecoverySnapshot,
  saveRecoverySnapshot,
} from "../draftRecoveryStorage";

describe("SerializedSaveController concurrency & workflow flush guards", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("serializes active save requests without cancellation and coalesces edits cleanly", async () => {
    const calls = [];
    let resolveFirst;
    const firstPromise = new Promise((r) => {
      resolveFirst = r;
    });

    const saveFn = vi.fn(async (snap, draftVersion) => {
      calls.push({ title: snap.title, draftVersion });
      if (calls.length === 1) {
        return firstPromise;
      }
      return { draft_version: draftVersion + 1, updated_at: "2026-11-30T18:00:00Z" };
    });

    const recoveredClears = [];
    const ctrl = new SerializedSaveController({
      saveFn,
      debounceMs: 500,
      onRecoveryClear: () => recoveredClears.push("cleared"),
    });

    ctrl.seedConfirmedState({ title: "Init", body_blocks: [] }, 1);
    ctrl.markDirty({ title: "Edit 1", body_blocks: [] });
    vi.advanceTimersByTime(500);

    // Save 1 is in-flight; user makes Edit 2 and Edit 3 quickly before ACK
    expect(calls).toHaveLength(1);
    expect(calls[0]).toEqual({ title: "Edit 1", draftVersion: 1 });

    ctrl.markDirty({ title: "Edit 2", body_blocks: [] });
    ctrl.markDirty({ title: "Edit 3", body_blocks: [] });

    // Start flushBeforeTransition while Save 1 is still active
    const flushPromise = ctrl.flushBeforeTransition();

    // Still only 1 active request
    expect(saveFn).toHaveBeenCalledTimes(1);

    // Finish Save 1 -> automatically triggers Save 2 with Edit 3 & draftVersion 2!
    resolveFirst({ draft_version: 2 });
    const flushed = await flushPromise;

    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual({ title: "Edit 3", draftVersion: 2 });
    expect(flushed.draftVersion).toBe(3);
    expect(ctrl.state).toBe("saved");
    expect(recoveredClears.length).toBeGreaterThanOrEqual(1);
  });

  it("skips no-op saves when snapshot hash matches last confirmed state", async () => {
    const saveFn = vi.fn(async () => ({ draft_version: 2 }));
    const ctrl = new SerializedSaveController({ saveFn, debounceMs: 300 });
    ctrl.seedConfirmedState({ title: "Same", body_blocks: [] }, 1);
    ctrl.markDirty({ title: "Same", body_blocks: [] });
    vi.advanceTimersByTime(500);
    await Promise.resolve();
    expect(saveFn).not.toHaveBeenCalled();
    expect(ctrl.state).toBe("saved");
  });

  it("halts autosave, preserves recovery, and blocks transitions on 409 Conflict", async () => {
    const conflicts = [];
    const recoveries = [];
    const saveFn = vi.fn(async () => {
      const err = new Error("Server at draft version 4");
      err.status = 409;
      err.details = { server_draft_version: 4, title: "Other Editor Title" };
      throw err;
    });

    const ctrl = new SerializedSaveController({
      saveFn,
      debounceMs: 200,
      onConflict: (err, snap) => conflicts.push({ err, snap }),
      onRecoverySave: (snap, dv) => recoveries.push({ snap, dv }),
    });

    ctrl.seedConfirmedState({ title: "Start" }, 3);
    ctrl.markDirty({ title: "My Unsaved Change" });
    await vi.advanceTimersByTimeAsync(200);

    expect(ctrl.state).toBe("conflict");
    expect(conflicts).toHaveLength(1);
    expect(recoveries[0].snap.title).toBe("My Unsaved Change");
    await expect(ctrl.flushBeforeTransition()).rejects.toThrow("Resolve the draft conflict");
  });

  it("applies bounded exponential retry and saves locally on network failure", async () => {
    let attempts = 0;
    const saveFn = vi.fn(async () => {
      attempts += 1;
      if (attempts < 3) {
        const err = new Error("Network timeout");
        err.status = 503;
        throw err;
      }
      return { draft_version: 2 };
    });

    const ctrl = new SerializedSaveController({
      saveFn,
      debounceMs: 100,
      backoffScheduleMs: [200, 400],
    });
    ctrl.seedConfirmedState({ title: "A" }, 1);
    ctrl.markDirty({ title: "Updated" });

    await vi.advanceTimersByTimeAsync(100);
    expect(attempts).toBe(1);
    expect(ctrl.state).toBe("failed");

    await vi.advanceTimersByTimeAsync(200);
    expect(attempts).toBe(2);

    await vi.advanceTimersByTimeAsync(400);
    expect(attempts).toBe(3);
    expect(ctrl.state).toBe("saved");
  });

  it("stops automatic retries on permanent 4xx/creation-409 errors, preserves recovery, and retries when edited", async () => {
    const recoveries = [];
    const conflicts = [];
    let failMode = "slug_409";
    const saveFn = vi.fn(async (snap) => {
      if (failMode === "slug_409") {
        const err = new Error("Slug 'dup-slug' is already used by another article.");
        err.status = 409;
        throw err;
      }
      return { id: 10, working_revision: { id: 20, draft_version: 1, title: snap.title } };
    });

    const ctrl = new SerializedSaveController({
      saveFn,
      debounceMs: 100,
      backoffScheduleMs: [200, 400],
      isConflictError: () => false, // creation 409 is a slug error, not revision conflict
      onConflict: (err, snap) => conflicts.push({ err, snap }),
      onRecoverySave: (snap, dv) => recoveries.push({ snap, dv }),
    });

    ctrl.markDirty({ title: "Dup Slug", proposed_slug: "dup-slug" });
    await vi.advanceTimersByTimeAsync(100);
    expect(saveFn).toHaveBeenCalledTimes(1);
    expect(ctrl.state).toBe("failed");
    expect(ctrl.lastError).toContain("dup-slug");
    expect(conflicts).toHaveLength(0);
    expect(recoveries).toHaveLength(1);

    // Must NOT schedule automatic retries for permanent 4xx / creation-409
    await vi.advanceTimersByTimeAsync(5000);
    expect(saveFn).toHaveBeenCalledTimes(1);

    // Editing the slug clears the permanent failure hash and saves cleanly
    failMode = "ok";
    ctrl.markDirty({ title: "Dup Slug", proposed_slug: "unique-slug" });
    await vi.advanceTimersByTimeAsync(100);
    expect(saveFn).toHaveBeenCalledTimes(2);
    expect(ctrl.state).toBe("saved");
  });

  it("pauses auto-retry after bounded 5xx exhaustion and deduplicates identical manualSaveNow calls", async () => {
    let calls = 0;
    let resolveSlow;
    const saveFn = vi.fn(async () => {
      calls += 1;
      if (calls <= 3) {
        const err = new Error("Server error");
        err.status = 500;
        throw err;
      }
      return new Promise((r) => {
        resolveSlow = r;
      });
    });

    const ctrl = new SerializedSaveController({
      saveFn,
      debounceMs: 100,
      backoffScheduleMs: [200, 400],
    });
    ctrl.markDirty({ title: "Persistent 500" });
    await vi.advanceTimersByTimeAsync(100); // attempt 1
    await vi.advanceTimersByTimeAsync(200); // attempt 2
    await vi.advanceTimersByTimeAsync(400); // attempt 3 -> exhausted
    expect(calls).toBe(3);
    expect(ctrl.state).toBe("failed");
    expect(ctrl.lastError).toContain("Auto-retry paused");

    // Further typing preserves snapshot locally without hammering server while paused
    ctrl.markDirty({ title: "Persistent 500 edited" });
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls).toBe(3);

    // Explicit manualSaveNow resumes and deduplicates concurrent identical clicks
    const p1 = ctrl.manualSaveNow({ title: "Persistent 500 edited" });
    const p2 = ctrl.manualSaveNow({ title: "Persistent 500 edited" });
    expect(calls).toBe(4);
    resolveSlow({ draft_version: 2 });
    await Promise.all([p1, p2]);
    expect(calls).toBe(4);
    expect(ctrl.state).toBe("saved");
  });
});

describe("Scoped draftRecoveryStorage security & isolation", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("isolates recovery snapshots per user, article, and revision with TTL and zero secrets", () => {
    const key = buildRecoveryKey(42, 10, 99);
    expect(key).toBe("pathup_editor_recovery:v1:42:10:99");

    const ok = saveRecoverySnapshot({
      userId: 42,
      articleId: 10,
      revisionId: 99,
      now: 1000,
      ttlMs: 5000,
      payload: {
        title: "Unsynced Title",
        description: "Summary",
        body_blocks: [{ id: "b1", type: "paragraph", text: "Hello" }],
        token: "secret-jwt-should-not-persist",
        password: "secret-password",
      },
    });
    expect(ok).toBe(true);

    // Account 999 cannot read Account 42's draft
    expect(readRecoverySnapshot({ userId: 999, articleId: 10, revisionId: 99, now: 2000 })).toBeNull();

    // Correct account reads sanitized payload without secret fields
    const restored = readRecoverySnapshot({ userId: 42, articleId: 10, revisionId: 99, now: 2000 });
    expect(restored.title).toBe("Unsynced Title");
    expect(restored.token).toBeUndefined();
    expect(restored.password).toBeUndefined();

    // Expired TTL entries are rejected and purged cleanly
    expect(readRecoverySnapshot({ userId: 42, articleId: 10, revisionId: 99, now: 7000 })).toBeNull();
    expect(window.localStorage.getItem(key)).toBeNull();
  });

  it("clears specific recovery keys on sync and sweeps all keys on logout", () => {
    saveRecoverySnapshot({ userId: 1, articleId: 1, revisionId: 1, payload: { title: "A" } });
    saveRecoverySnapshot({ userId: 1, articleId: 2, revisionId: 3, payload: { title: "B" } });
    window.localStorage.setItem("unrelated_app_key", "keep_me");

    clearRecoverySnapshot({ userId: 1, articleId: 1, revisionId: 1 });
    expect(readRecoverySnapshot({ userId: 1, articleId: 1, revisionId: 1 })).toBeNull();
    expect(readRecoverySnapshot({ userId: 1, articleId: 2, revisionId: 3 })).not.toBeNull();

    clearAllRecoverySnapshots();
    expect(readRecoverySnapshot({ userId: 1, articleId: 2, revisionId: 3 })).toBeNull();
    expect(window.localStorage.getItem("unrelated_app_key")).toBe("keep_me");

    // Purge expired check
    saveRecoverySnapshot({ userId: 7, articleId: 8, revisionId: 9, now: 100, ttlMs: 10, payload: { title: "Old" } });
    expect(purgeExpiredRecoverySnapshots(500)).toBe(1);
  });
});
