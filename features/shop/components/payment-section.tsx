"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Can } from "@mono/auth/react";
import {
  Button,
  DynamicModal,
  FloatingInput,
  Form,
  InfoNote,
  Label,
  RadioGroup,
  RadioGroupItem,
  Skeleton,
} from "@mono/ui";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { ListError } from "@/components/list-states";
import { LocalDate, LocalDateTime } from "@/components/local-time";
import { toast } from "@/lib/toast";

import {
  useConnectPaymentAccount,
  useDisconnectPaymentAccount,
  usePaymentAccount,
} from "../hooks/use-payment-account";
import { useShopSandbox } from "../hooks/use-shop-settings";
import {
  PAYMENT_PROVIDERS,
  type PaymentAccount,
  type PaymentAccountForm,
  type PaymentProvider,
  PROVIDER_NAMES,
  paymentAccountFormSchema,
} from "../schema";
import { AdvancedDisclosure } from "./advanced-disclosure";
import { REFUND_CONSENT_ANCHOR, RefundConsentCard } from "./refund-consent-card";
import { SettingsCard } from "./settings-card";

const EMPTY: Record<PaymentProvider, PaymentAccountForm> = {
  xendit: { provider: "xendit", secret_key: "", callback_token: "" },
  midtrans: { provider: "midtrans", server_key: "", signature_key: "", client_key: "" },
};

/** Where each gateway's dashboard keeps the keys, and where the webhook URL goes. */
const GUIDE: Record<PaymentProvider, { keys: string; webhook: string; test: string }> = {
  xendit: {
    keys: "Ambil keduanya dari dasbor Xendit: Settings → API Keys, dan Settings → Callbacks.",
    webhook: "Tempel URL ini di Xendit → Settings → Callbacks → Invoices paid.",
    test: "Kirim test callback dari dasbor Xendit untuk memastikan URL sudah benar.",
  },
  midtrans: {
    keys: "Ambil ketiganya dari dasbor Midtrans: Settings → Access Keys. Server key sandbox diawali SB-.",
    webhook: "Tempel URL ini di Midtrans → Settings → Payment → Notification URL.",
    test: "Kirim test notifikasi dari dasbor Midtrans untuk memastikan URL sudah benar.",
  },
};

/** Which keys the shop takes: sandbox keys in mode uji, production keys otherwise. */
export const KEY_MODE_HINT = {
  sandbox: "Toko ini mode uji: pakai key sandbox (Midtrans SB-…, Xendit xnd_development_…).",
  live: "Pakai key production; key sandbox hanya untuk toko mode uji.",
} as const;

/** New shops need a gateway that can refund automatically; the API refuses the others. */
const RECOMMENDED: PaymentProvider = "midtrans";

