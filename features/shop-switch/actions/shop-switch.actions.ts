"use server";

import { ApiError, type ServerActionResult, wrapServerAction } from "@mono/auth";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { COOKIES } from "@/lib/app-config";

import { listMyShops } from "../active-shop";

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * Makes `shopId` the shop every seller call acts on, then re-renders the protected layout so
 * every shop-keyed query starts over under the new id. Only a shop the member may open is kept.
 */
export async function switchShop(shopId: string): Promise<ServerActionResult<null>> {
  return wrapServerAction(async () => {
    // A Server Action is a public endpoint: don't trust the argument's type.
    if (typeof shopId !== "string" || shopId.length === 0) {
      throw new ApiError("Toko tidak valid", 400, 400);
    }
    const { items } = await listMyShops();
    if (!items.some((shop) => shop.id === shopId)) {
      throw new ApiError("Anda tidak punya akses ke toko ini", 403, 403);
    }
    (await cookies()).set({
      name: COOKIES.activeShop,
      value: shopId,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR,
    });
    revalidatePath("/", "layout");
    return null;
  });
}

/**
 * The shop id the active-shop cookie names now (null when none is saved): what the next seller
 * call will carry as `X-Omza-Shop`. Another tab may have changed it since this one rendered.
 */
export async function getActiveShopCookie(): Promise<string | null> {
  return (await cookies()).get(COOKIES.activeShop)?.value ?? null;
}
