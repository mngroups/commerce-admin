import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { waitForModalClosed } from "@/test-utils/modal";

import { isMonexaSearch, MonexaEgg, MonexaHello, PoweredBy } from "../brand";

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];
const press = (keys: string[], target: Element | Window = window) =>
  act(() => {
    for (const key of keys) fireEvent.keyDown(target, { key });
  });

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_APP_VERSION", "0.1.0"));
afterEach(() => vi.unstubAllEnvs());

describe("PoweredBy", () => {
  it("credits Monexa with its mark and the app version", () => {
    render(<PoweredBy />);
    const credit = screen.getByText(/powered by/i).closest("p") as HTMLElement;
    // The mark is decoration: the word "Monexa" next to it carries the name.
    expect(credit.querySelector("img")).toHaveAttribute("src", "/brand/monexa-mark.png");
    expect(credit).toHaveTextContent("powered by Monexa · v0.1.0");
  });
});

describe("isMonexaSearch", () => {
  it("matches the name in any case, with spaces around it", () => {
    expect(isMonexaSearch(" MoNexa ")).toBe(true);
    expect(isMonexaSearch("monexa shop")).toBe(false);
    expect(isMonexaSearch("")).toBe(false);
  });
});

describe("MonexaHello", () => {
  it("waves from behind the scenes", () => {
    render(<MonexaHello />);
    expect(screen.getByRole("img", { name: "Monexa" })).toBeInTheDocument();
    expect(screen.getByText(/di balik layar/)).toBeInTheDocument();
  });
});

describe("MonexaEgg", () => {
  const info = vi.spyOn(console, "info").mockImplementation(() => {});
  beforeEach(() => info.mockClear());

  it("opens the Monexa card on the Konami code, and closes", async () => {
    render(<MonexaEgg />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    press(KONAMI);
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByRole("img", { name: "Monexa digital solutions" })).toHaveAttribute(
      "src",
      "/brand/monexa-logo.png"
    );
    expect(dialog.getByText(/v0\.1\.0/)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "Tutup" }));
    await waitForModalClosed();
  });

  it("starts over after a wrong key and still opens on a clean run", async () => {
    render(<MonexaEgg />);
    press(["ArrowUp", "ArrowUp", "x", ...KONAMI.slice(2)]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    press(KONAMI);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("ignores keys typed into a field", () => {
    render(
      <>
        <input aria-label="Cari" />
        <MonexaEgg />
      </>
    );
    press(KONAMI, screen.getByRole("textbox", { name: "Cari" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("greets developers in the console once", async () => {
    vi.resetModules();
    const fresh = await import("../brand");
    const { unmount } = render(<fresh.MonexaEgg />);
    unmount();
    render(<fresh.MonexaEgg />);
    expect(info).toHaveBeenCalledTimes(1);
    expect(String(info.mock.calls[0]?.[0])).toContain("Monexa");
  });
});