/** The shop's own gateway keys: write-only, tested by the API before they are stored. */
function ConnectForm({
  initial = RECOMMENDED,
  onCancel,
  onDone,
}: {
  initial?: PaymentProvider;
  onCancel?: () => void;
  onDone: () => void;
}) {
  const sandbox = useShopSandbox();
  const uid = useId();
  const connect = useConnectPaymentAccount();
  const form = useForm<PaymentAccountForm>({
    resolver: zodResolver(paymentAccountFormSchema),
    mode: "onChange",
    defaultValues: EMPTY[initial],
  });
  const provider = form.watch("provider");
  const name = PROVIDER_NAMES[provider];
  const submit = form.handleSubmit((keys) =>
    connect.mutate(keys, {
      onSuccess: () => {
        toast.success(`${PROVIDER_NAMES[keys.provider]} terhubung`);
        form.reset(EMPTY[keys.provider]);
        onDone();
      },
    })
  );

  return (
    <form onSubmit={submit} className="min-w-0 space-y-4">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Gateway pembayaran</legend>
        <RadioGroup
          value={provider}
          onValueChange={(next) => form.reset(EMPTY[next as PaymentProvider])}
          className="flex flex-wrap gap-4"
        >
          {PAYMENT_PROVIDERS.map((p) => {
            const hintId = p === RECOMMENDED ? `${uid}-${p}-hint` : undefined;
            return (
              <div key={p} className="flex min-h-10 min-w-0 items-center gap-2">
                <RadioGroupItem id={`${uid}-${p}`} value={p} aria-describedby={hintId} />
                <div className="min-w-0">
                  <Label htmlFor={`${uid}-${p}`}>{PROVIDER_NAMES[p]}</Label>
                  {hintId && (
                    <p id={hintId} className="text-xs text-muted-foreground">
                      Disarankan untuk toko baru
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </RadioGroup>
      </fieldset>
      <Form {...form}>
        {provider === "midtrans" ? (
          <>
            <FloatingInput
              key="server_key"
              control={form.control}
              name="server_key"
              label="Server Key"
              type="password"
              autoComplete="off"
            />
            <FloatingInput
              key="signature_key"
              control={form.control}
              name="signature_key"
              label="Signature Secret Key"
              type="password"
              autoComplete="off"
            />
            <FloatingInput
              key="client_key"
              control={form.control}
              name="client_key"
              label="Client Key"
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">
              Dengan Client Key, pembeli membayar lewat popup di halaman toko.
            </p>
          </>
        ) : (
          <>
            <FloatingInput
              key="secret_key"
              control={form.control}
              name="secret_key"
              label="Secret API Key"
              type="password"
              autoComplete="off"
            />
            <FloatingInput
              key="callback_token"
              control={form.control}
              name="callback_token"
              label="Callback Verification Token"
              type="password"
              autoComplete="off"
            />
          </>
        )}
      </Form>
      <p className="text-xs text-muted-foreground">
        {GUIDE[provider].keys} {sandbox ? KEY_MODE_HINT.sandbox : KEY_MODE_HINT.live}
      </p>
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
          Hubungkan {name}
        </Button>
      </div>
    </form>
  );
}

function Connected({ account, onReplace }: { account: PaymentAccount; onReplace: () => void }) {
  const disconnect = useDisconnectPaymentAccount();
  const [confirming, setConfirming] = useState(false);
  const name = PROVIDER_NAMES[account.provider];
  const guide = GUIDE[account.provider];
  const close = () => setConfirming(false);
  const copy = () =>
    navigator.clipboard.writeText(account.webhook_url).then(
      () => toast.success("URL disalin"),
      () => toast.error("Gagal menyalin URL")
    );

  return (
    <div className="min-w-0 space-y-4">
      <p className="text-sm">
        {name} · Terhubung sejak <LocalDate iso={account.connected_at} />
      </p>
      {account.provider === "midtrans" && (
        <p className="text-sm text-muted-foreground">
          {account.client_key
            ? "Pembeli membayar lewat popup di halaman toko."
            : "Pembeli membayar di halaman Midtrans. Hubungkan ulang dengan Client Key untuk memakai popup."}
        </p>
      )}
      {account.last_webhook_at ? (
        <p className="text-sm text-muted-foreground">
          Webhook terakhir diterima: <LocalDateTime iso={account.last_webhook_at} />
        </p>
      ) : (
        <InfoNote
          type="warning"
          title="Belum ada webhook masuk"
          description={`Pasang URL webhook dari Lanjutan di bawah. ${guide.test}`}
        />
      )}
      {/* Set up once in the gateway's dashboard: open by itself until a webhook arrives. */}
      <AdvancedDisclosure hint={`URL webhook ${name}`} defaultOpen={!account.last_webhook_at}>
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-medium">URL webhook</p>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 rounded-md bg-muted px-3 py-2 text-xs break-all">
              {account.webhook_url}
            </code>
            <Button type="button" variant="outline" className="min-h-10" onClick={copy}>
              Salin URL
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">{guide.webhook}</p>
        </div>
      </AdvancedDisclosure>
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-10"
          onClick={() => setConfirming(true)}
        >
          Putuskan
        </Button>
        <Button type="button" variant="outline" className="min-h-10" onClick={onReplace}>
          Ganti kunci
        </Button>
      </div>
      <DynamicModal
        open={confirming}
        onOpenChange={close}
        title={`Putuskan ${name}?`}
        description="Kunci disimpan sampai pesanan yang menunggu pembayaran selesai, lalu dihapus."
        confirmLabel="Putuskan"
        cancelLabel="Batal"
        loading={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(undefined, {
            onSuccess: () => toast.success(`${name} diputuskan`),
            onSettled: close,
          })
        }
      />
    </div>
  );
}

function PaymentCard({ onConnected }: { onConnected: () => void }) {
  const { data, isLoading, isError, refetch } = usePaymentAccount();
  const [replacing, setReplacing] = useState(false);

  let body: React.ReactNode;
  if (isLoading) body = <Skeleton data-testid="payment-skeleton" className="h-24 rounded-xl" />;
  else if (isError || !data)
    body = <ListError message="Gagal memuat pembayaran online" onRetry={() => refetch()} />;
  else if (!data.available)
    body = <p className="text-sm text-muted-foreground">Pembayaran online belum tersedia</p>;
  else if (!data.account || replacing)
    body = (
      <ConnectForm
        initial={data.account?.provider}
        onCancel={replacing ? () => setReplacing(false) : undefined}
        onDone={() => {
          setReplacing(false);
          onConnected();
        }}
      />
    );
  else body = <Connected account={data.account} onReplace={() => setReplacing(true)} />;

  return (
    <SettingsCard
      id="settings-payment"
      title="Pembayaran online"
      description="Pembeli membayar lewat QRIS, virtual account, atau e-wallet. Dana masuk ke akun Xendit atau Midtrans milik toko."
    >
      {body}
    </SettingsCard>
  );
}

/** Settings card for online payment; owners and staff with shop.settings:manage only. */
export function PaymentSection() {
  // A trial shop that has just connected a gateway still owes its refund consent: take it there.
  const toConsent = () =>
    // After the connect has rendered, so a card that was waiting for the gateway is in place.
    setTimeout(
      () =>
        document.getElementById(REFUND_CONSENT_ANCHOR)?.scrollIntoView?.({ behavior: "smooth" }),
      0
    );
  return (
    <Can perm="shop.settings:manage">
      <PaymentCard onConnected={toConsent} />
      <RefundConsentCard />
    </Can>
  );
}
