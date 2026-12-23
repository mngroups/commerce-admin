"use client";

import { Button, PageHeader, TabBar } from "@mono/ui";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { writeParams } from "@/lib/url-params";

import { CatalogTable } from "./catalog-table";
import { PurchaseQueue } from "./purchase-queue";

type Tab = "pesanan" | "katalog";
const TABS: { key: Tab; label: string }[] = [
  { key: "pesanan", label: "Pesanan" },
  { key: "katalog", label: "Katalog" },
];

/** MN operators: the add-on orders to work on, and the catalog sellers buy from. */
export function PlatformAddonsPage() {
  const search = useSearchParams();
  const tab: Tab = search.get("tab") === "katalog" ? "katalog" : "pesanan";

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Add-ons toko"
        subtitle="Pesanan add-on dari semua toko dan katalognya"
        linkComponent={Link}
      >
        {tab === "katalog" && (
          <Button asChild className="min-h-10">
            <Link href="/platform/add-ons/katalog/baru">
              <Plus />
              Tambah add-on
            </Link>
          </Button>
        )}
      </PageHeader>
      <TabBar
        aria-label="Add-ons toko"
        bleed
        items={TABS}
        active={tab}
        onChange={(key) =>
          writeParams({
            tab: key === "katalog" ? "katalog" : undefined,
            status: undefined,
            page: undefined,
          })
        }
      />
      {tab === "katalog" ? <CatalogTable /> : <PurchaseQueue />}
    </div>
  );
}
