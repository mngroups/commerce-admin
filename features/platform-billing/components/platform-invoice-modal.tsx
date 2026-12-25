"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, DynamicModal, FloatingInput, Form, Skeleton } from "@mono/ui";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { ListError } from "@/components/list-states";
import { Facts, Lines } from "@/features/billing/components/invoice-detail-modal";
import { hasPayLink, type Invoice } from "@/features/billing/schema";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";
import { toast } from "@/lib/toast";

import { type Adjustment, type AdjustmentInput, adjustmentSchema } from "../adjustment-schema";
import { useChangeInvoice, usePlatformInvoice } from "../hooks/use-platform-invoices";

/** One mutation per open invoice, so every action waits for the one in flight. */
type Change = ReturnType<typeof useChangeInvoice>;
type Confirm = "issue" | "void" | null;
const EMPTY: AdjustmentInput = { description: "", amount: "" };

function AdjustmentForm({ change, onDone }: { change: Change; onDone: () => void }) {
  const form = useForm<AdjustmentInput, unknown, Adjustment>({
    resolver: zodResolver(adjustmentSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const plain = form as unknown as UseFormReturn<AdjustmentInput>;
  const submit = form.handleSubmit((v) =>
    change.mutate({ kind: "add", ...v }, { onSuccess: onDone })
  );
  const { isValid, isDirty } = form.formState;
  return (
    <Form {...plain}>
      <form onSubmit={submit} className="space-y-3 rounded-xl border p-3">
        <FloatingInput control={plain.control} name="description" label="Keterangan" />
        <FloatingInput
          control={plain.control}
          name="amount"
          label="Nominal (Rp)"
          inputMode="numeric"
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" className="min-h-10" onClick={onDone}>
            Batal
          </Button>
          <Button
            type="submit"
            className="min-h-10"
            disabled={!isValid || !isDirty || change.isPending}
          >
            Tambahkan
          </Button>
        </div>
      </form>
    </Form>
  );
}

/** An issued invoice whose payment link the gateway failed to create: issuing again retries it. */
function MissingLink({ change }: { change: Change }) {
  const retry = () =>
    change.mutate(
      { kind: "issue" },
      {
        // The API still answers 200 when the gateway fails again; only the link tells.
        onSuccess: (invoice) =>
          hasPayLink(invoice)
            ? toast.success("Link pembayaran dibuat")
            : toast.error("Link pembayaran masih belum bisa dibuat"),
      }
    );
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted/50 p-3">
      <p className="min-w-0 text-sm text-muted-foreground">
        Link pembayaran belum dibuat. Terbitkan ulang untuk mencoba lagi.
      </p>
      <Button
        variant="outline"
        className="min-h-10 max-md:w-full"
        disabled={change.isPending}
        onClick={retry}
      >
        Terbitkan ulang
      </Button>
    </div>
  );
}

function Actions({ invoice, change }: { invoice: Invoice; change: Change }) {
  const [confirm, setConfirm] = useState<Confirm>(null);
  const draft = invoice.status === "draft";
  const voidable = draft || invoice.status === "issued";
  if (!voidable) return null;
  // The API refuses it here: an add-on invoice is voided with its purchase.
  if (invoice.kind === "addon")
    return (
      <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-muted-foreground">
        <span>Tagihan add-on dibatalkan dari halaman Add-ons toko.</span>
        {invoice.addon_purchase_id && (
          <Button asChild variant="outline" className="min-h-10">
            <Link href={`/platform/add-ons/${invoice.addon_purchase_id}`}>Buka pesanan add-on</Link>
          </Button>
        )}
      </div>
    );

  if (confirm) {
    const issuing = confirm === "issue";
    return (
      <div className="space-y-3 rounded-xl bg-muted/50 p-3">
        <p className="text-sm">
          {issuing
            ? "Terbitkan tagihan ini? Toko akan menerimanya dan tidak bisa diubah lagi."
            : "Batalkan tagihan ini? Tindakan ini tidak bisa diurungkan."}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" className="min-h-10" onClick={() => setConfirm(null)}>
            Kembali
          </Button>
          <Button
            variant={issuing ? "default" : "destructive"}
            className="min-h-10"
            disabled={change.isPending}
            onClick={() =>
              change.mutate(
                { kind: confirm },
                {
                  onSuccess: () => {
                    setConfirm(null);
                    toast.success(issuing ? "Tagihan diterbitkan" : "Tagihan dibatalkan");
                  },
                }
              )
            }
          >
            {issuing ? "Ya, terbitkan" : "Ya, batalkan"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button
        variant="outline"
        className="min-h-10"
        disabled={change.isPending}
        onClick={() => setConfirm("void")}
      >
        Batalkan tagihan
      </Button>
      {draft && (
        <Button
          className="min-h-10"
          disabled={change.isPending}
          onClick={() => setConfirm("issue")}
        >
          Terbitkan
        </Button>
      )}
    </div>
  );
}

function Body({ invoice }: { invoice: Invoice }) {
  const change = useChangeInvoice(invoice.id);
  const [adding, setAdding] = useState(false);
  const draft = invoice.status === "draft";
  return (
    <div className="space-y-5">
      <p className="text-sm font-medium break-words">{invoice.shop_name}</p>
      <Facts invoice={invoice} timezone={PLATFORM_TIMEZONE} />
      <Lines
        invoice={invoice}
        lineAction={(line) =>
          draft && line.kind === "adjustment" ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Hapus ${line.description}`}
              disabled={change.isPending}
              onClick={() => change.mutate({ kind: "delete", lineId: line.id })}
            >
              <Trash2 />
            </Button>
          ) : null
        }
      />
      {draft &&
        (adding ? (
          <AdjustmentForm change={change} onDone={() => setAdding(false)} />
        ) : (
          <Button variant="outline" className="min-h-10" onClick={() => setAdding(true)}>
            Tambah penyesuaian
          </Button>
        ))}
      {invoice.status === "issued" && !hasPayLink(invoice) && <MissingLink change={change} />}
      {/* Keyed by status: a confirm step never outlives the state it was asked about. */}
      <Actions key={invoice.status} invoice={invoice} change={change} />
    </div>
  );
}

/** The operator's invoice: adjust a draft, issue it, or void it. `id` comes from the URL. */
export function PlatformInvoiceModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data: invoice, isError, refetch } = usePlatformInvoice(id);

  let body: React.ReactNode = (
    <div className="space-y-3" data-testid="platform-invoice-skeleton">
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
  // Data first: a failed background reload keeps the invoice on screen.
  if (invoice) body = <Body key={invoice.id} invoice={invoice} />;
  else if (isError) body = <ListError message="Gagal memuat tagihan" onRetry={() => refetch()} />;

  return (
    <DynamicModal
      open={id !== null}
      onOpenChange={(open) => !open && onClose()}
      title={invoice?.number ? `Tagihan ${invoice.number}` : "Draf tagihan"}
    >
      {body}
    </DynamicModal>
  );
}
