"use client";

export class StudioApiError extends Error {
  constructor(message, { status = 500, code = "error", details = {} } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function readCookie(name) {
  if (typeof document === "undefined") return "";
  const prefix = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return "";
}

async function studioFetch(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers || {});
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set("X-Requested-With", "PathUp-Studio");
    const csrfToken = readCookie("pathup_cms_csrf");
    if (csrfToken) {
      headers.set("X-PathUp-Studio-CSRF", csrfToken);
    }
  }

  const res = await fetch(path, {
    credentials: "same-origin",
    ...options,
    headers,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new StudioApiError(data.message || data.detail || `Request failed (${res.status})`, {
      status: res.status,
      code: data.code || "request_failed",
      details: data.details || data,
    });
  }
  return data;
}

function proxyUrl(subPath) {
  const normalized = subPath.replace(/^\/+/, "").replace(/\/+$/, "");
  const [pathname, query] = normalized.split("?");
  return `/api/studio/proxy/${pathname}/${query ? `?${query}` : ""}`;
}

export const studioApi = {
  catalogV2: (suffix = "", payload = null) => studioFetch(proxyUrl(`catalog-v2${suffix}`), payload ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  } : {}),
  campusOverview: (params = "") => studioFetch(`/api/campus/overview/?${params}`),
  markCampus: (payload) => studioFetch("/api/campus/attendance/mark/", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  }),
  // Authentication & MFA
  login: (username, password, totpCode = "") =>
    studioFetch("/api/studio/auth/login/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, ...(totpCode ? { totp_code: totpCode } : {}) }),
    }),

  enrollMfa: (regenerate = false) =>
    studioFetch("/api/studio/auth/mfa/enroll/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenerate }),
    }),

  verifyMfa: (code, confirmReenroll = false) =>
    studioFetch("/api/studio/auth/mfa/verify/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, confirm_reenroll: confirmReenroll }),
    }),

  requestPasswordReset: (identifier) =>
    studioFetch("/api/studio/auth/password-reset/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request", identifier }),
    }),

  confirmPasswordReset: (token, newPassword) =>
    studioFetch("/api/studio/auth/password-reset/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "confirm", token, new_password: newPassword }),
    }),

  inspectInvitation: (token) =>
    studioFetch(`/api/studio/auth/invitations/?token=${encodeURIComponent(token)}`),

  acceptInvitation: (payload) =>
    studioFetch("/api/studio/auth/invitations/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  logout: () => studioFetch("/api/studio/auth/logout/", { method: "POST" }),
  me: () => studioFetch("/api/studio/auth/me/"),

  // Dashboard, Search, Profile & Security
  dashboard: (params = "") => studioFetch(proxyUrl(params ? `dashboard?${params}` : "dashboard")),
  globalSearch: (q = "") => studioFetch(proxyUrl(`search?q=${encodeURIComponent(q)}`)),

  getProfile: () => studioFetch(proxyUrl("profile")),
  updateProfile: (payload) =>
    studioFetch(proxyUrl("profile"), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  listSessions: () => studioFetch(proxyUrl("security/sessions")),
  revokeSession: (sessionId) =>
    studioFetch(proxyUrl(`security/sessions/${encodeURIComponent(sessionId)}/revoke`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),
  revokeAllOtherSessions: (keepCurrent = true) =>
    studioFetch(proxyUrl("security/sessions/all/revoke"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keep_current: keepCurrent }),
    }),

  // Tasks & Notifications
  listTasks: (params = "") => studioFetch(proxyUrl(params ? `tasks?${params}` : "tasks")),
  createTask: (payload) =>
    studioFetch(proxyUrl("tasks"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateTask: (taskId, payload) =>
    studioFetch(proxyUrl(`tasks/${taskId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteTask: (taskId) => studioFetch(proxyUrl(`tasks/${taskId}`), { method: "DELETE" }),

  listNotifications: (unreadOnly = false) =>
    studioFetch(proxyUrl(unreadOnly ? "notifications?unread=true" : "notifications")),
  markNotificationsRead: (payload) =>
    studioFetch(proxyUrl("notifications/mark-read"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // Users, Roles, Permissions & Settings
  listStudioUsers: (params = "") => studioFetch(proxyUrl(params ? `users?${params}` : "users")),
  updateStudioUser: (payload) =>
    studioFetch(proxyUrl("users"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateUserRoles: (userId, roles, reason) =>
    studioFetch(proxyUrl("users"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, roles, reason }),
    }),
  inviteStudioUser: (payload) =>
    studioFetch(proxyUrl("users/invite"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  adminUserSecurityAction: (userId, actionKind, reason = "") =>
    studioFetch(proxyUrl(`users/${userId}/${actionKind}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  getStudioSettings: () => studioFetch(proxyUrl("settings")),
  updateStudioSettings: (payload) =>
    studioFetch(proxyUrl("settings"), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // Audit Logs & Streaming CSV Export
  listAuditLogs: (params = "") => studioFetch(proxyUrl(params ? `audit-logs?${params}` : "audit-logs")),
  exportAuditLogsCsvUrl: (params = "") => proxyUrl(params ? `audit-logs/export?${params}` : "audit-logs/export"),

  // Editorial Articles & Revisions
  listArticles: (params = "") =>
    studioFetch(proxyUrl(params ? `articles?${params}` : "articles")),

  createArticle: (payload) =>
    studioFetch(proxyUrl("articles"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getArticle: (articleId) => studioFetch(proxyUrl(`articles/${articleId}`)),

  updateArticleMeta: (articleId, payload) =>
    studioFetch(proxyUrl(`articles/${articleId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  createWorkingRevision: (articleId, baseRevisionId = null) =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(baseRevisionId ? { base_revision_id: baseRevisionId } : {}),
    }),

  saveRevision: (articleId, revId, payload) =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions/${revId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getRevisionDiff: (articleId, revId, compareToId = null) =>
    studioFetch(
      proxyUrl(
        `articles/${articleId}/revisions/${revId}/diff${compareToId ? `?compare_to=${compareToId}` : ""}`
      )
    ),

  listComments: (articleId, revId, blockId = "") =>
    studioFetch(
      proxyUrl(
        `articles/${articleId}/revisions/${revId}/comments${blockId ? `?block_id=${encodeURIComponent(blockId)}` : ""}`
      )
    ),

  addComment: (articleId, revId, payload) =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions/${revId}/comments`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  resolveComment: (commentId, resolved = true) =>
    studioFetch(proxyUrl(`comments/${commentId}/resolve`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resolved }),
    }),

  deleteComment: (commentId) =>
    studioFetch(proxyUrl(`comments/${commentId}`), { method: "DELETE" }),

  getRevisionSnapshots: (articleId, revId, notify = false) =>
    studioFetch(
      proxyUrl(`articles/${articleId}/revisions/${revId}/snapshots${notify ? "?notify=1" : ""}`)
    ),

  refreshRevisionSnapshots: (articleId, revId) =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions/${revId}/snapshots/refresh`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  submitRevision: (articleId, revId, note = "") =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions/${revId}/submit`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    }),

  requestChanges: (articleId, revId, note, overrideReason = "") =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions/${revId}/request-changes`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note, override_reason: overrideReason }),
    }),

  approveRevision: (articleId, revId, note = "", overrideReason = "") =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions/${revId}/approve`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note, override_reason: overrideReason }),
    }),

  publishArticle: (articleId, revisionId, expectedPublishedRevisionId = null, actionId = "", overrideReason = "") =>
    studioFetch(proxyUrl(`articles/${articleId}/publish`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        revision_id: revisionId,
        expected_published_revision_id: expectedPublishedRevisionId,
        action_id: actionId || `pub-${articleId}-${revisionId}-${Date.now()}`,
        ...(overrideReason ? { override_reason: overrideReason } : {}),
      }),
    }),

  scheduleArticle: (articleId, revisionId, publishAt, timezone = "Asia/Kolkata") =>
    studioFetch(proxyUrl(`articles/${articleId}/schedule`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision_id: revisionId, publish_at: publishAt, timezone }),
    }),

  cancelSchedule: (articleId, reason = "") =>
    studioFetch(proxyUrl(`articles/${articleId}/cancel-schedule`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  rollbackArticle: (articleId, revisionId, reason) =>
    studioFetch(proxyUrl(`articles/${articleId}/rollback`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision_id: revisionId, reason }),
    }),

  archiveArticle: (articleId, reason) =>
    studioFetch(proxyUrl(`articles/${articleId}/archive`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  reopenArticle: (articleId, reason = "") =>
    studioFetch(proxyUrl(`articles/${articleId}/reopen`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  createPreviewGrant: (articleId, revId, ttlMinutes = 120) =>
    studioFetch(proxyUrl(`articles/${articleId}/revisions/${revId}/preview`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ttl_minutes: ttlMinutes }),
    }),

  addClaim: (revId, payload) =>
    studioFetch(proxyUrl(`revisions/${revId}/claims`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  deleteClaim: (claimId) =>
    studioFetch(proxyUrl(`claims/${claimId}`), { method: "DELETE" }),

  verifyClaim: (claimId, decision, note = "") =>
    studioFetch(proxyUrl(`claims/${claimId}/verify`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, note }),
    }),

  listAssets: (params = "") =>
    studioFetch(proxyUrl(params ? `assets?${params}` : "assets")),

  uploadAsset: (formData) =>
    studioFetch(proxyUrl("assets"), {
      method: "POST",
      body: formData,
    }),

  createExternalAsset: (payload) =>
    studioFetch(proxyUrl("assets"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  updateAsset: (assetId, payload) =>
    studioFetch(proxyUrl(`assets/${assetId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  listCategories: () => studioFetch(proxyUrl("categories")),
  createCategory: (payload) =>
    studioFetch(proxyUrl("categories"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  listTags: () => studioFetch(proxyUrl("tags")),
  createTag: (name) =>
    studioFetch(proxyUrl("tags"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    }),

  mergeTag: (sourceId, targetTagId) =>
    studioFetch(proxyUrl(`tags/${sourceId}/merge`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_tag_id: targetTagId }),
    }),

  listAuthors: () => studioFetch(proxyUrl("authors")),
  createAuthor: (payload) =>
    studioFetch(proxyUrl("authors"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  searchCoreColleges: async (q = "", { versionBound = false } = {}) => {
    const response = await studioFetch(proxyUrl(`core-references/colleges?q=${encodeURIComponent(q)}`));
    return versionBound ? response : { ...response, results: (response.results || []).filter(row => Number.isInteger(row.id)) };
  },

  searchCoreCourses: async (q = "", { versionBound = false } = {}) => {
    const response = await studioFetch(proxyUrl(`core-references/courses?q=${encodeURIComponent(q)}`));
    return versionBound ? response : { ...response, results: (response.results || []).filter(row => Number.isInteger(row.id)) };
  },

  // Phase 2: Core College Catalog, Proposals, Verification & Durable Outbox
  listStudioColleges: (params = "") =>
    studioFetch(proxyUrl(params ? `colleges?${params}` : "colleges")),

  checkCollegeDuplicates: (params = "") =>
    studioFetch(proxyUrl(params ? `colleges/duplicates?${params}` : "colleges/duplicates")),

  getStudioCollege: (collegeId) =>
    studioFetch(proxyUrl(`colleges/${collegeId}`)),

  rollbackCoreSnapshot: (snapshotId, reason) =>
    studioFetch(proxyUrl(`colleges/rollback/${snapshotId}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  convertCorrectionReport: (reportId) =>
    studioFetch(proxyUrl(`corrections/${reportId}/convert`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  listDataProposals: (params = "") =>
    studioFetch(proxyUrl(params ? `proposals?${params}` : "proposals")),

  createDataProposal: (payload) =>
    studioFetch(proxyUrl("proposals"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getDataProposal: (proposalId) =>
    studioFetch(proxyUrl(`proposals/${proposalId}`)),

  updateDataProposal: (proposalId, payload) =>
    studioFetch(proxyUrl(`proposals/${proposalId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  submitDataProposal: (proposalId) =>
    studioFetch(proxyUrl(`proposals/${proposalId}/submit`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  verifyProposalEvidence: (proposalId, evidenceId, isVerified = true, overrideReason = "") =>
    studioFetch(proxyUrl(`proposals/${proposalId}/verify-evidence`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ evidence_id: evidenceId, is_verified: isVerified, override_reason: overrideReason }),
    }),

  reviewDataProposal: (proposalId, decision, reviewNote = "", overrideReason = "") =>
    studioFetch(proxyUrl(`proposals/${proposalId}/review`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision, review_note: reviewNote, override_reason: overrideReason }),
    }),

  publishDataProposal: (proposalId, overrideReason = "") =>
    studioFetch(proxyUrl(`proposals/${proposalId}/publish`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ override_reason: overrideReason }),
    }),

  approveAndPublishProposal: (proposalId, reviewNote = "", overrideReason = "") =>
    studioFetch(proxyUrl(`proposals/${proposalId}/approve-and-publish`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review_note: reviewNote, override_reason: overrideReason }),
    }),

  reconcileDataProposal: (proposalId, resolvedPayload = null) =>
    studioFetch(proxyUrl(`proposals/${proposalId}/reconcile`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(resolvedPayload ? { resolved_payload: resolvedPayload } : {}),
    }),

  addProposalComment: (proposalId, body, fieldPath = "") =>
    studioFetch(proxyUrl(`proposals/${proposalId}/comments`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, field_path: fieldPath }),
    }),

  getOutboxStatus: () => studioFetch(proxyUrl("outbox")),

  retryOutbox: () =>
    studioFetch(proxyUrl("outbox"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  // Phase 3: Courses, Bulk Imports/Exports, Media Versioning, 16-Block Editor & Taxonomy
  listStudioCourses: (params = "") =>
    studioFetch(proxyUrl(params ? `courses?${params}` : "courses")),

  getStudioCourse: (courseId) =>
    studioFetch(proxyUrl(`courses/${courseId}`)),

  checkCourseDuplicates: (params = "") =>
    studioFetch(proxyUrl(params ? `courses/duplicates?${params}` : "courses/duplicates")),

  exportCoursesCsvUrl: () => proxyUrl("courses/export"),

  listImportBatches: () => studioFetch(proxyUrl("imports")),

  previewBulkImport: (formData) =>
    studioFetch(proxyUrl("imports"), {
      method: "POST",
      body: formData,
    }),

  stageBulkImport: (formData) =>
    studioFetch(proxyUrl("imports"), {
      method: "POST",
      body: formData,
    }),

  getAssetDetail: (assetId) => studioFetch(proxyUrl(`assets/${assetId}`)),

  replaceAssetFile: (assetId, formData) =>
    studioFetch(proxyUrl(`assets/${assetId}/replace`), {
      method: "POST",
      body: formData,
    }),

  assetDownloadUrl: (assetId) => proxyUrl(`assets/${assetId}/download`),

  duplicateArticle: (articleId) =>
    studioFetch(proxyUrl(`articles/${articleId}/duplicate`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  trashArticle: (articleId, reason = "") =>
    studioFetch(proxyUrl(`articles/${articleId}/trash`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    }),

  restoreArticle: (articleId) =>
    studioFetch(proxyUrl(`articles/${articleId}/restore`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  scanArticleLinks: (articleId, revisionId = null) =>
    studioFetch(proxyUrl(`articles/${articleId}/scan-links`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(revisionId ? { revision_id: revisionId } : {}),
    }),

  getLinkSuggestions: (q = "", kind = "") =>
    studioFetch(
      proxyUrl(
        `link-suggestions?q=${encodeURIComponent(q)}${kind ? `&kind=${encodeURIComponent(kind)}` : ""}`
      )
    ),

  updateCategory: (categoryId, payload) =>
    studioFetch(proxyUrl(`categories/${categoryId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // Phase 4: SEO Control Center, Redirects, 404 Monitor & Static Pages
  listSeoPages: () => studioFetch(proxyUrl("seo/pages")),
  createSeoPage: (payload) =>
    studioFetch(proxyUrl("seo/pages"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateSeoPage: (pageId, payload) =>
    studioFetch(proxyUrl(`seo/pages/${pageId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteSeoPage: (pageId) => studioFetch(proxyUrl(`seo/pages/${pageId}`), { method: "DELETE" }),

  listRedirects: () => studioFetch(proxyUrl("seo/redirects")),
  createRedirect: (payload) =>
    studioFetch(proxyUrl("seo/redirects"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateRedirect: (ruleId, payload) =>
    studioFetch(proxyUrl(`seo/redirects/${ruleId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteRedirect: (ruleId) => studioFetch(proxyUrl(`seo/redirects/${ruleId}`), { method: "DELETE" }),

  listNotFoundEvents: () => studioFetch(proxyUrl("seo/not-found")),
  updateNotFoundEvent: (payload) =>
    studioFetch(proxyUrl("seo/not-found"), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  precomputeSeoAggregates: () =>
    studioFetch(proxyUrl("seo/precompute"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  listStaticPages: () => studioFetch(proxyUrl("pages")),
  upsertStaticPage: (payload) =>
    studioFetch(proxyUrl("pages"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // Phase 5 (Milestone 1): Studio Integrations - Outbox, Search & Cache Revalidation
  listIntegrationOutbox: (statusFilter = "", limit = 50) => {
    const qs = new URLSearchParams();
    if (statusFilter) qs.set("status", statusFilter);
    if (limit) qs.set("limit", String(limit));
    return studioFetch(proxyUrl(`integrations/outbox?${qs.toString()}`));
  },
  retryOutboxEvent: (eventId) =>
    studioFetch(proxyUrl(`integrations/outbox/${eventId}/retry`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),
  runIntegrationOutboxSweep: (limit = 25) =>
    studioFetch(proxyUrl("integrations/outbox/sweep"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ limit }),
    }),
  replayDeadLetterOutbox: (payload = {}) =>
    studioFetch(proxyUrl("integrations/outbox/replay-dead-letters"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  getMeilisearchStatus: () => studioFetch(proxyUrl("integrations/meilisearch")),
  triggerMeilisearchReindex: () =>
    studioFetch(proxyUrl("integrations/meilisearch/reindex"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),

  triggerNextRevalidate: (payload) =>
    studioFetch(proxyUrl("integrations/revalidate"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),

  // Phase 5 (Milestone 2): Transactional Webhooks
  listWebhooks: () => studioFetch(proxyUrl("integrations/webhooks")),
  createWebhook: (payload) =>
    studioFetch(proxyUrl("integrations/webhooks"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateWebhook: (webhookId, payload) =>
    studioFetch(proxyUrl(`integrations/webhooks/${webhookId}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteWebhook: (webhookId) =>
    studioFetch(proxyUrl(`integrations/webhooks/${webhookId}`), {
      method: "DELETE",
    }),
  rotateWebhookSecret: (webhookId) =>
    studioFetch(proxyUrl(`integrations/webhooks/${webhookId}/rotate-secret`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),
  testWebhook: (webhookId) =>
    studioFetch(proxyUrl(`integrations/webhooks/${webhookId}/test`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),
  listWebhookDeliveries: (webhookId) =>
    studioFetch(proxyUrl(`integrations/webhooks/${webhookId}/deliveries`)),
  retryWebhookDelivery: (deliveryId) =>
    studioFetch(proxyUrl(`integrations/webhooks/deliveries/${deliveryId}/retry`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }),
};
