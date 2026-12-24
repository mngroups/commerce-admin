import { PermissionsProvider } from "@mono/auth/react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MetaStatus } from "../../meta-schema";

const BASE: MetaStatus = {
  available: true,
  status: "none",
  ad_account: null,
  currency_supported: true,
  token_expires_at: null,
  last_synced_at: null,
  spend_since: null,
  last_error: null,
};
const ACTIVE: MetaStatus = {
  ...BASE,
  status: "active",
  ad_account: { id: "act_1", name: "Toko Kaos Ads", currency: "IDR" },
  last_synced_at: "2026-12-24T03:00:00.000Z",
  spend_since: "2026-12-15",
};

let status: { data?: MetaStatus | null };
const connect = { mutate: vi.fn(), isPending: false };
const complete = { mutate: vi.fn(), isPending: false };
const pick = { mutate: vi.fn(), isPending: false };
const disconnect = { mutate: vi.fn(), isPending: false };
let accounts: { data?: unknown[]; isLoading: boolean };
vi.mock("../../hooks/use-meta-status", () => ({
  useMetaStatus: () => status,
  useMetaAccounts: () => accounts,
  useConnectMeta: () => connect,
  useCompleteMeta: () => complete,
  usePickMetaAccount: () => pick,
  useDisconnectMeta: () => disconnect,
}));
vi.mock("@/features/shop/hooks/use-shop-settings", () => ({
  useShopTimezone: () => "Asia/Makassar",
}));
const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({
  toast: { success: (m: string) => toastSuccess(m), error: (m: string) => toastError(m) },
}));

const { MetaConnectCard } = await import("../meta-connect-card");

function renderCard(permissions = ["shop.order:view", "shop.settings:manage"]) {
  return render(
    <PermissionsProvider permissions={permissions} routes={{}}>
      <MetaConnectCard />
    </PermissionsProvider>
  );
}

