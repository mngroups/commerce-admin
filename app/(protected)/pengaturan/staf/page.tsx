import type { Metadata } from "next";
import { getActiveShop } from "@/features/shop-switch/active-shop";
import { StaffPage } from "@/features/staff/components/staff-page";

export const metadata: Metadata = { title: "Staf" };

export default async function Page() {
  const { orgWide } = await getActiveShop();
  return <StaffPage orgWide={orgWide} />;
}
