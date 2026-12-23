"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  DynamicModal,
  FloatingInput,
  FloatingTextarea,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Label,
  RadioGroup,
  RadioGroupItem,
} from "@mono/ui";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { appVersion } from "@/features/brand/app-version";
import { SETTINGS_KEY } from "@/features/shop/hooks/use-shop-settings";
import type { ShopSettings } from "@/features/shop/schema";
import { shopKey } from "@/features/shop/shop-context";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";

import {
  AFFECTED_OPTIONS,
  asksAffected,
  buildSupportMessage,
  deviceLabel,
  KIND_OPTIONS,
  pageAddress,
  type SupportConfig,
  type SupportContext,
  supportLink,
} from "../message";

export const supportSchema = z
  .object({
    kind: z.enum(["critical", "high", "normal"], { error: "Pilih jenis kendala" }),
    affected: z.enum(["all", "some", "admin"]).optional(),
    story: z
      .string()
      .trim()
      .min(10, "Ceritakan minimal 10 karakter")
      .max(1000, "Maksimal 1000 karakter"),
    orderNumber: z.string().trim().max(60, "Maksimal 60 karakter"),
  })
  .superRefine((values, ctx) => {
    if (asksAffected(values.kind) && !values.affected)
      ctx.addIssue({ code: "custom", path: ["affected"], message: "Pilih siapa yang terdampak" });
  });
type Values = z.input<typeof supportSchema>;

const EMPTY: Values = { kind: undefined as never, affected: undefined, story: "", orderNumber: "" };

/** The device's own zone, for a staff member whose shop settings are not in the cache. */
function deviceTime(now: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(now);
}

export type SupportDialogProps = {
  config: SupportConfig;
  open: boolean;
  onClose: () => void;
  shopName: string | null;
  shopId: string | null;
  reporter: string;
};

/**
 * "Minta bantuan": three short questions, then WhatsApp opens to the support number with the
 * answers and what the admin already knows. Nothing is stored in Omza. The answers survive a
 * close (a failed WhatsApp open loses nothing) and are cleared when the page changes.
 */
export function SupportDialog({
  config,
  open,
  onClose,
  shopName,
  shopId,
  reporter,
}: SupportDialogProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const form = useForm<Values>({ resolver: zodResolver(supportSchema), defaultValues: EMPTY });
  const kind = form.watch("kind");
  const [context, setContext] = useState<SupportContext | null>(null);

  // A new page starts a new report.
  useEffect(() => {
    form.reset(EMPTY);
  }, [pathname, form]);

  // Read at open: the page, the time and the screen are those of the moment of the report.
  useEffect(() => {
    if (!open) return;
    const now = new Date();
    const timezone = shopId
      ? queryClient.getQueryData<ShopSettings>(shopKey(shopId, SETTINGS_KEY))?.timezone
      : undefined;
    setContext({
      shopName,
      shopId,
      page: pageAddress(window.location.href),
      time: timezone ? formatDateTime(now.toISOString(), timezone) : deviceTime(now),
      device: deviceLabel(navigator.userAgent, window.innerWidth),
      version: appVersion(),
      reporter,
    });
  }, [open, shopName, shopId, reporter, queryClient]);

  const message = (values: Values) => {
    const parsed = supportSchema.parse(values);
    return buildSupportMessage(parsed, context as SupportContext, config.whatsapp);
  };

  const send = form.handleSubmit((values) => {
    window.open(supportLink(config.whatsapp, message(values)), "_blank", "noopener,noreferrer");
    onClose();
  });

  const copy = form.handleSubmit(async (values) => {
    try {
      await navigator.clipboard.writeText(message(values));
      toast.success("Pesan disalin");
    } catch {
      toast.error("Pesan tidak bisa disalin. Pakai tombol Kirim lewat WhatsApp.");
    }
  });

  const automatic = context && [
    ["Toko", context.shopName ?? "-"],
    ["Halaman", context.page],
    ["Waktu", context.time],
    ["Perangkat", context.device],
    ["Versi admin", context.version],
    ["Pelapor", context.reporter],
  ];

  return (
    <DynamicModal
      open={open}
      onOpenChange={onClose}
      title="Minta bantuan"
      description="Jawab singkat, lalu kirim ke tim dukungan lewat WhatsApp."
      mobileFullHeight
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" className="min-h-10" onClick={copy}>
            Salin pesan
          </Button>
          <Button type="button" className="min-h-10" onClick={send}>
            Kirim lewat WhatsApp
          </Button>
        </div>
      }
    >
      <Form {...form}>
        <form onSubmit={send} className="space-y-5">
          <FormField
            control={form.control}
            name="kind"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Apa yang terjadi?</FormLabel>
                <FormControl>
                  <RadioGroup value={field.value ?? ""} onValueChange={field.onChange}>
                    {KIND_OPTIONS.map((option) => (
                      <Label
                        key={option.value}
                        htmlFor={`support-kind-${option.value}`}
                        className="flex items-start gap-2 leading-snug font-normal"
                      >
                        <RadioGroupItem
                          id={`support-kind-${option.value}`}
                          value={option.value}
                          className="mt-0.5"
                        />
                        {option.label}
                      </Label>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {asksAffected(kind) && (
            <FormField
              control={form.control}
              name="affected"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Siapa yang terdampak?</FormLabel>
                  <FormControl>
                    <RadioGroup
                      value={field.value ?? ""}
                      onValueChange={field.onChange}
                      className="flex flex-wrap gap-x-5 gap-y-2"
                    >
                      {AFFECTED_OPTIONS.map((option) => (
                        <Label
                          key={option.value}
                          htmlFor={`support-affected-${option.value}`}
                          className="flex items-center gap-2 font-normal"
                        >
                          <RadioGroupItem
                            id={`support-affected-${option.value}`}
                            value={option.value}
                          />
                          {option.label}
                        </Label>
                      ))}
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FloatingTextarea
            control={form.control}
            name="story"
            label="Ceritakan singkat"
            maxChars={1000}
            rows={4}
            placeholder="Contoh: pembeli sudah bayar lewat QRIS jam 14.05, tapi pesanan masih Menunggu pembayaran."
          />
          <FloatingInput
            control={form.control}
            name="orderNumber"
            label="Nomor pesanan (opsional)"
          />

          {automatic && (
            <details className="rounded-lg border px-3 py-2 text-sm">
              <summary className="cursor-pointer font-medium">Data yang ikut terkirim</summary>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {automatic.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}

          <div className="space-y-1 text-sm text-muted-foreground">
            <p>Tangkapan layar bisa dikirim langsung di WhatsApp setelah pesan terbuka.</p>
            {config.hours && (
              <p>
                Jam layanan: {config.hours}. Laporan di luar jam layanan dibalas pada jam layanan
                berikutnya.
              </p>
            )}
            <p>
              Mau mencoba sendiri dulu?{" "}
              <Link href="/panduan" onClick={onClose} className="text-primary underline">
                Baca Panduan
              </Link>
            </p>
          </div>
        </form>
      </Form>
    </DynamicModal>
  );
}
