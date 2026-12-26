import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PLAN_VIEWS } from "@/test-utils/fixtures/platform-plans";
import { renderShop } from "@/test-utils/render-shop";

const listPlansAction = vi.fn();
vi.mock("@/features/platform-shops/actions/platform-shops.actions", () => ({ listPlansAction }));

const { PlansPage } = await import("../plans-page");

const row = (name: string) => screen.getByRole("row", { name: new RegExp(name) });

describe("PlansPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listPlansAction.mockResolvedValue(PLAN_VIEWS);
  });

  it("lists each plan with prices, shops, badge, sale status and an Aksi column", async () => {
    renderShop(<PlansPage />);
    await screen.findByRole("columnheader", { name: "Aksi" });
    const tumbuh = within(row("Omza Tumbuh"));
    expect(tumbuh.getByText("Direkomendasikan")).toBeInTheDocument();
    expect(tumbuh.getByText("Rp 549.000")).toBeInTheDocument();
    expect(tumbuh.getByText("Rp 5.490.000")).toBeInTheDocument();
    expect(tumbuh.getByText("mulai Rp 3.500.000")).toBeInTheDocument();
    expect(tumbuh.getByText("2")).toBeInTheDocument();
    expect(tumbuh.getByText("Dijual")).toBeInTheDocument();
    expect(tumbuh.getByRole("link", { name: "Lihat detail Omza Tumbuh" })).toHaveAttribute(
      "href",
      "/platform/paket/tumbuh"
    );
    const multi = within(row("Omza Multi-channel"));
    expect(multi.getByText("mulai Rp 1.500.000")).toBeInTheDocument();
    expect(multi.getByText("Di proposal")).toBeInTheDocument();
    expect(multi.getByText("Tidak dijual")).toBeInTheDocument();
  });

  it("offers a retry when the list fails", async () => {
    listPlansAction.mockRejectedValueOnce(new Error("x"));
    renderShop(<PlansPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Omza Mulai")).toBeInTheDocument();
  });
});
