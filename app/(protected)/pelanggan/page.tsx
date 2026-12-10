import type { Metadata } from "next";

import { CustomersPage } from "@/features/customers/components/customers-page";

export const metadata: Metadata = { title: "Pelanggan" };

export default function Page() {
  return <CustomersPage />;
}
