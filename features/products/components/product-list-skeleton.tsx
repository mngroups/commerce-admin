import { TableSkeleton } from "@mono/ui";

export function ProductListSkeleton({ rows = 10 }: { rows?: number }) {
  return (
    <div data-testid="product-list-skeleton">
      <TableSkeleton rows={rows} />
    </div>
  );
}
