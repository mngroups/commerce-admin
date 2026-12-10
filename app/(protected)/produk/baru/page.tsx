import type { Metadata } from "next";

import { NewProductPage } from "@/features/products/components/new-product-page";

export const metadata: Metadata = { title: "Produk baru" };

export default function Page() {
  return <NewProductPage />;
}
