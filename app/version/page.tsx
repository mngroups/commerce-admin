import type { Metadata } from "next";
import Image from "next/image";

import { appVersion } from "@/features/brand/app-version";
import { APP_NAME } from "@/lib/app-config";

export const metadata: Metadata = { title: "Versi", robots: { index: false } };

export default function VersionPage() {
  return (
    <div className="flex h-[100dvh] flex-col items-center justify-center gap-6 px-4 text-center">
      <p className="font-mono text-2xl tracking-widest">v{appVersion()}</p>
      <div className="rounded-2xl bg-white px-6 py-4 shadow-xs">
        <Image
          src="/brand/monexa-logo.png"
          alt="Monexa digital solutions"
          width={200}
          height={59}
          className="h-auto w-50"
        />
      </div>
      <p className="text-sm text-muted-foreground">{APP_NAME}, powered by Monexa</p>
    </div>
  );
}
