"use client";

import type { ConfigEditor } from "../hooks/use-config-editor";
import type { SellerView } from "../schema";

export type ThemeTabProps = {
  editor: ConfigEditor;
  view: SellerView;
  media: Record<string, string>;
};

/** Filled in by the theme task. */
export function ThemeTab(_: ThemeTabProps) {
  return null;
}
