"use client";

import { Button, DynamicModal, InfoNote, TipeOptionGroup } from "@mono/ui";
import { useState } from "react";

import { RegionSelect } from "@/features/regions/components/region-select";
import { formatRupiah } from "@/lib/money";

import { useTryCourier } from "../hooks/use-shipping-account";
import { type CourierRate, deliveryTime, rateKey } from "../schema";

/** Test keys only: real prices and a pretend booking, so a seller sees that the key works. */
export function TryCourierModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const attempt = useTryCourier();
  const [postalCode, setPostalCode] = useState("");
  const [rates, setRates] = useState<CourierRate[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const booking = attempt.data?.booking;
  const choice = rates?.find((r) => rateKey(r) === picked);

  const restart = () => {
    setRates(null);
    setPicked(null);
    attempt.reset();
  };
  const close = () => {
    setPostalCode("");
    restart();
    onClose();
  };
  const ask = () =>
    attempt.mutate({ postal_code: postalCode }, { onSuccess: (result) => setRates(result.rates) });
  const book = () => {
    if (!choice) return;
    const { courier_code, service_code } = choice;
    attempt.mutate({ postal_code: postalCode, book: { courier_code, service_code } });
  };

  return (
    <DynamicModal
      open={open}
      onOpenChange={close}
      title="Coba ongkir dan pesan kurir"
      description="Memakai kunci uji coba: tidak ada kurir yang datang dan tidak ada biaya."
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" className="min-h-10" onClick={close}>
            Tutup
          </Button>
          {choice && !booking && (
            <Button type="button" className="min-h-10" disabled={attempt.isPending} onClick={book}>
              Pesan kurir uji coba
            </Button>
          )}
        </div>
      }
    >
      <div className="min-w-0 space-y-4">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
        >
          <RegionSelect
            summary={null}
            postalCode={postalCode}
            onPick={(region) => {
              setPostalCode(region.postal_code);
              restart();
            }}
          />
          <Button
            type="submit"
            variant="outline"
            className="min-h-10"
            disabled={postalCode.length !== 5 || attempt.isPending}
          >
            Cek ongkir
          </Button>
        </form>
        {rates?.length === 0 && (
          <p className="text-sm text-muted-foreground">Tidak ada kurir ke kode pos ini</p>
        )}
        {rates && rates.length > 0 && (
          <TipeOptionGroup
            aria-label="Layanan kurir"
            value={picked}
            onChange={setPicked}
            options={rates.map((r) => ({
              value: rateKey(r),
              label: `${r.courier} ${r.service}`,
              desc: [formatRupiah(r.cost), deliveryTime(r.etd_days)].filter(Boolean).join(" · "),
            }))}
          />
        )}
        {booking && (
          <InfoNote
            type="success"
            title="Pesanan uji coba berhasil"
            description={`Nomor resi ${booking.tracking_number ?? "belum ada"}, status ${booking.status}`}
          />
        )}
      </div>
    </DynamicModal>
  );
}
