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
      `${elegan.description} Tersedia di paket Omza Tumbuh`
    );
  });

  it("points a theme no plan unlocks to the team", () => {
    const radio = show({ option: { ...elegan, unlocked_by: null }, selected: false });
    expect(radio).toBeDisabled();
    expect(radio).toHaveAccessibleDescription(
      `${elegan.description} Hubungi tim Omza untuk naik paket.`
    );
  });

  it("warns that a theme in use outside the plan cannot be picked again later", () => {
    const radio = show({ option: { ...elegan, locked: false }, selected: false });
    expect(radio).toBeEnabled();
    expect(radio).toHaveAccessibleDescription(
      `${elegan.description} Tidak termasuk paketmu. Setelah kamu menerbitkan tema lain, tema ini tidak bisa dipilih lagi.`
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
