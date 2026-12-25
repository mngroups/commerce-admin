"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Can } from "@mono/auth/react";
import {
  Badge,
  Button,
  DynamicModal,
  FloatingInput,
  Form,
  InfoNote,
  Label,
  Skeleton,
  Switch,
} from "@mono/ui";
import { formatIndonesianNumber } from "@mono/utils";
import { useState } from "react";
import { Controller, type UseFormReturn, useForm } from "react-hook-form";
import type { z } from "zod";
import { ListError } from "@/components/list-states";
import { LocalDate, LocalDateTime } from "@/components/local-time";
import { toast } from "@/lib/toast";

import {
  useCheckShipping,
  useConnectShipping,
  useDisconnectShipping,
  useShippingAccount,
  useUpdateCod,
  useUpdateShipping,
} from "../hooks/use-shipping-account";
import { useShopInTrial, useShopSandbox } from "../hooks/use-shop-settings";
import {
  BITESHIP_DASHBOARD,
  BITESHIP_PLAN_ADVICE,
  type ConnectShippingForm,
  codFormSchema,
  connectShippingFormSchema,
  type ShippingAccount,
  type ShippingDetailsForm,
  type ShippingSettings,
  shippingDetailsFormSchema,
  shippingPickupSchema,
} from "../schema";
import { AdvancedDisclosure } from "./advanced-disclosure";
import { BiteshipQuotaPanel } from "./biteship-quota";
import { CodOnlyWarning } from "./cod-only-warning";
import { SettingsCard } from "./settings-card";
import { ShippingFields } from "./shipping-fields";
import { TryCourierModal } from "./try-courier-modal";

/** Well-known couriers to start with: as many as Biteship's Starter plan allows. */
const FIRST_COURIERS = ["jne", "jnt", "sicepat"];
const NO_PICKUP = { name: "", phone: "", address: "", postal_code: "" };

/** The shop's own Biteship key: write-only, tested by the API before it is stored. */
function ConnectForm({
  settings,
  onCancel,
  onDone,
}: {
  settings: ShippingSettings;
  onCancel?: () => void;
  onDone: () => void;
}) {
  const connect = useConnectShipping();
  const sandbox = useShopSandbox();
  const { account, suggested_pickup, available_couriers } = settings;
  const form = useForm<ConnectShippingForm>({
    resolver: zodResolver(connectShippingFormSchema),
    mode: "onChange",
    defaultValues: {
      api_key: "",
      couriers:
        account?.couriers ??
        available_couriers.map((c) => c.code).filter((c) => FIRST_COURIERS.includes(c)),
      pickup: account?.pickup ?? suggested_pickup ?? NO_PICKUP,
    },
  });
  const submit = form.handleSubmit((values) =>
    connect.mutate(values, {
      onSuccess: () => {
        toast.success("Biteship terhubung");
        form.resetField("api_key");
        onDone();
      },
    })
  );

  return (
    <form onSubmit={submit} className="min-w-0 space-y-5">
      <Form {...form}>
        <div className="space-y-2">
          <FloatingInput
            control={form.control}
            name="api_key"
            label="Kunci API Biteship"
            type="password"
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">
            Buat kunci API di{" "}
            <a
              href={BITESHIP_DASHBOARD}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              dasbor Biteship
            </a>
            .{" "}
            {sandbox
              ? "Toko ini mode uji: pakai kunci uji coba (biteship_test.…). Ongkir dan pesan kurir hanya simulasi."
              : "Untuk kunci live, minta Biteship mengaktifkan Order API dan isi saldo. Saat dihubungkan, kunci live dicoba dengan satu cek ongkir (sekitar Rp 5). Kunci uji coba hanya untuk toko mode uji."}
          </p>
        </div>
        <ShippingFields control={form.control} couriers={available_couriers} />
        <InfoNote
          type="info"
          title="Paket Biteship yang cocok"
          description={BITESHIP_PLAN_ADVICE}
        />
      </Form>
      <div className="flex flex-wrap justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" className="min-h-10" onClick={onCancel}>
            Batal
          </Button>
        )}
        <Button
          type="submit"
          className="min-h-10"
          disabled={!form.formState.isValid || connect.isPending}
        >
          Hubungkan Biteship
        </Button>
      </div>
    </form>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const copy = () =>
    navigator.clipboard.writeText(value).then(
      () => toast.success(`${label} disalin`),
      () => toast.error(`Gagal menyalin ${label}`)
    );
  return (
    <div className="min-w-0 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex min-w-0 items-center gap-2">
        <code className="min-w-0 flex-1 rounded-md bg-muted px-3 py-2 text-xs break-all">
          {value}
        </code>
        <Button
          type="button"
          variant="outline"
          className="min-h-10 shrink-0"
          aria-label={`Salin ${label}`}
          onClick={copy}
        >
          Salin
        </Button>
      </div>
    </div>
  );
}

