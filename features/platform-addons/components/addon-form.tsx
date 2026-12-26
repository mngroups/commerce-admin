"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Checkbox,
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  Form,
  Label,
  PageHeader,
  Skeleton,
  Switch,
} from "@mono/ui";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm } from "react-hook-form";

import { ListEmpty, ListError } from "@/components/list-states";
import { AddonBadge } from "@/features/addons/components/addon-badge";
import {
  ADDON_COLOR_LABELS,
  ADDON_COLORS,
  ADDON_FORM_FIELDS,
  ADDON_ICON_LABELS,
  ADDON_ICONS,
  type Addon,
} from "@/features/addons/schema";
import { toast } from "@/lib/toast";

import { usePlatformCatalog, useSaveAddon } from "../hooks/use-platform-addons";
import {
  type AddonFormValues,
  addonFormSchema,
  bodyOf,
  EMPTY_ADDON,
  FORM_FIELD_LABELS,
  MAX_HIGHLIGHTS,
  valuesOf,
} from "../schema";

const CATALOG = "/platform/add-ons?tab=katalog";
const ICON_OPTIONS = ADDON_ICONS.map((value) => ({ value, label: ADDON_ICON_LABELS[value] }));
const COLOR_OPTIONS = ADDON_COLORS.map((value) => ({ value, label: ADDON_COLOR_LABELS[value] }));
const BACK = { href: CATALOG, label: "Kembali ke katalog" };

function AddonForm({ addon }: { addon?: Addon }) {
  const router = useRouter();
  const save = useSaveAddon();
  const form = useForm<AddonFormValues>({
    resolver: zodResolver(addonFormSchema),
    defaultValues: addon ? valuesOf(addon) : EMPTY_ADDON,
  });
  const activeError = form.formState.errors.active?.message;
  const points = useFieldArray({ control: form.control, name: "highlights" });
  const [icon, color] = form.watch(["icon", "color"]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: addon?.id, body: bodyOf(values) },
      {
        onSuccess: () => {
          toast.success(addon ? "Add-on disimpan" : "Add-on ditambahkan");
          router.push(CATALOG);
        },
      }
    )
  );

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-6" noValidate>
        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <FloatingInput control={form.control} name="code" label="Kode" />
            <FloatingInput control={form.control} name="name" label="Nama" />
          </div>
          <FloatingInput control={form.control} name="summary" label="Ringkasan" />
          <FloatingInput control={form.control} name="tagline" label="Subjudul" />
          <div className="grid gap-4 md:grid-cols-2">
            <FloatingSelect
              control={form.control}
              name="icon"
              label="Ikon"
              options={ICON_OPTIONS}
              prefix={<AddonBadge icon={icon} color={color} size="xs" />}
            />
            <FloatingSelect
              control={form.control}
              name="color"
              label="Warna"
              options={COLOR_OPTIONS}
              prefix={<AddonBadge icon={icon} color={color} size="xs" />}
            />
          </div>
          <FloatingTextarea
            control={form.control}
            name="description"
            label="Deskripsi"
            maxChars={5000}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <FloatingInput
              control={form.control}
              name="price"
              label="Harga"
              prefix="Rp"
              thousands
            />
            <FloatingInput
              control={form.control}
              name="position"
              label="Urutan"
              inputMode="numeric"
            />
          </div>
        </section>
        <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Yang didapat</h2>
            <p className="text-sm text-muted-foreground">
              Poin singkat di kartu katalog (4 pertama) dan di halaman add-on. Baris kosong tidak
              disimpan.
            </p>
          </div>
          {points.fields.map((row, i) => (
            <div key={row.id} className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <FloatingInput
                  control={form.control}
                  name={`highlights.${i}.text`}
                  label={`Poin ${i + 1}`}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mt-1 shrink-0"
                aria-label={`Hapus poin ${i + 1}`}
                onClick={() => points.remove(i)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            className="min-h-10"
            disabled={points.fields.length >= MAX_HIGHLIGHTS}
            onClick={() => points.append({ text: "" })}
          >
            <Plus className="size-4" />
            Tambah poin
          </Button>
        </section>
        <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold">Yang ditanyakan ke penjual</h2>
            <p className="text-sm text-muted-foreground">Dipilih dari daftar tetap.</p>
          </div>
          <Controller
            control={form.control}
            name="form_fields"
            render={({ field }) => (
              <div className="grid gap-3 sm:grid-cols-2">
                {ADDON_FORM_FIELDS.map((f) => (
                  <div key={f} className="flex min-h-10 items-center gap-2">
                    <Checkbox
                      id={`field-${f}`}
                      checked={field.value.includes(f)}
                      onCheckedChange={(on) =>
                        field.onChange(
                          on ? [...field.value, f] : field.value.filter((x) => x !== f)
                        )
                      }
                    />
                    <Label htmlFor={`field-${f}`} className="font-normal">
                      {FORM_FIELD_LABELS[f]}
                    </Label>
                  </div>
                ))}
              </div>
            )}
          />
        </section>
        <section className="space-y-2 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
          <Controller
            control={form.control}
            name="active"
            render={({ field }) => (
              <div className="flex min-h-10 items-center gap-2">
                <Switch
                  id="addon-active"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  aria-invalid={activeError ? true : undefined}
                />
                <Label htmlFor="addon-active">Aktif dijual</Label>
              </div>
            )}
          />
          {activeError ? (
            <p className="text-sm text-destructive" role="alert">
              {activeError}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">Add-on aktif tampil di katalog penjual.</p>
          )}
        </section>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline" className="min-h-11">
            <Link href={CATALOG}>Batal</Link>
          </Button>
          <Button type="submit" className="min-h-11" disabled={save.isPending}>
            Simpan
          </Button>
        </div>
      </form>
    </Form>
  );
}

/** New add-on, or (with `id`) one from the catalog. */
export function AddonFormPage({ id }: { id?: string }) {
  const { data, isLoading, isError, refetch } = usePlatformCatalog();
  const title = id ? "Ubah add-on" : "Tambah add-on";
  let body: React.ReactNode;
  if (!id) body = <AddonForm />;
  else if (isLoading) body = <Skeleton className="h-96 w-full" />;
  else if (isError) body = <ListError message="Gagal memuat add-on" onRetry={() => refetch()} />;
  else {
    const addon = data?.find((a) => a.id === id);
    body = addon ? <AddonForm addon={addon} /> : <ListEmpty message="Add-on tidak ditemukan" />;
  }
  return (
    <div className="max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader title={title} back={BACK} linkComponent={Link} />
      {body}
    </div>
  );
}
