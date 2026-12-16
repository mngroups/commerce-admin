"use client";

import { useCan } from "@mono/auth/react";
import { Button } from "@mono/ui";
import Link from "next/link";

import { SettingsCard } from "./settings-card";

/** Points to the staff page, or says who looks after staff. */
export function StaffSection() {
  const canManage = useCan("shop.staff:manage");
  return (
    <SettingsCard id="settings-staff" title="Staf">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {canManage
            ? "Atur siapa yang bisa membuka toko ini dan perannya."
            : "Staf dikelola oleh pemilik toko."}
        </p>
        {canManage && (
          <Button asChild variant="outline" className="min-h-10">
            <Link href="/pengaturan/staf">Kelola staf</Link>
          </Button>
        )}
      </div>
    </SettingsCard>
  );
}
