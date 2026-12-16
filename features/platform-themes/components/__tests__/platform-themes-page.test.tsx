import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PLATFORM_THEME } from "@/test-utils/fixtures/platform-themes";
import { renderShop } from "@/test-utils/render-shop";

const actions = { listPlatformThemesAction: vi.fn() };
vi.mock("../../actions/platform-themes.actions", () => actions);
let mobile = false;
vi.mock("@mono/hooks", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks")>()),
  useIsMobile: () => mobile,
}));

const { PlatformThemesPage } = await import("../platform-themes-page");

describe("PlatformThemesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mobile = false;
    actions.listPlatformThemesAction.mockResolvedValue([PLATFORM_THEME]);
  });

  it("lists themes with a detail button and an import link", async () => {
    renderShop(<PlatformThemesPage />);
    const row = (await screen.findByText("Toko Ani")).closest("tr") as HTMLElement;
    expect(within(row).getByText("toko-ani")).toBeInTheDocument();
    expect(within(row).getAllByText("1 toko")).toHaveLength(2);
    expect(within(row).getByText("16 Des 2026")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Aksi" })).toBeInTheDocument();
    expect(within(row).getByRole("link", { name: "Lihat detail Toko Ani" })).toHaveAttribute(
      "href",
      "/platform/tema/toko-ani"
    );
    expect(screen.getByRole("link", { name: "Impor tema" })).toHaveAttribute(
      "href",
      "/platform/tema/impor"
    );
  });

  it("still lists a theme whose format is too old to show", async () => {
    actions.listPlatformThemesAction.mockResolvedValue([{ ...PLATFORM_THEME, look: null }]);
    renderShop(<PlatformThemesPage />);
    expect(await screen.findByText("Format lama, impor versi baru")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat detail toko-ani" })).toBeInTheDocument();
  });

  it("says when there are none, and retries after an error", async () => {
    actions.listPlatformThemesAction.mockRejectedValueOnce(new Error("down")).mockResolvedValue([]);
    renderShop(<PlatformThemesPage />);
    await userEvent.setup().click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Belum ada tema khusus")).toBeInTheDocument();
  });

  it("uses cards on mobile", async () => {
    mobile = true;
    renderShop(<PlatformThemesPage />);
    expect(await screen.findByText("Versi 2 · akses 1 toko · dipakai 1 toko")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat detail Toko Ani" })).toBeInTheDocument();
  });
});
