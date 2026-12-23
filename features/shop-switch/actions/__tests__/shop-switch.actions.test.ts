import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";

const listMyShops = vi.fn();
vi.mock("../../active-shop", () => ({ listMyShops }));

const { getActiveShopCookie, switchShop } = await import("../shop-switch.actions");

const set = vi.fn();
const A = { id: "s-a", name: "Toko A", slug: "toko-a", logo_url: null };

describe("switchShop", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cookies).mockReturnValue({ set } as never);
    listMyShops.mockResolvedValue({ items: [A], org_wide: false });
  });

  it("saves one of the member's shops and re-renders the layout", async () => {
    expect(await switchShop("s-a")).toEqual({ ok: true, data: null });
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ name: "mc_active_shop", value: "s-a", httpOnly: true, path: "/" })
    );
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("refuses a shop the member cannot open", async () => {
    expect(await switchShop("s-other")).toMatchObject({
      ok: false,
      error: { message: "Anda tidak punya akses ke toko ini", status: 403 },
    });
    expect(set).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses a malformed id without calling the API", async () => {
    expect(await switchShop("")).toMatchObject({ ok: false });
    expect(await switchShop(7 as unknown as string)).toMatchObject({ ok: false });
    expect(listMyShops).not.toHaveBeenCalled();
  });
});

describe("getActiveShopCookie", () => {
  it("is the saved shop id, or null when none is saved", async () => {
    vi.mocked(cookies).mockReturnValue({ get: () => ({ value: "s-a" }) } as never);
    expect(await getActiveShopCookie()).toBe("s-a");
    vi.mocked(cookies).mockReturnValue({ get: () => undefined } as never);
    expect(await getActiveShopCookie()).toBeNull();
  });
});
