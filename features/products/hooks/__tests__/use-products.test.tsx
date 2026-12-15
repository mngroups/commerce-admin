import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { fail, ok, shopQueryWrapper } from "@/test-utils/query";

const actions = {
  listProductsAction: vi.fn(),
  getProductAction: vi.fn(),
  createProductAction: vi.fn(),
  updateProductAction: vi.fn(),
  replaceVariantsAction: vi.fn(),
  archiveProductAction: vi.fn(),
  addMediaAction: vi.fn(),
  reorderMediaAction: vi.fn(),
  deleteMediaAction: vi.fn(),
  adjustStockAction: vi.fn(),
  listMovementsAction: vi.fn(),
};
vi.mock("../../actions/products.actions", () => actions);
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: toastError, success: vi.fn() } }));

const hooks = await import("../use-products");

describe("product hooks", () => {
  beforeEach(() => vi.clearAllMocks());

  it("keys the list, detail and movements under the shop", async () => {
    actions.listProductsAction.mockResolvedValue({ items: [], total: 0 });
    actions.getProductAction.mockResolvedValue({ id: "p1" });
    actions.listMovementsAction.mockResolvedValue({ items: [], total: 0 });
    const { qc, wrapper } = shopQueryWrapper();
    const params = { page: 1, page_size: 20 };
    const list = renderHook(() => hooks.useProducts(params), { wrapper });
    const detail = renderHook(() => hooks.useProduct("p1"), { wrapper });
    const moves = renderHook(() => hooks.useMovements(params), { wrapper });
    await waitFor(() => expect(list.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(detail.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(moves.result.current.isSuccess).toBe(true));
    expect(actions.listProductsAction).toHaveBeenCalledWith(params);
    expect(qc.getQueryData(["shop", "s1", "products", "list", params])).toBeDefined();
    expect(qc.getQueryData(["shop", "s1", "products", "detail", "p1"])).toEqual({ id: "p1" });
    expect(qc.getQueryData(["shop", "s1", "movements", params])).toBeDefined();
  });

  it.each([
    ["useCreateProduct", "createProductAction", { name: "Kaos" }],
    ["useUpdateProduct", "updateProductAction", { id: "p1", patch: { name: "Baru" } }],
    ["useReplaceVariants", "replaceVariantsAction", { id: "p1", variants: [] }],
    ["useArchiveProduct", "archiveProductAction", "p1"],
    ["useAddMedia", "addMediaAction", { id: "p1", media: { s3_key: "k", alt: "" } }],
    ["useReorderMedia", "reorderMediaAction", { id: "p1", ids: ["m1"] }],
    ["useDeleteMedia", "deleteMediaAction", { id: "p1", mediaId: "m1" }],
  ] as const)("%s invalidates the shop's products and stock list", async (hook, action, vars) => {
    actions[action].mockResolvedValue(ok({ id: "p1" }));
    const { qc, wrapper } = shopQueryWrapper();
    qc.setQueryData(["shop", "s1", "products", "detail", "p1"], { id: "p1" });
    // Names, photos, variants and archiving all show on the Stok page.
    qc.setQueryData(["shop", "s1", "stock", "levels", { page: 1 }], { items: [] });
    const { result } = renderHook(
      () => (hooks[hook] as () => { mutateAsync: (v: unknown) => Promise<unknown> })(),
      {
        wrapper,
      }
    );
    await act(() => result.current.mutateAsync(vars));
    expect(actions[action]).toHaveBeenCalled();
    expect(qc.getQueryState(["shop", "s1", "products", "detail", "p1"])?.isInvalidated).toBe(true);
    expect(qc.getQueryState(["shop", "s1", "stock", "levels", { page: 1 }])?.isInvalidated).toBe(
      true
    );
  });

  it.each([
    ["useCreateProduct", "createProductAction", { name: "Kaos" }],
    ["useUpdateProduct", "updateProductAction", { id: "p1", patch: { status: "active" } }],
    ["useArchiveProduct", "archiveProductAction", "p1"],
  ] as const)("%s refreshes the plan's product usage", async (hook, action, vars) => {
    actions[action].mockResolvedValue(ok({ id: "p1" }));
    const { qc, wrapper } = shopQueryWrapper();
    qc.setQueryData(["shop", "s1", "shop-plan"], { usage: { products: 1 } });
    const { result } = renderHook(
      () => (hooks[hook] as () => { mutateAsync: (v: unknown) => Promise<unknown> })(),
      { wrapper }
    );
    await act(() => result.current.mutateAsync(vars));
    expect(qc.getQueryState(["shop", "s1", "shop-plan"])?.isInvalidated).toBe(true);
  });

  it("refreshes products and movements after a stock adjustment", async () => {
    actions.adjustStockAction.mockResolvedValue(ok({ variant_id: "v1" }));
    const { qc, wrapper } = shopQueryWrapper();
    qc.setQueryData(["shop", "s1", "movements", { page: 1 }], { items: [] });
    qc.setQueryData(["shop", "s1", "products", "detail", "p1"], { id: "p1" });
    const { result } = renderHook(() => hooks.useAdjustStock(), { wrapper });
    await act(() => result.current.mutateAsync({ variant_id: "v1", type: "receive", qty: 1 }));
    expect(qc.getQueryState(["shop", "s1", "movements", { page: 1 }])?.isInvalidated).toBe(true);
    expect(qc.getQueryState(["shop", "s1", "products", "detail", "p1"])?.isInvalidated).toBe(true);
  });

  it("toasts the API's message as-is on a refusal", async () => {
    actions.replaceVariantsAction.mockResolvedValue(fail("SKU sudah dipakai", 409));
    const { wrapper } = shopQueryWrapper();
    const { result } = renderHook(() => hooks.useReplaceVariants(), { wrapper });
    await act(() => result.current.mutateAsync({ id: "p1", variants: [] }).catch(() => {}));
    expect(toastError).toHaveBeenCalledWith("SKU sudah dipakai");
  });
});
