"use client";

import { Button, InfoNote, PageHeader, Skeleton } from "@mono/ui";
import { ArrowLeft, Upload } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ListError } from "@/components/list-states";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatDateTime } from "@/lib/format";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { usePlatformTheme } from "../hooks/use-platform-themes";
import type { PlatformThemeDetail } from "../schema";
import { ThemeAccessCard } from "./theme-access-card";
import { ThemePreview } from "./theme-preview";

const BACK = { href: "/platform/tema", label: "Kembali ke daftar tema" };

/** An MN operator's page for one custom theme: who may use it, its versions, how it looks. */
export function ThemeDetailPage({ id }: { id: string }) {
  const { data: theme, isPending, isError, refetch } = usePlatformTheme(id);

  if (isPending) {
    return (
      <div data-testid="theme-detail-skeleton" className="space-y-6">
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }
  if (isError) return <ListError message="Gagal memuat tema" onRetry={() => refetch()} />;
  if (!theme) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-10 text-center">
        <p className="font-medium">Tema tidak ditemukan</p>
        <Button asChild variant="outline" className="min-h-10">
          <Link href={BACK.href}>
            <ArrowLeft />
            {BACK.label}
          </Link>
        </Button>
      </div>
    );
  }
  return <ThemeDetail theme={theme} />;
}

function ThemeDetail({ theme }: { theme: PlatformThemeDetail }) {
  const { id, look, version, versions, shops } = theme;
  // Read once: giving or taking access must not move the preview to another shop.
  const [preferred] = useState(() => shops.map((s) => s.id));
  const source = useMemo(() => ({ theme_id: id }), [id]);
  return (
    <div className="mx-auto max-w-screen-2xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader title={look?.name ?? id} subtitle={id} back={BACK} linkComponent={Link}>
        <Button asChild variant="outline" className="min-h-10">
          <Link href="/platform/tema/impor">
            <Upload />
            Impor versi baru
          </Link>
        </Button>
      </PageHeader>
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <ThemeAccessCard theme={theme} />
          <SettingsCard
            id="theme-versions"
            title="Versi"
            description="Versi terbaru yang tampil di toko. Untuk kembali ke versi lama, impor lagi filenya."
          >
            <ul className="space-y-3 text-sm">
              {versions.map((v) => (
                <li key={v.version} className="min-w-0">
                  <p className="font-medium">
                    Versi {v.version}
                    {v.version === version && " (terbaru)"}
                  </p>
                  <p className="text-xs break-words text-muted-foreground">
                    {formatDateTime(v.imported_at, PLATFORM_TIMEZONE)} oleh {v.imported_by}
                  </p>
                </li>
              ))}
            </ul>
          </SettingsCard>
        </div>
        {look ? (
          <ThemePreview key={version} source={source} preferred={preferred} />
        ) : (
          <InfoNote
            type="warning"
            title="Tema ini tidak bisa ditampilkan"
            description="Formatnya tidak cocok lagi, jadi toko yang memakainya tampil dengan tema Segar. Impor versi baru untuk memperbaikinya."
          />
        )}
      </div>
    </div>
  );
}
