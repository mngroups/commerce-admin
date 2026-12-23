"use client";

import { Button } from "@mono/ui";
import { Copy } from "lucide-react";
import Link from "next/link";

import { useShopPlan } from "@/features/plan/hooks/use-shop-plan";
import { domainLock } from "@/features/plan/lock";
import { toast } from "@/lib/toast";

import type { StorefrontPageData } from "../schema";

/** Domain: the shop's Omza address, and its own domain where the plan allows one (edited in Pengaturan → Profil toko). */
export function DomainTab({ data }: { data: StorefrontPageData }) {
  const { store, custom_domain, view } = data;
  const lock = domainLock(useShopPlan().data);
  const copy = (url: string) =>
    navigator.clipboard.writeText(url).then(
      () => toast.success("Alamat disalin"),
      () => toast.error("Gagal menyalin alamat")
    );

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h3 className="font-medium">Alamat Omza</h3>
        {store ? (
          <div className="flex min-w-0 items-center gap-2">
            <code className="min-w-0 truncate rounded bg-muted px-2 py-1 text-sm">
              {new URL(store.preview_origin).host}
            </code>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Salin alamat"
              onClick={() => copy(store.preview_origin)}
            >
              <Copy />
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Alamat toko belum dikonfigurasi</p>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-medium">Domain sendiri</h3>
        {!view.custom_domain_allowed ? (
          <>
            {custom_domain && (
              <code className="block truncate rounded bg-muted px-2 py-1 text-sm">
                {custom_domain}
              </code>
            )}
            <p className="text-sm text-muted-foreground">
              {lock ?? "Domain sendiri tidak termasuk paketmu."}
            </p>
          </>
        ) : custom_domain ? (
          <>
            <code className="block truncate rounded bg-muted px-2 py-1 text-sm">
              {custom_domain}
            </code>
            <p className="text-sm text-muted-foreground">
              Arahkan CNAME domain ini ke cname.vercel-dns.com, lalu hubungi tim Omza untuk
              mengaktifkannya.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Atur domain di{" "}
            <Link href="/pengaturan/toko" className="underline">
              Pengaturan → Profil toko
            </Link>
          </p>
        )}
      </section>
    </div>
  );
}
