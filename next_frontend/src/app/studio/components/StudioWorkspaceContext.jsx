"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

const StudioWorkspaceContext = createContext({
  sidebarCollapsed: false,
  setSidebarCollapsed: () => {},
  toggleSidebarCollapsed: () => {},
  focusMode: false,
  setFocusMode: () => {},
  toggleFocusMode: () => {},
  hasUnsavedArticleEdits: false,
  setHasUnsavedArticleEdits: () => {},
});

export function StudioWorkspaceProvider({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [hasUnsavedArticleEdits, setHasUnsavedArticleEdits] = useState(false);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      sidebarCollapsed,
      setSidebarCollapsed,
      toggleSidebarCollapsed,
      focusMode,
      setFocusMode,
      toggleFocusMode,
      hasUnsavedArticleEdits,
      setHasUnsavedArticleEdits,
    }),
    [sidebarCollapsed, focusMode, hasUnsavedArticleEdits, toggleSidebarCollapsed, toggleFocusMode]
  );

  return <StudioWorkspaceContext.Provider value={value}>{children}</StudioWorkspaceContext.Provider>;
}

export function useStudioWorkspace() {
  return useContext(StudioWorkspaceContext);
}
