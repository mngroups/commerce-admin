"use client";

import { InfoNote, PageHeader, Skeleton } from "@mono/ui";
import Link from "next/link";

import { ListError } from "@/components/list-states";
import { PoweredBy } from "@/features/brand/components/brand";

import { useShopSettings } from "../hooks/use-shop-settings";
import { useSingleShop } from "../shop-context";
import { BankSection } from "./bank-section";
import { CodOnlyWarning } from "./cod-only-warning";
import { InfoSection } from "./info-section";
import { LocationSection } from "./location-section";
import { MarketingSection } from "./marketing-section";
import { OrderSection } from "./order-section";
import { PaymentSection } from "./payment-section";
import { ProfileSection } from "./profile-section";
import { ProtectionNotice } from "./protection-notice";
import { ShippingSection } from "./shipping-section";
import { StaffSection } from "./staff-section";
import { StorefrontSection } from "./storefront-section";

/**
 * Shop settings: each section saves on its own, then the Monexa credit (as on the login card).
 */
export function SettingsPage() {
  const { data: settings, isLoading, isError, refetch } = useShopSettings();
  const singleShop = useSingleShop();

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="settings-skeleton" className="space-y-6">
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    );
  } else if (isError || !settings) {
    body = <ListError message="Gagal memuat pengaturan" onRetry={() => refetch()} />;
  } else {
    body = (
      <div className="min-w-0 space-y-6">
        {settings.is_sandbox && (
          <InfoNote
            type="warning"
            title="Mode uji"
            description="Toko ini untuk uji coba: pembayaran dan pengiriman hanya simulasi, pakai key sandbox. Transfer bank dan COD tidak ditawarkan, dan toko tidak tampil di mall. Hubungi Omza untuk mematikannya."
          />
        )}
        {!settings.orders_frozen && <ProtectionNotice settings={settings} />}
        {!settings.orders_frozen && <CodOnlyWarning />}
        <ProfileSection settings={settings} />
        <BankSection settings={settings} />
        <PaymentSection />
        <ShippingSection />
        <OrderSection settings={settings} />
        <StorefrontSection settings={settings} />
        <MarketingSection />
        <InfoSection />
        {!singleShop && <LocationSection />}
        <StaffSection />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Pengaturan"
        subtitle="Profil, pembayaran, dan pengiriman toko"
        linkComponent={Link}
      />
      {body}
      <PoweredBy className="pt-2 pb-4" />
    </div>
  );
}
