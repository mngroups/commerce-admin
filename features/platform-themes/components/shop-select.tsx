"use client";

import { Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@mono/ui";
import { useId } from "react";

import type { ThemeShop } from "../schema";

/** Picks one shop by name; the slug tells two shops of one name apart. */
export function ShopSelect({
  label,
  shops,
  value,
  onChange,
}: {
  label: string;
  shops: ThemeShop[];
  value: string;
  onChange: (id: string) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full min-w-0">
          <SelectValue placeholder="Pilih toko" />
        </SelectTrigger>
        <SelectContent position="popper" className="max-w-(--radix-select-trigger-width)">
          {shops.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name} ({s.slug}){s.suspended && " · ditangguhkan"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
