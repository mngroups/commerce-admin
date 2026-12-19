import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PrintButton } from "../print-button";

describe("PrintButton", () => {
  it("opens the print dialog", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    render(<PrintButton />);
    await userEvent.click(screen.getByRole("button", { name: "Cetak" }));
    expect(print).toHaveBeenCalled();
  });
});
