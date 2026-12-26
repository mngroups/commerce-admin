import { cn } from "@mono/utils";
import {
  Camera,
  ChartLine,
  type LucideIcon,
  Mail,
  Megaphone,
  MessageCircle,
  Music,
  Palette,
  Search,
  Sparkles,
  Store,
} from "lucide-react";

import type { AddonColor, AddonIcon } from "../schema";

const ICONS: Record<AddonIcon, LucideIcon> = {
  sparkles: Sparkles,
  megaphone: Megaphone,
  music: Music,
  search: Search,
  camera: Camera,
  palette: Palette,
  store: Store,
  mail: Mail,
  "message-circle": MessageCircle,
  "chart-line": ChartLine,
};

const COLORS: Record<AddonColor, string> = {
  teal: "from-teal-500 to-cyan-600",
  blue: "from-blue-600 to-sky-400",
  rose: "from-rose-500 to-pink-600",
  violet: "from-violet-600 to-fuchsia-500",
  amber: "from-amber-400 to-orange-500",
  slate: "from-slate-600 to-slate-800",
};

const SIZES = {
  /** For a field's `prefix`: @mono/ui leaves 28px there, so `sm` would touch the text. */
  xs: { box: "size-5 rounded-md", icon: "size-3" },
  sm: { box: "size-7 rounded-lg", icon: "size-4" },
  md: { box: "size-10 rounded-xl", icon: "size-5" },
  lg: { box: "size-12 rounded-xl", icon: "size-6" },
} as const;

/** The add-on's coloured icon square: decorative, the name beside it says what it is. */
export function AddonBadge({
  icon,
  color,
  size = "md",
}: {
  icon: AddonIcon;
  color: AddonColor;
  size?: keyof typeof SIZES;
}) {
  const Icon = ICONS[icon];
  return (
    <span
      aria-hidden
      data-color={color}
      className={cn(
        "flex shrink-0 items-center justify-center bg-gradient-to-br text-white",
        COLORS[color],
        SIZES[size].box
      )}
    >
      <Icon className={SIZES[size].icon} />
    </span>
  );
}
