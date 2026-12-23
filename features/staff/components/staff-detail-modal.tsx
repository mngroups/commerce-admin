"use client";

import { Button, DynamicModal } from "@mono/ui";
import { useEffect, useState } from "react";

import { toast } from "@/lib/toast";

import {
  useRemoveStaff,
  useResetStaffPassword,
  useRevokeStaffAccess,
  useSetStaffActive,
  useSetStaffOrgWide,
  useSetStaffRoles,
} from "../hooks/use-staff";
import type { StaffMember } from "../schema";
import { RolePicker } from "./role-picker";
import { StaffStatus } from "./staff-status";
import { TemporaryPassword } from "./temporary-password";

type Question = "suspend" | "reset" | "remove" | "revoke" | "widen" | "narrow";

const QUESTIONS: Record<Question, { title: string; confirm: string; text: (n: string) => string }> =
  {
    suspend: {
      title: "Nonaktifkan staf?",
      confirm: "Nonaktifkan",
      text: (n) => `Nonaktifkan ${n}? ${n} tidak bisa membuka toko ini sampai diaktifkan lagi.`,
    },
    reset: {
      title: "Reset password?",
      confirm: "Reset password",
      text: (n) => `Reset password ${n}? Password lamanya tidak berlaku lagi.`,
    },
    remove: {
      title: "Keluarkan staf?",
      confirm: "Keluarkan",
      text: (n) =>
        `Keluarkan ${n} dari toko? Akses Omza-nya dicabut. Akses ke aplikasi lain tidak berubah.`,
    },
    revoke: {
      title: "Cabut akses toko ini?",
      confirm: "Cabut akses toko ini",
      text: (n) =>
        `Cabut akses ${n} ke toko ini? Kalau ${n} tidak punya toko lain, ${n} juga keluar dari organisasi.`,
    },
    widen: {
      title: "Jadikan akses semua toko?",
      confirm: "Jadikan akses semua toko",
      text: (n) => `${n} bisa membuka semua toko organisasi ini, termasuk yang dibuat nanti.`,
    },
    narrow: {
      title: "Batasi ke toko ini?",
      confirm: "Batasi ke toko ini",
      text: (n) => `${n} hanya bisa membuka toko ini, tidak lagi semua toko organisasi.`,
    },
  };

function Roles({ member }: { member: StaffMember }) {
  const save = useSetStaffRoles();
  const current = member.roles.map((r) => r.id);
  const [picked, setPicked] = useState(current);
  const changed = picked.length !== current.length || picked.some((id) => !current.includes(id));
  return (
    <div className="space-y-3">
      <RolePicker value={picked} onChange={setPicked} />
      <Button
        variant="outline"
        className="min-h-10"
        disabled={!changed || picked.length === 0 || save.isPending}
        onClick={() =>
          save.mutate(
            { userId: member.user_id, roleIds: picked },
            { onSuccess: () => toast.success("Peran disimpan") }
          )
        }
      >
        Simpan peran
      </Button>
    </div>
  );
}

