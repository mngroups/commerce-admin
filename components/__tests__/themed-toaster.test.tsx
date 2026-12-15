import { act, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const Toaster = vi.fn((_props: { theme: string }) => null);
vi.mock("@mono/ui", () => ({ Toaster }));
const { ThemedToaster } = await import("../themed-toaster");

it("follows the mode on <html>, also when it changes later", async () => {
  render(<ThemedToaster />);
  expect(Toaster.mock.lastCall?.[0].theme).toBe("light");
  await act(async () => document.documentElement.classList.add("dark"));
  expect(Toaster.mock.lastCall?.[0].theme).toBe("dark");
  await act(async () => document.documentElement.classList.remove("dark"));
  expect(Toaster.mock.lastCall?.[0].theme).toBe("light");
});
