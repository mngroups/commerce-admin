import { Button } from "@mono/ui";
import { Eye } from "lucide-react";
import Link from "next/link";

/** The "Aksi" column's (and mobile card's) way into a record's detail page. */
export function DetailButton({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild variant="outline" size="sm" className="min-h-10 shrink-0">
      <Link href={href} aria-label={`Lihat detail ${label}`}>
        <Eye />
        Lihat detail
      </Link>
    </Button>
  );
}
