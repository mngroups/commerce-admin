"use client";

import { ApiError } from "@mono/auth";
import { Button, InfoNote, PageHeader, Skeleton } from "@mono/ui";
import { FileUploadDropzone } from "@mono/ui/file-upload";
import { getErrorMessage } from "@mono/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { SettingsCard } from "@/features/shop/components/settings-card";

import { useCheckTheme, useSaveTheme } from "../hooks/use-platform-themes";
import type { PreviewSource, ThemeCheck } from "../schema";
import { ThemeHeading } from "./theme-heading";
import { ThemePreview } from "./theme-preview";

const BACK = { href: "/platform/tema", label: "Kembali ke daftar tema" };

/** What the picked file turned out to be. */
type Reading =
  | { state: "checking" }
  | { state: "failed"; message: string }
  | { state: "checked"; source: { manifest: unknown } & PreviewSource; check: ThemeCheck };

/** Import: pick a file, see what is wrong or how it looks on a store, and only then save it. */
export function ImportThemePage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [reading, setReading] = useState<Reading | null>(null);
  const check = useCheckTheme();
  const save = useSaveTheme();
  /** Only the newest file may answer: an older check can finish later. */
  const turn = useRef(0);

  async function read(next: File | null) {
    const mine = ++turn.current;
    const show = (r: Reading | null) => mine === turn.current && setReading(r);
    setFile(next);
    if (!next) return show(null);
    show({ state: "checking" });
    let manifest: unknown;
    try {
      manifest = JSON.parse(await next.text());
    } catch {
      return show({ state: "failed", message: "File ini bukan JSON yang valid." });
    }
    try {
      const answer = await check.mutateAsync(manifest);
      show({ state: "checked", source: { manifest }, check: answer });
    } catch (error) {
      show({ state: "failed", message: getErrorMessage(error) });
    }
  }

  function submit(manifest: unknown, base_version: number) {
    save.mutate(
      { manifest, base_version },
      {
        onSuccess: (saved) => router.push(`/platform/tema/${saved.id}`),
        onError: (error) => {
          // Someone else imported this theme meanwhile: show what saving would do now.
          if (error instanceof ApiError && error.status === 409) void read(file);
        },
      }
    );
  }

  const ready = reading?.state === "checked" && reading.check.theme ? reading : null;
  return (
    <div className="mx-auto max-w-screen-2xl min-w-0 space-y-6 md:space-y-8">
      <PageHeader
        title="Impor tema"
        subtitle="Lihat dulu di toko, baru simpan"
        back={BACK}
        linkComponent={Link}
      />
      {/* Below xl the preview comes before "Simpan"; beside it, the file and "Simpan" share a column. */}
      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)] xl:grid-rows-[auto_1fr]">
        <SettingsCard
          id="theme-file"
          title="File tema"
          description="Satu file JSON berisi warna, huruf, dan pilihan tata letak."
        >
          <div className="min-w-0 space-y-4">
            <FileUploadDropzone
              value={file}
              onChange={(f: File | null) => void read(f)}
              accept=".json"
              maxSizeMB={1}
              readOnly={save.isPending || save.isSuccess}
              testId="theme-file"
            />
            {reading?.state === "checking" && (
              <Skeleton data-testid="theme-check-skeleton" className="h-24 rounded-xl" />
            )}
            {reading?.state === "failed" && (
              <div role="alert" className="space-y-3">
                <InfoNote type="error" description={reading.message} />
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10"
                  onClick={() => void read(file)}
                >
                  Periksa lagi
                </Button>
              </div>
            )}
            {reading?.state === "checked" && !reading.check.theme && (
              <Issues issues={reading.check.issues} />
            )}
            {ready?.check.theme && (
              <div className="min-w-0 space-y-3">
                <ThemeHeading id={ready.check.theme.id} look={ready.check.theme} />
                <p className="text-sm text-muted-foreground">{ready.check.theme.description}</p>
              </div>
            )}
          </div>
        </SettingsCard>
        {ready && (
          <>
            <div className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1">
              <ThemePreview
                source={ready.source}
                preferred={ready.check.live_shops.map((s) => s.id)}
              />
            </div>
            <SettingsCard id="theme-save" title="Simpan">
              <div className="min-w-0 space-y-4">
                <Effect check={ready.check} />
                <Button
                  type="button"
                  className="min-h-10 w-full"
                  disabled={save.isPending || save.isSuccess}
                  onClick={() => submit(ready.source.manifest, ready.check.base_version)}
                >
                  Simpan tema
                </Button>
              </div>
            </SettingsCard>
          </>
        )}
      </div>
    </div>
  );
}

function Issues({ issues }: { issues: ThemeCheck["issues"] }) {
  return (
    <div role="alert" className="min-w-0 space-y-2">
      <p className="text-sm font-medium text-destructive">
        Tema belum bisa dipakai. Perbaiki {issues.length} hal ini di file, lalu pilih lagi:
      </p>
      <ul className="space-y-2 text-sm">
        {issues.map((i) => (
          <li key={`${i.path}:${i.message}`} className="min-w-0 rounded-lg border p-2">
            <span className="block font-mono text-xs break-all text-muted-foreground">
              {i.path || "seluruh file"}
            </span>
            <span className="break-words">{i.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What saving does, and to whose store. */
function Effect({ check: { base_version, live_shops } }: { check: ThemeCheck }) {
  return (
    <>
      <p className="text-sm">
        {base_version === 0
          ? "Tema baru, akan menjadi versi 1"
          : `Tema ini sudah ada, akan menjadi versi ${base_version + 1}`}
      </p>
      {live_shops.length > 0 && (
        <InfoNote
          type="warning"
          title={`Langsung tampil di ${live_shops.length} toko`}
          description={`Begitu disimpan, pembeli melihat versi baru di: ${live_shops
            .map((s) => s.name)
            .join(", ")}.`}
        />
      )}
    </>
  );
}
