"use client";

import { Checkbox, Label, Skeleton } from "@mono/ui";

import { useCategories } from "@/features/categories/hooks/use-categories";

import { MAX_PICKED, PickedRow, type PickerProps } from "./product-picker";

/** The chosen categories for a "Kategori" section, ticked straight from the shop's category list. */
export function CategoryPicker({ value, onChange }: PickerProps) {
  const { data, isPending } = useCategories();
  const full = value.length >= MAX_PICKED;

  if (isPending) return <Skeleton className="h-24 w-full" />;
  const categories = data ?? [];
  const missing = value.filter((id) => !categories.some((c) => c.id === id));

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Kategori</legend>
      {full && <p className="text-sm text-muted-foreground">Maksimal {MAX_PICKED} kategori</p>}
      {categories.length === 0 && (
        <p className="text-sm text-muted-foreground">Belum ada kategori.</p>
      )}
      <ul className="space-y-2">
        {categories.map((c) => {
          const checked = value.includes(c.id);
          return (
            <li key={c.id} className="flex items-center gap-2">
              <Checkbox
                id={`cat-${c.id}`}
                checked={checked}
                disabled={!checked && full}
                onCheckedChange={(on) =>
                  onChange(on ? [...value, c.id] : value.filter((x) => x !== c.id))
                }
              />
              <Label htmlFor={`cat-${c.id}`} className="font-normal">
                {c.name}
              </Label>
            </li>
          );
        })}
      </ul>
      {missing.length > 0 && (
        <ul className="space-y-1">
          {missing.map((id) => (
            <PickedRow
              key={id}
              name="Tidak ditemukan"
              onRemove={() => onChange(value.filter((v) => v !== id))}
            />
          ))}
        </ul>
      )}
    </fieldset>
  );
}
