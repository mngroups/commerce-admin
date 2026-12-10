import { Skeleton } from "@mono/ui";

export function ProductDetailSkeleton() {
  return (
    <div data-testid="product-detail-skeleton" className="space-y-6">
      <Skeleton className="h-10 w-2/3 rounded-xl" />
      <Skeleton className="h-48 rounded-2xl" />
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
