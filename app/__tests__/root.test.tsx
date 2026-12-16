import { render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

const resolveLandingRoute = vi.fn();
vi.mock("@/lib/permissions/server", () => ({ resolveLandingRoute }));
const getPageTheme = vi.fn();
vi.mock("@/lib/org-theme", () => ({ getPageTheme }));

const { default: Home } = await import("../page");
const { default: RootLayout } = await import("../layout");
const { Providers } = await import("../providers");

describe("/ (landing)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("redirects to the first reachable menu entry", async () => {
    resolveLandingRoute.mockResolvedValue("/example");
    await Home();
    expect(redirect).toHaveBeenCalledWith("/example");
  });

  it("offers logout when nothing is reachable", async () => {
    resolveLandingRoute.mockResolvedValue(null);
    render(await Home());
    expect(screen.getByText("Akses dibatasi")).toBeInTheDocument();
  });
});

describe("RootLayout", () => {
  it("renders plain <html> for the default theme", async () => {
    getPageTheme.mockResolvedValue({ dark: false, heroColor: null, tokens: {} });
    const { props } = await RootLayout({ children: <p>child</p> });
    expect(props).toMatchObject({ lang: "id", className: undefined, style: {} });
  });

  it("puts the organization's mode and colors on <html>", async () => {
    const tokens = { "--primary": "#e11d48" };
    getPageTheme.mockResolvedValue({ dark: true, heroColor: "#e11d48", tokens });
    const { props } = await RootLayout({ children: <p>child</p> });
    expect(props).toMatchObject({ className: "dark", style: tokens });
  });
});

describe("Providers", () => {
  it("renders children inside the app providers", () => {
    render(
      <Providers>
        <p>child</p>
      </Providers>
    );
    expect(screen.getByText("child")).toBeInTheDocument();
  });
});
