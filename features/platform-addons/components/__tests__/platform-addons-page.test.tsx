import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ADDON, OPERATOR_PURCHASE } from "@/test-utils/fixtures/addon";
import { renderShop } from "@/test-utils/render-shop";

const actions = {
  listQueueAction: vi.fn(),
  listCatalogAction: vi.fn(),
};
vi.mock("../../actions/platform-addons.actions", () => actions);

const { PlatformAddonsPage } = await import("../platform-addons-page");
const user = () => userEvent.setup({ pointerEventsCheck: 0 });

describe("PlatformAddonsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.listQueueAction.mockResolvedValue({ items: [OPERATOR_PURCHASE], total: 1 });
    actions.listCatalogAction.mockResolvedValue([ADDON, { ...ADDON, id: "a2", active: false }]);
  });

  it("queue defaults to Antre + Dikerjakan and links each order", async () => {
    renderShop(<PlatformAddonsPage />);
    const row = (await screen.findByText("Kopi Senja")).closest("tr") as HTMLElement;
    expect(actions.listQueueAction).toHaveBeenCalledWith({
      page: 1,
      page_size: 20,
      status: "queued,in_progress",
    });
    expect(within(row).getByText("Setup Iklan Meta")).toBeInTheDocument();
    expect(within(row).getByText("Antre")).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: /lihat detail/i })).toHaveAttribute(
      "href",
      "/platform/add-ons/p1"
    );
    await user().click(screen.getByRole("combobox", { name: /status/i }));
    await user().click(await screen.findByRole("option", { name: "Selesai" }));
    await waitFor(() =>
      expect(actions.listQueueAction).toHaveBeenLastCalledWith({
        page: 1,
        page_size: 20,
        status: "done",
      })
    );
    expect(window.location.search).toBe("?status=done");
  });

  it("Katalog lists every add-on with an Ubah link", async () => {
    window.history.replaceState(null, "", "/?tab=katalog");
    renderShop(<PlatformAddonsPage />);
    const rows = await screen.findAllByRole("link", { name: /ubah/i });
    expect(rows.map((r) => r.getAttribute("href"))).toEqual([
      "/platform/add-ons/katalog/a1",
      "/platform/add-ons/katalog/a2",
    ]);
    expect(screen.getAllByText("Rp 750.000")).toHaveLength(2);
    expect(screen.getByText("Tidak aktif")).toBeInTheDocument();
    const name = screen.getAllByText("Setup Iklan Meta")[0]!.closest("td") as HTMLElement;
    expect(name.querySelector('[data-color="blue"]')).not.toBeNull();
    expect(screen.getByRole("link", { name: /tambah add-on/i })).toHaveAttribute(
      "href",
      "/platform/add-ons/katalog/baru"
    );
    expect(actions.listQueueAction).not.toHaveBeenCalled();
  });
});
