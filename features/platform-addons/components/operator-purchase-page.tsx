"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, DynamicModal, FloatingTextarea, Form, PageHeader, Skeleton } from "@mono/ui";
import { Check, MessageCircle, Play, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ListError } from "@/components/list-states";
import { LocalDateTime } from "@/components/local-time";
import { PurchaseStatusLabel } from "@/features/addons/components/purchase-status";
import { waLink } from "@/features/addons/schema";
import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";

import {
  useCancelOperatorPurchase,
  useFinishPurchase,
  useOperatorPurchase,
  useSaveNote,
  useStartPurchase,
} from "../hooks/use-platform-addons";
import type { OperatorPurchase } from "../schema";

const BACK = { href: "/platform/add-ons", label: "Kembali ke Add-ons toko" };
const CANCELLABLE = ["awaiting_payment", "queued", "in_progress"];
const LINK = "break-all text-primary underline-offset-4 hover:underline";
const SECTION = "space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6";

const fileName = (key: string) => key.split("/").pop() ?? key;

function Answers({ purchase: p }: { purchase: OperatorPurchase }) {
  const a = p.answers;
  const rows: [string, React.ReactNode][] = [];
  if (a.contact_whatsapp) rows.push(["WhatsApp", a.contact_whatsapp]);
  if (a.daily_budget !== undefined) rows.push(["Budget harian", formatRupiah(a.daily_budget)]);
  if (a.product_ids)
    rows.push([
      "Produk",
      <ul key="products" className="space-y-0.5">
        {a.product_ids.map((id) => (
          <li key={id}>{p.products.find((x) => x.id === id)?.name ?? "Produk sudah dihapus"}</li>
        ))}
      </ul>,
    ]);
  if (a.attachments?.length)
    rows.push([
      "Materi",
      <ul key="files" className="space-y-0.5">
        {a.attachments.map((key, i) => (
          <li key={key}>
            <a href={p.attachment_urls[i]} target="_blank" rel="noopener" className={LINK}>
              {fileName(key)}
            </a>
          </li>
        ))}
      </ul>,
    ]);
  if (a.material_link)
    rows.push([
      "Link materi",
      <a key="link" href={a.material_link} target="_blank" rel="noopener" className={LINK}>
        {a.material_link}
      </a>,
    ]);
  if (a.notes)
    rows.push([
      "Catatan penjual",
      <span key="notes" className="whitespace-pre-line">
        {a.notes}
      </span>,
    ]);
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">Tidak ada data.</p>;
  return (
    <dl className="grid gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([term, value]) => (
        <div key={term} className="min-w-0">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const noteSchema = z.object({ note: z.string().max(2000, "Maksimal 2000 karakter") });

function NoteEditor({ purchase: p }: { purchase: OperatorPurchase }) {
  const save = useSaveNote();
  const form = useForm<z.infer<typeof noteSchema>>({
    resolver: zodResolver(noteSchema),
    defaultValues: { note: p.operator_note ?? "" },
  });
  const submit = form.handleSubmit(({ note }) =>
    save.mutate(
      { id: p.id, note: note.trim() || null },
      { onSuccess: () => toast.success("Catatan disimpan") }
    )
  );
  return (
    <section className={SECTION}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">Catatan untuk penjual</h2>
        <p className="text-sm text-muted-foreground">
          Penjual melihat catatan ini di halaman pembeliannya.
        </p>
      </div>
      <Form {...form}>
        <form onSubmit={submit} className="space-y-3">
          <FloatingTextarea
            control={form.control}
            name="note"
            label="Catatan untuk penjual"
            maxChars={2000}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {p.operator_note_at && (
                <>
                  Terakhir disimpan <LocalDateTime iso={p.operator_note_at} />
                </>
              )}
            </span>
            <Button type="submit" variant="outline" className="min-h-11" disabled={save.isPending}>
              Simpan catatan
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}

const cancelSchema = z.object({
  reason: z.string().trim().min(1, "Tulis alasan pembatalan").max(200, "Maksimal 200 karakter"),
});

function CancelModal({
  purchase: p,
  open,
  onClose,
}: {
  purchase: OperatorPurchase;
  open: boolean;
  onClose: () => void;
}) {
  const cancel = useCancelOperatorPurchase();
  const form = useForm<z.input<typeof cancelSchema>>({
    resolver: zodResolver(cancelSchema),
    mode: "onChange",
    defaultValues: { reason: "" },
  });
  useEffect(() => {
    if (open) form.reset({ reason: "" });
  }, [open, form]);
  const submit = form.handleSubmit(({ reason }) =>
    cancel.mutate(
      { id: p.id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success("Pesanan add-on dibatalkan");
          onClose();
        },
      }
    )
  );
  return (
    <DynamicModal
      open={open}
      onOpenChange={onClose}
      title="Batalkan pesanan add-on?"
      description={
        p.status === "awaiting_payment"
          ? "Tagihannya ikut dibatalkan. Penjual melihat alasannya."
          : "Penjual sudah membayar: kembalikan dananya secara manual. Penjual melihat alasannya."
      }
      confirmLabel="Batalkan pesanan"
      cancelLabel="Kembali"
      variant="danger"
      onConfirm={submit}
      confirmDisabled={!form.formState.isValid}
      loading={cancel.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit}>
          <FloatingTextarea control={form.control} name="reason" label="Alasan" maxChars={200} />
        </form>
      </Form>
    </DynamicModal>
  );
}

/** One add-on order: what the seller sent, how to reach them, and moving the work along. */
export function OperatorPurchasePage({ id }: { id: string }) {
  const { data: p, isLoading, isError, refetch } = useOperatorPurchase(id);
  const start = useStartPurchase();
  const finish = useFinishPurchase();
  const [cancelling, setCancelling] = useState(false);

  if (isLoading) return <Skeleton className="h-60 w-full" />;
  if (isError || !p)
    return <ListError message="Gagal memuat pesanan add-on" onRetry={() => refetch()} />;
  const busy = start.isPending || finish.isPending;

  return (
    <div className="max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader title={p.addon_name} subtitle={p.shop_name} back={BACK} linkComponent={Link} />
      <section className={SECTION}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PurchaseStatusLabel status={p.status} />
          <p className="text-lg font-semibold">{formatRupiah(p.price)}</p>
        </div>
        <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-muted-foreground">Toko</dt>
            <dd className="font-medium break-words">{p.shop_name}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground">Email tagihan</dt>
            <dd className="font-medium break-all">{p.shop_billing_email ?? "–"}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground">Tagihan</dt>
            <dd className="font-medium">{p.invoice.number}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-muted-foreground">Dibayar</dt>
            <dd className="font-medium">
              {p.paid_at ? <LocalDateTime iso={p.paid_at} /> : "Belum dibayar"}
            </dd>
          </div>
        </dl>
        {p.cancel_reason && <p className="text-sm">Alasan batal: {p.cancel_reason}</p>}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {p.answers.contact_whatsapp && (
            <Button asChild variant="outline" className="min-h-11">
              <a href={waLink(p.answers.contact_whatsapp)} target="_blank" rel="noopener">
                <MessageCircle />
                Chat WhatsApp
              </a>
            </Button>
          )}
          {p.status === "queued" && (
            <Button className="min-h-11" disabled={busy} onClick={() => start.mutate(p.id)}>
              <Play />
              Mulai kerjakan
            </Button>
          )}
          {p.status === "in_progress" && (
            <Button className="min-h-11" disabled={busy} onClick={() => finish.mutate(p.id)}>
              <Check />
              Tandai selesai
            </Button>
          )}
          {CANCELLABLE.includes(p.status) && (
            <Button variant="outline" className="min-h-11" onClick={() => setCancelling(true)}>
              <X />
              Batalkan
            </Button>
          )}
        </div>
      </section>
      <section className={SECTION}>
        <h2 className="text-base font-semibold">Data dari penjual</h2>
        <Answers purchase={p} />
      </section>
      <NoteEditor key={p.operator_note_at ?? "none"} purchase={p} />
      <CancelModal purchase={p} open={cancelling} onClose={() => setCancelling(false)} />
    </div>
  );
}