function WebhookValues({ webhook }: { webhook: ShippingAccount["webhook"] }) {
  return (
    <div className="min-w-0 space-y-3">
      <CopyRow label="URL webhook" value={webhook.url} />
      <CopyRow label="Nama header" value={webhook.header} />
      <CopyRow label="Secret" value={webhook.secret} />
      <p className="text-xs text-muted-foreground">
        Nyalakan retry di Biteship supaya status tidak terlewat.
      </p>
    </div>
  );
}

/** No webhook yet: status updates do not reach orders, so this stays in sight. */
function NoWebhookWarning() {
  return (
    <InfoNote
      type="warning"
      title="Belum ada webhook masuk"
      description="Tambahkan webhook di dasbor Biteship dengan isian di Lanjutan, supaya status paket masuk sendiri ke pesanan."
    />
  );
}

/** Biteship webhook values: set up once, so folded under Lanjutan until none has arrived. */
function Webhook({ account }: { account: ShippingAccount }) {
  return (
    <AdvancedDisclosure hint="Webhook Biteship" defaultOpen={!account.last_webhook_at}>
      {account.last_webhook_at && (
        <p className="text-sm text-muted-foreground">
          Webhook aktif · terakhir <LocalDateTime iso={account.last_webhook_at} />
        </p>
      )}
      <WebhookValues webhook={account.webhook} />
    </AdvancedDisclosure>
  );
}

/** Biteship refused the last price check: what to do, and a way to see whether it worked. */
function PriceProblem({ problem }: { problem: NonNullable<ShippingAccount["problem"]> }) {
  const check = useCheckShipping();
  const again = () =>
    check.mutate(undefined, {
      onSuccess: ({ account }) =>
        account?.problem
          ? toast.info("Biteship masih menolak cek ongkir")
          : toast.success("Ongkir kurir sudah jalan lagi"),
    });
  return (
    <div className="min-w-0 space-y-3">
      <InfoNote
        type="warning"
        title="Pembeli belum bisa memakai kurir"
        description={
          <>
            <p>{problem.message}</p>
            <p>
              Sejak <LocalDateTime iso={problem.since} />. Selama ini pembeli memakai ongkir tetap
              toko. Kalau ongkir tetapnya Rp 0, pembeli tidak bisa memesan.
            </p>
            <a
              href={BITESHIP_DASHBOARD}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block py-2 font-medium underline underline-offset-2"
            >
              Buka dasbor Biteship
            </a>
          </>
        }
      />
      <Button
        type="button"
        variant="outline"
        className="min-h-10"
        disabled={check.isPending}
        onClick={again}
      >
        Periksa lagi
      </Button>
    </div>
  );
}

function DetailsForm({
  account,
  couriers,
}: {
  account: ShippingAccount;
  couriers: ShippingSettings["available_couriers"];
}) {
  const update = useUpdateShipping();
  const form = useForm<ShippingDetailsForm>({
    resolver: zodResolver(shippingDetailsFormSchema),
    mode: "onChange",
    values: { couriers: account.couriers, pickup: account.pickup },
  });
  const submit = form.handleSubmit((values) =>
    update.mutate(values, { onSuccess: () => toast.success("Pengiriman disimpan") })
  );
  const { isDirty, isValid } = form.formState;
  return (
    <form onSubmit={submit} className="min-w-0 space-y-5">
      <Form {...form}>
        <ShippingFields
          control={form.control}
          couriers={couriers}
          pickupFolded={{
            hint: account.pickup.address || "Belum diisi",
            // A saved address the form would refuse must be in sight to be fixed.
            defaultOpen: !shippingPickupSchema.safeParse(account.pickup).success,
          }}
        />
      </Form>
      <div className="flex justify-end">
        <Button
          type="submit"
          className="min-h-10"
          disabled={!isDirty || !isValid || update.isPending}
        >
          Simpan
        </Button>
      </div>
    </form>
  );
}

type CodInput = z.input<typeof codFormSchema>;
type CodOutput = z.output<typeof codFormSchema>;

/** Cash on delivery: live keys only, because a test key's couriers never collect money. */
function CodForm({ account }: { account: ShippingAccount }) {
  const update = useUpdateCod();
  const live = account.mode === "live";
  const form = useForm<CodInput, unknown, CodOutput>({
    resolver: zodResolver(codFormSchema),
    mode: "onChange",
    values: { enabled: account.cod.enabled, limit: formatIndonesianNumber(account.cod.limit) },
  });
  const plain = form as unknown as UseFormReturn<CodInput>;
  const submit = form.handleSubmit((cod) =>
    update.mutate(cod, {
      onSuccess: () => toast.success(cod.enabled ? "COD dinyalakan" : "Pengaturan COD disimpan"),
    })
  );
  const { isDirty, isValid } = form.formState;
  return (
    <form onSubmit={submit} className="min-w-0 space-y-4 border-t pt-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Bayar di tempat (COD)</h3>
        <p className="text-xs text-muted-foreground">
          Pembeli membayar tunai ke kurir. Konfirmasi tiap pesanan COD dalam 24 jam.{" "}
          <span>Biaya COD ditanggung toko dan dipotong Biteship.</span>
        </p>
      </div>
      <CodOnlyWarning />
      <Form {...plain}>
        <Controller
          control={plain.control}
          name="enabled"
          render={({ field }) => (
            <div className="flex items-center gap-2">
              <Switch
                id="cod-enabled"
                checked={field.value}
                disabled={!live}
                onCheckedChange={field.onChange}
              />
              <Label htmlFor="cod-enabled">Terima COD</Label>
            </div>
          )}
        />
        {!live && (
          <p className="text-xs text-muted-foreground">
            COD hanya bisa dinyalakan dengan kunci live Biteship.
          </p>
        )}
        <FloatingInput control={plain.control} name="limit" label="Batas nilai COD" thousands />
      </Form>
      <div className="flex justify-end">
        <Button
          type="submit"
          className="min-h-10"
          disabled={!isDirty || !isValid || update.isPending}
        >
          Simpan COD
        </Button>
      </div>
    </form>
  );
}

