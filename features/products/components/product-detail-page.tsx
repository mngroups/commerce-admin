"use client";

import { useCan } from "@mono/auth/react";
import { Button, DynamicModal, PageHeader } from "@mono/ui";
import { Archive } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ListError } from "@/components/list-states";
import { toast } from "@/lib/toast";

import { useArchiveProduct, useProduct } from "../hooks/use-products";
import type { Product } from "../schema";
import { ProductDetailSkeleton } from "./product-detail-skeleton";
import { ProductForm } from "./product-form";
import { ProductMedia } from "./product-media";
import { ProductStatusLabel } from "./products-page";
import { StockSection } from "./stock-section";

function ArchiveButton({ product }: { product: Product }) {
  const router = useRouter();
  const archive = useArchiveProduct();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" className="min-h-10" onClick={() => setOpen(true)}>
        <Archive />
        Arsipkan
      </Button>
      <DynamicModal
        open={open}
        onOpenChange={setOpen}
        title="Arsipkan produk?"
        description="Produk tidak tampil lagi di toko. Pesanan lama tetap tersimpan."
        confirmLabel="Arsipkan produk"
        cancelLabel="Batal"
        variant="danger"
        loading={archive.isPending}
        onConfirm={() =>
          archive.mutate(product.id, {
            onSuccess: () => {
              setOpen(false);
              toast.success("Produk diarsipkan");
              router.push("/produk");
            },
          })
        }
      />
    </>
  );
}

/** One product: photos, stock per variant, then the edit form. */
export function ProductDetailPage({ id }: { id: string }) {
  const canManage = useCan("shop.product:manage");
  const { data: product, isLoading, isError, refetch } = useProduct(id);

  if (isLoading) return <ProductDetailSkeleton />;
  if (isError || !product) {
    return <ListError message="Gagal memuat produk" onRetry={() => refetch()} />;
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title={product.name}
        subtitle={<ProductStatusLabel status={product.status} />}
        back={{ href: "/produk", label: "Kembali ke produk" }}
        linkComponent={Link}
      >
        {canManage && product.status !== "archived" && <ArchiveButton product={product} />}
      </PageHeader>
      <ProductMedia product={product} />
      <StockSection product={product} />
      <ProductForm key={product.updated_at} mode="edit" product={product} />
    </div>
  );
}
