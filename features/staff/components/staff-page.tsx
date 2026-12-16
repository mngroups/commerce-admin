"use client";

import { useIsMobile } from "@mono/hooks";
import { useModalParam } from "@mono/hooks/next";
import {
  Button,
  DataTable,
  MobileCardList,
  PageHeader,
  type TableColumn,
  TableSkeleton,
} from "@mono/ui";
import { Eye, Plus } from "lucide-react";
import Link from "next/link";

import { ListEmpty, ListError } from "@/components/list-states";
import { PlanLockNotice } from "@/features/plan/components/plan-lock-notice";
import { useShopPlan, useStaffUsage } from "@/features/plan/hooks/use-shop-plan";
import { staffLock, staffText } from "@/features/plan/lock";

import { useStaff } from "../hooks/use-staff";
import type { StaffMember } from "../schema";
import { AddStaffModal } from "./add-staff-modal";
import { StaffDetailModal } from "./staff-detail-modal";
import { StaffStatus } from "./staff-status";

const MODES = ["add", "detail"] as const;
type Open = (userId: string) => void;

const rolesText = (m: StaffMember) => m.roles.map((r) => r.name).join(", ") || "–";

/** "Lihat detail", or "Kamu" on the user's own row: nobody changes their own access. */
function RowAction({ member, onOpen }: { member: StaffMember; onOpen: Open }) {
  if (member.is_self) return <span className="text-sm text-muted-foreground">Kamu</span>;
  return (
    <Button
      variant="outline"
      size="sm"
      className="min-h-10 shrink-0"
      aria-label={`Lihat detail ${member.name}`}
      onClick={() => onOpen(member.user_id)}
    >
      <Eye />
      Lihat detail
    </Button>
  );
}

const columns = (onOpen: Open): TableColumn<StaffMember>[] => [
  {
    id: "name",
    header: "Nama",
    minWidth: 200,
    cell: (m) => (
      <div className="min-w-0">
        <p className="font-medium break-words text-foreground">{m.name}</p>
        <p className="text-xs break-all text-muted-foreground">{m.email}</p>
      </div>
    ),
  },
  { id: "roles", header: "Peran", minWidth: 140, cell: rolesText },
  { id: "status", header: "Status", cell: (m) => <StaffStatus member={m} /> },
  {
    id: "actions",
    header: "Aksi",
    horizontalAlign: "right",
    cell: (m) => <RowAction member={m} onOpen={onOpen} />,
  },
];

function StaffCard({ member, onOpen }: { member: StaffMember; onOpen: Open }) {
  return (
    <article className="min-w-0 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <div className="min-w-0 space-y-1.5 p-4">
        <div className="flex min-w-0 items-start justify-between gap-2">
          <p className="min-w-0 font-semibold break-words">{member.name}</p>
          <StaffStatus member={member} />
        </div>
        <p className="text-sm break-all text-muted-foreground">{member.email}</p>
        <p className="text-sm break-words">{rolesText(member)}</p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <RowAction member={member} onOpen={onOpen} />
      </div>
    </article>
  );
}

export function StaffPage() {
  const isMobile = useIsMobile();
  const { modal, openModal, closeModal } = useModalParam(MODES);
  const { data: staff = [], isLoading, isError, refetch } = useStaff();
  const plan = useShopPlan().data;
  const usage = useStaffUsage().data;
  const lock = staffLock(plan, usage);
  const onOpen: Open = (userId) => openModal("detail", userId);
  const target =
    modal?.mode === "detail" ? staff.find((m) => m.user_id === modal.target && !m.is_self) : null;

  let body: React.ReactNode;
  if (isLoading) {
    body = (
      <div data-testid="staff-list-skeleton">
        <TableSkeleton rows={4} />
      </div>
    );
  } else if (isError) {
    body = <ListError message="Gagal memuat staf" onRetry={() => refetch()} />;
  } else if (staff.length === 0) {
    body = <ListEmpty message="Belum ada staf" />;
  } else if (isMobile) {
    body = (
      <MobileCardList
        items={staff}
        keyOf={(m) => m.user_id}
        renderCard={(m) => <StaffCard member={m} onOpen={onOpen} />}
      />
    );
  } else {
    body = <DataTable columns={columns(onOpen)} data={staff} freezeRightColCount={1} />;
  }

  return (
    <div className="mx-auto max-w-3xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Staf"
        subtitle="Siapa yang bisa membuka toko ini, dan perannya"
        linkComponent={Link}
      >
        <Button className="min-h-10" disabled={lock !== null} onClick={() => openModal("add")}>
          <Plus />
          Tambah staf
        </Button>
      </PageHeader>
      {lock && (
        <PlanLockNotice>
          <p className="font-medium">{lock}</p>
        </PlanLockNotice>
      )}
      {usage && usage.used !== null && (
        <p className="text-sm text-muted-foreground">{`Staf ${staffText(usage)}`}</p>
      )}
      {body}
      <AddStaffModal open={modal?.mode === "add"} onClose={closeModal} />
      <StaffDetailModal member={target ?? null} onClose={closeModal} />
    </div>
  );
}
