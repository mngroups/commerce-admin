import type { Metadata } from "next";

import { ProductDetailPage } from "@/features/products/components/product-detail-page";

export const metadata: Metadata = { title: "Detail produk" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetailPage id={id} />;
}
