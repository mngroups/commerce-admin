"use client";

import { unwrapServerAction } from "@mono/auth";
import { Skeleton } from "@mono/ui";
import { useCallback, useState } from "react";

import { ListError } from "@/components/list-states";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { PreviewPane } from "@/features/storefront/components/preview-pane";

import { themePreviewTokenAction } from "../actions/platform-themes.actions";
import { useThemeShops } from "../hooks/use-platform-themes";
import type { PreviewSource, ThemeShop } from "../schema";
import { ShopSelect } from "./shop-select";

/** A theme on a real store: its published look and products, with only the theme swapped. */
export function ThemePreview({
  source,
  defaultShopId,
}: {
  /** Keep it stable: a new object loads the preview again. */
  source: PreviewSource;
  defaultShopId?: string;
}) {
  const { data: shops, isPending, isError, refetch } = useThemeShops();
  const [picked, setPicked] = useState<string>();
  const shopId = picked ?? defaultShopId ?? "";
  const shop = shops?.find((s) => s.id === shopId);

  let body: React.ReactNode;
  if (isPending) body = <Skeleton data-testid="theme-preview-skeleton" className="h-12" />;
  else if (isError)
    body = <ListError message="Gagal memuat daftar toko" onRetry={() => refetch()} />;
  else
    body = (
      <div className="min-w-0 space-y-4">
        <ShopSelect label="Lihat di toko" shops={shops} value={shopId} onChange={setPicked} />
        {shop && <ShopPreview key={shop.id} shop={shop} source={source} />}
      </div>
    );
  return (
    <SettingsCard
      id="theme-preview"
      title="Pratinjau"
      description="Isi dan warna utama tetap milik toko, hanya temanya yang diganti. Pembeli tidak melihat pratinjau ini."
    >
      {body}
    </SettingsCard>
  );
}

function ShopPreview({ shop, source }: { shop: ThemeShop; source: PreviewSource }) {
  const requestToken = useCallback(
    async () => unwrapServerAction(await themePreviewTokenAction(shop.id, source)),
    [shop.id, source]
  );
  return <PreviewPane origin={shop.preview_origin} reloadKey={0} requestToken={requestToken} />;
}
