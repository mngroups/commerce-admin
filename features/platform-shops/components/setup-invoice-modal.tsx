"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Checkbox, DynamicModal, FloatingInput, Form, Label } from "@mono/ui";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { type UseFormReturn, useFieldArray, useForm } from "react-hook-form";

import { formatRupiah } from "@/lib/money";
import { toast } from "@/lib/toast";

import { useCreateSetupInvoice } from "../hooks/use-platform-shop";
import {
  extraPresets,
  MAX_EXTRAS,
  type SetupInvoiceFormInput,
  type SetupInvoiceFormOutput,
  setupInvoiceFormSchema,
  setupTotals,
} from "../setup-invoice-schema";
import type { Plan, SetupInvoiceResult, Subscription } from "../subscription-schema";
import { MutationError } from "./mutation-error";

const EMPTY: SetupInvoiceFormInput = { split: false, extras: [] };

/** What was made: drafts the shop has not seen, each one a way to where it is issued. */
function Drafts({ items }: { items: SetupInvoiceResult["items"] }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Masih draf dan belum dikirim ke toko. Buka tagihannya, lalu terbitkan.
      </p>
      <ul className="divide-y rounded-xl border">
        {items.map((invoice, i) => (
          <li key={invoice.id}>
            <Link
              href={`/platform/tagihan?modal=detail&target=${invoice.id}`}
              className="flex min-h-12 items-center justify-between gap-3 px-3 py-2 text-sm hover:bg-muted/50"
            >
              <span className="min-w-0">
                {items.length > 1 ? `Tagihan ${i + 1} dari ${items.length}` : "Tagihan setup"}
              </span>
              <span className="flex shrink-0 items-center gap-1 font-medium">
                {formatRupiah(invoice.total)}
                <ChevronRight className="size-4" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Bills a shop's setup: the agreed price, extras, and from Tumbuh optionally in two halves. */
export function SetupInvoiceModal({
  shopId,
  open,
  onClose,
  sub,
  plan,
}: {
  shopId: string;
  open: boolean;
  onClose: () => void;
  sub: Subscription;
  plan: Plan | undefined;
}) {
  const create = useCreateSetupInvoice(shopId);
  const form = useForm<SetupInvoiceFormInput, unknown, SetupInvoiceFormOutput>({
    resolver: zodResolver(setupInvoiceFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const plain = form as unknown as UseFormReturn<SetupInvoiceFormInput>;
  const extras = useFieldArray({ control: plain.control, name: "extras" });
  const { reset: resetMutation } = create;
  useEffect(() => {
    if (!open) return;
    form.reset(EMPTY);
    resetMutation();
  }, [open, form, resetMutation]);

  const base = sub.agreed_setup_price ?? 0;
  const splittable = sub.plan_code !== "mulai";
  const split = form.watch("split") && splittable;
  const rows = form.watch("extras");
  const { total, halves } = setupTotals(
    base,
    rows.map((row) => row.amount)
  );
  const full = extras.fields.length >= MAX_EXTRAS;
  // Read from the values: adding or removing a row changes what is valid without any typing,
  // which `formState.isValid` does not notice.
  const isValid = setupInvoiceFormSchema.safeParse({ split, extras: rows }).success;

  const submit = form.handleSubmit((v) =>
    create.mutate(
      { split: v.split && splittable, extras: v.extras },
      {
        onSuccess: (result) => {
          if (result.items.length) return;
          toast.success("Tidak ada biaya setup yang perlu ditagih");
          onClose();
        },
      }
    )
  );

  const made = create.data?.items;
  if (made?.length) {
    return (
      <DynamicModal
        open={open}
        onOpenChange={(next) => !next && onClose()}
        title="Draf tagihan dibuat"
        footer={
          <Button className="min-h-10 w-full md:w-auto" onClick={onClose}>
            Selesai
          </Button>
        }
      >
        <Drafts items={made} />
      </DynamicModal>
    );
  }

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && !create.isPending && onClose()}
      title="Buat tagihan setup"
      description="Tagihan dibuat sebagai draf; toko menerimanya setelah diterbitkan."
      confirmLabel="Buat draf"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || total === 0}
      loading={create.isPending}
    >
      <Form {...plain}>
        <form onSubmit={submit} className="space-y-4">
          {base > 0 ? (
            <div className="flex min-w-0 justify-between gap-3 text-sm">
              <span className="min-w-0 break-words">{`Biaya setup ${plan?.name ?? sub.plan_code}`}</span>
              <span className="shrink-0 font-medium">{formatRupiah(base)}</span>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Tidak ada biaya setup yang disepakati.</p>
          )}
          <fieldset className="min-w-0 space-y-3">
            <legend className="mb-2 text-sm font-medium">Tambahan (opsional)</legend>
            {extras.fields.map((field, i) => (
              <div
                key={field.id}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]"
              >
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <FloatingInput
                    control={plain.control}
                    name={`extras.${i}.description`}
                    label={`Keterangan ${i + 1}`}
                  />
                </div>
                <FloatingInput
                  control={plain.control}
                  name={`extras.${i}.amount`}
                  label={`Nominal ${i + 1}`}
                  prefix="Rp"
                  thousands
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10"
                  aria-label={`Hapus tambahan ${i + 1}`}
                  onClick={() => extras.remove(i)}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              {extraPresets(sub.plan_code).map(({ label, description, amount }) => (
                <Button
                  key={label}
                  type="button"
                  variant="outline"
                  className="h-auto min-h-10 whitespace-normal"
                  disabled={full}
                  onClick={() =>
                    extras.append(
                      { description, amount: amount.toLocaleString("id-ID") },
                      { shouldFocus: false }
                    )
                  }
                >
                  <Plus />
                  {`${label} · ${formatRupiah(amount)}`}
                </Button>
              ))}
              <Button
                type="button"
                variant="outline"
                className="min-h-10"
                disabled={full}
                onClick={() => extras.append({ description: "", amount: "" })}
              >
                <Plus />
                Baris lain
              </Button>
            </div>
            {full && <p className="text-xs text-muted-foreground">Maksimal 10 tambahan</p>}
          </fieldset>
          {splittable && (
            <div className="flex items-center gap-2">
              <Checkbox
                id="setup-split"
                checked={split}
                onCheckedChange={(on) =>
                  form.setValue("split", on === true, { shouldValidate: true })
                }
              />
              <Label htmlFor="setup-split" className="flex min-h-10 items-center">
                Bagi dua (50/50), jadi dua tagihan
              </Label>
            </div>
          )}
          <div className="space-y-1 border-t pt-3 text-sm">
            <p data-testid="setup-total" className="flex justify-between gap-3 font-semibold">
              <span>Total</span>
              <span>{formatRupiah(total)}</span>
            </p>
            {split && (
              <div data-testid="setup-halves" className="text-muted-foreground">
                {["Tagihan 1", "Tagihan 2"].map((name, i) => (
                  <p key={name} className="flex justify-between gap-3">
                    <span>{name}</span>
                    <span>{formatRupiah(halves[i])}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
          <MutationError error={create.error} />
        </form>
      </Form>
    </DynamicModal>
  );
}
