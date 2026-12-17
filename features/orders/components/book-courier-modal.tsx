"use client";

import { Badge, DynamicModal, InfoNote, Skeleton, TipeOptionGroup } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { useState } from "react";

import { ListError } from "@/components/list-states";
import { deliveryTime, rateKey } from "@/features/shop/schema";
import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";

import { useCourierRates, type useOrderAction } from "../hooks/use-orders";
import type { Order } from "../schema";
import { DashboardLink } from "./courier-panel";

/** What this courier costs the shop against the shipping the buyer paid. */
function difference(cost: number, paid: number): string {
  if (cost === paid) return "Sama dengan ongkir pembeli";
  return `${cost > paid ? "+" : "−"}${formatRupiah(Math.abs(cost - paid))} dari ongkir pembeli`;
}

/** The seller picks a courier service; the buyer's own choice comes first. */
export function BookCourierModal({
  order,
  open,
  onClose,
  action,
}: {
  order: Order;
  open: boolean;
  onClose: () => void;
  action: ReturnType<typeof useOrderAction>;
}) {
  const { data, isLoading, isError, refetch } = useCourierRates(order.id, open);
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = data?.chosen ? rateKey(data.chosen) : null;
  const rates = [...(data?.rates ?? [])].sort(
    (a, b) => Number(rateKey(b) === chosen) - Number(rateKey(a) === chosen) || a.cost - b.cost
  );
  const selected = rates.find((r) => rateKey(r) === picked) ?? rates[0];
  const refused = action.isError && action.variables?.kind === "book" ? action.error : null;

  const close = () => {
    setPicked(null);
    action.reset();
    onClose();
  };
  const book = () => {
    if (!selected) return;
    const { courier_code, service_code } = selected;
    action.mutate(
      { id: order.id, kind: "book", choice: { courier_code, service_code } },
      {
        onSuccess: (next) => {
          if (next.courier?.status === "booking")
            toast.info("Jawaban Biteship belum diterima. Lihat langkahnya di pesanan ini.");
          else toast.success("Kurir dipesan");
          close();
        },
      }
    );
  };

  let body: React.ReactNode;
  if (isLoading) body = <Skeleton data-testid="rates-skeleton" className="h-40 rounded-xl" />;
  else if (isError || !data)
    body = <ListError message="Gagal memuat harga kurir" onRetry={() => refetch()} />;
  else if (!selected)
    body = (
      <p className="text-sm text-muted-foreground">
        Tidak ada kurir ke alamat ini. Tambah kurir di Pengaturan, atau isi resi manual.
      </p>
    );
  else
    body = (
      <>
        <TipeOptionGroup
          aria-label="Layanan kurir"
          value={rateKey(selected)}
          onChange={setPicked}
          options={rates.map((r) => ({
            value: rateKey(r),
            label: (
              <span className="flex flex-wrap items-center gap-2">
                {r.courier} {r.service}
                {rateKey(r) === chosen && <Badge variant="secondary">Pilihan pembeli</Badge>}
              </span>
            ),
            desc: (
              <>
                <span className="block">
                  {[formatRupiah(r.cost), deliveryTime(r.etd_days)].filter(Boolean).join(" · ")}
                </span>
                <span className="block">{difference(r.cost, order.shipping_cost)}</span>
              </>
            ),
          }))}
        />
        <div className="min-w-0 text-sm">
          <p className="font-medium">Kurir menjemput di</p>
          <p className="break-words text-muted-foreground">
            {data.pickup.name} · {data.pickup.phone}
          </p>
          <p className="break-words text-muted-foreground">
            {data.pickup.address} {data.pickup.postal_code}
          </p>
        </div>
      </>
    );

  return (
    <DynamicModal
      open={open}
      onOpenChange={close}
      title="Pesan kurir"
      description="Biaya dipotong dari saldo Biteship toko Anda."
      confirmLabel="Pesan kurir"
      cancelLabel="Batal"
      onConfirm={book}
      confirmDisabled={!selected}
      loading={action.isPending}
    >
      <div className="min-w-0 space-y-4">
        {body}
        {refused && (
          <InfoNote
            type="error"
            description={
              <>
                <p>{getErrorMessage(refused)}</p>
                <DashboardLink failure={order.courier?.failure} />
              </>
            }
          />
        )}
      </div>
    </DynamicModal>
  );
}
