import { beforeEach, describe, expect, it, vi } from "vitest";

const apiData = vi.fn();
vi.mock("@/lib/api", () => ({ apiData }));

const actions = await import("../staff.actions");

describe("staff actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiData.mockResolvedValue({ items: [], unassigned: [] });
  });
  const call = () => apiData.mock.calls[0].slice(0, 2);

  it("lists staff and roles", async () => {
    expect(await actions.listStaffAction()).toEqual({ items: [], unassigned: [] });
    expect(call()).toEqual(["/v1/shop/staff", { method: "GET" }]);
    apiData.mockClear();
    expect(await actions.listStaffRolesAction()).toEqual([]);
    expect(call()).toEqual(["/v1/shop/staff/roles", { method: "GET" }]);
  });

  it("adds a member", async () => {
    const body = { email: "b@t.id", name: "B", role_ids: ["r1"] };
    expect(await actions.addStaffAction(body)).toEqual({
      ok: true,
      data: { items: [], unassigned: [] },
    });
    expect(call()).toEqual(["/v1/shop/staff", { method: "POST", body: JSON.stringify(body) }]);
  });

  it("grants, revokes and widens access", async () => {
    await actions.grantStaffAccessAction("u/1");
    expect(call()).toEqual(["/v1/shop/staff/u%2F1/access", { method: "POST" }]);
    apiData.mockClear();
    await actions.revokeStaffAccessAction("u/1");
    expect(call()).toEqual(["/v1/shop/staff/u%2F1/access", { method: "DELETE" }]);
    apiData.mockClear();
    await actions.setStaffOrgWideAction("u/1", true);
    expect(call()).toEqual([
      "/v1/shop/staff/u%2F1/org-wide",
      { method: "PUT", body: '{"org_wide":true}' },
    ]);
  });

  it("saves roles", async () => {
    await actions.setStaffRolesAction("u/1", ["r1"]);
    expect(call()).toEqual([
      "/v1/shop/staff/u%2F1/roles",
      { method: "PUT", body: '{"role_ids":["r1"]}' },
    ]);
  });

  it.each([
    ["activate", () => actions.setStaffActiveAction("u/1", true)],
    ["deactivate", () => actions.setStaffActiveAction("u/1", false)],
    ["remove", () => actions.removeStaffAction("u/1")],
    ["reset-password", () => actions.resetStaffPasswordAction("u/1")],
  ])("posts %s", async (path, run) => {
    await run();
    expect(call()).toEqual([`/v1/shop/staff/u%2F1/${path}`, { method: "POST" }]);
  });
});