describe("MetaConnectCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    complete.mutate.mockReset();
    window.history.replaceState(null, "", "/iklan");
    status = { data: BASE };
    accounts = {
      isLoading: false,
      data: [
        {
          id: "act_1",
          name: "Toko Kaos Ads",
          currency: "IDR",
          timezone_name: "x",
          account_status: 1,
        },
      ],
    };
  });

  it("is absent where Meta is not offered", () => {
    status = { data: { ...BASE, available: false } };
    renderCard();
    expect(screen.queryByRole("region", { name: "Hubungkan Meta" })).not.toBeInTheDocument();
    status = { data: null };
    renderCard();
    expect(screen.queryByRole("region", { name: "Hubungkan Meta" })).not.toBeInTheDocument();
  });

  it("offers Hubungkan Meta when nothing is connected", () => {
    renderCard();
    expect(screen.getByText("Akun Meta belum terhubung")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hubungkan Meta" }));
    expect(connect.mutate).toHaveBeenCalled();
  });

  it("shows read-only text and no buttons without settings permission", () => {
    renderCard(["shop.order:view"]);
    expect(screen.getByText("Akun Meta belum terhubung")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    status = { data: ACTIVE };
    renderCard(["shop.order:view"]);
    expect(screen.getByText("Toko Kaos Ads")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows the account, the last fetch in the shop's zone, and Ganti akun / Putuskan", () => {
    status = { data: ACTIVE };
    renderCard();
    expect(screen.getByText("Toko Kaos Ads")).toBeInTheDocument();
    expect(screen.getByText(/Biaya terakhir diambil 24 Des 2026/)).toBeInTheDocument();
    expect(screen.getByText(/11\.00 WITA/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ganti akun" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Putuskan" })).toBeInTheDocument();
  });

  it("asks to pick an account while pending and saves the pick", async () => {
    status = { data: { ...BASE, status: "pending_account" } };
    renderCard();
    expect(screen.queryByRole("button", { name: "Hubungkan Meta" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(await screen.findByRole("option", { name: "Toko Kaos Ads (IDR)" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));
    await waitFor(() => expect(pick.mutate).toHaveBeenCalled());
    expect(pick.mutate.mock.calls[0][0]).toBe("act_1");
    pick.mutate.mock.calls[0][1].onSuccess();
    expect(toastSuccess).toHaveBeenCalledWith("Akun iklan disimpan. Biaya sedang diambil.");
  });

  it("Ganti akun opens the picker, Batal closes it", () => {
    status = { data: ACTIVE };
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Ganti akun" }));
    expect(screen.getByRole("combobox")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("asks before disconnecting, then disconnects", () => {
    status = { data: ACTIVE };
    renderCard();
    fireEvent.click(screen.getByRole("button", { name: "Putuskan" }));
    expect(
      screen.getByText("Putuskan akun Meta? Data biaya yang sudah diambil ikut dihapus.")
    ).toBeInTheDocument();
    expect(disconnect.mutate).not.toHaveBeenCalled();
    const buttons = screen.getAllByRole("button", { name: "Putuskan" });
    fireEvent.click(buttons[buttons.length - 1]);
    expect(disconnect.mutate).toHaveBeenCalled();
    disconnect.mutate.mock.calls[0][1].onSuccess();
    expect(toastSuccess).toHaveBeenCalledWith("Akun Meta diputus");
  });

  it("warns on an expired connection and offers Hubungkan ulang", () => {
    status = { data: { ...ACTIVE, status: "reconnect" } };
    renderCard();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Sambungan Meta kedaluwarsa. Hubungkan ulang."
    );
    expect(screen.getByText(/Biaya terakhir diambil/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hubungkan ulang" }));
    expect(connect.mutate).toHaveBeenCalled();
  });

  it("says so for an account that is not in Rupiah", () => {
    status = {
      data: {
        ...ACTIVE,
        ad_account: { id: "a", name: "USD", currency: "USD" },
        currency_supported: false,
      },
    };
    renderCard();
    expect(
      screen.getByText("Biaya hanya didukung untuk akun iklan dalam Rupiah (IDR).")
    ).toBeInTheDocument();
  });

  describe("coming back from Meta", () => {
    it("strips the one-time code before completing, then opens the picker on pick", () => {
      window.history.replaceState(null, "", "/iklan?meta=complete&code=abc&state=xyz&x=1");
      complete.mutate.mockImplementation(() => {
        // By the time the request goes out the address bar is already clean.
        expect(window.location.search).toBe("?x=1");
      });
      renderCard();
      expect(complete.mutate).toHaveBeenCalledTimes(1);
      expect(complete.mutate.mock.calls[0][0]).toEqual({ code: "abc", state: "xyz" });
      complete.mutate.mock.calls[0][1].onSuccess({ result: "pick" });
      expect(toastSuccess).toHaveBeenCalledWith("Akun Meta terhubung. Pilih akun iklan.");
    });

    it("sends the code once even when the effect runs twice", () => {
      window.history.replaceState(null, "", "/iklan?meta=complete&code=abc&state=xyz");
      const { unmount } = renderCard();
      unmount();
      renderCard();
      expect(complete.mutate).toHaveBeenCalledTimes(1);
    });

    it("tells a reconnect apart", () => {
      window.history.replaceState(null, "", "/iklan?meta=complete&code=abc&state=xyz");
      renderCard();
      complete.mutate.mock.calls[0][1].onSuccess({ result: "connected" });
      expect(toastSuccess).toHaveBeenCalledWith("Akun Meta terhubung kembali.");
    });

    it("does not send the code without settings permission, but still cleans the URL", () => {
      window.history.replaceState(null, "", "/iklan?meta=complete&code=abc&state=xyz");
      renderCard(["shop.order:view"]);
      expect(complete.mutate).not.toHaveBeenCalled();
      expect(window.location.search).toBe("");
      expect(toastError).toHaveBeenCalledWith("Gagal menghubungkan Meta. Coba lagi.");
    });

    it("toasts the error when ?meta=complete lacks the code or the state", () => {
      window.history.replaceState(null, "", "/iklan?meta=complete&code=abc");
      renderCard();
      expect(complete.mutate).not.toHaveBeenCalled();
      expect(window.location.search).toBe("");
      expect(toastError).toHaveBeenCalledWith("Gagal menghubungkan Meta. Coba lagi.");
    });

    it.each([
      ["cancelled", "Menghubungkan Meta dibatalkan"],
      ["error", "Gagal menghubungkan Meta. Coba lagi."],
    ])("toasts ?meta=%s and clears it", (outcome, message) => {
      window.history.replaceState(null, "", `/iklan?meta=${outcome}`);
      renderCard();
      expect(toastError).toHaveBeenCalledWith(message);
      expect(window.location.search).toBe("");
      expect(complete.mutate).not.toHaveBeenCalled();
    });
  });
});
