"use client";

import { Button } from "@mono/ui";
import { History, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatCount } from "@/lib/format";
import type { Product, Variant } from "../schema";
import { StockAdjustModal } from "./stock-adjust-modal";

/** "Ukuran: M · Warna: Hitam", or "Standar" for a product without options. */
export function variantLabel(variant: Variant): string {
  const parts = Object.entries(variant.options).map(([name, value]) => `${name}: ${value}`);
  return parts.length > 0 ? parts.join(" · ") : "Standar";
}

/** Each variant's stock with "Atur stok" and a link to its movement history. */
export function StockSection({ product }: { product: Product }) {
  const [adjusting, setAdjusting] = useState<Variant | null>(null);
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
      <h2 className="text-base font-semibold">Stok</h2>
      <ul className="divide-y">
        {product.variants.map((v) => (
          <li
            key={v.id}
            data-variant={v.id}
            className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:justify-between"
          >
            <div className="min-w-0">
              <p className="font-medium break-words">{variantLabel(v)}</p>
              <p className="font-mono text-xs break-all text-muted-foreground">{v.sku}</p>
              <p className="text-sm text-muted-foreground">
                {`Stok ${formatCount(v.on_hand)} · dipesan ${formatCount(v.reserved)} · tersedia ${formatCount(v.on_hand - v.reserved)}`}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-10"
                aria-label={`Atur stok ${v.sku}`}
                onClick={() => setAdjusting(v)}
              >
                <SlidersHorizontal />
                Atur stok
              </Button>
              <Button asChild variant="ghost" size="sm" className="min-h-10">
                <Link
                  href={`/stok?variant_id=${encodeURIComponent(v.id)}`}
                  aria-label={`Riwayat stok ${v.sku}`}
                >
                  <History />
                  Riwayat
                </Link>
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <StockAdjustModal variant={adjusting} onClose={() => setAdjusting(null)} />
    </section>
  );
}
