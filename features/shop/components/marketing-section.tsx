"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Can } from "@mono/auth/react";
import type { PlanFeatureKey } from "@mono/commerce";
import { Badge, Button, FloatingInput, Form, Skeleton } from "@mono/ui";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";

import { ListError } from "@/components/list-states";
import { LocalDateTime } from "@/components/local-time";
import { PlanLockNotice } from "@/features/plan/components/plan-lock-notice";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { lockText } from "@/features/plan/lock";
import { toast } from "@/lib/toast";

import { useShopMarketing, useUpdateShopMarketing } from "../hooks/use-shop-marketing";
import {
  marketingFormSchema,
  type ServerEventDelivery,
  type ServerEventsFormInput,
  type ServerEventsFormValues,
  type ServerEventToken,
  type ShopMarketing,
  type ShopMarketingPatch,
  serverEventsFormSchema,
  serverEventsPatch,
} from "../schema";
import { AdvancedDisclosure } from "./advanced-disclosure";
import { SettingsCard } from "./settings-card";

type Input = z.input<typeof marketingFormSchema>;
type Output = z.output<typeof marketingFormSchema>;

const FIELDS = [
  ["ga4_id", "ID Google Analytics 4", "Contoh: G-ABC123XYZ"],
  ["meta_pixel_id", "ID Meta Pixel", "Dari Meta Events Manager, 15–16 angka"],
  ["tiktok_pixel_id", "ID TikTok Pixel", "Dari TikTok Ads Manager → Events"],
  [
    "google_site_verification",
    "Verifikasi Google Search Console",
    "Tempel kode atau tag meta dari Search Console (metode tag HTML)",
  ],
  [
    "bing_site_verification",
    "Kode verifikasi Bing",
    "Dari Bing Webmaster Tools (metode tag meta HTML): salin isi atribut content",
  ],
] as const;

const toForm = (m: ShopMarketing): Input => ({
  ga4_id: m.ga4_id ?? "",
  meta_pixel_id: m.meta_pixel_id ?? "",
  tiktok_pixel_id: m.tiktok_pixel_id ?? "",
  google_site_verification: m.google_site_verification ?? "",
  bing_site_verification: m.bing_site_verification ?? "",
});

