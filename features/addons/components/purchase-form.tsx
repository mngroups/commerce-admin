"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { unwrapServerAction } from "@mono/auth";
import { useUploadQueue } from "@mono/hooks/upload";
import { FloatingInput, FloatingTextarea, Form } from "@mono/ui";
import { FileUploadDropzone } from "@mono/ui/file-upload";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { ProductPicker } from "@/features/storefront/components/product-picker";

import { presignMaterialAction } from "../actions/addons.actions";
import { useBuyAddon } from "../hooks/use-addons";
import { type Addon, answersOf, type PurchaseFormValues, purchaseFormSchema } from "../schema";

const presign = async (file: File) =>
  unwrapServerAction(
    await presignMaterialAction({ name: file.name, type: file.type, size: file.size })
  );

/** Opens the gateway's page in a new tab, so the admin stays where the seller left it. */
export const openPayment = (url: string | null) => {
  if (url) window.open(url, "_blank", "noopener");
};

/**
 * What the team needs to start, only the add-on's own fields. "Pesan & bayar" uploads the
 * material, buys, opens the payment page and shows the purchase.
 */
export function PurchaseForm({
  addon,
  disabled,
  formId,
  onBusyChange,
}: {
  addon: Addon;
  disabled: boolean;
  /** The order button lives outside the form (OrderSummary) and submits it by this id. */
  formId: string;
  onBusyChange: (busy: boolean) => void;
}) {
  const fields = addon.form_fields;
  const has = (f: (typeof fields)[number]) => fields.includes(f);
  const router = useRouter();
  const buy = useBuyAddon();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const queue = useUploadQueue({ mode: "onSubmit", presign });
  const form = useForm<PurchaseFormValues>({
    resolver: zodResolver(purchaseFormSchema(fields)),
    defaultValues: {
      contact_whatsapp: "",
      daily_budget: "",
      product_ids: [],
      material_link: "",
      notes: "",
    },
  });
  // Enter in a field submits too: a blocked shop or a running order must not get through.
  // A ref, not state: a second submit in the same tick (double click, Enter twice) must see it.
  const placing = useRef(false);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (disabled || busy || placing.current) {
      e.preventDefault();
      return;
    }
    placing.current = true;
    try {
      await handle(e);
    } finally {
      placing.current = false;
    }
  };
  const working = busy || queue.isUploading;
  useEffect(() => onBusyChange(working), [working, onBusyChange]);
  const productIds = form.watch("product_ids") ?? [];
  const productError = form.formState.errors.product_ids?.message;

  const handle = form.handleSubmit(async (values) => {
    setBusy(true);
    try {
      const uploaded = files.length ? await queue.uploadAll() : [];
      const purchase = await buy.mutateAsync({
        code: addon.code,
        answers: answersOf(
          fields,
          values,
          uploaded.map((u) => u.uploadId)
        ),
      });
      openPayment(purchase.invoice.payment_url);
      router.push(`/add-ons/pembelian/${purchase.id}`);
    } catch {
      // Upload errors show on the file rows; API refusals were toasted by the hook.
    } finally {
      setBusy(false);
    }
  });

  return (
    <Form {...form}>
      <form
        id={formId}
        aria-label="Data untuk tim kami"
        onSubmit={submit}
        className="space-y-4"
        noValidate
      >
        {has("contact_whatsapp") && (
          <FloatingInput
            control={form.control}
            name="contact_whatsapp"
            label="Nomor WhatsApp"
            inputMode="tel"
            autoComplete="tel"
          />
        )}
        {has("daily_budget") && (
          <FloatingInput
            control={form.control}
            name="daily_budget"
            label="Budget iklan harian"
            prefix="Rp"
            thousands
          />
        )}
        {has("product_ids") && (
          <div className="space-y-1">
            <ProductPicker
              value={productIds}
              onChange={(ids) =>
                form.setValue("product_ids", ids, { shouldValidate: form.formState.isSubmitted })
              }
            />
            {productError && <p className="text-sm text-destructive">{productError}</p>}
          </div>
        )}
        {has("attachments") && (
          <div className="space-y-1">
            <p className="text-sm font-medium">Materi iklan (opsional)</p>
            <FileUploadDropzone
              multiple
              accept=".jpg,.jpeg,.png,.pdf"
              maxSizeMB={10}
              helperText="Foto JPG/PNG atau PDF, maksimal 10 MB per berkas"
              value={files}
              onChange={(next) => {
                setFiles(next);
                queue.sync(next);
              }}
              uploads={queue.items}
              onRetry={queue.retry}
              onCancel={queue.cancel}
              testId="addon-material"
            />
          </div>
        )}
        {has("material_link") && (
          <FloatingInput
            control={form.control}
            name="material_link"
            label="Link video atau materi (opsional)"
            inputMode="url"
            placeholder="https://drive.google.com/…"
          />
        )}
        {has("notes") && (
          <FloatingTextarea control={form.control} name="notes" label="Catatan" maxChars={1000} />
        )}
      </form>
    </Form>
  );
}
