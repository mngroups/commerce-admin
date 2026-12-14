"use client";

import { unwrapServerAction } from "@mono/auth";
import { useUploadQueue } from "@mono/hooks/upload";
import { Button, Label } from "@mono/ui";
import { FileUploadDropzone } from "@mono/ui/file-upload";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { presignMediaAction } from "@/features/products/actions/products.actions";

const presign = async (file: File) =>
  unwrapServerAction(
    await presignMediaAction({ name: file.name, type: file.type, size: file.size })
  );

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/**
 * One storefront image (logo, favicon, hero, banner). A picked file uploads right away and its
 * key goes to `onChange`; the config only stores keys. A fresh upload previews from a local
 * object URL until the page reloads and the server gives its public `url`.
 */
export function MediaField({
  label,
  value,
  url,
  onChange,
}: {
  label: string;
  value?: string;
  url?: string;
  onChange: (key: string | undefined) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [local, setLocal] = useState<{ key: string; url: string } | null>(null);
  const queue = useUploadQueue({ mode: "onSelect", presign });

  useEffect(() => {
    const done = Object.values(queue.items).find((i) => i.status === "done" && i.uploadId);
    if (!done?.uploadId) return;
    setLocal({ key: done.uploadId, url: URL.createObjectURL(done.file) });
    onChange(done.uploadId);
    setFile(null);
    queue.reset();
  }, [queue.items, queue.reset, onChange]);

  useEffect(() => () => (local ? URL.revokeObjectURL(local.url) : undefined), [local]);

  const shown = value ? (local?.key === value ? local.url : url) : undefined;
  const id = `media-${slug(label)}`;

  return (
    <div className="space-y-2">
      <Label htmlFor={`${id}-input`}>{label}</Label>
      {value && (
        <div className="flex items-center gap-3">
          {shown ? (
            // biome-ignore lint/performance/noImgElement: media come from the shop's own bucket/CDN (or a local blob), whose host is configured per deployment, so next/image's remotePatterns can't list it
            <img src={shown} alt={label} className="size-16 rounded-lg border object-contain" />
          ) : (
            <span className="truncate text-sm text-muted-foreground">{value.split("/").pop()}</span>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(undefined)}>
            <Trash2 aria-hidden />
            Hapus gambar
          </Button>
        </div>
      )}
      <FileUploadDropzone
        accept=".png,.jpg,.jpeg,.webp"
        maxSizeMB={5}
        helperText="PNG, JPG atau WebP, maksimal 5 MB"
        value={file}
        onChange={(next) => {
          setFile(next);
          queue.sync(next ? [next] : []);
        }}
        uploads={queue.items}
        onRetry={queue.retry}
        onCancel={queue.cancel}
        testId={id}
      />
    </div>
  );
}
