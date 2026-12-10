import { Button } from "@mono/ui";
import type { FormEventHandler, ReactNode } from "react";

/** One settings section: a titled card whose form has its own "Simpan". */
export function SettingsCard({
  id,
  title,
  description,
  onSubmit,
  canSave,
  saving,
  extraActions,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  canSave?: boolean;
  saving?: boolean;
  extraActions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="min-w-0 rounded-2xl border bg-card p-4 md:p-6">
      <div className="mb-4 space-y-1">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {onSubmit ? (
        <form onSubmit={onSubmit} className="min-w-0 space-y-4">
          {children}
          <div className="flex flex-wrap justify-end gap-2">
            {extraActions}
            <Button type="submit" className="min-h-10" disabled={!canSave || saving}>
              Simpan
            </Button>
          </div>
        </form>
      ) : (
        children
      )}
    </section>
  );
}
