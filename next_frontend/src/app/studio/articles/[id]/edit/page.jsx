"use client";

import React, { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import StudioShell from "../../../StudioShell";
import ArticleEditorV2 from "../../../components/editor/ArticleEditorV2";
import LegacyArticleEditor from "../../../components/editor/LegacyArticleEditor";

function ArticleEditRouter({ user }) {
  const params = useParams();
  const searchParams = useSearchParams();
  const articleId = Number(params?.id);
  const requestedLegacy = searchParams.get("editor") === "legacy";

  const envEnabled = process.env.NEXT_PUBLIC_PATHUP_EDITOR_V2 !== "false";
  const userFlagAllowed = user?.editor_v2?.can_use_v2 !== false;
  const v2Enabled = envEnabled && userFlagAllowed && !requestedLegacy;

  if (!v2Enabled) {
    return <LegacyArticleEditor user={user} />;
  }

  return <ArticleEditorV2 user={user} articleId={articleId} />;
}

export default function StudioArticleEditPage() {
  return (
    <StudioShell>
      {({ user }) => (
        <Suspense fallback={<div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">Loading editor...</div>}>
          <ArticleEditRouter user={user} />
        </Suspense>
      )}
    </StudioShell>
  );
}
