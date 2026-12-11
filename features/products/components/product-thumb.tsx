import { cn } from "@mono/utils";
import { Package } from "lucide-react";

/**
 * A product's cover photo as a small square, or a neutral placeholder. Decorative: the
 * product name next to it is the label, so the image carries an empty `alt`.
 */
export function ProductThumb({ url, className }: { url: string | null; className?: string }) {
  const box = cn("size-10 shrink-0 overflow-hidden rounded-lg border bg-muted", className);
  if (!url) {
    return (
      <span data-testid="product-thumb-empty" className={cn(box, "grid place-items-center")}>
        <Package className="size-4 text-muted-foreground" aria-hidden />
      </span>
    );
  }
  return (
    <span className={box}>
      {/* biome-ignore lint/performance/noImgElement: media come from the shop's own bucket/CDN, whose host is configured per deployment, so next/image's remotePatterns can't list it */}
      <img src={url} alt="" loading="lazy" className="size-full object-cover" />
    </span>
  );
}
