"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function stableSnapshotHash(snapshot) {
  if (!snapshot) return "";
  try {
    return JSON.stringify(snapshot);
  } catch {
    return String(Date.now());
  }
}

/**
 * Serialized single-flight save controller enforcing:
 * - Zero request cancellation mid-flight
 * - Coalesced pending edits saved strictly in sequence
 * - Optimistic draft_version progression on server ACK only
 * - Bounded exponential retry + offline detection + 409 conflict halt
 * - Flush-and-confirm barrier before workflow transitions
 */
export class SerializedSaveController {
  constructor({
    saveFn,
    debounceMs = 2000,
    backoffScheduleMs = [2000, 4000, 8000, 16000],
    onStateChange,
    onSaved,
    onConflict,
    onFailure,
    onRecoverySave,
    onRecoveryClear,
  }) {
    this.saveFn = saveFn;
    this.debounceMs = debounceMs;
    this.backoffScheduleMs = backoffScheduleMs;
    this.onStateChange = onStateChange;
    this.onSaved = onSaved;
    this.onConflict = onConflict;
    this.onFailure = onFailure;
    this.onRecoverySave = onRecoverySave;
    this.onRecoveryClear = onRecoveryClear;

    this.state = "saved";
    this.lastSavedAt = null;
    this.lastError = "";
    this.confirmedDraftVersion = null;
    this.lastSavedHash = "";

    this.latestSnapshot = null;
    this.queuedSnapshot = null;
    this.inFlight = false;
    this.retryAttempt = 0;

    this.debounceTimer = null;
    this.retryTimer = null;
    this.flushWaiters = [];
  }

  seedConfirmedState(snapshot, draftVersion) {
    this.latestSnapshot = snapshot;
    this.lastSavedHash = stableSnapshotHash(snapshot);
    this.confirmedDraftVersion = Number.isInteger(draftVersion) ? draftVersion : this.confirmedDraftVersion;
    this.queuedSnapshot = null;
    this.retryAttempt = 0;
    this.clearTimers();
    this._setState("saved");
  }

  clearTimers() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  dispose() {
    this.clearTimers();
    this._resolveWaiters(new Error("Editor unmounted."));
  }

  _setState(nextState, errorMessage = "") {
    this.state = nextState;
    this.lastError = errorMessage;
    this.onStateChange?.({
      state: nextState,
      lastSavedAt: this.lastSavedAt,
      error: errorMessage,
      confirmedDraftVersion: this.confirmedDraftVersion,
    });
  }

  _resolveWaiters(err = null) {
    const list = [...this.flushWaiters];
    this.flushWaiters = [];
    for (const { resolve, reject } of list) {
      if (err) reject(err);
      else resolve({ draftVersion: this.confirmedDraftVersion, lastSavedAt: this.lastSavedAt });
    }
  }

  isDirty() {
    if (!this.latestSnapshot) return false;
    return stableSnapshotHash(this.latestSnapshot) !== this.lastSavedHash || this.inFlight || Boolean(this.queuedSnapshot);
  }

