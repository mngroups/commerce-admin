import { screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";

/**
 * vaul keeps a closed DynamicModal mounted (its exit animation never ends in jsdom), and the
 * page behind it stays aria-hidden. Wait for no *open* dialog; afterwards query the page with
 * `{ hidden: true }`.
 */
export async function waitForModalClosed() {
  await waitFor(() =>
    expect(
      screen.queryAllByRole("dialog", { hidden: true }).filter((d) => d.dataset.state === "open")
    ).toHaveLength(0)
  );
}
