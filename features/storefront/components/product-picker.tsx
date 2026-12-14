"use client";

import { Button, Checkbox, DynamicModal, Input, Label, Skeleton } from "@mono/ui";
import { Search, X } from "lucide-react";
import { type FormEvent, useState } from "react";

import { useProduct, useProducts } from "@/features/products/hooks/use-products";

export const MAX_PICKED = 12;

export type PickerProps = { value: string[]; onChange: (ids: string[]) => void };

/** One picked item with its remove button; "Tidak ditemukan" when it no longer exists. */
export function PickedRow({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
      <span className="truncate">{name}</span>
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
  if (!data) return <Skeleton className="h-10 w-full" />;
  return <PickedRow name={data.name} onRemove={onRemove} />;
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
        <ul className="space-y-1">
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
  const [search, setSearch] = useState("");
  const { data, isPending } = useProducts({
    page: 1,
    page_size: 20,
    search: search || undefined,
    status: "active",
  });
  const full = picked.length >= MAX_PICKED;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSearch(term.trim());
  };

  return (
    <div className="space-y-3">
      <form onSubmit={submit} className="flex gap-2">
        <Input
          aria-label="Cari produk"
          placeholder="Cari produk"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <Button type="submit" variant="outline" aria-label="Cari">
          <Search />
        </Button>
      </form>
      {full && <p className="text-sm text-muted-foreground">Maksimal {MAX_PICKED} produk</p>}
      {isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      ) : data?.items.length ? (
        <ul className="max-h-80 space-y-2 overflow-y-auto">
          {data.items.map((p) => {
            const checked = picked.includes(p.id);
            return (
              <li key={p.id} className="flex items-center gap-2">
                <Checkbox
                  id={`pick-${p.id}`}
                  checked={checked}
                  disabled={!checked && full}
                  onCheckedChange={(on) =>
                    onPick(on ? [...picked, p.id] : picked.filter((x) => x !== p.id))
                  }
                />
                <Label htmlFor={`pick-${p.id}`} className="font-normal">
                  {p.name}
                </Label>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Tidak ada produk aktif yang cocok.</p>
      )}
    </div>
  );
}
