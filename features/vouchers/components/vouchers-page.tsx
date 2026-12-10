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
import { Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

import { ListEmpty, ListError } from "@/components/list-states";
import { formatDate } from "@/lib/format";
import { formatRupiah } from "@/lib/money";
import { readPage, writeParams } from "@/lib/url-params";

import { useVouchers } from "../hooks/use-vouchers";
import { discountText, usageText, type Voucher, voucherStatus } from "../schema";
import { VoucherFormModal, type VoucherModalState } from "./voucher-form-modal";

const PAGE_SIZE = 20;
const MODES = ["create", "edit"] as const;

const periodText = (v: Voucher) => `${formatDate(v.starts_at)} – ${formatDate(v.ends_at)}`;

function VoucherStatus({ voucher }: { voucher: Voucher }) {
  const { label, tone } = voucherStatus(voucher);
  return <StatusLabel tone={tone}>{label}</StatusLabel>;
}

function EditButton({ voucher, onEdit }: { voucher: Voucher; onEdit: (id: string) => void }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-9"
      aria-label={`Ubah ${voucher.code}`}
      onClick={() => onEdit(voucher.id)}
    >
      <Pencil />
      Ubah
    </Button>
  );
}

function columns(onEdit: (id: string) => void): TableColumn<Voucher>[] {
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
      cell: (v) => <EditButton voucher={v} onEdit={onEdit} />,
    },
  ];
}

function VoucherCard({ voucher: v, onEdit }: { voucher: Voucher; onEdit: (id: string) => void }) {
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
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <EditButton voucher={v} onEdit={onEdit} />
      </div>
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
  const onEdit = (id: string) => openModal("edit", id);
  const onPage = (next: number) => writeParams({ page: next });

  const mode = modal?.mode;
  const editing = mode === "edit" ? items.find((v) => v.id === modal?.target) : undefined;
  // Stable while the same form is open: a new object would re-run the form's reset and wipe input.
  const state = useMemo<VoucherModalState>(() => {
    if (mode === "create") return { mode: "create" };
    return editing ? { mode: "edit", voucher: editing } : null;
  }, [mode, editing]);

  const newButton = (
    <Button className="min-h-10" onClick={() => openModal("create")}>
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
        renderCard={(v) => <VoucherCard voucher={v} onEdit={onEdit} />}
        pagination={{ total, page, pageSize: PAGE_SIZE, onChange: onPage }}
      />
    );
  } else {
    body = (
      <DataTable
        columns={columns(onEdit)}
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
      {body}
      <VoucherFormModal state={state} onClose={closeModal} />
    </div>
  );
}
