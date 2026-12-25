"use client";

import { PageHeader } from "@mono/ui";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { PLAN_HREF, STOREFRONT_HREF } from "@/features/app-shell/constants/menu-items";
import { useCanOpen } from "@/features/app-shell/hooks/use-can-open";
import { PoweredBy } from "@/features/brand/components/brand";

import { useShopSettings } from "../hooks/use-shop-settings";
import type { ShopSettings } from "../schema";
import { SETTINGS_PAGES } from "../settings-links";
import { useSingleShop } from "../shop-context";
import { ClientKeyNote } from "./client-key-note";
import { ProtectionNotice } from "./protection-notice";
import { SandboxNote } from "./sandbox-note";

type Row = {
  href: string;
  title: string;
  description: string;
  /** In a single-shop deployment, which has no domain or Lokasi toko. */
  singleShopDescription?: string;
  /** A short status from the settings already loaded; no extra request. */
  status?: (settings: ShopSettings) => string;
};

type Group = { id: string; title: string; rows: Row[] };

const GROUPS: Group[] = [
  {
    id: "toko",
    title: "Toko",
    rows: [
      {
        href: SETTINGS_PAGES.profile,
        title: "Profil toko",
        description: "Nama, domain, zona waktu, dan lokasi",
        singleShopDescription: "Nama dan zona waktu",
        status: (s) => s.name,
      },
      {
        href: SETTINGS_PAGES.payment,
        title: "Pembayaran",
        description: "Rekening transfer dan pembayaran online",
        status: (s) =>
          s.bank_transfer ? `Rekening ${s.bank_transfer.bank}` : "Rekening belum diisi",
      },
      {
        href: SETTINGS_PAGES.shipping,
        title: "Pengiriman & pesanan",
        description: "Kurir, COD, batas bayar, dan ongkir",
        status: (s) => `Batas bayar ${s.order_expiry_hours} jam`,
      },
      {
        href: SETTINGS_PAGES.marketing,
        title: "Pemasaran",
        description: "Pixel, verifikasi, dan feed katalog",
      },
      {
        href: SETTINGS_PAGES.info,
        title: "Info toko & AI",
        description: "Cerita, kebijakan, dan FAQ toko",
      },
    ],
  },
  {
    id: "akun",
    title: "Akun & langganan",
    rows: [
      { href: PLAN_HREF, title: "Paket", description: "Paket Omza dan batasnya" },
      { href: "/pengaturan/staf", title: "Staf", description: "Siapa yang bisa membuka toko ini" },
      { href: "/pengaturan/tagihan", title: "Tagihan", description: "Tagihan dari Omza" },
      {
        href: STOREFRONT_HREF,
        title: "Tampilan toko",
        description: "Tema, beranda, footer, dan domain",
      },
    ],
  },
];

function SettingsRow({
  row,
  settings,
  singleShop,
}: {
  row: Row;
  settings?: ShopSettings;
  singleShop: boolean;
}) {
  const status = settings && row.status?.(settings);
  const description = (singleShop && row.singleShopDescription) || row.description;
  return (
    <li>
      <Link
        href={row.href}
        className="flex min-h-14 min-w-0 items-center gap-3 px-4 py-3 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset md:px-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{row.title}</span>
          <span className="block text-sm text-muted-foreground">{description}</span>
        </span>
        {status && (
          <span className="hidden max-w-[40%] truncate text-sm text-muted-foreground sm:block">
            {status}
          </span>
        )}
        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}

/**
 * Notices that concern every setting, above the rows: Mode uji and the masa-awal rules of buyer
 * protection. Add a settings-wide notice here, not on a sub-page. A frozen shop gets its notice
 * from the banner on every screen, so it is not repeated here.
 */
function SettingsNotices({ settings }: { settings?: ShopSettings }) {
  const protection = !!settings && !settings.orders_frozen && settings.in_trial;
  if (!settings?.is_sandbox && !protection) return null;
  return (
    <div data-testid="settings-notices" className="min-w-0 space-y-3">
      {settings?.is_sandbox && <SandboxNote />}
      {protection && <ProtectionNotice settings={settings} />}
    </div>
  );
}

/**
 * Pengaturan: an overview with one row per topic, each opening a short sub-page. Rows follow
 * the sidebar's rules (route permissions, SaaS-only screens), so no row leads to a 403/404.
 */
export function SettingsPage() {
  const { data: settings } = useShopSettings();
  const canOpen = useCanOpen();
  const singleShop = useSingleShop();
  const groups = GROUPS.map((g) => ({ ...g, rows: g.rows.filter((r) => canOpen(r.href)) })).filter(
    (g) => g.rows.length > 0
  );

  return (
    <div className="mx-auto max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Pengaturan"
        subtitle="Atur toko, akun, dan langganan"
        linkComponent={Link}
      />
      <SettingsNotices settings={settings} />
      <ClientKeyNote linkToPayment />
      {groups.map((group) => (
        <section
          key={group.id}
          aria-labelledby={`settings-group-${group.id}`}
          className="space-y-2"
        >
          <h2
            id={`settings-group-${group.id}`}
            className="px-1 text-sm font-semibold text-muted-foreground"
          >
            {group.title}
          </h2>
          <ul className="min-w-0 divide-y overflow-hidden rounded-2xl border bg-card">
            {group.rows.map((row) => (
              <SettingsRow key={row.href} row={row} settings={settings} singleShop={singleShop} />
            ))}
          </ul>
        </section>
      ))}
      <PoweredBy className="pt-2 pb-4" />
    </div>
  );
}