  markDirty(snapshot) {
    this.latestSnapshot = snapshot;
    const nextHash = stableSnapshotHash(snapshot);
    if (nextHash === this.lastSavedHash && !this.inFlight && !this.queuedSnapshot) {
      if (this.state !== "conflict") this._setState("saved");
      return;
    }

    if (this.state !== "conflict") {
      this._setState(typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "dirty");
    }

    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      if (this.state !== "conflict") {
        this.enqueueSave(this.latestSnapshot);
      }
    }, this.debounceMs);
  }

  handleOnline() {
    if (this.state === "offline" || this.state === "failed") {
      this.retryAttempt = 0;
      if (this.latestSnapshot && stableSnapshotHash(this.latestSnapshot) !== this.lastSavedHash) {
        this.enqueueSave(this.latestSnapshot);
      }
    }
  }

  handleOffline() {
    if (this.latestSnapshot && stableSnapshotHash(this.latestSnapshot) !== this.lastSavedHash) {
      this.onRecoverySave?.(this.latestSnapshot, this.confirmedDraftVersion);
      if (this.state !== "conflict") this._setState("offline", "Network offline. Local recovery snapshot stored.");
    }
  }

  async flushBeforeTransition() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.state === "conflict") {
      throw new Error("Resolve the draft conflict before running this workflow action.");
    }
    if (!this.latestSnapshot) {
      return { draftVersion: this.confirmedDraftVersion, lastSavedAt: this.lastSavedAt };
    }
    const dirty = stableSnapshotHash(this.latestSnapshot) !== this.lastSavedHash;
    if (!dirty && !this.inFlight && !this.queuedSnapshot) {
      return { draftVersion: this.confirmedDraftVersion, lastSavedAt: this.lastSavedAt };
    }

    await this.enqueueSave(this.latestSnapshot, { forceWait: true });
    return { draftVersion: this.confirmedDraftVersion, lastSavedAt: this.lastSavedAt };
  }

  async manualSaveNow(snapshotOverride = null) {
    if (snapshotOverride) this.latestSnapshot = snapshotOverride;
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.retryTimer) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.retryAttempt = 0;
    if (!this.latestSnapshot) return null;
    return this.enqueueSave(this.latestSnapshot, { force: true });
  }

  enqueueSave(snapshot, { force = false, forceWait = false } = {}) {
    if (!snapshot || this.state === "conflict") return Promise.resolve(null);
    const nextHash = stableSnapshotHash(snapshot);
    if (!force && !forceWait && nextHash === this.lastSavedHash && !this.inFlight) {
      this._setState("saved");
      this._resolveWaiters();
      return Promise.resolve(null);
    }

    if (this.inFlight) {
      this.queuedSnapshot = snapshot;
      return new Promise((resolve, reject) => {
        this.flushWaiters.push({ resolve, reject });
      });
    }

    return this._executeLoop(snapshot);
  }

  async _executeLoop(initialSnapshot) {
    let activeSnapshot = initialSnapshot;
    this.inFlight = true;

    while (activeSnapshot) {
      this.queuedSnapshot = null;
      const attemptHash = stableSnapshotHash(activeSnapshot);
      const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
      if (isOffline) {
        this.inFlight = false;
        this.onRecoverySave?.(activeSnapshot, this.confirmedDraftVersion);
        this._setState("offline", "Offline. Changes preserved locally for recovery.");
        this._resolveWaiters(new Error("You appear to be offline. Changes are saved locally."));
        return null;
      }

      this._setState("saving");
      try {
        const ack = await this.saveFn(activeSnapshot, this.confirmedDraftVersion);
        const nextVersion = ack?.draft_version ?? ack?.working_revision?.draft_version;
        if (Number.isInteger(nextVersion)) {
          this.confirmedDraftVersion = nextVersion;
        }
        this.lastSavedHash = attemptHash;
        this.lastSavedAt = Date.now();
        this.retryAttempt = 0;

        // If user edited again mid-flight, coalesce into the next loop iteration
        if (this.queuedSnapshot && stableSnapshotHash(this.queuedSnapshot) !== this.lastSavedHash) {
          this.onSaved?.(ack);
          activeSnapshot = this.queuedSnapshot;
          continue;
        }

        // Clean synced state: clear recovery entry & resolve all transition waiters
        this.onRecoveryClear?.();
        this.onSaved?.(ack);
        this.inFlight = false;
        this._setState("saved");
        this._resolveWaiters();
        return ack;
      } catch (err) {
        this.inFlight = false;
        if (err?.status === 409) {
          this.queuedSnapshot = null;
          this.onRecoverySave?.(activeSnapshot, this.confirmedDraftVersion);
          this._setState("conflict", err.message || "Draft conflict detected.");
          this.onConflict?.(err, activeSnapshot);
          this._resolveWaiters(err);
          return null;
        }

        // Preserve local recovery snapshot and schedule bounded exponential retry on network/5xx errors
        this.onRecoverySave?.(activeSnapshot, this.confirmedDraftVersion);
        const message = err?.message || "Failed to save draft.";
        const isTransient = !err?.status || err.status >= 500 || err.status === 429;
        if (isTransient && this.retryAttempt < this.backoffScheduleMs.length) {
          const delayMs = this.backoffScheduleMs[this.retryAttempt];
          this.retryAttempt += 1;
          this._setState("failed", `${message} Retrying in ${Math.round(delayMs / 1000)}s...`);
          this.retryTimer = setTimeout(() => {
            this.retryTimer = null;
            if (this.latestSnapshot && this.state !== "conflict") {
              this.enqueueSave(this.latestSnapshot);
            }
          }, delayMs);
        } else {
          this._setState("failed", message);
        }
        this.onFailure?.(err);
        this._resolveWaiters(err);
        return null;
      }
    }

    this.inFlight = false;
    return null;
  }
}

export function useSerializedAutosave(options) {
  const [status, setStatus] = useState({
    state: "saved",
    lastSavedAt: null,
    error: "",
    confirmedDraftVersion: null,
  });

  const optionsRef = useRef(options);
  const controllerRef = useRef(null);

  const ensureController = useCallback(() => {
    if (!controllerRef.current) {
      controllerRef.current = new SerializedSaveController({
        debounceMs: optionsRef.current.debounceMs ?? 2000,
        saveFn: (snapshot, draftVersion) => optionsRef.current.saveFn(snapshot, draftVersion),
        onStateChange: (next) => setStatus(next),
        onSaved: (ack) => optionsRef.current.onSaved?.(ack),
        onConflict: (err, snap) => optionsRef.current.onConflict?.(err, snap),
        onFailure: (err) => optionsRef.current.onFailure?.(err),
        onRecoverySave: (snap, dv) => optionsRef.current.onRecoverySave?.(snap, dv),
        onRecoveryClear: () => optionsRef.current.onRecoveryClear?.(),
      });
    }
    return controllerRef.current;
  }, []);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const ctrl = ensureController();
    const onOnline = () => ctrl.handleOnline();
    const onOffline = () => ctrl.handleOffline();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      ctrl.dispose();
    };
  }, [ensureController]);

  const seedConfirmedState = useCallback(
    (snapshot, draftVersion) => {
      ensureController().seedConfirmedState(snapshot, draftVersion);
    },
    [ensureController]
  );

  const markDirty = useCallback(
    (snapshot) => {
      ensureController().markDirty(snapshot);
    },
    [ensureController]
  );

  const manualSaveNow = useCallback(
    (snapshot) => {
      return ensureController().manualSaveNow(snapshot);
    },
    [ensureController]
  );

  const flushBeforeTransition = useCallback(() => {
    return ensureController().flushBeforeTransition();
  }, [ensureController]);

  const isDirty = useCallback(() => {
    return Boolean(ensureController().isDirty());
  }, [ensureController]);

  return {
    status,
    seedConfirmedState,
    markDirty,
    manualSaveNow,
    flushBeforeTransition,
    isDirty,
  };
}