function MarketingForm({ marketing }: { marketing: ShopMarketing }) {
  const save = useUpdateShopMarketing();
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(marketingFormSchema),
    mode: "onChange",
    defaultValues: toForm(marketing),
  });
  const plain = form as unknown as UseFormReturn<Input>;

  const submit = form.handleSubmit((values) => {
    const dirty = form.formState.dirtyFields;
    const patch: ShopMarketingPatch = {};
    for (const [name] of FIELDS) if (dirty[name]) patch[name] = values[name];
    save.mutate(patch, {
      onSuccess: (next) => {
        toast.success("Pengaturan disimpan");
        form.reset(toForm(next));
      },
    });
  });

  const { isValid, isDirty } = form.formState;
  return (
    <SettingsCard
      id="settings-marketing"
      title="Pemasaran"
      description="Pasang pixel dan verifikasi Search Console dan Bing Webmaster untuk toko Anda."
      onSubmit={submit}
      canSave={isValid && isDirty}
      saving={save.isPending}
    >
      <Form {...plain}>
        {FIELDS.map(([name, label, hint]) => (
          <div key={name} className="space-y-1">
            <FloatingInput
              control={plain.control}
              name={name}
              label={label}
              autoCapitalize="none"
              spellCheck={false}
            />
            <p className="text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          Pixel aktif setelah pembeli menyetujui cookie di toko. Toko mode uji tidak mengirim data.
        </p>
      </Form>
    </SettingsCard>
  );
}

/** The plan upsell in place of a feature the shop's plan lacks. */
function PlanUpsell({ feature }: { feature: PlanFeatureKey }) {
  const upsell = lockText(feature, useShopPlan().data);
  return (
    <PlanLockNotice>
      <p className="font-medium">{upsell}</p>
      <p className="text-muted-foreground">
        Naik paket untuk memakainya.{" "}
        <Link href="/pengaturan/paket" className="font-medium text-primary hover:underline">
          Lihat paket
        </Link>
      </p>
    </PlanLockNotice>
  );
}

// ── Conversions API ────────────────────────────────────────────────────────

const PROVIDERS = [
  {
    token: "meta_capi_token",
    set: "meta_capi_token_set",
    delivery: "meta",
    name: "Meta",
    label: "Token Meta Conversions API",
    help: "Dari Meta Events Manager → Settings → Conversions API → Generate access token.",
  },
  {
    token: "tiktok_events_token",
    set: "tiktok_events_token_set",
    delivery: "tiktok",
    name: "TikTok",
    label: "Token TikTok Events API",
    help: "Dari TikTok Events Manager → pilih pixel → Settings → Generate access token.",
  },
] as const;

type Provider = (typeof PROVIDERS)[number];

const EMPTY_TOKENS = { meta_capi_token: "", tiktok_events_token: "" };

/** "Terakhir terkirim …", or the last error in red; nothing before the first try. */
function DeliveryStatus({ delivery, set }: { delivery: ServerEventDelivery; set: boolean }) {
  if (delivery?.last_error) {
    return (
      <p role="alert" className="text-sm break-words text-destructive">
        Gagal terkirim: {delivery.last_error}
      </p>
    );
  }
  if (delivery?.last_sent_at) {
    return (
      <p className="text-sm text-muted-foreground">
        Terakhir terkirim <LocalDateTime iso={delivery.last_sent_at} />
      </p>
    );
  }
  if (!set) return null;
  return <p className="text-sm text-muted-foreground">Belum ada event terkirim</p>;
}

/** One write-only token: "Tersimpan" with Ganti / Hapus, or a password input. */
function TokenField({
  provider,
  form,
  marketing,
  editing,
  onEdit,
  onCancel,
  onClear,
  clearing,
}: {
  provider: Provider;
  form: UseFormReturn<ServerEventsFormInput>;
  marketing: ShopMarketing;
  editing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onClear: () => void;
  clearing: boolean;
}) {
  const set = marketing[provider.set];
  return (
    <div className="min-w-0 space-y-2">
      {set && !editing ? (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2">
          <div className="min-w-0">
            <p className="text-sm font-medium">{provider.label}</p>
            <Badge variant="success" className="mt-1">
              <Check aria-hidden />
              Tersimpan
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              aria-label={`Ganti token ${provider.name}`}
              onClick={onEdit}
            >
              Ganti
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              aria-label={`Hapus token ${provider.name}`}
              disabled={clearing}
              onClick={onClear}
            >
              Hapus
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex min-w-0 items-start gap-2">
          <div className="min-w-0 flex-1">
            <FloatingInput
              control={form.control}
              name={provider.token}
              label={provider.label}
              type="password"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          {set && (
            <Button type="button" variant="ghost" className="min-h-10" onClick={onCancel}>
              Batal
            </Button>
          )}
        </div>
      )}
      <p className="text-xs text-muted-foreground">{provider.help}</p>
      <DeliveryStatus delivery={marketing.server_events[provider.delivery]} set={set} />
    </div>
  );
}

function ServerEventsForm({ marketing }: { marketing: ShopMarketing }) {
  const save = useUpdateShopMarketing();
  const clear = useUpdateShopMarketing();
  const [editing, setEditing] = useState<Record<ServerEventToken, boolean>>({
    meta_capi_token: false,
    tiktok_events_token: false,
  });
  const toForm = (m: ShopMarketing): ServerEventsFormInput => ({
    ...EMPTY_TOKENS,
    meta_test_event_code: m.meta_test_event_code ?? "",
  });
  const form = useForm<ServerEventsFormInput, unknown, ServerEventsFormValues>({
    resolver: zodResolver(serverEventsFormSchema),
    mode: "onChange",
    defaultValues: toForm(marketing),
  });
  const plain = form as unknown as UseFormReturn<ServerEventsFormInput>;

  const done = (next: ShopMarketing) => {
    form.reset(toForm(next));
    setEditing({ meta_capi_token: false, tiktok_events_token: false });
  };

  const submit = form.handleSubmit((values) => {
    const patch = serverEventsPatch(values, marketing);
    if (Object.keys(patch).length === 0) return;
    save.mutate(patch, {
      onSuccess: (next) => {
        toast.success("Conversions API disimpan");
        done(next);
      },
    });
  });

  const edit = (token: ServerEventToken, on: boolean) => {
    if (!on) form.resetField(token);
    setEditing((prev) => ({ ...prev, [token]: on }));
  };

  const { isValid, isDirty } = form.formState;
  return (
    <SettingsCard
      id="settings-server-events"
      title="Conversions API"
      description="Omza mengirim event pembelian ke Meta dan TikTok saat pesanan dibayar, tanpa cookie browser. Perlu ID pixel di atas."
      onSubmit={submit}
      canSave={isValid && isDirty}
      saving={save.isPending}
    >
      <Form {...plain}>
        {PROVIDERS.map((provider) => (
          <TokenField
            key={provider.token}
            provider={provider}
            form={plain}
            marketing={marketing}
            editing={editing[provider.token]}
            onEdit={() => edit(provider.token, true)}
            onCancel={() => edit(provider.token, false)}
            clearing={clear.isPending}
            onClear={() =>
              clear.mutate({ [provider.token]: null } as ShopMarketingPatch, {
                onSuccess: () => toast.success(`Token ${provider.name} dihapus`),
              })
            }
          />
        ))}
        <AdvancedDisclosure
          hint="Kode uji Meta"
          defaultOpen={Boolean(marketing.meta_test_event_code)}
        >
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="meta_test_event_code"
              label="Kode uji Meta (opsional)"
              autoCapitalize="none"
              spellCheck={false}
            />
            <p className="text-xs text-muted-foreground">
              Dari Meta Events Manager → Test events. Kosongkan setelah selesai menguji.
            </p>
          </div>
        </AdvancedDisclosure>
      </Form>
    </SettingsCard>
  );
}

function ServerEventsCard({ marketing }: { marketing: ShopMarketing }) {
  if (marketing.features.server_events) return <ServerEventsForm marketing={marketing} />;
  return (
    <SettingsCard
      id="settings-server-events"
      title="Conversions API"
      description="Kirim event pembelian dari server ke Meta dan TikTok."
    >
      <PlanUpsell feature="server_events" />
    </SettingsCard>
  );
}

// ── Feed katalog ───────────────────────────────────────────────────────────

const FEEDS = [
  {
    key: "google",
    name: "Google",
    title: "Google Merchant Center",
    howto: "Google Merchant Center → Products → Feeds → Scheduled fetch, lalu tempel URL ini.",
  },
  {
    key: "meta",
    name: "Meta",
    title: "Meta Commerce Manager",
    howto: "Meta Commerce Manager → Catalog → Data sources → Data feed, lalu tempel URL ini.",
  },
] as const;

function FeedCard({ marketing }: { marketing: ShopMarketing }) {
  const urls = marketing.feed_urls;
  const copy = (url: string) =>
    navigator.clipboard.writeText(url).then(
      () => toast.success("URL disalin"),
      () => toast.error("Gagal menyalin URL")
    );

  let body: React.ReactNode;
  if (!marketing.features.catalog_feed) body = <PlanUpsell feature="catalog_feed" />;
  else if (!urls)
    body = <p className="text-sm text-muted-foreground">Toko mode uji tidak punya feed.</p>;
  else
    body = (
      <div className="min-w-0 space-y-4">
        {FEEDS.map((feed) => (
          <div key={feed.key} className="min-w-0 space-y-2">
            <p className="text-sm font-medium">{feed.title}</p>
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 rounded-md bg-muted px-3 py-2 text-xs break-all">
                {urls[feed.key]}
              </code>
              <Button
                type="button"
                variant="outline"
                className="min-h-10"
                aria-label={`Salin URL feed ${feed.name}`}
                onClick={() => copy(urls[feed.key])}
              >
                Salin URL
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{feed.howto}</p>
          </div>
        ))}
      </div>
    );

  return (
    <SettingsCard
      id="settings-catalog-feed"
      title="Feed katalog"
      description="Daftar produk aktif untuk Google Shopping dan katalog Meta, diperbarui otomatis."
    >
      {body}
    </SettingsCard>
  );
}

function MarketingCard() {
  const { data, isLoading, isError, refetch } = useShopMarketing();
  if (isLoading) return <Skeleton data-testid="marketing-skeleton" className="h-40 rounded-2xl" />;
  if (isError || !data) {
    return <ListError message="Gagal memuat pengaturan pemasaran" onRetry={() => refetch()} />;
  }
  return (
    <>
      <MarketingForm marketing={data} />
      <ServerEventsCard marketing={data} />
      <FeedCard marketing={data} />
    </>
  );
}

/**
 * Pemasaran: tracking ids and Search Console, Conversions API tokens and the catalog feeds;
 * owners and staff with shop.settings:manage only.
 */
export function MarketingSection() {
  return (
    <Can perm="shop.settings:manage">
      <MarketingCard />
    </Can>
  );
}
