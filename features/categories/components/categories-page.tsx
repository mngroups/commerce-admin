"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button, DynamicModal, PageHeader, TableSkeleton } from "@mono/ui";
import { cn } from "@mono/utils";
import { GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ListEmpty, ListError } from "@/components/list-states";

import { useCategories, useDeleteCategory, useReorderCategories } from "../hooks/use-categories";
import { byPosition, type Category } from "../schema";
import { CategoryFormModal, type CategoryModalState } from "./category-form-modal";

/** The API takes positions up to 10 000. */
const MAX_POSITION = 10_000;

/** The shop's product categories, in storefront order; drag a row's handle to reorder. */
export function CategoriesPage() {
  const { data, isLoading, isError, refetch } = useCategories();
  const remove = useDeleteCategory();
  const reorder = useReorderCategories();
  const [modal, setModal] = useState<CategoryModalState>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const items = [...(data ?? [])].sort(byPosition);
  const nextPosition =
    items.length > 0 ? Math.min(Math.max(...items.map((c) => c.position)) + 1, MAX_POSITION) : 0;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = items.findIndex((c) => c.id === active.id);
    const to = items.findIndex((c) => c.id === over.id);
    reorder.mutate(arrayMove(items, from, to));
  };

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
      <div className="space-y-3">
        {items.length > 1 && (
          <p className="text-sm text-muted-foreground">
            Seret <GripVertical className="inline size-4 align-text-bottom" aria-hidden /> untuk
            mengatur urutan kategori di toko.
          </p>
        )}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={items.map((c) => c.id)} strategy={verticalListSortingStrategy}>
            <ul className="divide-y rounded-2xl border bg-card shadow-xs">
              {items.map((c) => (
                <CategoryRow
                  key={c.id}
                  category={c}
                  sortable={items.length > 1}
                  onEdit={() => setModal({ mode: "edit", category: c })}
                  onDelete={() => setDeleting(c)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </div>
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

function CategoryRow({
  category: c,
  sortable,
  onEdit,
  onDelete,
}: {
  category: Category;
  sortable: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: c.id, disabled: !sortable });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "flex items-center justify-between gap-3 bg-card px-2 py-3 first:rounded-t-2xl last:rounded-b-2xl md:px-4",
        isDragging && "relative z-10 shadow-md"
      )}
    >
      <div className="flex min-w-0 items-center gap-1">
        {sortable && (
          <Button
            ref={setActivatorNodeRef}
            variant="ghost"
            size="sm"
            className="min-h-10 cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
            aria-label={`Geser ${c.name}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical />
          </Button>
        )}
        <p data-testid="category-name" className="min-w-0 font-medium break-words">
          {c.name}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="min-h-10"
          aria-label={`Ubah ${c.name}`}
          onClick={onEdit}
        >
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="min-h-10"
          aria-label={`Hapus ${c.name}`}
          onClick={onDelete}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}
