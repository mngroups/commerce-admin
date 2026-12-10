import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { contractKeys } from "@/test-utils/contract";
import { ok, shopQueryWrapper } from "@/test-utils/query";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { categorySchema } = await import("../schema");
const actions = await import("../actions/categories.actions");
const hooks = await import("../hooks/use-categories");

const CAT = { id: "c1", slug: "atasan", name: "Atasan", position: 0 };

describe("categories", () => {
  beforeEach(() => vi.clearAllMocks());

  it("mirrors the API", () => {
    expect(Object.keys(categorySchema.shape).sort()).toEqual(
      contractKeys("/v1/catalog/categories", "get", "items")
    );
  });

  it("calls the category endpoints", async () => {
    apiData.mockResolvedValue({ items: [CAT] });
    expect(await actions.listCategoriesAction()).toEqual([CAT]);
    expect(apiData.mock.calls[0].slice(0, 2)).toEqual([
      "/v1/catalog/categories",
      { method: "GET" },
    ]);

    apiData.mockResolvedValue(CAT);
    expect(await actions.createCategoryAction({ name: "Atasan", position: 0 })).toEqual(ok(CAT));
    expect(apiData.mock.calls[1][1]).toMatchObject({ method: "POST" });
    await actions.updateCategoryAction("c1", { name: "Atas", position: 1 });
    expect(apiData.mock.calls[2].slice(0, 2)).toEqual([
      "/v1/catalog/categories/c1",
      { method: "PATCH", body: '{"name":"Atas","position":1}' },
    ]);
    apiData.mockResolvedValue(null);
    await actions.deleteCategoryAction("c1");
    expect(apiData.mock.calls[3].slice(0, 2)).toEqual([
      "/v1/catalog/categories/c1",
      { method: "DELETE" },
    ]);
  });

  it("caches under the shop and invalidates after a change", async () => {
    apiData.mockResolvedValue({ items: [CAT] });
    const { qc, wrapper } = shopQueryWrapper();
    const list = renderHook(() => hooks.useCategories(), { wrapper });
    await waitFor(() => expect(list.result.current.data).toEqual([CAT]));
    expect(qc.getQueryData(["shop", "s1", "categories"])).toEqual([CAT]);

    apiData.mockResolvedValue(CAT);
    const create = renderHook(() => hooks.useCreateCategory(), { wrapper });
    await act(() => create.result.current.mutateAsync({ name: "Atasan", position: 0 }));
    expect(qc.getQueryState(["shop", "s1", "categories"])?.isInvalidated).toBe(true);
  });
});
