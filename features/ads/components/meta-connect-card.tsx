"use client";

import { useCan } from "@mono/auth/react";
import { Button, DynamicModal, FloatingSelect, Form } from "@mono/ui";
import { cn } from "@mono/utils";
import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";

import { useShopTimezone } from "@/features/shop/hooks/use-shop-settings";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { writeParams } from "@/lib/url-params";

import {
  useCompleteMeta,
  useConnectMeta,
  useDisconnectMeta,
  useMetaAccounts,
  useMetaStatus,
  usePickMetaAccount,
} from "../hooks/use-meta-status";
import type { MetaStatus } from "../meta-schema";

const FAILED = "Gagal menghubungkan Meta. Coba lagi.";
const CARD = "min-w-0 rounded-2xl border bg-card p-4 shadow-xs md:p-6";

/**
 * What Meta sent the browser back with. The one-time `code` and `state` leave the address bar
 * before anything else runs, so a reload, a bookmark or the history never carries them.
 */
function useMetaReturn(canManage: boolean, onPick: () => void) {
  const complete = useCompleteMeta();
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once per page load; the params are gone after the first pass, which also keeps a strict-mode double effect from sending the code twice
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const outcome = params.get("meta");
    if (!outcome) return;
    const code = params.get("code");
    const state = params.get("state");
    writeParams({ meta: undefined, code: undefined, state: undefined });
    if (outcome === "cancelled") toast.error("Menghubungkan Meta dibatalkan");
    else if (outcome === "error") toast.error(FAILED);
    else if (outcome === "complete" && !(code && state && canManage)) toast.error(FAILED);
    else if (outcome === "complete" && code && state) {
      complete.mutate(
        { code, state },
        {
          onSuccess: ({ result }) => {
            if (result === "pick") {
              toast.success("Akun Meta terhubung. Pilih akun iklan.");
              onPick();
            } else toast.success("Akun Meta terhubung kembali.");
          },
        }
      );
    }
  }, []);
}

function AccountPicker({ status, onDone }: { status: MetaStatus; onDone: () => void }) {
  const accounts = useMetaAccounts(true);
  const pick = usePickMetaAccount();
  const form = useForm<{ ad_account_id: string }>({
    defaultValues: { ad_account_id: status.ad_account?.id ?? "" },
  });
  const value = form.watch("ad_account_id");
  const options = (accounts.data ?? []).map((a) => ({
    value: a.id,
    label: `${a.name} (${a.currency})`,
  }));
  const submit = form.handleSubmit(({ ad_account_id }) =>
    pick.mutate(ad_account_id, {
      onSuccess: () => {
        toast.success("Akun iklan disimpan. Biaya sedang diambil.");
        onDone();
      },
    })
  );
  return (
    <Form {...form}>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <FloatingSelect
            control={form.control}
            name="ad_account_id"
            label="Pilih akun iklan"
            options={options}
            loading={accounts.isLoading}
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit" className="min-h-10" disabled={!value || pick.isPending}>
            Simpan
          </Button>
          {status.status !== "pending_account" && (
            <Button type="button" variant="outline" className="min-h-10" onClick={onDone}>
              Batal
            </Button>
          )}
        </div>
      </form>
    </Form>
  );
}

function Connection({
  status,
  canManage,
  picking,
  setPicking,
}: {
  status: MetaStatus;
  canManage: boolean;
  picking: boolean;
  setPicking: (picking: boolean) => void;
}) {
  const timezone = useShopTimezone();
  const connect = useConnectMeta();
  const disconnect = useDisconnectMeta();
  const [confirming, setConfirming] = useState(false);
  const name = status.ad_account?.name;

  const showPicker = canManage && (picking || status.status === "pending_account");
  const reconnect = status.status === "reconnect";
  const fetched = status.last_synced_at
    ? `Biaya terakhir diambil ${formatDateTime(status.last_synced_at, timezone)}`
    : null;

  return (
    <>
      <section aria-label="Hubungkan Meta" className={cn(CARD, "space-y-3")}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-medium">{name ?? "Akun Meta belum terhubung"}</p>
            {fetched && <p className="text-xs text-muted-foreground">{fetched}</p>}
          </div>
          {canManage && !showPicker && (
            <div className="flex flex-wrap gap-2">
              {status.status === "none" && (
                <Button
                  className="min-h-10"
                  disabled={connect.isPending}
                  onClick={() => connect.mutate()}
                >
                  Hubungkan Meta
                </Button>
              )}
              {status.status === "active" && (
                <>
                  <Button variant="outline" className="min-h-10" onClick={() => setPicking(true)}>
                    Ganti akun
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-10"
                    onClick={() => setConfirming(true)}
                  >
                    Putuskan
                  </Button>
                </>
              )}
              {reconnect && (
                <>
                  <Button
                    className="min-h-10"
                    disabled={connect.isPending}
                    onClick={() => connect.mutate()}
                  >
                    Hubungkan ulang
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-10"
                    onClick={() => setConfirming(true)}
                  >
                    Putuskan
                  </Button>
                </>
              )}
            </div>
          )}
        </div>
        {reconnect && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"
          >
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            Sambungan Meta kedaluwarsa. Hubungkan ulang.
          </p>
        )}
        {status.ad_account && !status.currency_supported && (
          <p className="text-sm text-muted-foreground">
            Biaya hanya didukung untuk akun iklan dalam Rupiah (IDR).
          </p>
        )}
        {showPicker && <AccountPicker status={status} onDone={() => setPicking(false)} />}
      </section>
      <DynamicModal
        open={confirming}
        onOpenChange={setConfirming}
        title="Putuskan akun Meta"
        description="Putuskan akun Meta? Data biaya yang sudah diambil ikut dihapus."
        confirmLabel="Putuskan"
        cancelLabel="Batal"
        variant="danger"
        loading={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(undefined, {
            onSuccess: () => {
              toast.success("Akun Meta diputus");
              setConfirming(false);
              setPicking(false);
            },
          })
        }
      />
    </>
  );
}

/** The Meta connection at the top of Iklan; absent where Hubungkan Meta is not offered. */
export function MetaConnectCard() {
  const canManage = useCan("shop.settings:manage");
  const status = useMetaStatus(true);
  const [picking, setPicking] = useState(false);
  // Runs from the first render, before the status arrives, so the one-time code is never kept.
  useMetaReturn(canManage, () => setPicking(true));
  if (!status.data?.available) return null;
  return (
    <Connection
      status={status.data}
      canManage={canManage}
      picking={picking}
      setPicking={setPicking}
    />
  );
}
