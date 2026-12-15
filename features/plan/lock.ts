import type { ShopPlan } from "./schema";

const CONTACT = "Hubungi tim Omza untuk naik paket.";
const upgrade = (name: string | null) => (name ? `Tersedia di paket ${name}.` : CONTACT);

/** Why "Produk baru" is locked, or null when the shop may add a product. */
export function productLock(plan: ShopPlan | undefined): string | null {
  if (!plan || plan.single_shop || !plan.limits || !plan.plan) return null;
  const max = plan.limits.max_products;
  if (max === null || plan.usage.products < max) return null;
  return `Batas ${max} produk paket ${plan.plan.name} sudah tercapai. ${upgrade(plan.unlocks.more_products)}`;
}

/** Why the own-domain field is locked, or null when the plan allows a domain. */
export function domainLock(plan: ShopPlan | undefined): string | null {
  if (!plan || plan.single_shop || !plan.limits || !plan.plan) return null;
  if (plan.limits.custom_domain) return null;
  return `Domain sendiri tidak termasuk paket ${plan.plan.name}. ${upgrade(plan.unlocks.custom_domain)}`;
}
