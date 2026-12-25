"use client";

import { Checkbox, FloatingInput, FloatingTextarea, InfoNote, Label } from "@mono/ui";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Controller, useFormState } from "react-hook-form";

import { RegionSelect } from "@/features/regions/components/region-select";
import { savedSummary } from "@/features/regions/schema";

import type { ShippingSettings } from "../schema";
import { AdvancedDisclosure } from "./advanced-disclosure";

/** Biteship's Starter plan, read 2026-12-16: https://biteship.com/id/pricing */
const STARTER_COURIERS = 3;

/**
 * Which couriers the shop offers and where they collect; shared by connect and edit.
 * With `pickupFolded`, the pickup address (set once, rarely changed) sits in a closed
 * disclosure; its fields keep their values while folded.
 */
export function ShippingFields<T extends FieldValues>({
  control,
  couriers,
  pickupFolded,
}: {
  control: Control<T>;
  couriers: ShippingSettings["available_couriers"];
  pickupFolded?: { hint: string; defaultOpen: boolean };
}) {
  const at = (path: string) => path as FieldPath<T>;
  // A pickup field with an error keeps the folded section open, so the error stays in sight.
  const { errors } = useFormState({ control, name: at("pickup") });
  const pickupError = Boolean(errors.pickup);
  const pickup = (
    <fieldset className="min-w-0 space-y-4">
      <legend className="mb-3 text-sm font-medium">Kurir menjemput di</legend>
      <FloatingInput control={control} name={at("pickup.name")} label="Nama pengirim" />
      <FloatingInput
        control={control}
        name={at("pickup.phone")}
        label="Nomor HP"
        type="tel"
        inputMode="tel"
      />
      <FloatingTextarea
        control={control}
        name={at("pickup.address")}
        label="Alamat penjemputan"
        maxChars={255}
      />
      <Controller
        control={control}
        name={at("pickup.postal_code")}
        render={({ field, fieldState }) => {
          const code = (field.value as string) ?? "";
          return (
            <RegionSelect
              summary={savedSummary({ postal_code: code })}
              postalCode={code}
              error={fieldState.error?.message}
              onPick={(region) => field.onChange(region.postal_code)}
            />
          );
        }}
      />
    </fieldset>
  );
  return (
    <>
      <Controller
        control={control}
        name={at("couriers")}
        render={({ field, fieldState }) => {
          const chosen = field.value as string[];
          const toggle = (code: string, on: boolean) =>
            // In the API's order, so the same choice always saves the same list.
            field.onChange(
              couriers.map((c) => c.code).filter((c) => (c === code ? on : chosen.includes(c)))
            );
          return (
            <fieldset className="min-w-0 space-y-2">
              <legend className="mb-2 text-sm font-medium">Kurir</legend>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {couriers.map((c) => (
                  <div key={c.code} className="flex min-h-10 items-center gap-2">
                    <Checkbox
                      id={`courier-${c.code}`}
                      checked={chosen.includes(c.code)}
                      onCheckedChange={(on) => toggle(c.code, on === true)}
                    />
                    <Label htmlFor={`courier-${c.code}`} className="flex-1 py-2">
                      {c.name}
                    </Label>
                  </div>
                ))}
              </div>
              {fieldState.error && (
                <p role="alert" className="text-sm text-destructive">
                  {fieldState.error.message}
                </p>
              )}
              <InfoNote
                data-testid="starter-note"
                type={chosen.length > STARTER_COURIERS ? "warning" : "info"}
                description="Paket Starter Biteship hanya bisa 3 kurir."
              />
            </fieldset>
          );
        }}
      />
      {pickupFolded ? (
        <AdvancedDisclosure
          label="Tempat penjemputan"
          hint={pickupFolded.hint}
          defaultOpen={pickupFolded.defaultOpen}
          forceOpen={pickupError}
        >
          {pickup}
        </AdvancedDisclosure>
      ) : (
        pickup
      )}
    </>
  );
}