function Connected({
  account,
  couriers,
  onReplace,
}: {
  account: ShippingAccount;
  couriers: ShippingSettings["available_couriers"];
  onReplace: () => void;
}) {
  const disconnect = useDisconnectShipping();
  const sandbox = useShopSandbox();
  const [dialog, setDialog] = useState<"disconnect" | "try" | null>(null);
  const close = () => setDialog(null);

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>
          Biteship · Terhubung sejak <LocalDate iso={account.connected_at} />
        </span>
        {account.mode === "sandbox" && <Badge variant="secondary">Mode uji coba</Badge>}
      </div>
      {account.mode === "sandbox" && (
        <div className="min-w-0 space-y-3">
          <InfoNote
            type="info"
            description={
              sandbox
                ? "Toko mode uji: pembeli melihat ongkir dari akun uji coba ini, dan pesan kurir hanya simulasi."
                : "Pembeli masih melihat ongkir tetap. Ganti dengan kunci live untuk memakai kurir sungguhan."
            }
          />
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => setDialog("try")}
          >
            Coba ongkir dan pesan kurir
          </Button>
        </div>
      )}
      {account.problem && <PriceProblem problem={account.problem} />}
      {account.quota && <BiteshipQuotaPanel quota={account.quota} />}
      {!account.last_webhook_at && <NoWebhookWarning />}
      <DetailsForm account={account} couriers={couriers} />
      <CodForm account={account} />
      <Webhook account={account} />
      <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          className="min-h-10"
          onClick={() => setDialog("disconnect")}
        >
          Putuskan
        </Button>
        <Button type="button" variant="outline" className="min-h-10" onClick={onReplace}>
          Ganti kunci
        </Button>
      </div>
      <TryCourierModal open={dialog === "try"} onClose={close} />
      <DynamicModal
        open={dialog === "disconnect"}
        onOpenChange={close}
        title="Putuskan Biteship?"
        description="Pembeli kembali melihat ongkir tetap. Paket yang sedang jalan tetap dilacak sampai selesai, lalu kunci dihapus."
        confirmLabel="Putuskan"
        cancelLabel="Batal"
        loading={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(undefined, {
            onSuccess: () => toast.success("Biteship diputuskan"),
            onSettled: close,
          })
        }
      />
    </div>
  );
}

function ShippingCard() {
  const { data, isLoading, isError, refetch } = useShippingAccount();
  const [replacing, setReplacing] = useState(false);
  const inTrial = useShopInTrial();
  if (data?.available === false) return null;

  let body: React.ReactNode;
  if (isLoading) body = <Skeleton data-testid="shipping-skeleton" className="h-24 rounded-xl" />;
  else if (isError || !data)
    body = <ListError message="Gagal memuat pengiriman" onRetry={() => refetch()} />;
  else if (!data.settings.account || replacing)
    body = (
      <ConnectForm
        settings={data.settings}
        onCancel={replacing ? () => setReplacing(false) : undefined}
        onDone={() => setReplacing(false)}
      />
    );
  else
    body = (
      <Connected
        account={data.settings.account}
        couriers={data.settings.available_couriers}
        onReplace={() => setReplacing(true)}
      />
    );

  const required = inTrial && data?.available === true && !data.settings.account;
  return (
    <SettingsCard
      id="settings-shipping"
      title="Pengiriman"
      description="Ongkir asli kurir di checkout, dan kurir dipesan langsung dari pesanan. Biaya dipotong dari saldo Biteship toko."
    >
      {required && (
        <div className="mb-4">
          <InfoNote
            type="warning"
            title="Wajib untuk toko di masa awal"
            description="Toko di masa awal belum bisa menerima pesanan sebelum Biteship terhubung."
          />
        </div>
      )}
      {body}
    </SettingsCard>
  );
}

/** Settings card for couriers; owners and staff with shop.settings:manage only. */
export function ShippingSection() {
  return (
    <Can perm="shop.settings:manage">
      <ShippingCard />
    </Can>
  );
}
