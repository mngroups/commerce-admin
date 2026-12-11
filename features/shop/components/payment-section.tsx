"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Can } from "@mono/auth/react";
import { Button, DynamicModal, FloatingInput, Form, Skeleton } from "@mono/ui";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ListError } from "@/components/list-states";
import { formatDate, formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";

import {
  useConnectPaymentAccount,
  useDisconnectPaymentAccount,
  usePaymentAccount,
} from "../hooks/use-payment-account";
import { type PaymentAccount, type PaymentAccountForm, paymentAccountFormSchema } from "../schema";
import { SettingsCard } from "./settings-card";

const EMPTY: PaymentAccountForm = { secret_key: "", callback_token: "" };

/** The shop's own Xendit keys: write-only, tested by the API before they are stored. */
function ConnectForm({ onCancel, onDone }: { onCancel?: () => void; onDone: () => void }) {
  const connect = useConnectPaymentAccount();
  const form = useForm<PaymentAccountForm>({
    resolver: zodResolver(paymentAccountFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const submit = form.handleSubmit((keys) =>
    connect.mutate(keys, {
      onSuccess: () => {
        toast.success("Xendit terhubung");
        form.reset(EMPTY);
        onDone();
      },
    })
  );

  return (
    <form onSubmit={submit} className="min-w-0 space-y-4">
      <Form {...form}>
        <FloatingInput
          control={form.control}
          name="secret_key"
          label="Secret API Key"
          type="password"
          autoComplete="off"
        />
        <FloatingInput
          control={form.control}
          name="callback_token"
          label="Callback Verification Token"
          type="password"
          autoComplete="off"
        />
      </Form>
      <p className="text-xs text-muted-foreground">
        Ambil keduanya dari dasbor Xendit: Settings → API Keys, dan Settings → Callbacks.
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
          Hubungkan Xendit
        </Button>
      </div>
    </form>
  );
}

function Connected({ account, onReplace }: { account: PaymentAccount; onReplace: () => void }) {
  const disconnect = useDisconnectPaymentAccount();
  const [confirming, setConfirming] = useState(false);
  const close = () => setConfirming(false);
  const copy = () =>
    navigator.clipboard.writeText(account.webhook_url).then(
      () => toast.success("URL disalin"),
      () => toast.error("Gagal menyalin URL")
    );

  return (
    <div className="min-w-0 space-y-4">
      <p className="text-sm">Xendit · Terhubung sejak {formatDate(account.connected_at)}</p>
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
        <p className="text-xs text-muted-foreground">
          Tempel URL ini di Xendit → Settings → Callbacks → Invoices paid.
        </p>
      </div>
      {account.last_webhook_at ? (
        <p className="text-sm text-muted-foreground">
          Webhook terakhir diterima: {formatDateTime(account.last_webhook_at)}
        </p>
      ) : (
        <div
          role="status"
          className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
        >
          <p className="font-medium">Belum ada webhook masuk</p>
          <p>Kirim test callback dari dasbor Xendit untuk memastikan URL sudah benar.</p>
        </div>
      )}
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
        title="Putuskan Xendit?"
        description="Kunci disimpan sampai pesanan yang menunggu pembayaran selesai, lalu dihapus."
        confirmLabel="Putuskan"
        cancelLabel="Batal"
        loading={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(undefined, {
            onSuccess: () => toast.success("Xendit diputuskan"),
            onSettled: close,
          })
        }
      />
    </div>
  );
}

function PaymentCard() {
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
        onCancel={replacing ? () => setReplacing(false) : undefined}
        onDone={() => setReplacing(false)}
      />
    );
  else body = <Connected account={data.account} onReplace={() => setReplacing(true)} />;

  return (
    <SettingsCard
      id="settings-payment"
      title="Pembayaran online"
      description="Pembeli membayar lewat QRIS, virtual account, atau e-wallet di halaman Xendit. Dana masuk ke akun Xendit toko Anda."
    >
      {body}
    </SettingsCard>
  );
}

/** Settings card for online payment; owners and staff with shop.settings:manage only. */
export function PaymentSection() {
  return (
    <Can perm="shop.settings:manage">
      <PaymentCard />
    </Can>
  );
}
