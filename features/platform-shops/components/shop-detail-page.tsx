"use client";

import { Button, PageHeader, Skeleton } from "@mono/ui";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { ListError } from "@/components/list-states";

import { usePlatformShop } from "../hooks/use-platform-shop";
import { DangerZoneCard } from "./danger-zone-card";
import { LocationCard } from "./location-card";
import { OwnersCard } from "./owners-card";
import { ProtectionCard } from "./protection-card";
import { RefundsTable } from "./refunds-table";
import { SandboxCard } from "./sandbox-card";
import { ShopStatusBadge } from "./shop-status-badge";
import { SubscriptionCard } from "./subscription-card";

const BACK = { href: "/platform/toko", label: "Kembali ke daftar toko" };

/** An MN operator's page for one shop: its plan and mall fee, its owners, its location, buyer protection and refunds, then mode uji and the danger zone. */
export function ShopDetailPage({ id }: { id: string }) {
  const { data: shop, isLoading, isError, refetch } = usePlatformShop(id);

  if (isLoading) {
    return (
      <div data-testid="shop-detail-skeleton" className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-12 w-1/2" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }
  if (isError) return <ListError message="Gagal memuat toko" onRetry={() => refetch()} />;
  if (!shop) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-10 text-center">
        <p className="font-medium">Toko tidak ditemukan</p>
        <Button asChild variant="outline" className="min-h-10">
          <Link href={BACK.href}>
            <ArrowLeft />
            {BACK.label}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title={shop.name}
        // PageHeader truncates its subtitle: this one wraps.
        subtitle={
          <span className="flex min-w-0 flex-wrap items-center gap-2 whitespace-normal">
            <span className="min-w-0 break-all">{`${shop.slug} · Organisasi ${shop.org_id}`}</span>
            <ShopStatusBadge status={shop.status} reason={shop.suspended_reason} />
          </span>
        }
        back={BACK}
        linkComponent={Link}
      />
      <SubscriptionCard shopId={shop.id} />
      <OwnersCard shopId={shop.id} />
      <LocationCard shopId={shop.id} />
      <ProtectionCard shopId={shop.id} />
      <RefundsTable shopId={shop.id} />
      <SandboxCard shop={shop} />
      <DangerZoneCard shop={shop} />
    </div>
  );
}
