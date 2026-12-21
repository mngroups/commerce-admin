"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import {
  DateRangePicker,
  DynamicModal,
  FloatingInput,
  FloatingSelect,
  Form,
  Label,
  Switch,
} from "@mono/ui";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useShopTimezone } from "@/features/shop/hooks/use-shop-settings";
import { type ShopTimezone, TIMEZONE_LABELS } from "@/lib/timezone";

import { toast } from "@/lib/toast";

import { useCreateVoucher, useUpdateVoucher } from "../hooks/use-vouchers";
import {
  EMPTY_VOUCHER_FORM,
  type Period,
  toVoucherBody,
  type Voucher,
  type VoucherFormInput,
  type VoucherPatch,
  voucherFormSchema,
  voucherToForm,
} from "../schema";

export type VoucherModalState = { mode: "create" } | { mode: "edit"; voucher: Voucher } | null;

const KIND_OPTIONS = [
  { value: "percent", label: "Persen (%)" },
  { value: "fixed", label: "Nominal (Rp)" },
];

const toDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Only what the seller changed; switching the kind also resends its value and cap. */
function dirtyPatch(
  values: VoucherFormInput,
  dirty: Partial<Record<keyof VoucherFormInput, unknown>>,
  timezone: ShopTimezone
) {
  const body = toVoucherBody(values, timezone);
  const patch: VoucherPatch = {};
  if (dirty.kind)
    Object.assign(patch, { kind: body.kind, value: body.value, max_discount: body.max_discount });
  if (dirty.value) patch.value = body.value;
  if (dirty.max_discount) patch.max_discount = body.max_discount;
  if (dirty.min_spend) patch.min_spend = body.min_spend;
  if (dirty.quota) patch.quota = body.quota;
  if (dirty.per_buyer_limit) patch.per_buyer_limit = body.per_buyer_limit;
  if (dirty.period) Object.assign(patch, { starts_at: body.starts_at, ends_at: body.ends_at });
  if (dirty.active) patch.active = body.active;
  return patch;
}

export function VoucherFormModal({
  state,
  onClose,
}: {
  state: VoucherModalState;
  onClose: () => void;
}) {
  const create = useCreateVoucher();
  const update = useUpdateVoucher();
  const timezone = useShopTimezone();
  const form = useForm<VoucherFormInput>({
    resolver: zodResolver(voucherFormSchema),
    mode: "onChange",
    defaultValues: EMPTY_VOUCHER_FORM(timezone),
  });
  const editing = state?.mode === "edit" ? state.voucher : null;
  const kind = form.watch("kind");

  useEffect(() => {
    if (!state) return;
    form.reset(
      state.mode === "edit" ? voucherToForm(state.voucher, timezone) : EMPTY_VOUCHER_FORM(timezone)
    );
  }, [state, form, timezone]);

  // Called after the reset above, so a restored draft wins over the prefill.
  const draftKey = state ? (editing ? `voucher:edit:${editing.id}` : "voucher:create") : null;
  const { clearDraft } = useFormDraft(form, { key: draftKey, clearOnUrlClose: true });

  // The value's rule depends on the kind: re-check it when the kind changes.
  useEffect(() => {
    if (form.formState.isDirty) void form.trigger(["value", "max_discount"]);
  }, [kind, form]);

  const close = () => {
    clearDraft();
    onClose();
  };

  const submit = form.handleSubmit((values) => {
    const done = {
      onSuccess: () => {
        toast.success("Voucher disimpan");
        close();
      },
    };
    if (editing) {
      update.mutate(
        { id: editing.id, body: dirtyPatch(values, form.formState.dirtyFields, timezone) },
        done
      );
    } else {
      create.mutate(toVoucherBody(values, timezone), done);
    }
  });

  const { isValid, isDirty } = form.formState;
  const percent = kind === "percent";
  return (
    <DynamicModal
      open={state !== null}
      onOpenChange={close}
      title={editing ? "Ubah voucher" : "Voucher baru"}
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || (editing !== null && !isDirty)}
      loading={create.isPending || update.isPending}
    >
      <Form {...form}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingInput
            control={form.control}
            name="code"
            label="Kode voucher"
            readOnly={editing !== null}
            autoCapitalize="characters"
            className="uppercase"
          />
          <FloatingSelect
            control={form.control}
            name="kind"
            label="Jenis diskon"
            options={KIND_OPTIONS}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FloatingInput
              control={form.control}
              name="value"
              label={percent ? "Nilai diskon (%)" : "Nilai diskon (Rp)"}
              thousands
            />
            {percent && (
              <FloatingInput
                control={form.control}
                name="max_discount"
                label="Maks. diskon"
                thousands
              />
            )}
            <FloatingInput control={form.control} name="min_spend" label="Min. belanja" thousands />
            <FloatingInput control={form.control} name="quota" label="Kuota" thousands />
            <FloatingInput
              control={form.control}
              name="per_buyer_limit"
              label="Batas per pembeli"
              inputMode="numeric"
            />
          </div>
          <p className="text-xs text-muted-foreground">Kosongkan kuota untuk tanpa batas.</p>
          <Controller
            control={form.control}
            name="period"
            render={({ field, fieldState }) => (
              <div className="space-y-1.5">
                <Label>Periode ({TIMEZONE_LABELS[timezone]})</Label>
                <DateRangePicker
                  value={
                    field.value
                      ? { from: toDate(field.value.from), to: toDate(field.value.to) }
                      : undefined
                  }
                  onChange={(range) =>
                    field.onChange(
                      range?.from
                        ? ({
                            from: toKey(range.from),
                            to: toKey(range.to ?? range.from),
                          } satisfies Period)
                        : null
                    )
                  }
                  placeholder="Pilih periode"
                  className="w-full"
                  testId="voucher-period"
                />
                {fieldState.error && (
                  <p className="text-xs text-destructive">{fieldState.error.message}</p>
                )}
              </div>
            )}
          />
          <Controller
            control={form.control}
            name="active"
            render={({ field }) => (
              <div className="flex items-center gap-2">
                <Switch
                  id="voucher-active"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
                <Label htmlFor="voucher-active">Aktif</Label>
              </div>
            )}
          />
        </form>
      </Form>
    </DynamicModal>
  );
}
