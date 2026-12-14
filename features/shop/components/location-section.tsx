"use client";

import { Skeleton } from "@mono/ui";

import { useShopLocation } from "../hooks/use-shop-location";
import { LocationView } from "./location-view";
import { SettingsCard } from "./settings-card";

/** Read-only for sellers: MN operators set the location (it feeds courier quotes later). */
export function LocationSection() {
  const { data, isLoading, isError } = useShopLocation();
  return (
    <SettingsCard
      id="settings-location"
      title="Lokasi toko"
      description="Diatur oleh tim Omza. Hubungi kami untuk mengubahnya."
    >
      {isLoading ? (
        <Skeleton className="h-24 rounded-xl" />
      ) : isError || !data ? (
        <p className="text-sm text-destructive">Gagal memuat lokasi toko</p>
      ) : (
        <LocationView location={data} empty="Lokasi toko belum diisi. Tim Omza akan mengisinya." />
      )}
    </SettingsCard>
  );
}
