"use client";

import { PageHeader } from "@mono/ui";
import Link from "next/link";

import { ProductForm } from "./product-form";

export function NewProductPage() {
  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Produk baru"
        back={{ href: "/produk", label: "Kembali ke produk" }}
        linkComponent={Link}
      />
      <ProductForm mode="create" />
    </div>
  );
}
