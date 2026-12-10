import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { ShopProvider } from "@/features/shop/shop-context";

/** A fresh QueryClient (no retries) inside the active shop "s1", for hook tests. */
export function shopQueryWrapper(shopId = "s1") {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ShopProvider shopId={shopId} singleShop={false}>
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    </ShopProvider>
  );
  return { qc, wrapper };
}

/** A Server Action result as `wrapServerAction` returns it. */
export const ok = <T,>(data: T) => ({ ok: true as const, data });
export const fail = (message: string, status = 422) => ({
  ok: false as const,
  error: { message, status, code: status, requestId: null, data: null },
});
