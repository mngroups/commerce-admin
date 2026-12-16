"use client";

import { SECTION_MODELS, type SectionType, type StorefrontSection } from "@mono/commerce";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DynamicModal,
  Switch,
} from "@mono/ui";

import { ArrowDown, ArrowUp, LayoutList, Palette, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { isUnfilled } from "../helpers/section-defaults";
import type { ConfigEditor, EditorErrors } from "../hooks/use-config-editor";
import { MODEL_LABELS, SECTION_LABELS } from "../schema";
import { SectionSheet } from "./section-sheet";

export type HomeTabProps = {
  editor: ConfigEditor;
  errors: EditorErrors;
  media: Record<string, string>;
};

const MAX_SECTIONS = 20;
const TYPES = Object.keys(SECTION_MODELS) as SectionType[];

/** Beranda: the homepage sections in order, each one movable, hideable, editable and removable. */
export function HomeTab({ editor, errors, media }: HomeTabProps) {
  const { sections } = editor.config.home;
  const [editing, setEditing] = useState<StorefrontSection | null>(null);
  const [removing, setRemoving] = useState<StorefrontSection | null>(null);

  const customized = sections.some(
    (s) => s.model !== "theme" && (SECTION_MODELS[s.type] as readonly string[]).includes("theme")
  );

  const missing = TYPES.some((t) => !sections.some((s) => s.type === t));

  return (
    <div className="space-y-4">
      {(customized || missing) && (
        <div className="flex flex-wrap gap-2">
          {missing && (
            <Button type="button" variant="outline" size="sm" onClick={editor.addMissingSections}>
              <LayoutList /> Tampilkan semua section
            </Button>
          )}
          {customized && (
            <Button type="button" variant="outline" size="sm" onClick={editor.resetLayouts}>
              <Palette /> Pakai bawaan tema untuk semua
            </Button>
          )}
        </div>
      )}
      <ol aria-label="Section beranda" className="space-y-2">
        {sections.map((s, i) => {
          const label = SECTION_LABELS[s.type];
          const error = errors[s.id];
          const unfilled = s.visible && isUnfilled(s, editor.config);
          return (
            <li key={s.id} className="rounded-lg border p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{label}</p>
                  <p className="text-sm text-muted-foreground">{MODEL_LABELS[s.model]}</p>
                  {!s.visible && (
                    <Badge variant="secondary" className="mt-1">
                      Tersembunyi
                    </Badge>
                  )}
                  {unfilled && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      <Badge variant="secondary">Contoh</Badge>{" "}
                      {s.type === "contact"
                        ? "Isi nomor WhatsApp di tab Footer agar tampil ke pembeli."
                        : "Isi dulu agar tampil ke pembeli."}
                    </p>
                  )}
                </div>
                <Switch
                  aria-label={`Tampilkan ${label}`}
                  checked={s.visible}
                  onCheckedChange={() => editor.toggleSection(s.id)}
                />
              </div>
              {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
              <div className="mt-2 flex flex-wrap gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Naikkan ${label}`}
                  disabled={i === 0}
                  onClick={() => editor.moveSection(s.id, -1)}
                >
                  <ArrowUp />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Turunkan ${label}`}
                  disabled={i === sections.length - 1}
                  onClick={() => editor.moveSection(s.id, 1)}
                >
                  <ArrowDown />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Ubah ${label}`}
                  onClick={() => setEditing(s)}
                >
                  <Pencil /> Ubah
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label={`Hapus ${label}`}
                  onClick={() => setRemoving(s)}
                >
                  <Trash2 /> Hapus
                </Button>
              </div>
            </li>
          );
        })}
      </ol>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" disabled={sections.length >= MAX_SECTIONS}>
            <Plus /> Tambah section
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {TYPES.map((t) => (
            <DropdownMenuItem key={t} onSelect={() => editor.addSection(t)}>
              {SECTION_LABELS[t]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {sections.length >= MAX_SECTIONS && (
        <p className="text-sm text-muted-foreground">Maksimal {MAX_SECTIONS} section.</p>
      )}

      {editing && (
        <SectionSheet
          section={editing}
          media={media}
          onPreview={(next) => editor.updateSection(editing.id, next)}
          onOpenChange={(open) => {
            if (open) return;
            editor.updateSection(editing.id, editing);
            setEditing(null);
          }}
          onSave={(next) => {
            editor.updateSection(editing.id, next);
            setEditing(null);
          }}
        />
      )}

      <DynamicModal
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Hapus section?"
        description={
          removing ? `${SECTION_LABELS[removing.type]} akan dihapus dari beranda.` : undefined
        }
        confirmLabel="Hapus"
        variant="danger"
        onConfirm={() => {
          if (removing) editor.removeSection(removing.id);
          setRemoving(null);
        }}
      />
    </div>
  );
}
