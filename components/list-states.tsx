import { Button, TableEmptyState } from "@mono/ui";
import type { ReactNode } from "react";

import { isMonexaSearch, MonexaHello } from "@/features/brand/components/brand";

export function ListError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="space-y-3 py-6 text-center">
      <TableEmptyState message={message} />
      <Button variant="outline" className="min-h-10" onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}

/** An empty list; for a `search` of "monexa" the Monexa hello takes its place. */
export function ListEmpty({
  message,
  search,
  children,
}: {
  message: string;
  search?: string;
  children?: ReactNode;
}) {
  if (search && isMonexaSearch(search)) {
    return (
      <div className="space-y-3 pb-6 text-center">
        <MonexaHello />
        {children}
      </div>
    );
  }
  return (
    <div className="space-y-3 py-6 text-center">
      <TableEmptyState message={message} />
      {children}
    </div>
  );
}
