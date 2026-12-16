"use client";

import { Button } from "@mono/ui";
import { Copy } from "lucide-react";

import { toast } from "@/lib/toast";

/** A password the seller must hand over now: it cannot be shown again. */
export function TemporaryPassword({ name, password }: { name: string; password: string }) {
  const copy = () =>
    navigator.clipboard.writeText(password).then(
      () => toast.success("Password disalin"),
      () => toast.error("Gagal menyalin password")
    );
  return (
    <div className="min-w-0 space-y-3" role="status">
      <p className="text-sm font-medium break-words">Password sementara {name}</p>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 rounded-md bg-muted px-3 py-2.5 text-sm break-all">
          {password}
        </code>
        <Button type="button" variant="outline" className="min-h-10" onClick={copy}>
          <Copy />
          Salin password
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Password ini hanya tampil sekali. Berikan ke staf; mereka wajib menggantinya saat pertama
        masuk.
      </p>
    </div>
  );
}
