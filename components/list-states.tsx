import { Button, TableEmptyState } from "@mono/ui";
import type { ReactNode } from "react";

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

export function ListEmpty({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="space-y-3 py-6 text-center">
      <TableEmptyState message={message} />
      {children}
    </div>
  );
}
