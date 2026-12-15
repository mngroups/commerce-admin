"use client";

import { useLayoutEffect } from "react";

import type { PageTheme } from "@/lib/org-theme";

/**
 * Keeps `<html>` in step with the organization's theme across client navigations. The root
 * layout renders it on a full load, but signing in navigates without one, and an expired
 * session leaves the app the same way.
 */
export function ThemeSync({ dark, tokens }: Pick<PageTheme, "dark" | "tokens">) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(tokens);
    root.classList.toggle("dark", dark);
    for (const [name, value] of entries) root.style.setProperty(name, value);
    return () => {
      root.classList.remove("dark");
      for (const [name] of entries) root.style.removeProperty(name);
    };
  }, [dark, tokens]);
  return null;
}
