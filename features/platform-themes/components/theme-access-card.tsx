"use client";

import { Button, DynamicModal, Skeleton, StatusLabel } from "@mono/ui";
import { useState } from "react";
import { ListError } from "@/components/list-states";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatDate } from "@/lib/format";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { useGrantTheme, useRevokeTheme, useThemeShops } from "../hooks/use-platform-themes";
import type { PlatformThemeDetail, ThemeAccess } from "../schema";
import { ShopSelect } from "./shop-select";

/** What taking the theme away means for this shop. */
function consequence({ live, in_draft }: ThemeAccess): string {
  if (live && in_draft)
    return "Toko ini sedang memakai tema ini. Tampilannya tidak berubah, tetapi penjual tidak bisa menyimpan perubahan tampilan apa pun sampai memilih tema lain.";
  if (live)
    return "Toko ini sedang memakai tema ini. Tampilannya tidak berubah sampai penjual menerbitkan drafnya, yang sudah memakai tema lain.";
  if (in_draft)
    return "Draf toko ini memakai tema ini. Penjual tidak bisa menyimpan atau menerbitkannya sampai memilih tema lain.";
  return "Tema ini hilang dari pilihan tema toko tersebut.";
}

/** Which shops may pick the theme, and which still use it. */
export function ThemeAccessCard({ theme }: { theme: PlatformThemeDetail }) {
  const { data: shops, isPending, isError, refetch } = useThemeShops();
  const grant = useGrantTheme(theme.id);
  const revoke = useRevokeTheme(theme.id);
  const [picked, setPicked] = useState("");
  const [revoking, setRevoking] = useState<ThemeAccess | null>(null);
  const [open, setOpen] = useState(false);
  const granted = new Set(theme.shops.filter((s) => s.granted_at).map((s) => s.id));
  const others = shops?.filter((s) => !granted.has(s.id)) ?? [];

  return (
    <SettingsCard
      id="theme-access"
      title="Akses toko"
      description="Toko dengan akses bisa memilih tema ini di Tampilan toko."
    >
      <div className="min-w-0 space-y-5">
        {theme.shops.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada toko yang punya akses.</p>
        ) : (
          <ul className="divide-y">
            {theme.shops.map((s) => (
              <li
                key={s.id}
                className="flex min-w-0 items-center justify-between gap-3 py-3 first:pt-0"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium break-words">{s.name}</p>
                  <p className="text-xs break-words text-muted-foreground">
                    {s.slug}
                    {s.granted_at && ` · sejak ${formatDate(s.granted_at, PLATFORM_TIMEZONE)}`}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {!s.granted_at && <StatusLabel tone="warning">Akses dicabut</StatusLabel>}
                    {s.live && <StatusLabel tone="success">Dipakai</StatusLabel>}
                    {!s.live && s.in_draft && <StatusLabel tone="info">Di draf</StatusLabel>}
                  </div>
                </div>
                {s.granted_at && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-10 shrink-0"
                    aria-label={`Cabut akses ${s.name}`}
                    onClick={() => {
                      setRevoking(s);
                      setOpen(true);
                    }}
                  >
                    Cabut
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-3 border-t pt-4">
          {isPending && <Skeleton className="h-12" />}
          {isError && <ListError message="Gagal memuat daftar toko" onRetry={() => refetch()} />}
          {shops && (
            <ShopSelect label="Beri akses ke" shops={others} value={picked} onChange={setPicked} />
          )}
          <Button
            type="button"
            className="min-h-10 w-full"
            disabled={!picked || grant.isPending}
            onClick={() => grant.mutate(picked, { onSuccess: () => setPicked("") })}
          >
            Beri akses
          </Button>
        </div>
      </div>
      <DynamicModal
        open={open}
        onOpenChange={setOpen}
        title={`Cabut akses ${revoking?.name ?? ""}?`}
        description={revoking ? consequence(revoking) : undefined}
        confirmLabel="Cabut akses"
        variant="danger"
        loading={revoke.isPending}
        onConfirm={() =>
          revoking && revoke.mutate(revoking.id, { onSettled: () => setOpen(false) })
        }
      />
    </SettingsCard>
  );
}
