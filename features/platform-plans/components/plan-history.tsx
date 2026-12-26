"use client";

import { Skeleton } from "@mono/ui";

import { ListEmpty, ListError } from "@/components/list-states";
import { SettingsCard } from "@/features/shop/components/settings-card";
import { formatDateTime } from "@/lib/format";
import { PLATFORM_TIMEZONE } from "@/lib/timezone";

import { changeLines } from "../changes";
import { usePlanChanges } from "../hooks/use-platform-plans";
import { ChangeList } from "./change-list";

/** Who changed what on the plan, newest first. */
export function PlanHistory({ code }: { code: string }) {
  const { data, isLoading, isError, refetch } = usePlanChanges(code);

  let body: React.ReactNode;
  if (isLoading) body = <Skeleton className="h-24 rounded-xl" />;
  else if (isError && !data)
    body = <ListError message="Gagal memuat riwayat" onRetry={() => refetch()} />;
  else if (!data?.length) body = <ListEmpty message="Belum ada perubahan" />;
  else
    body = (
      <ol className="space-y-4">
        {data.map((change) => {
          const lines = changeLines(change.before, change.after);
          return (
            <li key={change.id} className="min-w-0 rounded-xl border p-3">
              <p className="text-sm font-medium break-words">{change.actor}</p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(change.created_at, PLATFORM_TIMEZONE)}
              </p>
              {lines.length ? (
                <ChangeList lines={lines} />
              ) : (
                <p className="pt-2 text-sm text-muted-foreground">Perubahan lain</p>
              )}
            </li>
          );
        })}
      </ol>
    );

  return (
    <SettingsCard id="plan-history" title="Riwayat">
      {body}
    </SettingsCard>
  );
}
