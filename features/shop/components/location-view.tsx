import type { ReactNode } from "react";

import {
  formatAddress,
  formatCoords,
  formatRadius,
  isEmptyLocation,
  type ShopLocation,
} from "../location-schema";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1 py-2 sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

/** A shop's location as read-only lines; shared by the seller's settings and the operator's shop page. */
export function LocationView({ location, empty }: { location: ShopLocation; empty: string }) {
  if (isEmptyLocation(location)) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const { address, lat, lng, region_code, service_radius_m } = location;
  return (
    <dl className="divide-y">
      <Row label="Alamat">{address ? formatAddress(address) : "—"}</Row>
      <Row label="Koordinat">{lat !== null && lng !== null ? formatCoords(lat, lng) : "—"}</Row>
      <Row label="Kode wilayah">{region_code ?? "—"}</Row>
      <Row label="Radius layanan">
        {service_radius_m !== null ? formatRadius(service_radius_m) : "—"}
      </Row>
    </dl>
  );
}
