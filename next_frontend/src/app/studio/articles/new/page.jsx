"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import StudioShell from "../../StudioShell";
import ArticleEditorV2 from "../../components/editor/ArticleEditorV2";

function NewArticleRouter({ user }) {
  const router = useRouter();
  const envEnabled = process.env.NEXT_PUBLIC_PATHUP_EDITOR_V2 !== "false";
  const v2Allowed = envEnabled && user?.editor_v2?.can_use_v2 !== false;

  useEffect(() => {
    if (!v2Allowed) {
      router.replace("/studio/articles?new=1");
    }
  }, [v2Allowed, router]);

  if (!v2Allowed) {
    return <div className="p-10 text-center text-xs text-[var(--cms-text-muted)]">Redirecting to article creation...</div>;
  }

  return <ArticleEditorV2 user={user} isNew />;
}

export default function StudioNewArticlePage() {
  return <StudioShell>{({ user }) => <NewArticleRouter user={user} />}</StudioShell>;
}
