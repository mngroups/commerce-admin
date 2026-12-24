"use client";

import { Button } from "@mono/ui";
import { ChevronRight, Store } from "lucide-react";

import { useSwitchShop } from "../hooks/use-switch-shop";
import type { MyShop } from "../schema";

/**
 * Shown in place of any page while a member with several shops has not picked one yet
 * (first login, or the saved choice is no longer theirs).
 */
export function ChooseShopPage({ shops }: { shops: MyShop[] }) {
  const switchShop = useSwitchShop();
  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-4 py-6 md:py-12">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Pilih toko</h1>
        <p className="text-sm text-muted-foreground">
          Akun Anda bisa mengelola beberapa toko. Pilih toko yang ingin dikelola; Anda bisa
          menggantinya kapan saja dari bagian atas layar.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {shops.map((shop) => (
          <li key={shop.id}>
            <Button
              type="button"
              variant="outline"
              className="h-auto w-full justify-start gap-3 px-4 py-3 text-left"
              disabled={switchShop.isPending}
              onClick={() => switchShop.mutate(shop.id)}
            >
              <Store aria-hidden className="size-5 shrink-0 text-primary" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{shop.name}</span>
                <span className="truncate text-xs font-normal text-muted-foreground">
                  {shop.slug}
                </span>
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 opacity-60" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
