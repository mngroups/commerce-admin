"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DynamicModal, FloatingInput, FloatingSelect, Form } from "@mono/ui";
import { useEffect } from "react";
import { type UseFormReturn, useForm } from "react-hook-form";
import { z } from "zod";

import { PLAN_CODES } from "@/features/plan/schema";
import { feeBpsToText, feePercentField, formatFeeBps } from "@/lib/fee";
import { formatRupiah, optionalRupiahField, rupiahField } from "@/lib/money";
import { toast } from "@/lib/toast";

import { useStartSubscription } from "../hooks/use-platform-shop";
import type { Plan, StartSubscriptionBody, Subscription } from "../subscription-schema";

const schema = z.object({
  plan_code: z.string().pipe(z.enum(PLAN_CODES, { error: "Pilih paket" })),
  status: z.enum(["trial", "active"]),
  fee: feePercentField,
  agreed_monthly: rupiahField,
  agreed_annual: optionalRupiahField,
  agreed_setup: rupiahField,
});
type Input = z.input<typeof schema>;
type Output = z.output<typeof schema>;

const money = (n: number | null | undefined) => n?.toLocaleString("id-ID") ?? "";

/**
 * The prices to agree on for `code`: the shop's own when it stays on its plan (an older API does
 * not send them), else the plan's.
 */
function agreedPrices(code: string, current: Subscription | null, plans: Plan[]) {
  const plan = plans.find((p) => p.code === code);
  const own = current?.plan_code === code && current.agreed_monthly_price !== undefined;
  return {
    agreed_monthly: money(own ? current.agreed_monthly_price : plan?.monthly_price),
    agreed_annual: money(own ? current.agreed_annual_price : plan?.annual_price),
    agreed_setup: money(own ? current.agreed_setup_price : plan?.setup_price),
  };
}

const STATUS_OPTIONS = [
  { value: "trial", label: "Uji coba (1 bulan)" },
  { value: "active", label: "Aktif" },
];
/** A shop being prepared stays so on `trial`, and the API refuses `active` until it is opened. */
const SETUP_STATUS_OPTIONS = [
  { value: "trial", label: "Penyiapan (uji coba mulai saat toko dibuka)" },
];

/**
 * Starts from the current subscription: a paying shop stays active and a negotiated fee stays,
 * so changing only the plan never silently restarts a trial or drops the deal rate.
 */
const initial = (current: Subscription | null, plans: Plan[]): Input => ({
  plan_code: current?.plan_code ?? "",
  status: !current || ["setup", "trial"].includes(current.status) ? "trial" : "active",
  fee: feeBpsToText(current?.mall_fee_bps_override ?? null),
  ...agreedPrices(current?.plan_code ?? "", current, plans),
});

/**
 * Puts the shop on a plan. The API cancels the current subscription and starts a new period,
 * so this is also how an operator re-starts a cancelled shop.
 */
export function ChangePlanModal({
  shopId,
  open,
  onClose,
  current,
  plans,
  activated,
}: {
  shopId: string;
  open: boolean;
  onClose: () => void;
  current: Subscription | null;
  plans: Plan[];
  /** The shop's setup was billed in the month it was first activated. */
  activated: boolean;
}) {
  const start = useStartSubscription(shopId);
  const form = useForm<Input, unknown, Output>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: initial(current, plans),
  });
  const plain = form as unknown as UseFormReturn<Input>;
  const { isValid, isDirty } = form.formState;
  // Prices are filled on opening and when a plan is chosen. A refetch may only fill a form
  // nobody has touched (data that arrived late), never change what is being agreed.
  useEffect(() => {
    if (!open || !form.formState.isDirty) form.reset(initial(current, plans));
  }, [open, form, current, plans]);

  const submit = form.handleSubmit((v) => {
    const body: StartSubscriptionBody = {
      plan_code: v.plan_code,
      status: v.status,
      mall_fee_bps_override: v.fee,
      agreed_monthly_price: v.agreed_monthly,
      agreed_annual_price: v.agreed_annual,
      agreed_setup_price: v.agreed_setup,
    };
    start.mutate(body, {
      onSuccess: () => {
        toast.success("Paket disimpan");
        onClose();
      },
    });
  });

  return (
    <DynamicModal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={current ? "Ganti paket" : "Mulai langganan"}
      description="Langganan baru dimulai hari ini; langganan lama dibatalkan. Harga yang disepakati tidak ikut berubah kalau harga paket diubah. Draf tagihan yang belum diterbitkan ikut memakai harga baru, jadi terbitkan dulu."
      confirmLabel="Simpan"
      cancelLabel="Batal"
      onConfirm={submit}
      confirmDisabled={!isValid || !isDirty}
      loading={start.isPending}
    >
      <Form {...plain}>
        <form onSubmit={submit} className="space-y-4">
          <FloatingSelect
            control={plain.control}
            name="plan_code"
            label="Paket"
            onOptionSelect={({ value }) => {
              const prices = agreedPrices(value, current, plans);
              for (const [name, price] of Object.entries(prices)) {
                form.setValue(name as keyof typeof prices, price, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              }
            }}
            options={plans
              // The shop's own plan stays choosable after it went off sale.
              .filter((p) => p.active || p.code === current?.plan_code)
              .map((p) => ({
                value: p.code,
                label: `${p.name}${p.active ? "" : " (tidak dijual)"} · ${formatRupiah(p.monthly_price)}/bln · fee ${formatFeeBps(p.mall_fee_bps)}`,
              }))}
          />
          <FloatingInput
            control={plain.control}
            name="agreed_monthly"
            label="Harga bulanan disepakati"
            prefix="Rp"
            thousands
          />
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="agreed_annual"
              label="Harga tahunan disepakati"
              prefix="Rp"
              thousands
            />
            <p className="text-xs text-muted-foreground">
              Kosongkan kalau belum ada harga tahunan.
            </p>
          </div>
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="agreed_setup"
              label="Biaya setup disepakati"
              prefix="Rp"
              thousands
            />
            {activated && (
              <p className="text-xs text-muted-foreground">
                Setup hanya ditagih di bulan aktivasi pertama. Untuk upgrade, tambahkan penyesuaian
                di tagihan.
              </p>
            )}
          </div>
          <FloatingSelect
            control={plain.control}
            name="status"
            label="Status"
            options={current?.status === "setup" ? SETUP_STATUS_OPTIONS : STATUS_OPTIONS}
          />
          <div className="space-y-1">
            <FloatingInput
              control={plain.control}
              name="fee"
              label="Fee mall khusus (%)"
              inputMode="decimal"
            />
            <p className="text-xs text-muted-foreground">Kosongkan untuk ikuti paket.</p>
          </div>
        </form>
      </Form>
    </DynamicModal>
  );
}
