import { vi } from "vitest";
import { EMPTY_LOCATION } from "@/test-utils/fixtures/location";
import { PLANS, SUBSCRIPTION } from "@/test-utils/fixtures/plan";
import { PROTECTION } from "@/test-utils/fixtures/protection";
import { SETTINGS } from "@/test-utils/fixtures/shop";

/** The actions the operator's shop page calls, for tests that render the whole page. */
export const shopDetailActions = () => ({
  getPlatformShopAction: vi.fn(),
  getSubscriptionAction: vi.fn(),
  listPlansAction: vi.fn(),
  startSubscriptionAction: vi.fn(),
  changeSubscriptionAction: vi.fn(),
  createSetupInvoiceAction: vi.fn(),
  openShopAction: vi.fn(),
  getPlatformLocationAction: vi.fn(),
  setPlatformLocationAction: vi.fn(),
  setPlatformSandboxAction: vi.fn(),
  getProtectionAction: vi.fn(),
  setProtectionAction: vi.fn(),
  listShopRefundsAction: vi.fn(),
  retryRefundAction: vi.fn(),
  settleRefundAction: vi.fn(),
});

/** A shop being prepared: what every new shop looks like. */
export const SETUP_SUBSCRIPTION = {
  ...SUBSCRIPTION,
  plan_code: "tumbuh" as const,
  status: "setup" as const,
  setup_state: "none" as const,
  agreed_setup_price: 3500000,
};

export function mockShopDetail(actions: ReturnType<typeof shopDetailActions>) {
  actions.getPlatformShopAction.mockResolvedValue(SETTINGS);
  actions.getSubscriptionAction.mockResolvedValue(SETUP_SUBSCRIPTION);
  actions.listPlansAction.mockResolvedValue(PLANS);
  actions.getPlatformLocationAction.mockResolvedValue(EMPTY_LOCATION);
  actions.getProtectionAction.mockResolvedValue(PROTECTION);
  actions.listShopRefundsAction.mockResolvedValue({ items: [], total: 0 });
}

export const OPERATOR = ["platform.shop:manage", "platform.billing:manage"];
