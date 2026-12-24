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
import { toast } from "@/lib/toast";

import { useGrantStaffAccess, useStaff } from "../hooks/use-staff";
import type { StaffMember } from "../schema";
import { AddStaffModal } from "./add-staff-modal";
import { StaffDetailModal } from "./staff-detail-modal";
import { StaffStatus } from "./staff-status";

const MODES = ["add", "detail"] as const;
type Open = (userId: string) => void;

const accessText = (m: StaffMember) => (m.access === "org_wide" ? "Semua toko" : "Toko ini");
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
        {/* Empty for an org-wide member shown to a restricted manager: name only. */}
        {m.email && <p className="text-xs break-all text-muted-foreground">{m.email}</p>}
      </div>
    ),
  },
  { id: "roles", header: "Peran", minWidth: 140, cell: rolesText },
  { id: "access", header: "Akses", cell: accessText },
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
        {member.email && <p className="text-sm break-all text-muted-foreground">{member.email}</p>}
        <p className="text-sm break-words">{rolesText(member)}</p>
        <p className="text-xs text-muted-foreground">{`Akses: ${accessText(member)}`}</p>
      </div>
      <div className="flex justify-end border-t bg-muted/30 px-4 py-2.5">
        <RowAction member={member} onOpen={onOpen} />
      </div>
    </article>
  );
}

/** Org members with no shop yet; an org-wide manager gives them this one. */
function Unassigned({ members }: { members: StaffMember[] }) {
  const grant = useGrantStaffAccess();
  if (members.length === 0) return null;
  return (
    <section className="space-y-3" aria-labelledby="staff-unassigned">
      <div>
        <h2 id="staff-unassigned" className="text-base font-semibold">
          Belum punya akses toko
        </h2>
        <p className="text-sm text-muted-foreground">
          Anggota organisasi yang belum bisa membuka toko mana pun.
        </p>
      </div>
      <ul className="divide-y rounded-2xl border bg-card">
        {members.map((m) => (
          <li key={m.user_id} className="flex min-w-0 items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <p className="font-medium break-words">{m.name}</p>
              {m.email && <p className="text-xs break-all text-muted-foreground">{m.email}</p>}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="min-h-10 shrink-0"
              aria-label={`Beri akses toko ini ${m.name}`}
              disabled={grant.isPending}
              onClick={() =>
                grant.mutate(m.user_id, { onSuccess: () => toast.success("Akses toko diberikan") })
              }
            >
              Beri akses toko ini
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** `orgWide`: the caller reaches every shop of the org (from `GET /v1/shop/mine`). */
export function StaffPage({ orgWide }: { orgWide: boolean }) {
  const isMobile = useIsMobile();
  const { modal, openModal, closeModal } = useModalParam(MODES);
  const { data, isLoading, isError, refetch } = useStaff();
  const staff = data?.items ?? [];
  const unassigned = orgWide ? (data?.unassigned ?? []) : [];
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
    <div className="mx-auto max-w-4xl min-w-0 space-y-6 md:space-y-8">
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
      <Unassigned members={unassigned} />
      <AddStaffModal open={modal?.mode === "add"} orgWide={orgWide} onClose={closeModal} />
      <StaffDetailModal member={target ?? null} orgWide={orgWide} onClose={closeModal} />
    </div>
  );
}
