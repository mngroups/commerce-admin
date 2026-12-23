"use client";

import { FloatingSelect, Form } from "@mono/ui";
import { Store } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { useSwitchShop } from "../hooks/use-switch-shop";
import type { MyShop } from "../schema";

/** Long lists get a search box. */
const SEARCHABLE_FROM = 6;

/**
 * The shop being managed, in the shell's top bar, for a member with more than one shop.
 * Picking another one makes it the active shop for every screen.
 */
export function ShopSwitcher({ shops, activeId }: { shops: MyShop[]; activeId: string }) {
  const form = useForm<{ shop: string }>({ defaultValues: { shop: activeId } });
  const switchShop = useSwitchShop();

  // The re-rendered layout names the new shop.
  useEffect(() => {
    form.reset({ shop: activeId });
  }, [activeId, form]);

  return (
    <Form {...form}>
      {/* The select is 48px tall, the top bar 48–56px: a slimmer field keeps the bar's padding. */}
      <div className="w-44 min-w-0 md:w-64 [&_.h-12]:h-10">
        <FloatingSelect
          control={form.control}
          name="shop"
          label="Toko"
          disableFloating
          prefix={<Store aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
          options={shops.map((shop) => ({ value: shop.id, label: shop.name }))}
          searchable={shops.length >= SEARCHABLE_FROM}
          searchPlaceholder="Cari toko"
          disabled={switchShop.isPending}
          testId="shop-switcher"
          onOptionSelect={(option) => {
            if (option.value === activeId) return;
            // Refused: the select goes back to the shop still active.
            switchShop.mutate(option.value, { onError: () => form.reset({ shop: activeId }) });
          }}
        />
      </div>
    </Form>
  );
}
