import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PLATFORM_SHOP } from "@/test-utils/fixtures/shop";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

const actions = { getPlatformShopAction: vi.fn(), deletePlatformShopAction: vi.fn() };
vi.mock("../../actions/platform-shops.actions", () => actions);

const { DangerZoneCard } = await import("../danger-zone-card");
const { platformShopKey, usePlatformShop } = await import("../../hooks/use-platform-shop");

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const DELETED = { deleted: true, removed_members: 1, domain: null };
const DETAIL_KEY = platformShopKey("s1", "s1");

/** The card as the detail page mounts it: the shop comes from the detail query. */
function Harness() {
  const { data } = usePlatformShop("s1");
  return data ? <DangerZoneCard shop={data} /> : null;
}

async function openDialog() {
  await user().click(await screen.findByRole("button", { name: "Hapus toko" }));
  return screen.findByRole("dialog");
}

const field = (dialog: HTMLElement) =>
  within(dialog).getByRole("textbox", { name: "Ketik toko-contoh untuk mengonfirmasi" });
const submit = (dialog: HTMLElement) => within(dialog).getByRole("button", { name: /Hapus toko/ });

async function confirm(dialog: HTMLElement) {
  await user().type(field(dialog), "toko-contoh");
  await user().click(submit(dialog));
}

describe("DeleteShopModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.getPlatformShopAction.mockResolvedValue(PLATFORM_SHOP);
    actions.deletePlatformShopAction.mockResolvedValue(ok(DELETED));
  });

  it("says what is lost, and waits for the exact slug", async () => {
    renderShop(<Harness />);
    const dialog = await openDialog();
    expect(
      within(dialog).getByText(
        "Produk, stok, kategori, saluran penjualan, langganan, tampilan toko, dan akses staf toko ini akan dihapus permanen."
      )
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText("Orang yang hanya punya akses ke toko ini kehilangan akses Omza.")
    ).toBeInTheDocument();
    expect(submit(dialog)).toBeDisabled();
    await user().type(field(dialog), "toko-conto");
    expect(submit(dialog)).toBeDisabled();
    await user().type(field(dialog), "h");
    expect(submit(dialog)).toBeEnabled();
    await user().type(field(dialog), "x");
    expect(submit(dialog)).toBeDisabled();
    expect(actions.deletePlatformShopAction).not.toHaveBeenCalled();
  });

  it("starts empty every time it is opened", async () => {
    renderShop(<Harness />);
    const dialog = await openDialog();
    await user().type(field(dialog), "toko");
    await user().click(within(dialog).getByRole("button", { name: "Batal" }));
    await waitForModalClosed();
    // The card's button: the dialog's own comes later in the document.
    await user().click(screen.getAllByRole("button", { name: "Hapus toko", hidden: true })[0]);
    await waitFor(() => expect(field(screen.getByRole("dialog"))).toHaveValue(""));
  });

  it("goes back to the list without reading the deleted shop again", async () => {
    const { qc, unmount } = renderShop(<Harness />);
    qc.setQueryData(["shop", "s1", "platform-shops", { page: 1 }], { items: [], total: 0 });
    await confirm(await openDialog());
    expect(await screen.findByText("Toko dihapus")).toBeInTheDocument();
    expect(actions.deletePlatformShopAction).toHaveBeenCalledWith("s1", "toko-contoh");
    expect(useRouter().push).toHaveBeenCalledWith("/platform/toko");
    expect(screen.queryByText(/dari Vercel/)).not.toBeInTheDocument();
    expect(qc.getQueryState(["shop", "s1", "platform-shops", { page: 1 }])?.isInvalidated).toBe(
      true
    );
    expect(actions.getPlatformShopAction).toHaveBeenCalledTimes(1);
    // Leaving the page drops what it knew about the shop.
    unmount();
    expect(qc.getQueryData(DETAIL_KEY)).toBeUndefined();
    expect(actions.getPlatformShopAction).toHaveBeenCalledTimes(1);
  });

  it("reminds the operator of the shop's own domain", async () => {
    actions.deletePlatformShopAction.mockResolvedValue(
      ok({ ...DELETED, domain: "toko.contoh.id" })
    );
    renderShop(<Harness />);
    await confirm(await openDialog());
    expect(
      await screen.findByText("Hapus juga domain toko.contoh.id dari Vercel.")
    ).toBeInTheDocument();
  });

  it("keeps the dialog open with the API's message when refused", async () => {
    const why = "Budi tidak bisa dikeluarkan dari toko: Tidak diizinkan. Toko belum dihapus.";
    actions.deletePlatformShopAction.mockResolvedValue(fail(why, 409));
    renderShop(<Harness />);
    const dialog = await openDialog();
    await confirm(dialog);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(why);
    expect(dialog).toHaveAttribute("data-state", "open");
    expect(useRouter().push).not.toHaveBeenCalled();
    // A 409 means the shop may have changed: read it again.
    await waitFor(() => expect(actions.getPlatformShopAction).toHaveBeenCalledTimes(2));
  });

  it("reads the shop again when it is already gone", async () => {
    actions.deletePlatformShopAction.mockResolvedValue(fail("Toko tidak ditemukan", 404));
    renderShop(<Harness />);
    const dialog = await openDialog();
    // A delete that finished after the client gave up: the second read finds nothing.
    actions.getPlatformShopAction.mockResolvedValue(null);
    await confirm(dialog);
    await waitFor(() => expect(actions.getPlatformShopAction).toHaveBeenCalledTimes(2));
  });

  it("cannot be closed or sent twice while deleting", async () => {
    let resolve: (value: unknown) => void = () => {};
    actions.deletePlatformShopAction.mockReturnValue(new Promise((r) => (resolve = r)));
    renderShop(<Harness />);
    const dialog = await openDialog();
    await confirm(dialog);
    await waitFor(() => expect(actions.deletePlatformShopAction).toHaveBeenCalled());
    await user().click(within(dialog).getByRole("button", { name: "Tutup" }));
    expect(within(dialog).getByRole("button", { name: "Batal" })).toBeDisabled();
    expect(submit(dialog)).toBeDisabled();
    await user().type(field(dialog), "{Enter}");
    expect(actions.deletePlatformShopAction).toHaveBeenCalledTimes(1);
    expect(dialog).toHaveAttribute("data-state", "open");
    resolve(ok(DELETED));
    await waitFor(() => expect(useRouter().push).toHaveBeenCalled());
    // Still closed to a second delete while the list page loads.
    expect(submit(dialog)).toBeDisabled();
  });
});
