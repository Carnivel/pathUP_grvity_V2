import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import IntegrationsWorkspace from "./IntegrationsWorkspace";
import { studioApi } from "@/lib/studioApi";

vi.mock("@/lib/studioApi", () => ({
  studioApi: {
    getMeilisearchStatus: vi.fn().mockResolvedValue({ meilisearch: { connected: true }, jobs: [] }),
    listIntegrationOutbox: vi.fn().mockResolvedValue({ counts: {}, events: [] }),
    listWebhooks: vi.fn().mockResolvedValue({ supported_events: [], endpoints: [], recent_deliveries: [] }),
  },
}));

it("filters the connections without losing the selected service and opens the existing webhook controls", async () => {
  render(<IntegrationsWorkspace />);
  const connections = screen.getByRole("region", { name: "Connections" });
  const search = within(connections).getByRole("searchbox", { name: "Search services" });
  const count = () => within(connections).getAllByRole("listitem").length;

  expect(count()).toBe(5);
  fireEvent.change(search, { target: { value: "missing" } });
  expect(screen.getByRole("heading", { name: "College search" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(count()).toBe(5);
  fireEvent.change(search, { target: { value: "webhook" } });
  expect(count()).toBe(1);
  fireEvent.click(within(connections).getByRole("button", { name: /Webhooks/ }));
  expect(await screen.findByRole("heading", { name: "Configured Webhook Endpoints" })).toBeTruthy();
  expect(search.value).toBe("webhook");
});

it("replaces demo metrics with live status when testing the connection", async () => {
  render(<IntegrationsWorkspace />);
  expect(screen.getByText("84 ms")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Test connection" }));
  expect(await screen.findByText("Test passed")).toBeTruthy();
  expect(studioApi.getMeilisearchStatus).toHaveBeenCalledTimes(1);
  expect(screen.getAllByText("Not measured")).toHaveLength(5);
  expect(screen.queryByText("84 ms")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Edit settings" }));
  expect(screen.getByRole("button", { name: "Rebuild Colleges Index (Atomic Swap)" })).toBeTruthy();
});

it("keeps cache revalidation and the publishing queue accessible", async () => {
  render(<IntegrationsWorkspace />);
  fireEvent.click(screen.getByRole("button", { name: /Page cache/ }));
  expect(screen.getByRole("button", { name: "Purge Selected Public Paths" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Delivery activity" }));
  expect(await screen.findByRole("heading", { name: "Delivery activity" })).toBeTruthy();
  expect(studioApi.listIntegrationOutbox).toHaveBeenCalled();
});
