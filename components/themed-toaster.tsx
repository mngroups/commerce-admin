"use client";

import { Toaster } from "@mono/ui";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const isDark = () => document.documentElement.classList.contains("dark");

/** Toasts in the page's mode. They are mounted above the organization's layout, so they watch it. */
export function ThemedToaster() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return <Toaster position="top-center" theme={dark ? "dark" : "light"} />;
}
