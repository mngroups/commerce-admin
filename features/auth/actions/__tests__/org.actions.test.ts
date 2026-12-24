import { cookies } from "next/headers";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authFlow = { listOrgs: vi.fn(), switchOrg: vi.fn() };
vi.mock("@/lib/session", () => ({ authFlow }));

const { listOrgsAction, switchOrgAction } = await import("../org.actions");

const remove = vi.fn();

describe("org actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cookies).mockReturnValue({ delete: remove } as never);
  });

  it("lists the user's orgs", async () => {
    authFlow.listOrgs.mockResolvedValue([{ id: "o1", name: "A" }]);
    expect(await listOrgsAction()).toEqual([{ id: "o1", name: "A" }]);
  });

  it("switches org and passes the result through", async () => {
    authFlow.switchOrg.mockResolvedValue({ ok: true });
    expect(await switchOrgAction("o2")).toEqual({ ok: true });
    expect(authFlow.switchOrg).toHaveBeenCalledWith("o2");
  });

  it("forgets the chosen shop: it belongs to the previous org", async () => {
    authFlow.switchOrg.mockResolvedValue({ ok: true });
    await switchOrgAction("o2");
    expect(remove).toHaveBeenCalledWith("mc_active_shop");
  });

  it("keeps the chosen shop when the switch fails", async () => {
    authFlow.switchOrg.mockResolvedValue({ ok: false, message: "Gagal" });
    expect(await switchOrgAction("o2")).toEqual({ ok: false, message: "Gagal" });
    expect(remove).not.toHaveBeenCalled();
  });

  it("refuses a malformed org id without calling the BE", async () => {
    expect(await switchOrgAction("" as string)).toMatchObject({ ok: false });
    expect(await switchOrgAction(42 as unknown as string)).toMatchObject({ ok: false });
    expect(authFlow.switchOrg).not.toHaveBeenCalled();
  });
});
