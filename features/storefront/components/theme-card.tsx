import { Badge, Label, RadioGroupItem } from "@mono/ui";
import { useId } from "react";

import type { ThemeOption } from "../schema";

export type ThemeCardProps = { option: ThemeOption; selected: boolean };

/** Why a theme is locked, or will be once another one is live; null for a theme in the plan. */
function planNote({ locked, outside_plan, unlocked_by }: ThemeOption): string | null {
  if (locked)
    return unlocked_by ? `Tersedia di paket ${unlocked_by}` : "Hubungi tim Omza untuk naik paket.";
  if (!outside_plan) return null;
  return "Tidak termasuk paketmu. Setelah kamu menerbitkan tema lain, tema ini tidak bisa dipilih lagi.";
}

/** One theme in the "Tema" radio group. A locked theme stays pickable only while it is in use. */
export function ThemeCard({ option, selected }: ThemeCardProps) {
  const { id, name, description, locked, custom } = option;
  const note = planNote(option);
  const uid = useId();
  return (
    <Label
      htmlFor={`theme-${id}`}
      className="flex cursor-pointer flex-col items-stretch gap-3 rounded-xl border p-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-primary"
    >
      <ThemeSample option={option} />
      <span className="flex items-center gap-2">
        <RadioGroupItem
          id={`theme-${id}`}
          value={id}
          disabled={locked && !selected}
          aria-labelledby={`${uid}-name`}
          aria-describedby={`${uid}-about`}
        />
        <span id={`${uid}-name`} className="min-w-0 break-words">
          {name}
        </span>
      </span>
      <span id={`${uid}-about`} className="flex flex-col items-start gap-2">
        <span className="text-xs leading-snug font-normal text-muted-foreground">
          {description}
        </span>{" "}
        {note &&
          (locked ? (
            <Badge variant="secondary" className="h-auto whitespace-normal">
              {note}
            </Badge>
          ) : (
            // Too long for a badge, which would clip it.
            <span className="text-xs leading-snug font-medium">{note}</span>
          ))}
        {custom && <Badge variant="secondary">Tema khusus</Badge>}
      </span>
    </Label>
  );
}

/** A tiny store in the theme's colours: header, loud field with a button, product cards. */
export function ThemeSample({
  option: { id, palette: p, brand_color },
}: {
  option: Pick<ThemeOption, "id" | "palette" | "brand_color">;
}) {
  return (
    <span
      aria-hidden
      data-testid={`theme-sample-${id}`}
      className="block overflow-hidden rounded-lg border"
      style={{ background: p.background, borderColor: p.line }}
    >
      <span
        className="flex items-center justify-between border-b px-2 py-1.5"
        style={{ borderColor: p.line }}
      >
        <span className="h-1.5 w-8 rounded-full" style={{ background: p.text }} />
        <span className="h-1.5 w-4 rounded-full" style={{ background: p.muted }} />
      </span>
      <span className="flex flex-col gap-1.5 p-2">
        <span className="flex flex-col gap-1.5 rounded p-2" style={{ background: p.accent }}>
          <span className="h-1.5 w-3/5 rounded-full" style={{ background: p.on_accent }} />
          <span className="h-2.5 w-7 rounded-full" style={{ background: brand_color }} />
        </span>
        <span className="grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="flex flex-col gap-1 rounded border p-1"
              style={{ background: p.card, borderColor: p.line }}
            >
              <span className="h-5 rounded-sm" style={{ background: p.tint }} />
              <span className="h-1 w-3/4 rounded-full" style={{ background: p.text }} />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
