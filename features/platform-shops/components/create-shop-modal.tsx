"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFormDraft } from "@mono/hooks/form-draft";
import { Button, DynamicModal, FloatingInput, FloatingSelect, Form } from "@mono/ui";
import { useEffect, useState } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";

import { TemporaryPassword } from "@/features/staff/components/temporary-password";
import { toast } from "@/lib/toast";

import { usePlatformOrgs } from "../hooks/use-platform-orgs";
import { usePlans } from "../hooks/use-platform-shop";
import { type CreatedInfo, useCreatePlatformShop } from "../hooks/use-platform-shops";
import { type CreateShopBody, type CreateShopFormInput, createShopFormSchema } from "../schema";

const EMPTY: CreateShopFormInput = {
  org_id: "",
  slug: "",
  name: "",
  domain: "",
  owner_email: "",
  owner_name: "",
  plan_code: "",
};

export function CreateShopModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [owner, setOwner] = useState<{ name: string; password: string } | null>(null);
  const create = useCreatePlatformShop(
    ({ ownerName, password }: CreatedInfo) => {
      if (ownerName && password) return setOwner({ name: ownerName, password });
      toast.success("Toko dibuat");
      close();
    },
    () => close()
  );
  const orgs = usePlatformOrgs(open);
  const orgOptions = (orgs.data?.items ?? []).map((o) => ({
    value: o.id,
    label: `${o.name} (${o.slug})`,
  }));
  const plans = usePlans(open);
  // Only a list just read is offered: not one that failed, or an outdated one being re-read.
  const plansReady = plans.data !== undefined && !plans.isError;
  const onSale = plansReady
    ? plans.data
        .filter((p) => p.active)
        .sort((a, b) => a.monthly_price - b.monthly_price || a.code.localeCompare(b.code))
    : [];
  const form = useForm<CreateShopFormInput, unknown, CreateShopBody>({
    resolver: zodResolver(createShopFormSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  const plain = form as unknown as UseFormReturn<CreateShopFormInput>;

  // On open and on close, however it closed: a password never outlives the modal.
  useEffect(() => {
    setOwner(null);
    if (open) form.reset(EMPTY);
  }, [open, form]);
  // The cheapest plan on sale unless the operator's choice is still sold.
  const chosen = form.watch("plan_code");
  const cheapest = onSale[0]?.code;
  const chosenSold = onSale.some((p) => p.code === chosen);
  useEffect(() => {
    if (open && plansReady && !chosenSold) {
      // `reset`, not `setValue`: the draft keeps every named change, and this is not typing.
      form.reset({ ...form.getValues(), plan_code: cheapest ?? "" }, { keepDefaultValues: true });
      void form.trigger("plan_code");
    }
  }, [open, plansReady, chosenSold, cheapest, form]);
  // The name's rule depends on the email: show it as soon as an email is typed.
  const ownerEmail = form.watch("owner_email");
  useEffect(() => {
    if (ownerEmail) void form.trigger("owner_name");
  }, [ownerEmail, form]);
  const { clearDraft } = useFormDraft(plain, {
    key: open && !owner ? "platform-shop:create" : null,
    clearOnUrlClose: true,
  });

  const close = () => {
    clearDraft();
    setOwner(null);
    onClose();
  };

  const submit = form.handleSubmit((body) => create.mutate(body));

  const { isValid, isDirty } = form.formState;
  if (owner) {
    return (
      <DynamicModal
        open={open}
        onOpenChange={close}
        title="Toko dibuat"
        footer={
          <Button className="min-h-10 w-full md:w-auto" onClick={close}>
            Selesai
          </Button>
        }
      >
        <TemporaryPassword name={owner.name} password={owner.password} />
      </DynamicModal>
    );
  }
  return (
    <DynamicModal
      open={open}
      // Closing mid-save would lose the one-time password that comes back.
      onOpenChange={() => !create.isPending && close()}
      title="Toko baru"
      description="Satu organisasi boleh punya beberapa toko. Toko baru disiapkan dulu; gratis 1 bulan dimulai saat toko dibuka."
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || !isDirty || !plansReady}
      loading={create.isPending}
    >
      <Form {...plain}>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1">
            <FloatingSelect
              control={plain.control}
              name="org_id"
              label="Organisasi"
              options={orgOptions}
              loading={orgs.isPending}
              searchable
              searchPlaceholder="Cari organisasi"
            />
            {orgs.isError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">Daftar organisasi tidak bisa dimuat</p>
                <Button type="button" variant="outline" size="sm" onClick={() => orgs.refetch()}>
                  Coba lagi
                </Button>
              </div>
            )}
          </div>
          <div className="space-y-1">
            <FloatingSelect
              control={plain.control}
              name="plan_code"
              label="Paket"
              options={onSale.map((p) => ({ value: p.code, label: p.name }))}
              loading={plans.isPending}
            />
            {plans.isError && (
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-destructive">Daftar paket tidak bisa dimuat</p>
                <Button type="button" variant="outline" size="sm" onClick={() => plans.refetch()}>
                  Coba lagi
                </Button>
              </div>
            )}
          </div>
          <FloatingInput
            control={plain.control}
            name="slug"
            label="Slug"
            autoCapitalize="none"
            spellCheck={false}
          />
          <FloatingInput control={plain.control} name="name" label="Nama toko" />
          <FloatingInput
            control={plain.control}
            name="domain"
            label="Domain (opsional)"
            autoCapitalize="none"
            spellCheck={false}
          />
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="owner_email"
              label="Email pemilik (opsional)"
              inputMode="email"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
            />
            <p className="text-xs text-muted-foreground">
              Pemilik klien masuk dan hanya bisa mengelola toko ini.
            </p>
            <p className="text-xs text-muted-foreground">
              Kalau pemilik sudah punya toko lain, semua tokonya harus Multi-channel.
            </p>
          </div>
          <FloatingInput
            control={plain.control}
            name="owner_name"
            label="Nama pemilik"
            autoComplete="off"
          />
        </form>
      </Form>
    </DynamicModal>
  );
}
