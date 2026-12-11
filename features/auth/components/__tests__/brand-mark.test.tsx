import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { OMZA_LOGO } from "@/features/brand/components/app-logo";

import { BrandMark } from "../brand-mark";

describe("BrandMark", () => {
  it("centres the company logo at the top of the auth card", () => {
    const logo = "https://auth.test/branding/orgs/pt/logo";
    const { container } = render(<BrandMark logoUrl={logo} />);
    expect(container.firstElementChild).toHaveClass("flex", "justify-center");
    expect(container.querySelector("img")).toHaveAttribute("src", logo);
  });

  it("shows the Omza logo without a company logo", () => {
    const { container } = render(<BrandMark logoUrl={null} />);
    expect(container.querySelector("img")).toHaveAttribute("src", OMZA_LOGO);
  });
});
