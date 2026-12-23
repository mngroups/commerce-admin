import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BUDI } from "@/test-utils/fixtures/staff";
import { fail, ok, shopQueryWrapper } from "@/test-utils/query";

const actions = {
  listStaffAction: vi.fn(),
  listStaffRolesAction: vi.fn(),
  addStaffAction: vi.fn(),
  grantStaffAccessAction: vi.fn(),
  revokeStaffAccessAction: vi.fn(),
  setStaffOrgWideAction: vi.fn(),
  setStaffRolesAction: vi.fn(),
  setStaffActiveAction: vi.fn(),
  removeStaffAction: vi.fn(),
  resetStaffPasswordAction: vi.fn(),
};
vi.mock("../../actions/staff.actions", () => actions);
const getStaffUsageAction = vi.fn();
vi.mock("@/features/plan/actions/plan.actions", () => ({
  getShopPlanAction: vi.fn(),
  getStaffUsageAction,
}));
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({
  toast: { error: toastError, success: vi.fn() },
}));

const hooks = await import("../use-staff");
const { useStaffUsage } = await import("@/features/plan/hooks/use-shop-plan");

const setup = async () => {
  const { qc, wrapper } = shopQueryWrapper();
  const list = renderHook(() => ({ staff: hooks.useStaff(), usage: useStaffUsage() }), { wrapper });
  await waitFor(() => expect(list.result.current.usage.isSuccess).toBe(true));
  await waitFor(() => expect(list.result.current.staff.isSuccess).toBe(true));
  return { qc, wrapper };
};
const expectRefreshed = async () => {
  await waitFor(() => expect(actions.listStaffAction).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(getStaffUsageAction).toHaveBeenCalledTimes(2));
};

describe("staff hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    actions.listStaffAction.mockResolvedValue({ items: [BUDI], unassigned: [] });
    getStaffUsageAction.mockResolvedValue({ max: 5, used: 1 });
    actions.setStaffRolesAction.mockResolvedValue(ok(BUDI));
    actions.setStaffActiveAction.mockResolvedValue(ok(BUDI));
    actions.removeStaffAction.mockResolvedValue(
      ok({ user_id: BUDI.user_id, removed_from_org: true })
    );
    actions.grantStaffAccessAction.mockResolvedValue(ok(BUDI));
    actions.revokeStaffAccessAction.mockResolvedValue(
      ok({ user_id: BUDI.user_id, removed_from_org: false })
    );
    actions.setStaffOrgWideAction.mockResolvedValue(ok(BUDI));
    actions.resetStaffPasswordAction.mockResolvedValue(ok({ temporary_password: "Rahasia-1" }));
  });

  it.each([
    ["roles", hooks.useSetStaffRoles, { userId: "u-budi", roleIds: ["r1"] }],
    ["access", hooks.useSetStaffActive, { userId: "u-budi", active: false }],
    ["removal", hooks.useRemoveStaff, "u-budi"],
    ["a grant", hooks.useGrantStaffAccess, "u-budi"],
    ["a revoke", hooks.useRevokeStaffAccess, "u-budi"],
    ["org-wide access", hooks.useSetStaffOrgWide, { userId: "u-budi", orgWide: true }],
  ])("refreshes the list and the usage after a change of %s", async (_name, hook, vars) => {
    const { wrapper } = await setup();
    const { result } = renderHook(() => hook(), { wrapper });
    await act(() => result.current.mutateAsync(vars as never));
    await expectRefreshed();
  });

  it("toasts a refusal as-is and still refreshes: the figures may be old", async () => {
    actions.setStaffActiveAction.mockResolvedValue(fail("Batas 1 staf sudah tercapai.", 403));
    const { wrapper } = await setup();
    const { result } = renderHook(() => hooks.useSetStaffActive(), { wrapper });
    await act(() => result.current.mutateAsync({ userId: "u", active: true }).catch(() => {}));
    expect(toastError).toHaveBeenCalledWith("Batas 1 staf sudah tercapai.");
    await expectRefreshed();
  });

  it("hands passwords to the caller and keeps none in a cache", async () => {
    actions.addStaffAction.mockResolvedValue(
      ok({ member: BUDI, created: true, temporary_password: "Rahasia-2" })
    );
    const { qc, wrapper } = await setup();
    const onReset = vi.fn();
    const onAdded = vi.fn();
    const reset = renderHook(() => hooks.useResetStaffPassword(onReset), {
      wrapper,
    });
    const add = renderHook(() => hooks.useAddStaff(onAdded), { wrapper });
    await act(() => reset.result.current.mutateAsync("u-budi"));
    await act(() =>
      add.result.current.mutateAsync({
        email: "b@t.id",
        name: "B",
        role_ids: ["r1"],
      })
    );
    expect(onReset).toHaveBeenCalledWith("u-budi", "Rahasia-1");
    expect(onAdded).toHaveBeenCalledWith({
      name: "Budi",
      password: "Rahasia-2",
    });
    const cached = JSON.stringify([
      qc
        .getQueryCache()
        .getAll()
        .map((q) => q.state),
      qc
        .getMutationCache()
        .getAll()
        .map((m) => m.state),
    ]);
    expect(cached).not.toContain("Rahasia");
  });
});
