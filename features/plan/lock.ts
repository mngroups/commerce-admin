import type { PlanFeatureKey } from "@mono/commerce";

import type { ShopPlan, StaffUsage } from "./schema";

const CONTACT = "Hubungi tim Omza untuk naik paket.";
const upgrade = (name: string | null) => (name ? `Tersedia di paket ${name}.` : CONTACT);

type Limited = { limits: NonNullable<ShopPlan["limits"]>; name: string };

/** The limits that apply, or null while they are unknown or nothing limits the shop. */
function limitsOf(plan: ShopPlan | undefined): Limited | null {
  if (!plan || plan.single_shop || !plan.limits || !plan.limits_plan_name) return null;
  return { limits: plan.limits, name: plan.limits_plan_name };
}

/** Why "Produk baru" is locked, or null when the shop may add a product. */
export function productLock(plan: ShopPlan | undefined): string | null {
  const current = limitsOf(plan);
  if (!plan || !current) return null;
  const max = current.limits.max_products;
  if (max === null || plan.usage.products < max) return null;
  return `Batas ${max} produk paket ${current.name} sudah tercapai. ${upgrade(plan.unlocks.more_products)}`;
}

/** What a lock shows while the plan is not known, or when the API's own flag says locked. */
export const LOCK_FALLBACK = "Tidak termasuk paket Anda.";

/**
 * Why a plan feature is locked, from the plan's feature catalog; null when the plan has it
 * or is unknown or single-shop.
 */
export function featureLock(key: PlanFeatureKey, plan: ShopPlan | undefined): string | null {
  const current = limitsOf(plan);
  const feature = plan?.features.find((f) => f.key === key);
  if (!current || !feature || feature.has) return null;
  return `${feature.label} tidak termasuk paket ${current.name}. ${upgrade(feature.unlocked_by)}`;
}

/** The lock text to show where a screen already knows the feature is locked. */
export function lockText(key: PlanFeatureKey, plan: ShopPlan | undefined): string {
  return featureLock(key, plan) ?? LOCK_FALLBACK;
}

/** Why the own-domain field is locked, or null when the plan allows a domain. */
export const domainLock = (plan: ShopPlan | undefined) => featureLock("custom_domain", plan);

/** Why vouchers cannot be made or changed, or null when the plan has them. */
export const voucherLock = (plan: ShopPlan | undefined) => featureLock("vouchers", plan);

/** Why "Ekspor CSV" is locked, or null when the plan has it. */
export const exportLock = (plan: ShopPlan | undefined) => featureLock("customer_export", plan);

/** Why the product form's SEO fields are locked, or null when the plan has them. */
export const seoLock = (plan: ShopPlan | undefined) => featureLock("seo_overrides", plan);

/** Why the store info, product FAQ and "Dibaca AI" are locked, or null when the plan has them. */
export const aiLock = (plan: ShopPlan | undefined) => featureLock("ai_visibility", plan);

/** Why the advanced analytics are locked, or null when the plan has them. */
export const analyticsLock = (plan: ShopPlan | undefined) =>
  featureLock("analytics_advanced", plan);

/** Why the Conversions API is locked, or null when the plan has it. */
export const serverEventsLock = (plan: ShopPlan | undefined) => featureLock("server_events", plan);

/** Why the catalog feeds are locked, or null when the plan has them. */
export const catalogFeedLock = (plan: ShopPlan | undefined) => featureLock("catalog_feed", plan);

/** Why "Tambah staf" is locked, or null when there is room or the figures are not known. */
export function staffLock(
  plan: ShopPlan | undefined,
  usage: StaffUsage | undefined
): string | null {
  const current = limitsOf(plan);
  if (!plan || !current || !usage || usage.max === null || usage.used === null) return null;
  if (usage.used < usage.max) return null;
  return `Batas ${usage.max} staf paket ${current.name} sudah tercapai. ${upgrade(plan.unlocks.more_staff)}`;
}

/** "3 / 5", or what is known of it. */
export function staffText({ max, used }: StaffUsage): string {
  if (used === null) return max === null ? "Tanpa batas" : `Maks. ${max}`;
  return `${used} / ${max ?? "Tanpa batas"}`;
}
