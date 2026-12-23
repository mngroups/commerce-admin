"use client";

import { createContext, type ReactNode, useContext } from "react";

import type { SupportConfig } from "./message";

const SupportContext = createContext<SupportConfig | null>(null);

/** The deployment's support config, for pages that mention the button (Panduan). */
export function SupportProvider({
  config,
  children,
}: {
  config: SupportConfig | null;
  children: ReactNode;
}) {
  return <SupportContext.Provider value={config}>{children}</SupportContext.Provider>;
}

/** Null when the deployment has no support number: the button is not shown. */
export function useSupport(): SupportConfig | null {
  return useContext(SupportContext);
}
