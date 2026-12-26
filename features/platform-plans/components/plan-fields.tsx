"use client";

import { Button, FloatingInput, Label, Switch } from "@mono/ui";
import { type Control, Controller, type UseFormReturn } from "react-hook-form";

import { formatRupiah, parseRupiah } from "@/lib/money";

import { type PlanFormInput, YEARLY_MONTHS } from "../form";
import type { CountLimit } from "../schema";

export type PlanFormControl = UseFormReturn<PlanFormInput>;

export function ToggleRow({
  control,
  name,
  label,
  description,
  disabled,
  onToggle,
}: {
  control: Control<PlanFormInput>;
  name:
    | "price_from"
    | "setup_from"
    | "active"
    | "recommended"
    | `features.${string}`
    | `${CountLimit}.unlimited`;
  label: string;
  description?: string;
  disabled?: boolean;
  onToggle?: () => void;
}) {
  const id = `plan-${name}`;
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="flex min-h-10 items-center justify-between gap-4">
          <div className="min-w-0">
            <Label htmlFor={id} className="break-words">
              {label}
            </Label>
            {description && (
              <p id={`${id}-about`} className="text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          <Switch
            id={id}
            aria-describedby={description ? `${id}-about` : undefined}
            checked={!disabled && Boolean(field.value)}
            disabled={disabled}
            onCheckedChange={(on) => {
              field.onChange(on);
              onToggle?.();
            }}
          />
        </div>
      )}
    />
  );
}

/** A count limit: a number, or "Tanpa batas" chosen with its own switch. */
export function LimitField({
  form,
  name,
  label,
  unlimitedLabel,
}: {
  form: PlanFormControl;
  name: CountLimit;
  label: string;
  unlimitedLabel: string;
}) {
  const unlimited = form.watch(`${name}.unlimited`);
  return (
    <div className="grid items-start gap-2 sm:grid-cols-2 sm:gap-4">
      <FloatingInput
        control={form.control}
        name={`${name}.value`}
        label={label}
        inputMode="numeric"
        disabled={unlimited}
      />
      <ToggleRow
        control={form.control}
        name={`${name}.unlimited`}
        label={unlimitedLabel}
        // Its number field's error goes away with it.
        onToggle={() => void form.trigger(`${name}.value`)}
      />
    </div>
  );
}

/** Ten months as the suggested yearly price, and what a yearly price means per month. */
export function YearlyHelp({ form }: { form: PlanFormControl }) {
  const monthly = parseRupiah(form.watch("monthly"));
  const annual = parseRupiah(form.watch("annual"));
  const suggested = monthly ? monthly * YEARLY_MONTHS : null;
  const shown = annual ?? suggested;
  const saving = monthly && shown ? monthly * 12 - shown : 0;
  return (
    <div className="space-y-1 text-xs text-muted-foreground">
      <p>
        Kosongkan kalau harga tahunan disebut di proposal. Harga tahunan belum tampil di situs
        sampai penagihan tahunan aktif.
      </p>
      {suggested !== null && annual !== suggested && (
        <div className="flex flex-wrap items-center gap-2">
          <p>{`Saran: ${formatRupiah(suggested)} (${YEARLY_MONTHS} × bulanan)`}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10"
            onClick={() =>
              form.setValue("annual", suggested.toLocaleString("id-ID"), {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
          >
            {`Pakai ${formatRupiah(suggested)}`}
          </Button>
        </div>
      )}
      {shown !== null && monthly !== null && (
        <p>
          {annual === null && `Kalau diisi ${formatRupiah(shown)}: `}
          {`± ${formatRupiah(Math.round(shown / 12))}/bulan · `}
          {saving > 0 ? `Hemat ${formatRupiah(saving)}` : "Tidak lebih hemat dari bayar bulanan"}
        </p>
      )}
    </div>
  );
}
