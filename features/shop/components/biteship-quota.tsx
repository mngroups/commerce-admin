"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, FloatingSelect, Form, InfoNote } from "@mono/ui";
import { formatIndonesianNumber } from "@mono/utils";
import { useForm } from "react-hook-form";
import { LocalDateTime } from "@/components/local-time";
import { toast } from "@/lib/toast";

import { useCheckQuota, useUpdateBiteshipPlan } from "../hooks/use-shipping-account";
import {
  BITESHIP_DASHBOARD,
  BITESHIP_PLAN_OPTIONS,
  type BiteshipPlanForm,
  type BiteshipQuota,
  biteshipPlanFormSchema,
} from "../schema";

/** "Kuota pesanan Biteship habis": what to do, and a way to see whether it worked. */
export function QuotaProblem({ problem }: { problem: NonNullable<BiteshipQuota["problem"]> }) {
  const check = useCheckQuota();
  const again = () =>
    check.mutate(undefined, {
      onSuccess: ({ account }) =>
        account?.quota?.problem
          ? toast.info("Kuota pesanan Biteship masih ditandai habis")
          : toast.success("Tanda kuota habis dihapus"),
    });
  return (
    <div className="min-w-0 space-y-3">
      <InfoNote
        type="error"
        title="Kuota pesanan Biteship habis"
        description={
          <>
            <p>{problem.message}</p>
            <p>
              Sejak <LocalDateTime iso={problem.since} />. Naikkan paket di dasbor Biteship, lalu
              tekan “Periksa lagi”.
            </p>
            <a
              href={BITESHIP_DASHBOARD}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block py-2 font-medium underline underline-offset-2"
            >
              Buka dasbor Biteship
            </a>
          </>
        }
      />
      <Button
        type="button"
        variant="outline"
        className="min-h-10"
        disabled={check.isPending}
        onClick={again}
      >
        Periksa lagi
      </Button>
    </div>
  );
}

/** The plan the shop says it is on, this month's bookings against it, and the quota problem. */
export function BiteshipQuotaPanel({ quota }: { quota: BiteshipQuota }) {
  const update = useUpdateBiteshipPlan();
  const form = useForm<BiteshipPlanForm>({
    resolver: zodResolver(biteshipPlanFormSchema),
    mode: "onChange",
    values: { biteship_plan: quota.plan },
  });
  const submit = form.handleSubmit((values) =>
    update.mutate(values, { onSuccess: () => toast.success("Paket Biteship disimpan") })
  );
  // The select does not mark the form dirty, so compare with the saved plan.
  const changed = form.watch("biteship_plan") !== quota.plan;
  const used = formatIndonesianNumber(quota.used);
  return (
    <div className="min-w-0 space-y-4 border-t pt-4">
      {quota.problem && <QuotaProblem problem={quota.problem} />}
      <form onSubmit={submit} className="min-w-0 space-y-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Paket Biteship</h3>
          <p className="text-xs text-muted-foreground">
            Omza tidak bisa membaca paket Anda di Biteship, jadi isi sendiri supaya Omza memberi
            tahu sebelum kuota habis.
          </p>
        </div>
        <Form {...form}>
          <FloatingSelect
            control={form.control}
            name="biteship_plan"
            label="Paket"
            options={BITESHIP_PLAN_OPTIONS}
          />
        </Form>
        <p className="text-sm">
          {quota.limit === null
            ? `${used} pesanan bulan ini`
            : `${used} dari ${formatIndonesianNumber(quota.limit)} pesanan bulan ini`}
        </p>
        {quota.warn && !quota.problem && (
          <InfoNote
            type="warning"
            title="Kuota hampir habis"
            description="Pesanan bulan ini sudah mencapai 80% kuota paket Biteship. Naikkan paket di dasbor Biteship sebelum kuota habis, karena Biteship menolak pesanan kurir di atas kuota."
          />
        )}
        <div className="flex justify-end">
          <Button type="submit" className="min-h-10" disabled={!changed || update.isPending}>
            Simpan paket
          </Button>
        </div>
      </form>
    </div>
  );
}
