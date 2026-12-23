"use client";

import { PageHeader, Skeleton } from "@mono/ui";
import Link from "next/link";
import type { ReactNode } from "react";

import { ListError } from "@/components/list-states";

import { useShopSettings } from "../hooks/use-shop-settings";
import type { ShopSettings } from "../schema";
import { SETTINGS_HREF } from "../settings-links";
import { SandboxNote } from "./sandbox-note";

/** Header, column and back link shared by every settings sub-page. */
function SubPageFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title={title}
        subtitle={subtitle}
        back={{ href: SETTINGS_HREF, label: "Kembali ke Pengaturan" }}
        linkComponent={Link}
      />
      {children}
    </div>
  );
}

/** A sub-page whose sections load their own data (Pemasaran, Info toko). */
export function SettingsSubPage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <SubPageFrame title={title} subtitle={subtitle}>
      <div className="min-w-0 space-y-6">{children}</div>
    </SubPageFrame>
  );
}

/**
 * A sub-page whose sections read the shop settings: the same skeleton and error as the old
 * single page, and the "Mode uji" note on the pages where it matters.
 */
export function ShopSettingsSubPage({
  title,
  subtitle,
  sandboxNote = false,
  children,
}: {
  title: string;
  subtitle: string;
  sandboxNote?: boolean;
  children: (settings: ShopSettings) => ReactNode;
}) {
  const { data: settings, isLoading, isError, refetch } = useShopSettings();

  let body: ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="settings-skeleton" className="space-y-6">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  } else if (isError || !settings) {
    body = <ListError message="Gagal memuat pengaturan" onRetry={() => refetch()} />;
  } else {
    body = (
      <div className="min-w-0 space-y-6">
        {sandboxNote && settings.is_sandbox && <SandboxNote />}
        {children(settings)}
      </div>
    );
  }

  return (
    <SubPageFrame title={title} subtitle={subtitle}>
      {body}
    </SubPageFrame>
  );
}
