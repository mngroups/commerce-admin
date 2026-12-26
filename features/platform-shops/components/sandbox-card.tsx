"use client";

import { Label, Switch } from "@mono/ui";

import { SettingsCard } from "@/features/shop/components/settings-card";

import { useSetPlatformSandbox } from "../hooks/use-platform-shop";
import type { PlatformShop } from "../schema";

/**
 * Mode uji: the shop runs on sandbox payment and test courier keys, so its whole buyer flow can
 * be tried with no real money. Turning it on or off deletes no account.
 */
export function SandboxCard({ shop }: { shop: PlatformShop }) {
  const set = useSetPlatformSandbox(shop.id);
  return (
    <SettingsCard
      id="sandbox-title"
      title="Mode uji"
      description="Untuk mencoba pembayaran dan kurir tanpa uang sungguhan."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="shop-sandbox">Toko ini mode uji</Label>
          <Switch
            id="shop-sandbox"
            checked={shop.is_sandbox}
            disabled={set.isPending}
            onCheckedChange={(on) => set.mutate(on)}
          />
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            Hanya menerima key sandbox: Midtrans <code>SB-…</code>, Xendit{" "}
            <code>xnd_development_…</code>, Biteship <code>biteship_test.…</code>.
          </li>
          <li>Transfer bank dan COD tidak ditawarkan; storefront menampilkan banner uji coba.</li>
          <li>Tidak tampil di mall dan tidak ditagih bulanan.</li>
          <li>Tagihan setup tetap bisa dibuat, dan pembayarannya masuk laporan.</li>
          <li>
            Key yang tidak cocok dengan mode toko berhenti dipakai saat checkout sampai seller
            menyambungkan key yang cocok.
          </li>
        </ul>
      </div>
    </SettingsCard>
  );
}
