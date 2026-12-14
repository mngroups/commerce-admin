"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingInput, Form, Skeleton } from "@mono/ui";
import { useEffect, useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";

import { LocationView } from "@/features/shop/components/location-view";
import { SettingsCard } from "@/features/shop/components/settings-card";
import type { ShopLocation } from "@/features/shop/location-schema";
import { toast } from "@/lib/toast";

import { usePlatformLocation, useSetPlatformLocation } from "../hooks/use-platform-shop";
import {
  type LocationFormInput,
  locationFormSchema,
  splitCoordinatePair,
  toLocationForm,
} from "../location-form-schema";

function LocationForm({
  shopId,
  location,
  onDone,
}: {
  shopId: string;
  location: ShopLocation;
  onDone: () => void;
}) {
  const save = useSetPlatformLocation(shopId);
  const form = useForm<LocationFormInput, unknown, ShopLocation>({
    resolver: zodResolver(locationFormSchema),
    mode: "onChange",
    defaultValues: toLocationForm(location),
  });
  const plain = form as unknown as UseFormReturn<LocationFormInput>;

  // A "-6.2, 106.81" pair pasted into Lintang (as map apps copy it) fills both fields, and
  // either coordinate re-checks its partner, so a half pair shows its error on the empty one.
  const [lat, lng] = form.watch(["lat", "lng"]);
  useEffect(() => {
    const pair = splitCoordinatePair(lat);
    if (pair) {
      form.setValue("lat", pair[0], { shouldDirty: true });
      form.setValue("lng", pair[1], { shouldDirty: true });
    }
    if (form.formState.isDirty) void form.trigger(["lat", "lng"]);
  }, [lat, lng, form]);

  const submit = form.handleSubmit((body) =>
    save.mutate(body, {
      onSuccess: () => {
        toast.success("Lokasi toko disimpan");
        onDone();
      },
    })
  );

  const field = (name: keyof LocationFormInput, label: string, extra = {}) => (
    <FloatingInput control={plain.control} name={name} label={label} {...extra} />
  );
  const { isValid, isDirty } = form.formState;
  return (
    <Form {...plain}>
      <form onSubmit={submit} className="min-w-0 space-y-4">
        {field("line1", "Alamat")}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {field("district", "Kecamatan")}
          {field("city", "Kota/Kabupaten")}
          {field("province", "Provinsi")}
          {field("postal_code", "Kode pos", { inputMode: "numeric" })}
        </div>
        {field("note", "Catatan alamat (opsional)")}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {field("lat", "Lintang", { inputMode: "decimal" })}
          {field("lng", "Bujur", { inputMode: "decimal" })}
        </div>
        <p className="text-xs text-muted-foreground">
          Tempel koordinat dari Google Maps (mis. -6.2, 106.81) ke Lintang.
        </p>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {field("region_code", "Kode wilayah (Kemendagri)")}
          {field("radius_km", "Radius layanan (km)", { inputMode: "decimal" })}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" className="min-h-10" onClick={onDone}>
            Batal
          </Button>
          <Button
            type="submit"
            className="min-h-10"
            disabled={!isValid || !isDirty || save.isPending}
          >
            Simpan
          </Button>
        </div>
      </form>
    </Form>
  );
}

/** The operator sets a shop's location (sellers only read it). */
export function LocationCard({ shopId }: { shopId: string }) {
  const { data, isLoading, isError } = usePlatformLocation(shopId);
  const [editing, setEditing] = useState(false);

  let body: React.ReactNode;
  if (isLoading) body = <Skeleton className="h-24 rounded-xl" />;
  else if (isError || !data)
    body = <p className="text-sm text-destructive">Gagal memuat lokasi toko</p>;
  else if (editing)
    body = <LocationForm shopId={shopId} location={data} onDone={() => setEditing(false)} />;
  else
    body = (
      <div className="space-y-4">
        <LocationView location={data} empty="Lokasi toko belum diisi." />
        <Button variant="outline" className="min-h-10" onClick={() => setEditing(true)}>
          Ubah lokasi
        </Button>
      </div>
    );

  return (
    <SettingsCard
      id="shop-location"
      title="Lokasi toko"
      description="Dipakai untuk ongkir berdasar koordinat dan mall terdekat nanti."
    >
      {body}
    </SettingsCard>
  );
}
