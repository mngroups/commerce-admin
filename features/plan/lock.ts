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

/** The lock of a feature a plan either has or has not. */
const featureLock =
  (feature: "custom_domain" | "vouchers" | "customer_export", label: string) =>
  (plan: ShopPlan | undefined): string | null => {
    const current = limitsOf(plan);
    if (!plan || !current || current.limits[feature]) return null;
    return `${label} tidak termasuk paket ${current.name}. ${upgrade(plan.unlocks[feature])}`;
  };

/** Why the own-domain field is locked, or null when the plan allows a domain. */
export const domainLock = featureLock("custom_domain", "Domain sendiri");

/** Why vouchers cannot be made or changed, or null when the plan has them. */
export const voucherLock = featureLock("vouchers", "Voucher");

/** Why "Ekspor CSV" is locked, or null when the plan has it. */
export const exportLock = featureLock("customer_export", "Ekspor pelanggan");

/** Why the product form's SEO fields are locked, or null when the plan has them. */
export function seoLock(plan: ShopPlan | undefined): string | null {
  const current = limitsOf(plan);
  if (!current || current.limits.seo_overrides) return null;
  return "SEO per produk tersedia mulai paket Tumbuh.";
}

/** Why the store info, product FAQ and "Dibaca AI" are locked, or null when the plan has them. */
export function aiLock(plan: ShopPlan | undefined): string | null {
  const current = limitsOf(plan);
  if (!current || current.limits.ai_visibility) return null;
  return "Info toko, FAQ produk, dan laporan Dibaca AI tersedia mulai paket Tumbuh.";
}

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
