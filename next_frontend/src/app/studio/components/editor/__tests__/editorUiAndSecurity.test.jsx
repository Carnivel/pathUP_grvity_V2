import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import StickyEditorialHeader from "../StickyEditorialHeader";
import ConflictResolutionModal from "../ConflictResolutionModal";
import SlashCommandMenu from "../SlashCommandMenu";
import { canEditInLegacyEditor } from "../pathupBlockAdapter";

describe("StickyEditorialHeader save status & role controls", () => {
  const baseProps = {
    article: { id: 10, status: "DRAFT", slug: "test-guide" },
    activeRevision: { id: 20, revision_number: 2, workflow_status: "DRAFT", is_frozen: false },
    saveStatus: { state: "saved", lastSavedAt: Date.now() },
    isEditable: true,
    canEditRole: true,
    isReviewer: false,
    isPublisher: false,
    actionBusy: false,
    focusMode: false,
    inspectorOpen: true,
  };

  it("shows explicit save status pills and hides reviewer/publisher controls for writers", () => {
    const { rerender } = render(<StickyEditorialHeader {...baseProps} saveStatus={{ state: "dirty" }} />);
    expect(screen.getByText("Unsaved changes")).toBeTruthy();
    expect(screen.getByText("Submit")).toBeTruthy();
    expect(screen.queryByText("Publish")).toBeNull();
    expect(screen.queryByText("Approve")).toBeNull();

    rerender(<StickyEditorialHeader {...baseProps} saveStatus={{ state: "saving" }} />);
    expect(screen.getByText("Saving...")).toBeTruthy();

    rerender(<StickyEditorialHeader {...baseProps} saveStatus={{ state: "offline" }} />);
    expect(screen.getByText(/Offline/)).toBeTruthy();

    rerender(<StickyEditorialHeader {...baseProps} saveStatus={{ state: "failed" }} />);
    expect(screen.getByText(/Save failed/)).toBeTruthy();

    rerender(<StickyEditorialHeader {...baseProps} saveStatus={{ state: "conflict" }} />);
    expect(screen.getByText("Conflict detected")).toBeTruthy();
  });

  it("exposes Reviewer and Publisher transitions only to authorized roles", () => {
    render(
      <StickyEditorialHeader
        {...baseProps}
        isEditable={false}
        isReviewer
        isPublisher
        activeRevision={{ id: 21, revision_number: 3, workflow_status: "APPROVED", is_frozen: true }}
      />
    );
    expect(screen.getByText("Publish")).toBeTruthy();
    expect(screen.getByText("Schedule")).toBeTruthy();
  });
});

describe("ConflictResolutionModal & Legacy Rollback Guard", () => {
  it("renders side-by-side comparison without any unsafe force-merge button", () => {
    const onReloadServer = vi.fn();
    render(
      <ConflictResolutionModal
        open
        conflictDetails={{
          server_draft_version: 5,
          client_draft_version: 4,
          title: "Server Revision Headline",
          proposed_slug: "server-slug",
          body_blocks: [{ id: "b1", type: "paragraph", text: "Server body" }],
        }}
        localSnapshot={{
          title: "Local Edited Headline",
          proposed_slug: "local-slug",
          body_blocks: [{ id: "b1", type: "paragraph", text: "Unsaved local edit" }],
        }}
        onReloadServer={onReloadServer}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("Local Edited Headline")).toBeTruthy();
    expect(screen.getByText("Server Revision Headline")).toBeTruthy();
    expect(screen.queryByText(/Force Merge/i)).toBeNull();
    fireEvent.click(screen.getByText(/Load Latest Server Revision/i));
    expect(onReloadServer).toHaveBeenCalledTimes(1);
  });

  it("blocks Legacy Editor editing for Schema v3 articles", () => {
    expect(
      canEditInLegacyEditor({
        block_schema_version: 3,
        body_blocks: [{ id: "b1", type: "divider", style: "solid" }],
      })
    ).toBe(false);
    expect(
      canEditInLegacyEditor({
        block_schema_version: 2,
        body_blocks: [{ id: "b1", type: "paragraph", text: "Plain", runs: [{ text: "Plain", marks: [{ type: "bold" }] }] }],
      })
    ).toBe(false);
    expect(
      canEditInLegacyEditor({
        block_schema_version: 2,
        body_blocks: [{ id: "b1", type: "paragraph", text: "Plain v2" }],
      })
    ).toBe(true);
  });

  it("filters SlashCommandMenu items dynamically", () => {
    render(
      <SlashCommandMenu
        state={{
          open: true,
          query: "college",
          coords: { top: 100, bottom: 120, left: 100 },
          editor: {},
          range: { from: 0, to: 8 },
        }}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText("College Card")).toBeTruthy();
    expect(screen.queryByText("Video Embed")).toBeNull();
  });
});
