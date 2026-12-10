"use client";

import { Button, DynamicModal, PageHeader, TableSkeleton } from "@mono/ui";
import { Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ListEmpty, ListError } from "@/components/list-states";

import { useCategories, useDeleteCategory } from "../hooks/use-categories";
import type { Category } from "../schema";
import { CategoryFormModal, type CategoryModalState } from "./category-form-modal";

/** The shop's product categories, in storefront order. */
export function CategoriesPage() {
  const { data, isLoading, isError, refetch } = useCategories();
  const remove = useDeleteCategory();
  const [modal, setModal] = useState<CategoryModalState>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const items = [...(data ?? [])].sort((a, b) => a.position - b.position);
  const nextPosition = items.length > 0 ? Math.max(...items.map((c) => c.position)) + 1 : 0;

  const newButton = (
    <Button className="min-h-10" onClick={() => setModal({ mode: "create" })}>
      <Plus />
      Kategori baru
    </Button>
  );

  let body: React.ReactNode;
  if (isLoading) body = <TableSkeleton rows={6} />;
  else if (isError) body = <ListError message="Gagal memuat kategori" onRetry={() => refetch()} />;
  else if (items.length === 0)
    body = <ListEmpty message="Belum ada kategori">{newButton}</ListEmpty>;
  else {
    body = (
      <ul className="divide-y rounded-2xl border bg-card shadow-xs">
        {items.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p data-testid="category-name" className="font-medium break-words">
                {c.name}
              </p>
              <p className="text-xs text-muted-foreground">Urutan {c.position}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="min-h-10"
                aria-label={`Ubah ${c.name}`}
                onClick={() => setModal({ mode: "edit", category: c })}
              >
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="min-h-10"
                aria-label={`Hapus ${c.name}`}
                onClick={() => setDeleting(c)}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="min-w-0 space-y-6 md:space-y-8">
      <PageHeader title="Kategori" subtitle="Kelompok produk di toko Anda" linkComponent={Link}>
        {items.length > 0 && newButton}
      </PageHeader>
      {body}
      <CategoryFormModal state={modal} nextPosition={nextPosition} onClose={() => setModal(null)} />
      <DynamicModal
        open={deleting !== null}
        onOpenChange={() => setDeleting(null)}
        title="Hapus kategori?"
        description={deleting ? `"${deleting.name}" akan dihapus.` : undefined}
        confirmLabel="Hapus kategori"
        cancelLabel="Batal"
        variant="danger"
        loading={remove.isPending}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id, { onSettled: () => setDeleting(null) });
        }}
      />
    </div>
  );
}
