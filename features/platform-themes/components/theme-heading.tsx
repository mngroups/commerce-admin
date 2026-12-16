import { ThemeSample } from "@/features/storefront/components/theme-card";

import type { PlatformTheme } from "../schema";

/** A theme's colour sample beside its name and id. */
export function ThemeHeading({ id, look }: Pick<PlatformTheme, "id" | "look">) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {look && (
        <div className="w-20 shrink-0">
          <ThemeSample option={{ id, palette: look.palette, brand_color: look.brand_color }} />
        </div>
      )}
      <div className="min-w-0">
        <p className="font-medium break-words text-foreground">{look?.name ?? id}</p>
        <p className="text-xs break-all text-muted-foreground">
          {look ? id : "Format lama, impor versi baru"}
        </p>
      </div>
    </div>
  );
}
