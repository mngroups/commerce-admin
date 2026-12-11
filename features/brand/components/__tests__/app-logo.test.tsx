import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AppLogo, OMZA_LOGO, OMZA_LOGO_DARK } from "../app-logo";

const COMPANY = "https://auth.test/branding/orgs/pt/logo";

function imgs(container: HTMLElement) {
  return [...container.querySelectorAll("img")];
}

function expectOmza(container: HTMLElement) {
  const [light, dark, ...rest] = imgs(container);
  expect(rest).toHaveLength(0);
  expect(light).toHaveAttribute("src", OMZA_LOGO);
  expect(light).toHaveAttribute("alt", "Omza");
  expect(light).toHaveClass("dark:hidden");
  expect(dark).toHaveAttribute("src", OMZA_LOGO_DARK);
  expect(dark).toHaveClass("hidden", "dark:block");
}

describe("AppLogo", () => {
  it("shows the Omza logo, light and dark, without a company logo", () => {
    const { container } = render(<AppLogo companyLogoUrl={null} className="h-7" />);
    expectOmza(container);
    for (const img of imgs(container)) expect(img).toHaveClass("h-7");
  });

  it("shows the company logo, light and dark, when there is one", () => {
    const { container } = render(<AppLogo companyLogoUrl={COMPANY} className="h-7" />);
    const [light, dark] = imgs(container);
    expect(imgs(container)).toHaveLength(2);
    expect(light).toHaveAttribute("src", COMPANY);
    expect(light).toHaveAttribute("alt", "Logo perusahaan");
    expect(light).toHaveClass("h-7", "dark:hidden");
    expect(dark).toHaveAttribute("src", `${COMPANY}?variant=dark`);
    expect(dark).toHaveClass("h-7", "hidden", "dark:block");
  });

  it("keeps the default company logo in dark mode when the dark variant fails", () => {
    const { container } = render(<AppLogo companyLogoUrl={COMPANY} />);
    fireEvent.error(imgs(container)[1]);
    expect(imgs(container)).toHaveLength(1);
    expect(imgs(container)[0]).toHaveAttribute("src", COMPANY);
    expect(imgs(container)[0]).not.toHaveClass("dark:hidden");
  });

  it("falls back to the Omza logo when the company logo can't load", () => {
    const { container } = render(<AppLogo companyLogoUrl={COMPANY} />);
    fireEvent.error(imgs(container)[0]);
    expectOmza(container);
  });

  describe("a company logo that already failed before hydration", () => {
    afterEach(() => vi.restoreAllMocks());

    it("falls back once mounted, even though no error event reaches React", () => {
      vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
      vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);
      const { container } = render(<AppLogo companyLogoUrl={COMPANY} />);
      expectOmza(container);
    });

    it("drops only the dark variant when it failed before hydration", () => {
      vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
      vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockImplementation(function (
        this: HTMLImageElement
      ) {
        return this.src.endsWith("variant=dark") ? 0 : 120;
      });
      const { container } = render(<AppLogo companyLogoUrl={COMPANY} />);
      expect(imgs(container)).toHaveLength(1);
      expect(imgs(container)[0]).toHaveAttribute("src", COMPANY);
    });

    it("keeps a company logo that loaded before hydration", () => {
      vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
      vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(120);
      const { container } = render(<AppLogo companyLogoUrl={COMPANY} />);
      expect(imgs(container).map((img) => img.getAttribute("src"))).toEqual([
        COMPANY,
        `${COMPANY}?variant=dark`,
      ]);
    });
  });
});
