import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { StorefrontPageData } from "@/features/storefront/schema";
import { VIEW } from "@/test-utils/fixtures/storefront";

import { DomainTab } from "../domain-tab";

const data = (over: Partial<StorefrontPageData> = {}, allowed = true): StorefrontPageData => ({
  view: { ...VIEW, custom_domain_allowed: allowed },
  media: {},
  store: { preview_origin: "https://toko-1.omza.mngroup.id", public_url: "https://toko1.id" },
  custom_domain: "toko1.id",
  ...over,
});

describe("DomainTab", () => {
  it("shows the platform address and copies it", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<DomainTab data={data()} />);
    expect(screen.getByText("toko-1.omza.mngroup.id")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Salin alamat" }));
    expect(writeText).toHaveBeenCalledWith("https://toko-1.omza.mngroup.id");
  });

  it("explains the CNAME for a custom domain", () => {
    render(<DomainTab data={data()} />);
    expect(screen.getByText("toko1.id")).toBeInTheDocument();
    expect(
      screen.getByText(/Arahkan CNAME domain ini ke cname.vercel-dns.com/)
    ).toBeInTheDocument();
  });

  it("points to Pengaturan when no domain is set", () => {
    render(<DomainTab data={data({ custom_domain: null })} />);
    expect(screen.getByRole("link", { name: /Pengaturan → Toko/ })).toHaveAttribute(
      "href",
      "/pengaturan"
    );
  });

  it("shows the upgrade note when the plan has no custom domain", () => {
    render(<DomainTab data={data({}, false)} />);
    expect(screen.getByText("Domain sendiri tersedia di paket lebih tinggi.")).toBeInTheDocument();
    expect(screen.queryByText(/CNAME/)).not.toBeInTheDocument();
  });

  it("says so when the store host is not configured", () => {
    render(<DomainTab data={data({ store: null })} />);
    expect(screen.getByText("Alamat toko belum dikonfigurasi")).toBeInTheDocument();
  });
});
