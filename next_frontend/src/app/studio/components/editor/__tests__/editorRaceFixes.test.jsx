import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { saveRecoverySnapshot } from "../draftRecoveryStorage";

const mockApi = vi.hoisted(() => ({
  listCategories: vi.fn(),
  listAuthors: vi.fn(),
  listTags: vi.fn(),
  listAssets: vi.fn(),
  getArticle: vi.fn(),
  createArticle: vi.fn(),
  saveRevision: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/lib/studioApi", () => ({
  studioApi: mockApi,
}));

vi.mock("../../StudioWorkspaceContext", () => ({
  useStudioWorkspace: () => ({
    sidebarCollapsed: false,
    toggleSidebarCollapsed: vi.fn(),
    focusMode: false,
    toggleFocusMode: vi.fn(),
    setHasUnsavedArticleEdits: vi.fn(),
  }),
}));

// Lightweight ArticleCanvas stub exposing title, slug, _syncNonce, and body text while firing onPatchForm
vi.mock("../ArticleCanvas", () => ({
  default: function StubArticleCanvas({ form, onPatchForm }) {
    const bodyText = (form?.body_blocks || []).map((b) => b.text || "").join(" | ");
    return (
      <div>
        <input
          data-testid="stub-title"
          value={form?.title || ""}
          onChange={(e) => onPatchForm({ title: e.target.value, proposed_slug: e.target.value.toLowerCase().replace(/\s+/g, "-") })}
        />
        <input
          data-testid="stub-slug"
          value={form?.proposed_slug || ""}
          onChange={(e) => onPatchForm({ proposed_slug: e.target.value })}
        />
        <div data-testid="stub-body">{bodyText}</div>
        <div data-testid="stub-sync-nonce">{String(form?._syncNonce ?? 0)}</div>
        <button
          type="button"
          onClick={() =>
            onPatchForm({
              body_blocks: [{ id: "b1", type: "paragraph", text: "Early body text" }],
            })
          }
        >
          Type Body One
        </button>
        <button
          type="button"
          onClick={() =>
            onPatchForm({
              body_blocks: [{ id: "b1", type: "paragraph", text: "Queued body edit two" }],
            })
          }
        >
          Type Body Two
        </button>
      </div>
    );
  },
}));

vi.mock("../InspectorSidebar", () => ({ default: () => null }));
vi.mock("../MediaPickerModal", () => ({ default: () => null }));
vi.mock("../EntityPickerModal", () => ({ default: () => null }));
vi.mock("../ConflictResolutionModal", () => ({ default: () => null }));
vi.mock("../ResponsivePreviewModal", () => ({ default: () => null }));
vi.mock("../ShortcutsModal", () => ({ default: () => null }));

import ArticleEditorV2 from "../ArticleEditorV2";

