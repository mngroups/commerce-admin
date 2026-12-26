"use client";

import { Button, Checkbox, DynamicModal, Input, Skeleton } from "@mono/ui";
import { cn } from "@mono/utils";
import { PackageSearch, Search, X } from "lucide-react";
import { type ReactNode, useState } from "react";

import { ProductThumb } from "@/features/products/components/product-thumb";
import { useProduct, useProducts } from "@/features/products/hooks/use-products";
import { formatCount, formatPriceRange } from "@/lib/format";
import { useDebouncedValue } from "@/lib/use-debounced-value";

export const MAX_PICKED = 12;

export type PickerProps = { value: string[]; onChange: (ids: string[]) => void };

/** One picked item with its remove button; "Tidak ditemukan" when it no longer exists. */
export function PickedRow({
  name,
  onRemove,
  thumb,
}: {
  name: string;
  onRemove: () => void;
  thumb?: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 rounded-lg border bg-card px-2 py-1.5 text-sm">
      {thumb}
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <Button
        type="button"
        size="icon"
        variant="ghost"
        aria-label={`Hapus ${name}`}
        onClick={onRemove}
      >
        <X />
      </Button>
    </li>
  );
}

function PickedProduct({ id, onRemove }: { id: string; onRemove: () => void }) {
  const { data, isError } = useProduct(id);
  if (isError) return <PickedRow name="Tidak ditemukan" onRemove={onRemove} />;
  if (!data) return <Skeleton className="h-12 w-full" />;
  return (
    <PickedRow
      name={data.name}
      onRemove={onRemove}
      thumb={<ProductThumb url={data.media[0]?.url ?? null} className="size-9" />}
    />
  );
}

/** The chosen products for a "Produk pilihan" section, picked from active products in a modal. */
export function ProductPicker({ value, onChange }: PickerProps) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>(value);

  const openModal = () => {
    setPicked(value);
    setOpen(true);
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Produk</p>
      {value.length > 0 && (
        <ul className="space-y-1.5">
          {value.map((id) => (
            <PickedProduct
              key={id}
              id={id}
              onRemove={() => onChange(value.filter((v) => v !== id))}
            />
          ))}
        </ul>
      )}
      <Button type="button" variant="outline" size="sm" onClick={openModal}>
        Pilih produk
      </Button>
      <DynamicModal
        open={open}
        onOpenChange={setOpen}
        title="Pilih produk"
        confirmLabel="Pakai"
        onConfirm={() => {
          onChange(picked);
          setOpen(false);
        }}
      >
        {open && <ProductChoices picked={picked} onPick={setPicked} />}
      </DynamicModal>
    </div>
  );
}

function ProductChoices({ picked, onPick }: { picked: string[]; onPick: (ids: string[]) => void }) {
  const [term, setTerm] = useState("");
  const search = useDebouncedValue(term.trim(), 300);
  const { data, isPending } = useProducts({
    page: 1,
    page_size: 20,
    search: search || undefined,
    status: "active",
  });
  const full = picked.length >= MAX_PICKED;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          aria-label="Cari produk"
          placeholder="Cari nama produk"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="flex min-h-8 items-center justify-between gap-2 text-sm">
        <p className={cn("text-muted-foreground", full && "font-medium text-foreground")}>
          {picked.length} dari {MAX_PICKED} dipilih
        </p>
        {picked.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onPick([])}>
            Kosongkan
          </Button>
        )}
      </div>
      {full && <p className="text-xs text-muted-foreground">Maksimal {MAX_PICKED} produk</p>}
      {isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : data?.items.length ? (
        <ul className="-mx-1 max-h-[min(24rem,55vh)] space-y-1.5 overflow-y-auto px-1 py-0.5">
          {data.items.map((p) => {
            const checked = picked.includes(p.id);
            const disabled = !checked && full;
            return (
              <li key={p.id}>
                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg border p-2 transition-colors hover:bg-muted/50",
                    checked && "border-primary bg-primary/5 hover:bg-primary/10",
                    disabled && "cursor-not-allowed opacity-50 hover:bg-transparent"
                  )}
                >
                  <Checkbox
                    aria-label={p.name}
                    aria-describedby={`pick-${p.id}-meta`}
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={(on) =>
                      onPick(on ? [...picked, p.id] : picked.filter((x) => x !== p.id))
                    }
                  />
                  <ProductThumb url={p.cover_url} className="size-12" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{p.name}</span>
                    <span
                      id={`pick-${p.id}-meta`}
                      className="block truncate text-xs text-muted-foreground"
                    >
                      {formatPriceRange(p.price_min, p.price_max)} ·{" "}
                      {p.stock_total > 0 ? (
                        `Stok ${formatCount(p.stock_total)}`
                      ) : (
                        <span className="text-destructive">Stok habis</span>
                      )}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
          <PackageSearch aria-hidden className="size-8" />
          <p>
            {search ? `Tidak ada produk aktif bernama "${search}".` : "Belum ada produk aktif."}
          </p>
        </div>
      )}
    </div>
  );
}
