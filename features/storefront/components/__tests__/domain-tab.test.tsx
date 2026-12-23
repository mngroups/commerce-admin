import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { StorefrontPageData } from "@/features/storefront/schema";
import { SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { VIEW } from "@/test-utils/fixtures/storefront";
import { renderShop } from "@/test-utils/render-shop";

const getShopPlanAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({ getShopPlanAction }));
const { DomainTab } = await import("../domain-tab");

const data = (over: Partial<StorefrontPageData> = {}, allowed = true): StorefrontPageData => ({
  view: { ...VIEW, custom_domain_allowed: allowed },
  media: {},
  store: { preview_origin: "https://toko-1.omza.mngroup.id", public_url: "https://toko1.id" },
  custom_domain: "toko1.id",
  ...over,
});

describe("DomainTab", () => {
  beforeEach(() => getShopPlanAction.mockResolvedValue(SHOP_PLAN));

  it("shows the platform address and copies it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    renderShop(<DomainTab data={data()} />);
    expect(screen.getByText("toko-1.omza.mngroup.id")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Salin alamat" }));
    expect(writeText).toHaveBeenCalledWith("https://toko-1.omza.mngroup.id");
  });

  it("explains the CNAME for a custom domain", () => {
    renderShop(<DomainTab data={data()} />);
    expect(screen.getByText("toko1.id")).toBeInTheDocument();
    expect(
      screen.getByText(/Arahkan CNAME domain ini ke cname.vercel-dns.com/)
    ).toBeInTheDocument();
  });

  it("points to Pengaturan when no domain is set", () => {
    renderShop(<DomainTab data={data({ custom_domain: null })} />);
    expect(screen.getByRole("link", { name: /Pengaturan → Profil toko/ })).toHaveAttribute(
      "href",
      "/pengaturan/toko"
    );
  });

  it("names the plan with an own domain, and keeps showing one that still works", async () => {
    renderShop(<DomainTab data={data({}, false)} />);
    expect(
      await screen.findByText(
        "Domain sendiri tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("toko1.id")).toBeInTheDocument();
    expect(screen.queryByText(/CNAME/)).not.toBeInTheDocument();
  });

  it("says so when the store host is not configured", () => {
    renderShop(<DomainTab data={data({ store: null })} />);
    expect(screen.getByText("Alamat toko belum dikonfigurasi")).toBeInTheDocument();
  });
});
