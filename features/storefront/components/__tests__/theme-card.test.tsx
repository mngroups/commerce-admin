import { RadioGroup } from "@mono/ui";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { THEMES } from "@/test-utils/fixtures/storefront";

import { ThemeCard } from "../theme-card";

const [segar, elegan] = THEMES;

function show(props: Parameters<typeof ThemeCard>[0]) {
  render(
    <RadioGroup value={props.selected ? props.option.id : ""}>
      <ThemeCard {...props} />
    </RadioGroup>
  );
  return screen.getByRole("radio");
}

describe("ThemeCard", () => {
  it("names the theme and describes it", () => {
    const radio = show({ option: segar, selected: false });
    expect(radio).toHaveAccessibleName("Segar");
    expect(radio).toHaveAccessibleDescription(segar.description);
    expect(radio).toBeEnabled();
  });

  it("says why a locked theme cannot be picked", () => {
    const radio = show({ option: elegan, selected: false });
    expect(radio).toBeDisabled();
    expect(radio).toHaveAccessibleDescription(
      `${elegan.description} Tersedia di paket lebih tinggi`
    );
  });

  it("keeps a locked theme that is already in use selectable", () => {
    const radio = show({ option: elegan, selected: true });
    expect(radio).toBeEnabled();
    expect(radio).toBeChecked();
  });

  it("draws the sample in the theme's own palette", () => {
    show({ option: elegan, selected: false });
    expect(screen.getByTestId("theme-sample-elegan")).toHaveStyle({
      background: elegan.palette.background,
    });
  });
});
