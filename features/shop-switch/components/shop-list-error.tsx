"use client";

import { useRouter } from "next/navigation";

import { ListError } from "@/components/list-states";

/**
 * Shown in place of the page when the member's shop list could not be loaded (e.g. the API
 * timing out on a cold start). "Coba lagi" re-renders the layout, which asks for it again.
 */
export function ShopListError() {
  const router = useRouter();
  return (
    <ListError
      message="Daftar toko tidak dapat dimuat. Periksa koneksi lalu coba lagi."
      onRetry={() => router.refresh()}
    />
  );
}
