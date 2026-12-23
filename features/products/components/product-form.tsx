"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import {
  Button,
  DynamicModal,
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Label,
  StickyFormFooter,
  Switch,
  Textarea,
} from "@mono/ui";
import { formatIndonesianNumber } from "@mono/utils";
import { History, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  type Control,
  Controller,
  type UseFormReturn,
  useFieldArray,
  useForm,
} from "react-hook-form";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { FaqEditor } from "@/features/geo/components/faq-editor";
import { PRODUCT_FAQ_MAX } from "@/features/geo/schema";
import { PlanLockNotice } from "@/features/plan/components/plan-lock-notice";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { aiLock, seoLock } from "@/features/plan/lock";
import { useSingleShop } from "@/features/shop/shop-context";
import { formatCount } from "@/lib/format";
import { toast } from "@/lib/toast";
import { usePlatformCategories } from "../hooks/use-platform-categories";
import { useCreateProduct, useReplaceVariants, useUpdateProduct } from "../hooks/use-products";
import { platformCategoryOptions } from "../platform-category-schema";
import {
  descriptionExcerpt,
  NO_CATEGORY,
  type Product,
  type ProductFormInput,
  type ProductFormValues,
  type ProductPatch,
  productFormSchema,
  SEO_DESCRIPTION_MAX,
  SEO_TITLE_MAX,
  toVariantBody,
  type Variant,
} from "../schema";
import { type AdjustTarget, StockAdjustModal } from "./stock-adjust-modal";

const MAX_OPTIONS = 2;

type Row = ProductFormInput["variants"][number];

const emptyRow = (optionCount: number): Row => ({
  sku: "",
  option_values: Array.from({ length: optionCount }, () => ""),
  price: "",
  compare_at_price: "",
  weight_grams: "",
  track_stock: true,
  initial_stock: "",
});

const EMPTY: ProductFormInput = {
  name: "",
  description: "",
  category_id: NO_CATEGORY,
  platform_category_id: NO_CATEGORY,
  status: "draft",
  seo_title: "",
  seo_description: "",
  faq: [],
  option_names: [],
  variants: [emptyRow(0)],
};

const money = (n: number) => formatIndonesianNumber(n);

/** A saved product as form text: option names from the first variant, prices as "75.000". */
export function toFormValues(product: Product): ProductFormInput {
  const names = Object.keys(product.variants[0]?.options ?? {}).slice(0, MAX_OPTIONS);
  return {
    name: product.name,
    description: product.description,
    category_id: product.category_id ?? NO_CATEGORY,
    platform_category_id: product.platform_category_id ?? NO_CATEGORY,
    status: product.status === "active" ? "active" : "draft",
    seo_title: product.seo_title ?? "",
    seo_description: product.seo_description ?? "",
    faq: product.faq.map((f) => ({ question: f.question, answer: f.answer })),
    option_names: names,
    variants: product.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      option_values: names.map((n) => v.options[n] ?? ""),
      price: money(v.price),
      compare_at_price: v.compare_at_price === null ? "" : money(v.compare_at_price),
      weight_grams: String(v.weight_grams),
      track_stock: v.track_stock,
      initial_stock: "",
    })),
  };
}

const TOP_FIELDS = [
  "name",
  "description",
  "category_id",
  "platform_category_id",
  "status",
  "seo_title",
  "seo_description",
] as const;

/** A saved variant's stock, with "Atur stok" (modal) and its history. Read-only numbers. */
function StockStrip({ variant, onAdjust }: { variant: Variant; onAdjust: (v: Variant) => void }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card px-3 py-2 md:flex-row md:items-center md:justify-between">
      {variant.track_stock ? (
        <p className="text-sm">
          <span className="font-semibold">{`Tersedia ${formatCount(variant.on_hand - variant.reserved)}`}</span>
          <span className="text-muted-foreground">
            {` · dipesan ${formatCount(variant.reserved)} · fisik ${formatCount(variant.on_hand)}`}
          </span>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">Stok tidak dilacak</p>
      )}
      <div className="flex shrink-0 gap-2">
        {variant.track_stock && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10"
            aria-label={`Atur stok ${variant.sku}`}
            onClick={() => onAdjust(variant)}
          >
            <SlidersHorizontal />
            Atur stok
          </Button>
        )}
        <Button asChild variant="ghost" size="sm" className="min-h-10">
          <Link
            href={`/riwayat-stok?variant_id=${encodeURIComponent(variant.id)}`}
            aria-label={`Riwayat stok ${variant.sku}`}
          >
            <History />
            Riwayat
          </Link>
        </Button>
      </div>
    </div>
  );
}

/**
 * An SEO override with a real placeholder (the automatic value) and an `n/max` counter; the
 * floating fields keep their placeholder for the label, so these are plain labelled fields.
 */
