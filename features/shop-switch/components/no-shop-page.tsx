import { Button, DataNotAvailable } from "@mono/ui";
import { Store } from "lucide-react";
import Link from "next/link";

/** Shown in place of any page while the member can open no shop of the active org. */
export function NoShopPage() {
  return (
    <div className="flex flex-col items-center gap-4 py-6 md:py-12">
      <DataNotAvailable
        icon={<Store aria-hidden className="size-6" />}
        title="Belum ada toko untuk akun ini"
        description="Minta pemilik toko atau admin memberi akun Anda akses ke toko."
      />
      <Button variant="secondary" asChild>
        <Link href="/logout">Keluar</Link>
      </Button>
    </div>
  );
}
