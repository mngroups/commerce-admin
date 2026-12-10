"use client";

import { unwrapServerAction } from "@mono/auth";
import { useUploadQueue } from "@mono/hooks/upload";
import { Button, DynamicModal, StatusLabel } from "@mono/ui";
import { FileUploadDropzone } from "@mono/ui/file-upload";
import { Star, Trash2, Upload } from "lucide-react";
import { useState } from "react";

import { toast } from "@/lib/toast";

import { presignMediaAction } from "../actions/products.actions";
import { useAddMedia, useDeleteMedia, useReorderMedia } from "../hooks/use-products";
import type { Product } from "../schema";

const presign = async (file: File) =>
  unwrapServerAction(
    await presignMediaAction({ name: file.name, type: file.type, size: file.size })
  );

/**
 * Product photos: pick, then "Unggah foto" uploads each to storage and attaches it by its S3 key.
 * The first photo is the main one; "Jadikan utama" moves a photo first.
 */
export function ProductMedia({ product }: { product: Product }) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const queue = useUploadQueue({ mode: "onSubmit", presign });
  const add = useAddMedia();
  const reorder = useReorderMedia();
  const remove = useDeleteMedia();

  const upload = async () => {
    setBusy(true);
    try {
      const uploaded = await queue.uploadAll();
      for (const item of uploaded) {
        await add.mutateAsync({ id: product.id, media: { s3_key: item.uploadId, alt: "" } });
      }
      setFiles([]);
      queue.reset();
      toast.success("Foto ditambahkan");
    } catch {
      // Upload errors show on the file rows; API refusals were toasted by the hook.
    } finally {
      setBusy(false);
    }
  };

  const makeMain = (mediaId: string) =>
    reorder.mutate({
      id: product.id,
      ids: [mediaId, ...product.media.filter((m) => m.id !== mediaId).map((m) => m.id)],
    });

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-6">
      <h2 className="text-base font-semibold">Foto produk</h2>
      {product.media.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada foto</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {product.media.map((m, i) => (
            <li key={m.id} className="min-w-0 overflow-hidden rounded-xl border bg-muted/30">
              {/* biome-ignore lint/performance/noImgElement: media come from the shop's own bucket/CDN, whose host is configured per deployment, so next/image's remotePatterns can't list it */}
              <img
                src={m.url}
                alt={m.alt || `${product.name} ${i + 1}`}
                className="aspect-square w-full object-cover"
              />
              <div className="flex flex-wrap items-center justify-between gap-1 p-2">
                {i === 0 ? (
                  <StatusLabel tone="info">Utama</StatusLabel>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-9"
                    aria-label={`Jadikan utama foto ${i + 1}`}
                    disabled={reorder.isPending}
                    onClick={() => makeMain(m.id)}
                  >
                    <Star />
                    Jadikan utama
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="min-h-9"
                  aria-label={`Hapus foto ${i + 1}`}
                  onClick={() => setDeleting(m.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <FileUploadDropzone
        multiple
        accept=".jpg,.jpeg,.png"
        maxSizeMB={10}
        helperText="JPG atau PNG, maksimal 10 MB per foto"
        value={files}
        onChange={(next) => {
          setFiles(next);
          queue.sync(next);
        }}
        uploads={queue.items}
        onRetry={queue.retry}
        onCancel={queue.cancel}
        testId="product-media"
      />
      <Button
        type="button"
        className="min-h-10"
        disabled={files.length === 0 || busy || queue.isUploading}
        onClick={upload}
      >
        <Upload />
        Unggah foto
      </Button>
      <DynamicModal
        open={deleting !== null}
        onOpenChange={() => setDeleting(null)}
        title="Hapus foto?"
        description="Foto ini dihapus dari produk."
        confirmLabel="Hapus foto"
        cancelLabel="Batal"
        variant="danger"
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) {
            remove.mutate(
              { id: product.id, mediaId: deleting },
              { onSettled: () => setDeleting(null) }
            );
          }
        }}
      />
    </section>
  );
}
