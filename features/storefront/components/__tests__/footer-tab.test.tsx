import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { fakeEditor } from "@/test-utils/fixtures/editor";
import { DRAFT } from "@/test-utils/fixtures/storefront";

import { FooterTab } from "../footer-tab";

const user = userEvent.setup();

describe("FooterTab", () => {
  it("normalises a 08 WhatsApp number to 62", async () => {
    const editor = fakeEditor();
    render(<FooterTab editor={editor} />);
    await user.type(screen.getByLabelText("WhatsApp"), "0812345678901");
    expect(editor.setFooter).toHaveBeenLastCalledWith({
      socials: expect.objectContaining({ whatsapp: "62812345678901" }),
    });
    expect(screen.queryByText("Nomor WhatsApp tidak valid")).not.toBeInTheDocument();
  });

  it("flags a WhatsApp number that cannot be one", async () => {
    render(<FooterTab editor={fakeEditor()} />);
    await user.type(screen.getByLabelText("WhatsApp"), "123");
    expect(screen.getByText("Nomor WhatsApp tidak valid")).toBeInTheDocument();
  });

  it("stores a cleared field as absent", async () => {
    const config = structuredClone(DRAFT);
    config.footer.socials = { instagram: "omza.id", tiktok: "omza" };
    const editor = fakeEditor(config);
    render(<FooterTab editor={editor} />);
    await user.clear(screen.getByLabelText("Instagram"));
    const socials = vi.mocked(editor.setFooter).mock.lastCall?.[0].socials;
    expect(socials).toEqual({ tiktok: "omza" });
    expect(socials && "instagram" in socials).toBe(false);
  });

  it("edits the about text and the payment logos", async () => {
    const editor = fakeEditor();
    render(<FooterTab editor={editor} />);
    await user.type(screen.getByLabelText("Tentang toko"), "A");
    expect(editor.setFooter).toHaveBeenLastCalledWith({ about: "A" });
    await user.click(screen.getByRole("switch", { name: "Tampilkan logo pembayaran" }));
    expect(editor.setFooter).toHaveBeenLastCalledWith({
      show_payment_logos: !DRAFT.footer.show_payment_logos,
    });
  });
});
