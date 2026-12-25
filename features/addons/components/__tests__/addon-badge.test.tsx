import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ADDON_COLORS, ADDON_ICONS } from "../../schema";
import { AddonBadge } from "../addon-badge";

describe("AddonBadge", () => {
  it.each(ADDON_ICONS)("renders an icon for %s", (icon) => {
    const { container } = render(<AddonBadge icon={icon} color="teal" />);
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it.each(ADDON_COLORS)("marks the colour %s", (color) => {
    const { container } = render(<AddonBadge icon="sparkles" color={color} />);
    expect(container.querySelector(`[data-color="${color}"]`)).not.toBeNull();
  });
});
