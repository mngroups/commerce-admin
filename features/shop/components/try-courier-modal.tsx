"use client";

import { Button, DynamicModal, InfoNote, Input, Label, TipeOptionGroup } from "@mono/ui";
import { useState } from "react";

import { formatRupiah } from "@/lib/money";

import { useTryCourier } from "../hooks/use-shipping-account";
import { type CourierRate, rateKey } from "../schema";

/** `1-2` → `1-2 hari`; nothing when Biteship gave no estimate. */
export const deliveryTime = (etd: string) => (etd ? `${etd} hari` : "");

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
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask();
          }}
        >
          <div className="min-w-0 flex-1 space-y-1.5">
            <Label htmlFor="try-postal-code">Kode pos tujuan</Label>
            <Input
              id="try-postal-code"
              inputMode="numeric"
              maxLength={5}
              value={postalCode}
              onChange={(e) => {
                setPostalCode(e.target.value.replace(/\D/g, ""));
                restart();
              }}
            />
          </div>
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
