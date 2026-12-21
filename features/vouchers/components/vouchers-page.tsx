"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  StatusLabel,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { CircleStop, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { ListEmpty, ListError } from "@/components/list-states";
import { LocalDate } from "@/components/local-time";
import { PlanLockNotice } from "@/features/plan/components/plan-lock-notice";
import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { voucherLock } from "@/features/plan/lock";
import { formatRupiah } from "@/lib/money";
import { readPage, writeParams } from "@/lib/url-params";

import { useVouchers } from "../hooks/use-vouchers";
import { discountText, usageText, type Voucher, voucherStatus } from "../schema";
import { EndVoucherModal } from "./end-voucher-modal";
import { VoucherFormModal, type VoucherModalState } from "./voucher-form-modal";

const PAGE_SIZE = 20;
const MODES = ["create", "edit", "end"] as const;

const periodText = (v: Voucher) => (
  <>
    <LocalDate iso={v.starts_at} /> – <LocalDate iso={v.ends_at} />
  </>
);

function VoucherStatus({ voucher }: { voucher: Voucher }) {
  const { label, tone } = voucherStatus(voucher);
  return <StatusLabel tone={tone}>{label}</StatusLabel>;
}

/** A plan without vouchers leaves one thing to do with an old one: end it early. */
type RowActions = { locked: boolean; onEdit: (id: string) => void; onEnd: (id: string) => void };

/** Switched on and not past its end, whether or not it has started. */
const canEnd = (v: Voucher) => v.active && Date.parse(v.ends_at) >= Date.now();

function RowButton({ voucher, actions }: { voucher: Voucher; actions: RowActions }) {
  const { locked, onEdit, onEnd } = actions;
  if (locked && !canEnd(voucher)) return null;
  const label = locked ? "Akhiri" : "Ubah";
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-9"
      aria-label={`${label} ${voucher.code}`}
      onClick={() => (locked ? onEnd : onEdit)(voucher.id)}
    >
      {locked ? <CircleStop /> : <Pencil />}
      {label}
    </Button>
  );
}

function columns(actions: RowActions): TableColumn<Voucher>[] {
  return [
    {
      id: "code",
      header: "Kode",
      minWidth: 140,
      cell: (v) => <span className="font-medium break-all text-foreground">{v.code}</span>,
    },
    { id: "discount", header: "Diskon", minWidth: 180, cell: discountText },
    { id: "min", header: "Min. belanja", cell: (v) => formatRupiah(v.min_spend) },
    { id: "usage", header: "Terpakai", horizontalAlign: "right", cell: usageText },
    { id: "period", header: "Periode", minWidth: 220, cell: periodText },
    { id: "status", header: "Status", cell: (v) => <VoucherStatus voucher={v} /> },
    {
      id: "actions",
      header: "Aksi",
      horizontalAlign: "right",
      cell: (v) => <RowButton voucher={v} actions={actions} />,
    },
  ];
}

function VoucherCard({ voucher: v, actions }: { voucher: Voucher; actions: RowActions }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-2 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <p className="min-w-0 font-semibold break-all">{v.code}</p>
          <VoucherStatus voucher={v} />
        </div>
        <p className="text-sm font-medium">{discountText(v)}</p>
        <p className="text-xs text-muted-foreground">
          Min. belanja {formatRupiah(v.min_spend)} · terpakai <span>{usageText(v)}</span>
        </p>
        <p className="text-xs text-muted-foreground">{periodText(v)}</p>
      </div>
      {(!actions.locked || canEnd(v)) && (
        <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
          <RowButton voucher={v} actions={actions} />
        </div>
      )}
    </article>
  );
}

export function VouchersPage() {
  const isMobile = useIsMobile();
  const page = readPage(useSearchParams());
  const { modal, openModal, closeModal } = useModalParam(MODES);
  const { data, isLoading, isError, refetch } = useVouchers({ page, page_size: PAGE_SIZE });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const lock = voucherLock(useShopPlan().data);
  const locked = lock !== null;
  const actions: RowActions = {
    locked,
    onEdit: (id) => openModal("edit", id),
    onEnd: (id) => openModal("end", id),
  };
  const onPage = (next: number) => writeParams({ page: next });

  const mode = modal?.mode;
  const target = items.find((v) => v.id === modal?.target);
  const editing = mode === "edit" ? target : undefined;
  const ending = mode === "end" && locked && target && canEnd(target) ? target : null;
  // Stable while the same form is open: a new object would re-run the form's reset and wipe input.
  const state = useMemo<VoucherModalState>(() => {
    if (locked) return null;
    if (mode === "create") return { mode: "create" };
    return editing ? { mode: "edit", voucher: editing } : null;
  }, [mode, editing, locked]);

  const newButton = (
    <Button className="min-h-10" disabled={locked} onClick={() => openModal("create")}>
      <Plus />
      Voucher baru
    </Button>
  );

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="voucher-list-skeleton">
        <TableSkeleton rows={8} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat voucher" onRetry={() => refetch()} />;
  } else if (items.length === 0) {
    body = <ListEmpty message="Belum ada voucher" />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={items}
        keyOf={(v) => v.id}
        renderCard={(v) => <VoucherCard voucher={v} actions={actions} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={columns(actions)}
        data={items}
        freezeRightColCount={1}
        pagination={{ total, current: page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader title="Voucher" subtitle="Kode diskon untuk pembeli" linkComponent={Link}>
        {newButton}
      </PageHeader>
      {lock && (
        <PlanLockNotice>
          <p className="font-medium">{lock}</p>
          <p className="text-muted-foreground">Voucher lama tetap berlaku sampai habis.</p>
        </PlanLockNotice>
      )}
      {body}
      <VoucherFormModal state={state} onClose={closeModal} />
      <EndVoucherModal voucher={ending} onClose={closeModal} />
    </div>
  );
}
