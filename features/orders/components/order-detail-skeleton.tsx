import { Skeleton } from "@mono/ui";

export function OrderDetailSkeleton() {
  return (
    <div data-testid="order-detail-skeleton" className="space-y-6">
      <Skeleton className="h-10 w-1/2 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
