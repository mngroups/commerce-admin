"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Checkbox,
  FloatingInput,
  FloatingTextarea,
  Form,
  Label,
  PageHeader,
  Skeleton,
  Switch,
} from "@mono/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";

import { ListEmpty, ListError } from "@/components/list-states";
import { ADDON_FORM_FIELDS, type Addon } from "@/features/addons/schema";
import { toast } from "@/lib/toast";

import { usePlatformCatalog, useSaveAddon } from "../hooks/use-platform-addons";
import {
  type AddonFormValues,
  addonFormSchema,
  bodyOf,
  EMPTY_ADDON,
  FORM_FIELD_LABELS,
  valuesOf,
} from "../schema";

const CATALOG = "/platform/add-ons?tab=katalog";
const BACK = { href: CATALOG, label: "Kembali ke katalog" };

function AddonForm({ addon }: { addon?: Addon }) {
  const router = useRouter();
  const save = useSaveAddon();
  const form = useForm<AddonFormValues>({
    resolver: zodResolver(addonFormSchema),
    defaultValues: addon ? valuesOf(addon) : EMPTY_ADDON,
  });
  const activeError = form.formState.errors.active?.message;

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
