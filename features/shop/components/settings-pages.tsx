"use client";

import { useSingleShop } from "../shop-context";
import { AdvancedDisclosure } from "./advanced-disclosure";
import { BankSection } from "./bank-section";
import { ClientKeyNote } from "./client-key-note";
import { CodOnlyWarning } from "./cod-only-warning";
import { InfoSection } from "./info-section";
import { LocationSection } from "./location-section";
import { MarketingSection } from "./marketing-section";
import { OrderSection } from "./order-section";
import { PaymentSection } from "./payment-section";
import { ProfileSection } from "./profile-section";
import { SettingsSubPage, ShopSettingsSubPage } from "./settings-subpage";
import { ShippingSection } from "./shipping-section";
import { StorefrontSection } from "./storefront-section";

/** Pengaturan → Profil toko (/pengaturan/toko): name, domain, timezone, location, storefront. */
export function ProfileSettingsPage() {
  const singleShop = useSingleShop();
  return (
    <ShopSettingsSubPage
      title="Profil toko"
      subtitle={singleShop ? "Nama dan zona waktu toko" : "Nama, domain, dan lokasi toko"}
    >
      {(settings) => (
        <>
          <ProfileSection settings={settings} />
          {!singleShop && <LocationSection />}
          <AdvancedDisclosure hint="Pembaruan otomatis storefront sendiri">
            <StorefrontSection settings={settings} />
          </AdvancedDisclosure>
        </>
      )}
    </ShopSettingsSubPage>
  );
}

/** Pengaturan → Pembayaran (/pengaturan/pembayaran): bank transfer and the online gateway. */
export function PaymentSettingsPage() {
  return (
    <ShopSettingsSubPage
      title="Pembayaran"
      subtitle="Rekening transfer dan pembayaran online"
      sandboxNote
    >
      {(settings) => (
        <>
          {!settings.orders_frozen && <CodOnlyWarning />}
          <ClientKeyNote />
          <BankSection settings={settings} />
          <PaymentSection />
        </>
      )}
    </ShopSettingsSubPage>
  );
}

/** Pengaturan → Pengiriman & pesanan (/pengaturan/pengiriman): couriers, COD, order rules. */
export function ShippingSettingsPage() {
  return (
    <ShopSettingsSubPage
      title="Pengiriman & pesanan"
      subtitle="Kurir, COD, batas bayar, dan ongkir"
      sandboxNote
    >
      {(settings) => (
        <>
          <ShippingSection />
          <OrderSection settings={settings} />
        </>
      )}
    </ShopSettingsSubPage>
  );
}

/** Pengaturan → Pemasaran (/pengaturan/pemasaran): pixels, verification, CAPI, feeds. */
export function MarketingSettingsPage() {
  return (
    <SettingsSubPage title="Pemasaran" subtitle="Pixel, verifikasi, dan feed katalog">
      <MarketingSection />
    </SettingsSubPage>
  );
}

/** Pengaturan → Info toko & AI (/pengaturan/info-toko): story, policies and FAQ. */
export function InfoSettingsPage() {
  return (
    <SettingsSubPage title="Info toko & AI" subtitle="Cerita, kebijakan, dan FAQ toko">
      <InfoSection />
    </SettingsSubPage>
  );
}
