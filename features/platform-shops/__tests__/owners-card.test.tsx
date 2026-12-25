import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys, contractNestedKeys } from "@/test-utils/contract";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

import {
  addedOwnerSchema,
  ownerListSchema,
  ownerSchema,
  removedOwnerSchema,
} from "../owner-schema";

const actions = {
  listShopOwnersAction: vi.fn(),
  addShopOwnerAction: vi.fn(),
  removeShopOwnerAction: vi.fn(),
};
vi.mock("../actions/shop-owners.actions", () => actions);

const { OwnersCard } = await import("../components/owners-card");

const BUDI = {
  user_id: "u1",
  name: "Budi",
  email: "budi@contoh.id",
  active: true,
  shop_count: 2,
};
const SITI = {
  user_id: "u2",
  name: "Siti",
  email: "siti@contoh.id",
  active: false,
  shop_count: 1,
};
const NOTE =
  "Kalau orang ini sudah punya akses semua toko, aksesnya akan dibatasi ke toko ini saja.";

const user = () => userEvent.setup({ pointerEventsCheck: 0 });
const card = () => screen.findByRole("region", { name: "Pemilik" });
const render = () => renderShop(<OwnersCard shopId="s9" />);

async function fillAndSave(email: string, name: string) {
  await user().click(await within(await card()).findByRole("button", { name: "Tambah pemilik" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByText(NOTE)).toBeInTheDocument();
  await user().type(dialog.getByRole("textbox", { name: "Email" }), email);
  await user().type(dialog.getByRole("textbox", { name: "Nama" }), name);
  const save = dialog.getByRole("button", { name: "Simpan" });
  await waitFor(() => expect(save).toBeEnabled());
  await user().click(save);
}

describe("OwnersCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/platform/toko/s9");
    actions.listShopOwnersAction.mockResolvedValue({ items: [BUDI, SITI] });
  });

  it("lists the owners with status and shop count", async () => {
    render();
    const rows = await within(await card()).findAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Budi")).toBeInTheDocument();
    expect(within(rows[0]).getByText("budi@contoh.id")).toBeInTheDocument();
    expect(within(rows[0]).getByText("Aktif")).toBeInTheDocument();
    expect(within(rows[0]).getByText("2 toko")).toBeInTheDocument();
    expect(within(rows[0]).getByRole("button", { name: "Cabut" })).toBeInTheDocument();
    expect(within(rows[1]).getByText("Nonaktif")).toBeInTheDocument();
    expect(actions.listShopOwnersAction).toHaveBeenCalledWith("s9");
  });

  it("says when the shop has no owner", async () => {
    actions.listShopOwnersAction.mockResolvedValue({ items: [] });
    render();
    expect(await screen.findByText("Toko ini belum punya pemilik")).toBeInTheDocument();
  });

  it("says when the list cannot be read", async () => {
    actions.listShopOwnersAction.mockRejectedValue(new Error("x"));
    render();
    expect(await screen.findByText("Gagal memuat pemilik")).toBeInTheDocument();
  });

  it("shows a new account's password once", async () => {
    actions.addShopOwnerAction.mockResolvedValue(
      ok({ owner: BUDI, temporary_password: "Rahasia-123" })
    );
    render();
    await fillAndSave("budi@contoh.id", "Budi");
    expect(await screen.findByText("Rahasia-123")).toBeInTheDocument();
    expect(screen.getByText("Password sementara Budi")).toBeInTheDocument();
    expect(actions.addShopOwnerAction).toHaveBeenCalledWith("s9", {
      email: "budi@contoh.id",
      name: "Budi",
    });
    await waitFor(() => expect(actions.listShopOwnersAction).toHaveBeenCalledTimes(2));

    await user().click(screen.getByRole("button", { name: "Selesai" }));
    await waitForModalClosed();
    await user().click(screen.getByRole("button", { name: "Tambah pemilik", hidden: true }));
    expect(await screen.findByRole("textbox", { name: "Email" })).toHaveValue("");
    expect(screen.queryByText("Rahasia-123")).not.toBeInTheDocument();
  });

  it("cannot be closed while saving, so the password is not lost", async () => {
    let resolve: (value: unknown) => void = () => {};
    actions.addShopOwnerAction.mockReturnValue(new Promise((r) => (resolve = r)));
    render();
    await fillAndSave("budi@contoh.id", "Budi");
    const dialog = screen.getByRole("dialog");
    await user().click(within(dialog).getByRole("button", { name: "Tutup" }));
    expect(within(dialog).getByRole("button", { name: "Batal" })).toBeDisabled();
    expect(dialog).toHaveAttribute("data-state", "open");
    resolve(ok({ owner: BUDI, temporary_password: "Rahasia-123" }));
    expect(await screen.findByText("Rahasia-123")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "open");
  });

  it("toasts when an existing account is added", async () => {
    actions.addShopOwnerAction.mockResolvedValue(ok({ owner: BUDI }));
    render();
    await fillAndSave("budi@contoh.id", "Budi");
    expect(await screen.findByText("Pemilik ditambahkan")).toBeInTheDocument();
    await waitForModalClosed();
    expect(screen.queryByText(/Password sementara/)).not.toBeInTheDocument();
  });

  it("shows the API's refusal and keeps the form", async () => {
    const message =
      "Budi sudah memegang toko lain. Pemilik dengan banyak toko butuh paket Multi-channel di semua tokonya.";
    actions.addShopOwnerAction.mockResolvedValue(fail(message, 409));
    render();
    await fillAndSave("budi@contoh.id", "Budi");
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("budi@contoh.id");
  });

  it("revokes after a confirmation, then reads the list again", async () => {
    actions.removeShopOwnerAction.mockResolvedValue(ok({ user_id: "u1" }));
    render();
    const rows = await within(await card()).findAllByRole("listitem");
    await user().click(within(rows[0]).getByRole("button", { name: "Cabut" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText("Cabut akses Budi ke toko ini?")).toBeInTheDocument();
    expect(
      dialog.getByText(
        "Kalau ini toko terakhirnya, ia juga dikeluarkan dari organisasi. Akun loginnya tetap ada."
      )
    ).toBeInTheDocument();
    expect(actions.removeShopOwnerAction).not.toHaveBeenCalled();
    actions.listShopOwnersAction.mockResolvedValue({ items: [SITI] });
    await user().click(dialog.getByRole("button", { name: "Cabut" }));
    expect(await screen.findByText("Akses dicabut")).toBeInTheDocument();
    expect(actions.removeShopOwnerAction).toHaveBeenCalledWith("s9", "u1");
    await waitForModalClosed();
    await waitFor(() => expect(screen.queryByText("budi@contoh.id")).not.toBeInTheDocument());
  });

  it("toasts a failed revoke", async () => {
    actions.removeShopOwnerAction.mockResolvedValue(fail("Pemilik tidak ditemukan", 404));
    render();
    const rows = await within(await card()).findAllByRole("listitem");
    await user().click(within(rows[0]).getByRole("button", { name: "Cabut" }));
    const dialog = within(await screen.findByRole("dialog"));
    await user().click(dialog.getByRole("button", { name: "Cabut" }));
    expect(await screen.findByText("Pemilik tidak ditemukan")).toBeInTheDocument();
  });
});

describe("owner schemas", () => {
  const path = "/v1/platform/shops/{id}/owners";

  it("mirror the contract", () => {
    const keys = (schema: { shape: object }) => Object.keys(schema.shape).sort();
    expect(keys(ownerSchema)).toEqual(contractKeys(path, "get", "items"));
    expect(keys(ownerListSchema)).toEqual(contractKeys(path, "get"));
    expect(keys(addedOwnerSchema)).toEqual(contractKeys(path, "post"));
    expect(keys(ownerSchema)).toEqual(contractNestedKeys(path, "post", ["owner"]));
    expect(keys(removedOwnerSchema)).toEqual(contractKeys(`${path}/{userId}`, "delete"));
  });
});
