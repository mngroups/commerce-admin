"use client";

import { UiConfigProvider } from "@mono/ui";
import type { ReactNode } from "react";

import { ThemedToaster } from "@/components/themed-toaster";
import { QueryProvider } from "@/lib/query/Provider";

/** Client-side providers mounted once by the root layout. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <UiConfigProvider>
        {children}
        <ThemedToaster />
      </UiConfigProvider>
    </QueryProvider>
  );
}
