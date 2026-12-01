"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, MessageSquare, RefreshCw, Reply, RotateCcw, Trash2 } from "lucide-react";
import { studioApi } from "@/lib/studioApi";

export default function CommentsTab({
  article,
  revision,
  user,
  blockFilter = "",
  onClearBlockFilter,
  onRefresh,
}) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [replyBody, setReplyBody] = useState("");
  const [err, setErr] = useState("");

  const loadComments = useCallback(async () => {
    if (!article?.id || !revision?.id) return;
    setLoading(true);
    setErr("");
    try {
      const res = await studioApi.listComments(article.id, revision.id, blockFilter);
      setComments(res?.results || []);
    } catch (e) {
      setErr(e?.message || "Failed to load comments.");
    } finally {
      setLoading(false);
    }
  }, [article?.id, revision?.id, blockFilter]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  if (!article?.id || !revision?.id) {
    return (
      <div className="rounded-xl bg-[var(--cms-surface-subtle)] p-4 text-[11px] text-[var(--cms-text-muted)]">
        Save or initialize the draft revision first to start contextual block comment threads.
      </div>
    );
  }

  const topLevel = comments.filter((c) => !c.parent);
  const repliesByParent = comments.reduce((acc, c) => {
    if (c.parent) {
      acc[c.parent] = [...(acc[c.parent] || []), c];
    }
    return acc;
  }, {});

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setErr("");
    try {
      await studioApi.addComment(article.id, revision.id, {
        body: body.trim(),
        block_id: blockFilter || "",
      });
      setBody("");
      await loadComments();
      await onRefresh?.();
    } catch (e2) {
      setErr(e2?.message || "Could not post comment.");
    } finally {
      setBusy(false);
    }
  };

  const handleReply = async (parentId) => {
    if (!replyBody.trim()) return;
    setBusy(true);
    setErr("");
    try {
      await studioApi.addComment(article.id, revision.id, {
        body: replyBody.trim(),
        parent_id: parentId,
        block_id: blockFilter || "",
      });
      setReplyTo(null);
      setReplyBody("");
      await loadComments();
    } catch (e2) {
      setErr(e2?.message || "Could not post reply.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="font-bold text-[var(--cms-text-primary)] flex items-center gap-1.5">
          <MessageSquare className="w-3.5 h-3.5 text-[#5b7349]" />
          <span>{blockFilter ? `Block: ${blockFilter}` : "All Revision Comments"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {blockFilter && (
            <button
              type="button"
              onClick={onClearBlockFilter}
              className="text-[10px] font-semibold text-[#46583b] hover:underline cursor-pointer"
            >
              Show All
            </button>
          )}
          <button
            type="button"
            onClick={loadComments}
            className="p-1 rounded hover:bg-[var(--cms-surface-subtle)] cursor-pointer"
            title="Refresh comments"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {err && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">{err}</div>}

      <form onSubmit={handleAdd} className="space-y-2 rounded-xl border border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/50 p-3">
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={blockFilter ? `Comment on block ${blockFilter}...` : "Add an editorial or review note..."}
          className="w-full px-2.5 py-1.5 cms-input"
        />
        <button type="submit" disabled={busy || !body.trim()} className="w-full cms-btn-primary py-1.5 font-semibold cursor-pointer">
          {busy ? "Posting..." : "Post Comment"}
        </button>
      </form>

      {topLevel.length === 0 ? (
        <div className="rounded-xl bg-[var(--cms-surface-subtle)] p-4 text-[11px] text-[var(--cms-text-muted)] text-center">
          No comments yet on revision v{revision.revision_number}.
        </div>
      ) : (
        <div className="space-y-2.5">
          {topLevel.map((c) => {
            const replies = repliesByParent[c.id] || [];
            const canDelete = c.author === user?.id || user?.is_superuser;
            return (
              <div
                key={c.id}
                className={`rounded-xl border p-3 space-y-2 ${
                  c.is_resolved
                    ? "border-emerald-200 bg-emerald-50/40 opacity-80"
                    : "border-[var(--cms-border)] bg-[var(--cms-surface)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-bold text-[var(--cms-text-primary)]">{c.author_username || "Editor"}</span>
                    {c.block_id && (
                      <span className="ml-1.5 font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#e8eedc] text-[#46583b]">
                        {c.block_id}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={async () => {
                        await studioApi.resolveComment(c.id, !c.is_resolved);
                        await loadComments();
                        await onRefresh?.();
                      }}
                      title={c.is_resolved ? "Reopen thread" : "Mark resolved"}
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        c.is_resolved ? "bg-slate-200 text-slate-700" : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {c.is_resolved ? <RotateCcw className="w-2.5 h-2.5" /> : <CheckCircle2 className="w-2.5 h-2.5" />}
                      {c.is_resolved ? "Reopen" : "Resolve"}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={async () => {
                          await studioApi.deleteComment(c.id);
                          await loadComments();
                          await onRefresh?.();
                        }}
                        title="Delete comment"
                        className="p-1 text-[var(--cms-text-muted)] hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-[var(--cms-text-secondary)] whitespace-pre-wrap leading-relaxed">{c.body}</p>

                {replies.length > 0 && (
                  <div className="pl-3 border-l-2 border-[var(--cms-border)] space-y-1.5">
                    {replies.map((r) => (
                      <div key={r.id} className="text-[11px]">
                        <span className="font-semibold text-[var(--cms-text-primary)]">{r.author_username || "Editor"}: </span>
                        <span className="text-[var(--cms-text-secondary)]">{r.body}</span>
                      </div>
                    ))}
                  </div>
                )}

                {replyTo === c.id ? (
                  <div className="flex gap-1.5 pt-1">
                    <input
                      type="text"
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 px-2 py-1 cms-input"
                    />
                    <button
                      type="button"
                      disabled={busy || !replyBody.trim()}
                      onClick={() => handleReply(c.id)}
                      className="cms-btn-secondary px-2.5 py-1 text-[10px] font-semibold cursor-pointer"
                    >
                      Reply
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(c.id);
                      setReplyBody("");
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#46583b] hover:underline cursor-pointer"
                  >
                    <Reply className="w-3 h-3" /> Reply
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