function SeoField({
  control,
  name,
  label,
  max,
  placeholder,
  disabled,
  multiline,
}: {
  control: Control<ProductFormInput>;
  name: "seo_title" | "seo_description";
  label: string;
  max: number;
  placeholder: string;
  disabled: boolean;
  multiline?: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => {
        const length = field.value?.length ?? 0;
        const props = { ...field, value: field.value ?? "", placeholder, disabled };
        return (
          <FormItem className="space-y-1">
            <FormLabel>{label}</FormLabel>
            <FormControl>
              {multiline ? (
                <Textarea {...props} rows={3} className="min-h-20" />
              ) : (
                <Input {...props} className="min-h-10" />
              )}
            </FormControl>
            <div className="flex items-start gap-2">
              <FormMessage className="flex-1 text-xs" />
              <p
                aria-live="polite"
                className={`ml-auto shrink-0 text-xs ${length > max ? "text-destructive" : "text-muted-foreground"}`}
              >
                {length}/{max}
              </p>
            </div>
          </FormItem>
        );
      }}
    />
  );
}

/** A numbered step heading with one line of help under it. */
function StepHeading({
  step,
  title,
  help,
  children,
}: {
  step: number;
  title: string;
  help: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 gap-3">
        <span
          aria-hidden
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
        >
          {step}
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{help}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function VariantRow({
  index,
  control,
  optionNames,
  saved,
  canRemove,
  onRemove,
  onAdjust,
}: {
  index: number;
  control: Control<ProductFormInput>;
  optionNames: string[];
  saved?: Variant;
  canRemove: boolean;
  onRemove: () => void;
  onAdjust: (v: Variant) => void;
}) {
  const n = index + 1;
  return (
    <div
      role="group"
      aria-label={`Varian ${n}`}
      className="min-w-0 space-y-3 rounded-xl border bg-muted/30 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">Varian {n}</p>
        {canRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="min-h-10"
            aria-label={`Hapus varian ${n}`}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {optionNames.map((name, j) =>
          name.trim() ? (
            <FloatingInput
              key={`option-${j}`}
              control={control}
              name={`variants.${index}.option_values.${j}`}
              label={name.trim()}
            />
          ) : null
        )}
        <FloatingInput control={control} name={`variants.${index}.sku`} label="SKU" />
        <FloatingInput
          control={control}
          name={`variants.${index}.price`}
          label="Harga"
          thousands
          prefix="Rp"
        />
        <FloatingInput
          control={control}
          name={`variants.${index}.compare_at_price`}
          label="Harga coret"
          thousands
          prefix="Rp"
        />
        <FloatingInput
          control={control}
          name={`variants.${index}.weight_grams`}
          label="Berat (gram)"
          thousands
        />
        {!saved && (
          <FloatingInput
            control={control}
            name={`variants.${index}.initial_stock`}
            label="Stok awal"
            thousands
          />
        )}
      </div>
      {saved && <StockStrip variant={saved} onAdjust={onAdjust} />}
      <Controller
        control={control}
        name={`variants.${index}.track_stock`}
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Switch id={`track-${index}`} checked={field.value} onCheckedChange={field.onChange} />
            <Label htmlFor={`track-${index}`}>Lacak stok</Label>
          </div>
        )}
      />
    </div>
  );
}

type ProductFormProps =
  | { mode: "create"; product?: undefined }
  | { mode: "edit"; product: Product };

/**
 * Create / edit a product with its variants (a page, not a modal: the rows don't fit a sheet).
 * Edit sends the changed top-level fields, then, only if the rows changed, the full variant set:
 * a row left out is deactivated by the API. Existing stock changes go through "Atur stok".
 */
export function ProductForm({ mode, product }: ProductFormProps) {
  const router = useRouter();
  const [initial] = useState(() => (product ? toFormValues(product) : EMPTY));
  const form = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    mode: "onChange",
    defaultValues: initial,
  });
  // FloatingInput, Form and useFormDraft take a form whose values are not transformed; the
  // schema turns typed text into numbers only on submit, so the input type is what they see.
  const plainForm = form as unknown as UseFormReturn<ProductFormInput>;
  const control = plainForm.control;
  const rows = useFieldArray({ control: form.control, name: "variants", keyName: "key" });
  const optionNames = form.watch("option_names");
  const [pendingRemoval, setPendingRemoval] = useState<number | null>(null);
  const [adjusting, setAdjusting] = useState<AdjustTarget | null>(null);
  const { clearDraft } = useFormDraft(plainForm, {
    key: mode === "create" ? "product-form:new" : null,
  });

  const categories = useCategories();
  const singleShop = useSingleShop();
  const plan = useShopPlan().data;
  const seoLocked = seoLock(plan);
  const faqLocked = aiLock(plan);
  const [watchedName, watchedDescription] = form.watch(["name", "description"]);
  const platformCategories = usePlatformCategories(!singleShop);
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const replace = useReplaceVariants();
  const pending = create.isPending || update.isPending || replace.isPending;

  // Cross-row rules (unique SKU, compare-at above price, option values) live in the schema's
  // superRefine, but onChange validation only reports the edited field. Re-check the filled
  // cross-row fields of every row on each change, so a duplicate shows where it is.
  useEffect(() => {
    const sub = form.watch((values, { name }) => {
      if (!name || !(name.startsWith("variants") || name.startsWith("option_names"))) return;
      const targets = (values.variants ?? []).flatMap((row, i) => [
        ...(row?.sku ? [`variants.${i}.sku` as const] : []),
        ...(row?.compare_at_price ? [`variants.${i}.compare_at_price` as const] : []),
        ...(row?.option_values ?? []).flatMap((value, j) =>
          value ? [`variants.${i}.option_values.${j}` as const] : []
        ),
      ]);
      if (targets.length > 0) void form.trigger(targets);
    });
    return () => sub.unsubscribe();
  }, [form]);

  const savedById = new Map(product?.variants.map((v) => [v.id, v]));

  const addOption = () => {
    form.setValue("option_names", [...optionNames, ""], {
      shouldDirty: true,
      shouldValidate: true,
    });
    rows.fields.forEach((_, i) => {
      const values = form.getValues(`variants.${i}.option_values`);
      form.setValue(`variants.${i}.option_values`, [...values, ""], { shouldDirty: true });
    });
  };

  const removeOption = (j: number) => {
    form.setValue(
      "option_names",
      optionNames.filter((_, k) => k !== j),
      { shouldDirty: true, shouldValidate: true }
    );
    rows.fields.forEach((_, i) => {
      const values = form.getValues(`variants.${i}.option_values`);
      form.setValue(
        `variants.${i}.option_values`,
        values.filter((_, k) => k !== j),
        { shouldDirty: true, shouldValidate: true }
      );
    });
  };

  const removeRow = (index: number) => {
    if (form.getValues(`variants.${index}.id`)) setPendingRemoval(index);
    else rows.remove(index);
  };

  const submit = form.handleSubmit(async (values) => {
    const variants = values.variants.map((row) => toVariantBody(row, values.option_names));
    try {
      if (mode === "create") {
        const created = await create.mutateAsync({
          name: values.name,
          description: values.description,
          category_id: values.category_id,
          platform_category_id: values.platform_category_id,
          status: values.status,
          seo_title: values.seo_title,
          seo_description: values.seo_description,
          faq: values.faq,
          variants,
        });
        clearDraft();
        toast.success("Produk disimpan");
        router.push(`/produk/${created.id}`);
        return;
      }
      const raw = form.getValues();
      const patch: ProductPatch = {};
      for (const key of TOP_FIELDS) {
        if (raw[key] !== initial[key]) Object.assign(patch, { [key]: values[key] });
      }
      if (JSON.stringify(raw.faq) !== JSON.stringify(initial.faq)) patch.faq = values.faq;
      const rowsChanged =
        JSON.stringify([raw.option_names, raw.variants]) !==
        JSON.stringify([initial.option_names, initial.variants]);
      let latest = product;
      if (Object.keys(patch).length > 0)
        latest = await update.mutateAsync({ id: product.id, patch });
      if (rowsChanged) latest = await replace.mutateAsync({ id: product.id, variants });
      toast.success("Produk disimpan");
      form.reset(toFormValues(latest));
    } catch {
      // The hook already toasted the API's message.
    }
  });

  const { isValid, isDirty } = form.formState;

  return (
    <Form {...plainForm}>
      <form onSubmit={submit} className="min-w-0 space-y-6">
        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <StepHeading
            step={1}
            title="Informasi produk"
            help="Nama dan deskripsi yang dilihat pembeli di toko."
          />
          <FloatingInput control={control} name="name" label="Nama produk" />
          <FloatingTextarea control={control} name="description" label="Deskripsi" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FloatingSelect
              control={control}
              name="category_id"
              label="Kategori"
              options={[
                { value: NO_CATEGORY, label: "Tanpa kategori" },
                ...(categories.data ?? []).map((c) => ({ value: c.id, label: c.name })),
              ]}
            />
            <FloatingSelect
              control={control}
              name="status"
              label="Status"
              options={[
                { value: "draft", label: "Draf" },
                { value: "active", label: "Aktif" },
              ]}
            />
          </div>
          {!singleShop && (
            <div className="space-y-1">
              <FloatingSelect
                control={control}
                name="platform_category_id"
                label="Kategori mall"
                searchable
                options={[
                  { value: NO_CATEGORY, label: "Tidak tampil di mall" },
                  ...platformCategoryOptions(platformCategories.data ?? []),
                ]}
              />
              <p className="text-xs text-muted-foreground">
                Pilih kategori agar produk aktif tampil di mall Omza.
              </p>
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <StepHeading
            step={2}
            title="Opsi varian"
            help="Misalnya Warna atau Ukuran. Kosongkan untuk produk tanpa varian."
          >
            {optionNames.length < MAX_OPTIONS && (
              <Button type="button" variant="outline" className="min-h-10" onClick={addOption}>
                <Plus />
                Tambah opsi
              </Button>
            )}
          </StepHeading>
          {optionNames.map((_, j) => (
            <div key={`name-${j}`} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <FloatingInput
                  control={control}
                  name={`option_names.${j}`}
                  label={`Nama opsi ${j + 1}`}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                className="min-h-10"
                aria-label={`Hapus opsi ${j + 1}`}
                onClick={() => removeOption(j)}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </section>

        <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <StepHeading
            step={3}
            title="Harga, berat & stok"
            help="Harga coret opsional, tampil dicoret di toko. Berat dipakai untuk ongkir."
          />
          {rows.fields.map((row, index) => {
            const id = form.getValues(`variants.${index}.id`);
            return (
              <VariantRow
                key={row.key}
                index={index}
                control={control}
                optionNames={optionNames}
                saved={id ? savedById.get(id) : undefined}
                canRemove={rows.fields.length > 1}
                onRemove={() => removeRow(index)}
                onAdjust={setAdjusting}
              />
            );
          })}
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            onClick={() => rows.append(emptyRow(optionNames.length))}
          >
            <Plus />
            Tambah varian
          </Button>
        </section>

        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <StepHeading
            step={4}
            title="SEO"
            help="Judul dan deskripsi di hasil pencarian Google. Kosongkan untuk memakai nama dan deskripsi produk."
          />
          {seoLocked && (
            <PlanLockNotice>
              <p className="font-medium">{seoLocked}</p>
              <p className="text-muted-foreground">
                Naik paket untuk memakainya.{" "}
                <Link href="/pengaturan/paket" className="font-medium text-primary hover:underline">
                  Lihat paket
                </Link>
              </p>
            </PlanLockNotice>
          )}
          <SeoField
            control={control}
            name="seo_title"
            label="Judul SEO"
            max={SEO_TITLE_MAX}
            placeholder={watchedName?.trim() || "Nama produk"}
            disabled={!!seoLocked}
          />
          <SeoField
            control={control}
            name="seo_description"
            label="Deskripsi SEO"
            max={SEO_DESCRIPTION_MAX}
            placeholder={
              descriptionExcerpt(watchedDescription ?? "") || "Cuplikan deskripsi produk"
            }
            disabled={!!seoLocked}
            multiline
          />
        </section>

        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <StepHeading
            step={5}
            title="FAQ produk"
            help="Jawaban untuk pertanyaan yang sering muncul. Tampil di halaman produk dan mudah dibaca Google dan asisten AI."
          />
          {faqLocked && (
            <PlanLockNotice>
              <p className="font-medium">{faqLocked}</p>
              <p className="text-muted-foreground">
                Naik paket untuk memakainya.{" "}
                <Link href="/pengaturan/paket" className="font-medium text-primary hover:underline">
                  Lihat paket
                </Link>
              </p>
            </PlanLockNotice>
          )}
          <Controller
            control={control}
            name="faq"
            render={({ field, fieldState }) => (
              <FaqEditor
                label="FAQ produk"
                items={field.value}
                max={PRODUCT_FAQ_MAX}
                disabled={!!faqLocked}
                errors={(
                  fieldState.error as unknown as
                    | { question?: { message?: string }; answer?: { message?: string } }[]
                    | undefined
                )?.map((e) =>
                  e ? { question: e.question?.message, answer: e.answer?.message } : undefined
                )}
                onChange={(items) => field.onChange(items)}
              />
            )}
          />
        </section>

        <StickyFormFooter className="flex justify-end gap-3">
          <Button asChild variant="outline" className="min-h-10">
            <Link href="/produk">Batal</Link>
          </Button>
          <Button type="submit" className="min-h-10" disabled={!isValid || !isDirty || pending}>
            Simpan
          </Button>
        </StickyFormFooter>
      </form>

      <DynamicModal
        open={pendingRemoval !== null}
        onOpenChange={() => setPendingRemoval(null)}
        title="Hapus varian?"
        description="Varian ini tidak akan dijual lagi. Lanjutkan?"
        confirmLabel="Hapus varian"
        cancelLabel="Batal"
        variant="danger"
        onConfirm={() => {
          if (pendingRemoval !== null) rows.remove(pendingRemoval);
          setPendingRemoval(null);
        }}
      />
      {/* Outside <form>: React bubbles the modal's submit through the portal to its parents. */}
      <StockAdjustModal variant={adjusting} onClose={() => setAdjusting(null)} />
    </Form>
  );
}
