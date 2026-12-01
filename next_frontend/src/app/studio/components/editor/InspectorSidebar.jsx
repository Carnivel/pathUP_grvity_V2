"use client";

import React, { useState } from "react";
import DetailsTab from "./inspector/DetailsTab";
import SeoTab from "./inspector/SeoTab";
import SourcesTab from "./inspector/SourcesTab";
import CommentsTab from "./inspector/CommentsTab";
import { ChecklistTab, HistoryTab } from "./inspector/ChecklistAndHistoryTabs";
import PublishTab from "./inspector/PublishTab";

const INSPECTOR_TABS = [
  { id: "details", label: "Details" },
  { id: "seo", label: "SEO" },
  { id: "sources", label: "Sources" },
  { id: "comments", label: "Comments" },
  { id: "checklist", label: "Checklist" },
  { id: "history", label: "History" },
  { id: "publish", label: "Publish" },
];

export default function InspectorSidebar({
  open,
  activeTab: controlledTab,
  onTabChange,
  article,
  activeRevision,
  form,
  user,
  isEditable,
  isReviewer,
  isPublisher,
  isSuperAdmin,
  isSelfContributor,
  userRoles = [],
  categories = [],
  authors = [],
  tags = [],
  assetsById = {},
  resolvedColleges = [],
  resolvedCourses = [],
  commentBlockFilter = "",
  onClearCommentBlockFilter,
  overrideReason,
  onOverrideReasonChange,
  actionBusy,
  onPatchForm,
  onToggleTag,
  onLinkCollege,
  onUnlinkCollege,
  onLinkCourse,
  onUnlinkCourse,
  onUpdateArticleMeta,
  onScanLinks,
  onInsertCiteMark,
  onPickMedia,
  onRefresh,
  onCreatePreviewLink,
  onRollback,
  onScheduleClick,
  onCancelSchedule,
  onPublishNow,
  onOpenArchiveModal,
}) {
  const [localTab, setLocalTab] = useState("details");
  const tab = controlledTab || localTab;
  const setTab = (next) => {
    setLocalTab(next);
    onTabChange?.(next);
  };

  if (!open) return null;

  const claimsCount = activeRevision?.claims?.length || 0;
  const unverifiedClaims = (activeRevision?.claims || []).filter((c) => c.status !== "verified").length;
  const openCommentsCount = activeRevision?.open_comments_count || 0;

  return (
    <aside
      aria-label="Editorial Inspector"
      className="w-full lg:w-[360px] flex-shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--cms-border)] bg-[var(--cms-surface)] flex flex-col lg:h-[calc(100vh-52px)] lg:sticky lg:top-[52px]"
    >
      <nav
        aria-label="Inspector sections"
        className="flex items-center overflow-x-auto border-b border-[var(--cms-border)] bg-[var(--cms-surface-subtle)]/60 px-2 pt-2 gap-0.5 flex-shrink-0"
      >
        {INSPECTOR_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 py-2 text-[11px] font-semibold rounded-t-lg border-b-2 transition whitespace-nowrap cursor-pointer ${
                active
                  ? "border-[#46583b] text-[#1e2b18] bg-[var(--cms-surface)]"
                  : "border-transparent text-[var(--cms-text-muted)] hover:text-[var(--cms-text-primary)]"
              }`}
            >
              {t.label}
              {t.id === "sources" && claimsCount > 0 && (
                <span
                  className={`ml-1 px-1.5 py-0.2 rounded-full text-[9px] ${
                    unverifiedClaims > 0 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {claimsCount}
                </span>
              )}
              {t.id === "comments" && openCommentsCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[9px] bg-[#e8eedc] text-[#46583b]">
                  {openCommentsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === "details" && (
          <DetailsTab
            article={article}
            form={form}
            isEditable={isEditable}
            categories={categories}
            authors={authors}
            tags={tags}
            resolvedColleges={resolvedColleges}
            resolvedCourses={resolvedCourses}
            onPatchForm={onPatchForm}
            onToggleTag={onToggleTag}
            onLinkCollege={onLinkCollege}
            onUnlinkCollege={onUnlinkCollege}
            onLinkCourse={onLinkCourse}
            onUnlinkCourse={onUnlinkCourse}
            onUpdateArticleMeta={onUpdateArticleMeta}
          />
        )}

        {tab === "seo" && (
          <SeoTab
            article={article}
            revision={activeRevision}
            form={form}
            isEditable={isEditable}
            userRoles={userRoles}
            isSuperAdmin={isSuperAdmin}
            assetsById={assetsById}
            onPickMedia={onPickMedia}
            onPatchForm={onPatchForm}
            onScanLinks={onScanLinks}
          />
        )}

        {tab === "sources" && (
          <SourcesTab
            revision={activeRevision}
            isEditable={isEditable}
            isReviewer={isReviewer}
            onInsertCiteMark={onInsertCiteMark}
            onPickMedia={onPickMedia}
            onRefresh={onRefresh}
          />
        )}

        {tab === "comments" && (
          <CommentsTab
            article={article}
            revision={activeRevision}
            user={user}
            blockFilter={commentBlockFilter}
            onClearBlockFilter={onClearCommentBlockFilter}
            onRefresh={onRefresh}
          />
        )}

        {tab === "checklist" && (
          <ChecklistTab
            revision={activeRevision}
            article={article}
            onSelectTab={setTab}
          />
        )}

        {tab === "history" && (
          <HistoryTab
            article={article}
            isPublisher={isPublisher}
            onCreatePreview={onCreatePreviewLink}
            onRollback={onRollback}
          />
        )}

        {tab === "publish" && (
          <PublishTab
            article={article}
            activeRevision={activeRevision}
            isPublisher={isPublisher}
            isSuperAdmin={isSuperAdmin}
            isSelfContributor={isSelfContributor}
            overrideReason={overrideReason}
            onOverrideReasonChange={onOverrideReasonChange}
            actionBusy={actionBusy}
            onScheduleClick={onScheduleClick}
            onCancelSchedule={onCancelSchedule}
            onPublishNow={onPublishNow}
            onCreatePreviewLink={onCreatePreviewLink}
            onOpenArchiveModal={onOpenArchiveModal}
          />
        )}
      </div>
    </aside>
  );
}