const WRITER = { id: 9, username: "e2e_writer", roles: ["content_writer"] };

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("ArticleEditorV2 initialization, initial-slug, and recovery race fixes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("preserves early typing on /new when async catalog requests resolve afterwards", async () => {
    const catDef = deferred();
    const authDef = deferred();
    const tagDef = deferred();
    const assetDef = deferred();
    mockApi.listCategories.mockReturnValue(catDef.promise);
    mockApi.listAuthors.mockReturnValue(authDef.promise);
    mockApi.listTags.mockReturnValue(tagDef.promise);
    mockApi.listAssets.mockReturnValue(assetDef.promise);
    mockApi.createArticle.mockImplementation(async (payload) => ({
      id: 101,
      slug: payload.proposed_slug,
      status: "DRAFT",
      content_type: "guide",
      working_revision: {
        id: 201,
        draft_version: 1,
        title: payload.title,
        proposed_slug: payload.proposed_slug,
        body_blocks: payload.body_blocks,
        workflow_status: "DRAFT",
        is_frozen: false,
      },
    }));

    render(<ArticleEditorV2 user={WRITER} isNew />);

    fireEvent.change(screen.getByTestId("stub-title"), { target: { value: "Early Typed Guide" } });
    fireEvent.click(screen.getByText("Type Body One"));

    expect(screen.getByTestId("stub-title").value).toBe("Early Typed Guide");
    expect(screen.getByTestId("stub-body").textContent).toBe("Early body text");

    // Resolve slow catalogs AFTER user typed
    await act(async () => {
      catDef.resolve({ results: [{ id: 1, name: "Engineering Admissions" }] });
      authDef.resolve({ results: [] });
      tagDef.resolve({ results: [] });
      assetDef.resolve({ results: [] });
      await Promise.resolve();
    });

    // Must not reset form back to empty
    expect(screen.getByTestId("stub-title").value).toBe("Early Typed Guide");
    expect(screen.getByTestId("stub-slug").value).toBe("early-typed-guide");
    expect(screen.getByTestId("stub-body").textContent).toBe("Early body text");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    });

    expect(mockApi.createArticle).toHaveBeenCalledTimes(1);
    expect(mockApi.createArticle.mock.calls[0][0].title).toBe("Early Typed Guide");
    expect(mockApi.createArticle.mock.calls[0][0].body_blocks[0].text).toBe("Early body text");
  });

  it("coalesces queued PATCH after body-first createArticle without 400 empty slug or clobbering newer edits", async () => {
    mockApi.listCategories.mockResolvedValue({ results: [] });
    mockApi.listAuthors.mockResolvedValue({ results: [] });
    mockApi.listTags.mockResolvedValue({ results: [] });
    mockApi.listAssets.mockResolvedValue({ results: [] });

    const createDef = deferred();
    mockApi.createArticle.mockReturnValue(createDef.promise);
    mockApi.saveRevision.mockImplementation(async (_artId, _revId, payload) => ({
      id: 88,
      draft_version: 2,
      title: payload.title,
      proposed_slug: payload.proposed_slug,
      body_blocks: payload.body_blocks,
      workflow_status: "DRAFT",
      is_frozen: false,
    }));

    const { unmount } = render(<ArticleEditorV2 user={WRITER} isNew />);
    await waitFor(() => expect(mockApi.listCategories).toHaveBeenCalled());

    // Sub-case A: body typed first (no title/slug), save triggered, second body edit queued mid-flight via manualSaveNow
    fireEvent.click(screen.getByText("Type Body One"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    });
    expect(mockApi.createArticle).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Type Body Two"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    });

    await act(async () => {
      createDef.resolve({
        id: 77,
        slug: "untitled-draft-k1a2",
        status: "DRAFT",
        working_revision: {
          id: 88,
          draft_version: 1,
          title: "Untitled Draft",
          proposed_slug: "untitled-draft-k1a2",
          body_blocks: [{ id: "b1", type: "paragraph", text: "Early body text" }],
          workflow_status: "DRAFT",
          is_frozen: false,
        },
      });
    });

    await waitFor(() => expect(mockApi.saveRevision).toHaveBeenCalledTimes(1));
    expect(mockApi.saveRevision.mock.calls[0][0]).toBe(77);
    expect(mockApi.saveRevision.mock.calls[0][1]).toBe(88);
    expect(mockApi.saveRevision.mock.calls[0][2].proposed_slug).toBe("untitled-draft-k1a2");
    expect(mockApi.saveRevision.mock.calls[0][2].title).toBe("Untitled Draft");
    expect(mockApi.saveRevision.mock.calls[0][2].body_blocks[0].text).toBe("Queued body edit two");

    unmount();
    vi.clearAllMocks();

    // Sub-case B: newer title & slug typed while body-first createArticle is in flight must survive
    mockApi.listCategories.mockResolvedValue({ results: [] });
    mockApi.listAuthors.mockResolvedValue({ results: [] });
    mockApi.listTags.mockResolvedValue({ results: [] });
    mockApi.listAssets.mockResolvedValue({ results: [] });
    const createDef2 = deferred();
    mockApi.createArticle.mockReturnValue(createDef2.promise);
    mockApi.saveRevision.mockImplementation(async (_artId, _revId, payload) => ({
      id: 99,
      draft_version: 2,
      title: payload.title,
      proposed_slug: payload.proposed_slug,
      body_blocks: payload.body_blocks,
      workflow_status: "DRAFT",
      is_frozen: false,
    }));

    render(<ArticleEditorV2 user={WRITER} isNew />);
    await waitFor(() => expect(mockApi.listCategories).toHaveBeenCalled());

    fireEvent.click(screen.getByText("Type Body One"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    });
    fireEvent.change(screen.getByTestId("stub-title"), { target: { value: "Newer Real Title" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    });

    await act(async () => {
      createDef2.resolve({
        id: 78,
        slug: "untitled-draft-z9y8",
        status: "DRAFT",
        working_revision: {
          id: 99,
          draft_version: 1,
          title: "Untitled Draft",
          proposed_slug: "untitled-draft-z9y8",
          body_blocks: [{ id: "b1", type: "paragraph", text: "Early body text" }],
          workflow_status: "DRAFT",
          is_frozen: false,
        },
      });
    });

    await waitFor(() => expect(mockApi.saveRevision).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId("stub-title").value).toBe("Newer Real Title");
    expect(screen.getByTestId("stub-slug").value).toBe("newer-real-title");
    expect(mockApi.saveRevision.mock.calls[0][2].title).toBe("Newer Real Title");
    expect(mockApi.saveRevision.mock.calls[0][2].proposed_slug).toBe("newer-real-title");
  });

  it("keeps restored unsynced draft across StrictMode / delayed hydration and saves restored body", async () => {
    saveRecoverySnapshot({
      userId: WRITER.id,
      articleId: 55,
      revisionId: 66,
      payload: {
        title: "Server Title",
        proposed_slug: "server-slug",
        description: "Summary",
        body_blocks: [{ id: "p1", type: "paragraph", text: "Server body Offline buffered edit." }],
        faqs: [],
        baseDraftVersion: 1,
      },
    });

    mockApi.listCategories.mockResolvedValue({ results: [] });
    mockApi.listAuthors.mockResolvedValue({ results: [] });
    mockApi.listTags.mockResolvedValue({ results: [] });
    mockApi.listAssets.mockResolvedValue({ results: [] });

    const serverArticle = {
      id: 55,
      slug: "server-slug",
      status: "DRAFT",
      content_type: "guide",
      working_revision: {
        id: 66,
        draft_version: 1,
        title: "Server Title",
        proposed_slug: "server-slug",
        description: "Summary",
        body_blocks: [{ id: "p1", type: "paragraph", text: "Server body" }],
        faqs: [],
        workflow_status: "DRAFT",
        is_frozen: false,
      },
    };

    const delayedLoadDef = deferred();
    let getCount = 0;
    mockApi.getArticle.mockImplementation(() => {
      getCount += 1;
      if (getCount <= 2) return Promise.resolve(serverArticle);
      return delayedLoadDef.promise;
    });
    mockApi.saveRevision.mockImplementation(async (_artId, _revId, payload) => ({
      ...serverArticle.working_revision,
      draft_version: 2,
      body_blocks: payload.body_blocks,
    }));

    const { rerender } = render(
      <React.StrictMode>
        <ArticleEditorV2 user={WRITER} articleId="55" />
      </React.StrictMode>
    );

    const restoreBtn = await screen.findByRole("button", { name: /Restore Unsynced Draft/i });
    const nonceBefore = Number(screen.getByTestId("stub-sync-nonce").textContent);

    fireEvent.click(restoreBtn);

    expect(screen.getByTestId("stub-body").textContent).toBe("Server body Offline buffered edit.");
    expect(Number(screen.getByTestId("stub-sync-nonce").textContent)).toBeGreaterThan(nonceBefore);
    expect(screen.queryByRole("button", { name: /Restore Unsynced Draft/i })).toBeNull();

    // Trigger a competing async loadWorkbench({ forceFormSync: true }) and resolve it AFTER restore
    rerender(
      <React.StrictMode>
        <ArticleEditorV2 user={WRITER} articleId={55} />
      </React.StrictMode>
    );
    await act(async () => {
      delayedLoadDef.resolve(serverArticle);
      await Promise.resolve();
    });

    // Must NOT overwrite restored content or re-open banner
    expect(screen.getByTestId("stub-body").textContent).toBe("Server body Offline buffered edit.");
    expect(screen.queryByRole("button", { name: /Restore Unsynced Draft/i })).toBeNull();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Save Draft/i }));
    });

    expect(mockApi.saveRevision).toHaveBeenCalledTimes(1);
    expect(mockApi.saveRevision.mock.calls[0][2].body_blocks[0].text).toBe("Server body Offline buffered edit.");
  });
});