/** One person's access to this shop: roles, suspend or restore, password, removal. */
export function StaffDetailModal({
  member,
  orgWide,
  onClose,
}: {
  member: StaffMember | null;
  /** The caller reaches every shop of the org. */
  orgWide: boolean;
  onClose: () => void;
}) {
  const id = member?.user_id ?? null;
  const [question, setQuestion] = useState<Question | null>(null);
  // Kept with whose it is, so a late answer is never shown under another name.
  const [secret, setSecret] = useState<{
    userId: string;
    password: string;
  } | null>(null);
  const setActive = useSetStaffActive();
  const remove = useRemoveStaff();
  const revoke = useRevokeStaffAccess();
  const setOrgWide = useSetStaffOrgWide();
  const reset = useResetStaffPassword((userId, password) => setSecret({ userId, password }));
  const busy =
    setActive.isPending ||
    remove.isPending ||
    reset.isPending ||
    revoke.isPending ||
    setOrgWide.isPending;

  // Another person, or closed (Back included): nothing carries over, least of all a password.
  useEffect(() => {
    setQuestion(null);
    setSecret(null);
  }, [id]);

  const close = () => {
    setSecret(null);
    onClose();
  };
  const closeQuestion = () => setQuestion(null);
  const switchAccess = (userId: string, active: boolean) =>
    setActive.mutate(
      { userId, active },
      {
        onSuccess: () => toast.success(active ? "Akses diaktifkan" : "Akses dinonaktifkan"),
        onSettled: closeQuestion,
      }
    );
  const confirm = () => {
    if (!id || !question) return;
    if (question === "suspend") return switchAccess(id, false);
    if (question === "reset") return reset.mutate(id, { onSettled: closeQuestion });
    if (question === "revoke") {
      return revoke.mutate(id, {
        onSuccess: () => {
          toast.success("Akses toko dicabut");
          close();
        },
        onSettled: closeQuestion,
      });
    }
    if (question === "widen" || question === "narrow") {
      return setOrgWide.mutate(
        { userId: id, orgWide: question === "widen" },
        {
          onSuccess: () => toast.success("Akses toko disimpan"),
          onSettled: closeQuestion,
        }
      );
    }
    remove.mutate(id, {
      onSuccess: () => {
        toast.success("Staf dikeluarkan");
        close();
      },
      onSettled: closeQuestion,
    });
  };

  const ask = question && QUESTIONS[question];
  return (
    <>
      <DynamicModal open={member !== null} onOpenChange={close} title={member?.name ?? "Staf"}>
        {member && (
          <div className="min-w-0 space-y-6">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {member.email && (
                <p className="min-w-0 text-sm break-all text-muted-foreground">{member.email}</p>
              )}
              <StaffStatus member={member} />
            </div>
            {secret?.userId === member.user_id && (
              <div className="rounded-xl border p-4">
                <TemporaryPassword name={member.name} password={secret.password} />
              </div>
            )}
            <p className="text-sm">
              <span className="text-muted-foreground">Akses: </span>
              {member.access === "org_wide" ? "Semua toko" : "Toko ini"}
            </p>
            {member.access === "org_wide" && !orgWide ? (
              <p className="text-sm text-muted-foreground">
                Anggota ini bisa membuka semua toko organisasi. Hanya pengelola semua toko yang bisa
                mengubahnya.
              </p>
            ) : (
              <>
                <Roles key={`${id}:${member.roles.map((r) => r.id).join()}`} member={member} />
                <div className="flex flex-wrap gap-2 border-t pt-4">
                  {member.active ? (
                    <Button
                      variant="outline"
                      className="min-h-10"
                      disabled={busy}
                      onClick={() => setQuestion("suspend")}
                    >
                      Nonaktifkan
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      className="min-h-10"
                      disabled={busy}
                      onClick={() => switchAccess(member.user_id, true)}
                    >
                      Aktifkan
                    </Button>
                  )}
                  {member.can_reset_password && (
                    <Button
                      variant="outline"
                      className="min-h-10"
                      disabled={busy}
                      onClick={() => setQuestion("reset")}
                    >
                      Reset password
                    </Button>
                  )}
                  {orgWide && (
                    <Button
                      variant="outline"
                      className="min-h-10"
                      disabled={busy}
                      onClick={() => setQuestion(member.access === "shop" ? "widen" : "narrow")}
                    >
                      {member.access === "shop" ? "Jadikan akses semua toko" : "Batasi ke toko ini"}
                    </Button>
                  )}
                  {member.access === "shop" && (
                    <Button
                      variant="destructive"
                      className="min-h-10"
                      disabled={busy}
                      onClick={() => setQuestion("revoke")}
                    >
                      Cabut akses toko ini
                    </Button>
                  )}
                  {orgWide && (
                    <Button
                      variant="destructive"
                      className="min-h-10"
                      disabled={busy}
                      onClick={() => setQuestion("remove")}
                    >
                      Keluarkan
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </DynamicModal>
      <DynamicModal
        open={member !== null && ask !== null}
        onOpenChange={closeQuestion}
        title={ask?.title}
        description={ask && member ? ask.text(member.name) : undefined}
        confirmLabel={ask?.confirm}
        cancelLabel="Batal"
        variant="danger"
        onConfirm={confirm}
        loading={busy}
      />
    </>
  );
}
