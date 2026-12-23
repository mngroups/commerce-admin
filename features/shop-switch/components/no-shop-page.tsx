import { Button, DataNotAvailable } from "@mono/ui";
import { Store } from "lucide-react";
import Link from "next/link";

/**
 * Shown in place of any seller page while the member can open no shop of the active org.
 * An MN operator gets a way to the operator screens, which need no shop.
 */
export function NoShopPage({
  operator = null,
}: {
  operator?: { href: string; label: string } | null;
}) {
  return (
    <div className="flex flex-col items-center gap-4 py-6 md:py-12">
      <DataNotAvailable
        icon={<Store aria-hidden className="size-6" />}
        title="Belum ada toko untuk akun ini"
        description="Minta pemilik toko atau admin memberi akun Anda akses ke toko."
      />
      <div className="flex flex-wrap justify-center gap-2">
        {operator && (
          <Button asChild>
            <Link href={operator.href}>Buka {operator.label}</Link>
          </Button>
        )}
        <Button variant="secondary" asChild>
          <Link href="/logout">Keluar</Link>
        </Button>
      </div>
    </div>
  );
}
