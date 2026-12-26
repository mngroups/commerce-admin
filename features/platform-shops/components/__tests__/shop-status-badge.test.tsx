import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ShopStatusBadge } from "../shop-status-badge";

describe("ShopStatusBadge", () => {
  it.each([
    ["active", null, "Aktif"],
    ["suspended", "operator", "Nonaktif — operator"],
    ["suspended", "overdue", "Nonaktif — telat bayar"],
    ["suspended", "ended", "Nonaktif — langganan berakhir"],
    ["suspended", null, "Nonaktif"],
  ] as const)("says %s (%s) as %s", (status, reason, label) => {
    render(<ShopStatusBadge status={status} reason={reason} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
