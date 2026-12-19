import { ApiError } from "@mono/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getShippingLabelAction } from "@/features/orders/actions/orders.actions";
import { PrintButton } from "@/features/orders/components/print-button";
import { ShippingLabelSheet } from "@/features/orders/components/shipping-label";

export const metadata: Metadata = {
  title: "Label pengiriman",
  robots: { index: false, follow: false },
};

/**
 * "Cetak label", opened in a new tab outside the app shell: Biteship's own PDF when the shop's
 * plan has it, otherwise our own 10 × 15 cm label, ready for the printer.
 */
export default async function LabelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let label: Awaited<ReturnType<typeof getShippingLabelAction>>;
  try {
    label = await getShippingLabelAction(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return redirect("/login");
    const message = error instanceof ApiError ? error.message : "Gagal memuat label";
    return (
      <main className="mx-auto max-w-md space-y-2 p-6 text-center">
        <h1 className="text-lg font-semibold">Label belum bisa dicetak</h1>
        <p role="alert" className="text-sm text-muted-foreground">
          {message}
        </p>
      </main>
    );
  }
  if (label.source === "biteship") return redirect(label.url);
  return (
    <main className="min-h-screen bg-white p-4 print:p-0">
      <style>{"@page { size: 10cm 15cm; margin: 0 }"}</style>
      <div className="mx-auto mb-4 flex w-[10cm] justify-end print:hidden">
        <PrintButton />
      </div>
      <ShippingLabelSheet label={label.label} />
    </main>
  );
}
