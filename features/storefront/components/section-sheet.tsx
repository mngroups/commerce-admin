"use client";

import { SECTION_MODELS, type StorefrontSection, storefrontSectionSchema } from "@mono/commerce";
import { useIsMobile } from "@mono/hooks";
import {
  Button,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Textarea,
} from "@mono/ui";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { issueMessage } from "../helpers/issue-message";
import { MODEL_LABELS, SECTION_LABELS } from "../schema";
import { CategoryPicker } from "./category-picker";
import { MediaField } from "./media-field";
import { ProductPicker } from "./product-picker";

export type SectionSheetProps = {
  section: StorefrontSection;
  media: Record<string, string>;
  onSave: (next: StorefrontSection) => void;
  /** Each valid change while the sheet is open, so the shop preview follows along. */
  onPreview: (next: StorefrontSection) => void;
  onOpenChange: (open: boolean) => void;
};

type Content = Record<string, unknown>;
type Item = Record<string, string | undefined>;

/** Blank optional text is dropped, so a cleared field is absent rather than "". */
function patched(content: Content, patch: Content): Content {
  const next = { ...content, ...patch };
  for (const [k, v] of Object.entries(patch)) if (v === undefined || v === "") delete next[k];
  return next;
}

/** The theme's own layout leads the list; the rest keep their order. */
const themeFirst = (a: string, b: string) => Number(b === "theme") - Number(a === "theme");

/**
 * Edits one homepage section on a local copy; "Simpan" hands it back only when it is valid. On
 * desktop it sits on the left and leaves the page usable, so the preview stays in view.
 */
export function SectionSheet({
  section,
  media,
  onSave,
  onPreview,
  onOpenChange,
}: SectionSheetProps) {
  const [draft, setDraft] = useState<StorefrontSection>(() => structuredClone(section));
  const [error, setError] = useState<string | null>(null);
  const uid = useId();
  const isMobile = useIsMobile();
  const shown = useRef(draft);
  useEffect(() => {
    if (shown.current === draft) return;
    shown.current = draft;
    const parsed = storefrontSectionSchema.safeParse(draft);
    if (parsed.success) onPreview(parsed.data);
  }, [draft, onPreview]);
  const content = draft.content as Content;
  const models = [...SECTION_MODELS[draft.type]].sort(themeFirst);

  const set = (patch: Content) =>
    setDraft((d) => ({ ...d, content: patched(d.content as Content, patch) }) as StorefrontSection);

  const save = () => {
    const parsed = storefrontSectionSchema.safeParse(draft);
    if (!parsed.success) {
      setError(issueMessage(parsed.error.issues[0]));
      return;
    }
    onSave(parsed.data);
  };

  const text = (key: string, label: string, opts: { multiline?: boolean } = {}) => {
    const id = `${uid}-${key}`;
    const value = (content[key] as string | undefined) ?? "";
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id}>{label}</Label>
        {opts.multiline ? (
          <Textarea
            id={id}
            value={value}
            rows={5}
            onChange={(e) => set({ [key]: e.target.value })}
          />
        ) : (
          <Input id={id} value={value} onChange={(e) => set({ [key]: e.target.value })} />
        )}
      </div>
    );
  };

  const image = (key: string, label = "Gambar") => {
    const value = content[key] as string | undefined;
    return (
      <MediaField
        label={label}
        value={value}
        url={value ? media[value] : undefined}
        onChange={(v) => set({ [key]: v })}
      />
    );
  };

  return (
    <Sheet open modal={isMobile} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? "right" : "left"}
        className="flex w-full flex-col gap-0 sm:max-w-md"
        // Only Batal, Simpan, the cross and Escape close it: a click in the preview must not.
        onInteractOutside={(e) => !isMobile && e.preventDefault()}
      >
        <SheetHeader>
          <SheetTitle>Ubah {SECTION_LABELS[draft.type]}</SheetTitle>
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-y-auto px-4 pb-4">
          {models.length > 1 && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Model</legend>
              <RadioGroup
                value={draft.model}
                onValueChange={(model) => setDraft((d) => ({ ...d, model }) as StorefrontSection)}
              >
                {models.map((m) => (
                  <div key={m} className="flex items-center gap-2">
                    <RadioGroupItem id={`${uid}-model-${m}`} value={m} />
                    <Label htmlFor={`${uid}-model-${m}`}>{MODEL_LABELS[m]}</Label>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>
          )}

          {draft.type === "hero" && (
            <>
              {text("title", "Judul")}
              {text("subtitle", "Subjudul (opsional)")}
              {draft.model !== "minimal" &&
                image("image_key", draft.model === "theme" ? "Foto (opsional)" : "Gambar")}
              {text("cta_label", "Teks tombol (opsional)")}
              {text("cta_href", "Link tombol (opsional)")}
            </>
          )}
          {draft.type === "featured_products" && (
            <>
              {text("title", "Judul")}
              <ProductPicker
                value={draft.content.product_ids}
                onChange={(ids) => set({ product_ids: ids })}
              />
            </>
          )}
          {draft.type === "new_arrivals" && (
            <>
              {text("title", "Judul")}
              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-limit`}>Jumlah produk (4–12)</Label>
                <Input
                  id={`${uid}-limit`}
                  type="number"
                  min={4}
                  max={12}
                  value={draft.content.limit}
                  onChange={(e) => set({ limit: Number(e.target.value) })}
                />
              </div>
            </>
          )}
          {draft.type === "featured_categories" && (
            <>
              {text("title", "Judul")}
              <CategoryPicker
                value={draft.content.category_ids}
                onChange={(ids) => set({ category_ids: ids })}
              />
            </>
          )}
          {draft.type === "promo_banner" && (
            <>
              {image("image_key")}
              {text("title", "Judul (opsional)")}
              {text("text", "Teks (opsional)")}
              {text("cta_label", "Teks tombol (opsional)")}
              {text("href", "Link (opsional)")}
              <p className="text-sm text-muted-foreground">
                Tombol tampil kalau teks tombol, link, dan judul atau teks terisi. Tanpa tombol,
                gambarnya yang bisa diklik.
              </p>
            </>
          )}
          {draft.type === "testimonials" && (
            <ItemList
              items={draft.content.items}
              max={6}
              addLabel="Tambah testimoni"
              fields={[
                { key: "name", label: "Nama" },
                { key: "text", label: "Testimoni", multiline: true },
              ]}
              blank={{ name: "", text: "" }}
              onChange={(items) => set({ items })}
            />
          )}
          {draft.type === "usp" && (
            <ItemList
              items={draft.content.items}
              max={4}
              addLabel="Tambah keunggulan"
              fields={[
                { key: "title", label: "Judul item" },
                { key: "text", label: "Keterangan item (opsional)" },
              ]}
              blank={{ title: "" }}
              onChange={(items) => set({ items })}
            />
          )}
          {draft.type === "about" && (
            <>
              {text("title", "Judul")}
              {text("text", "Isi", { multiline: true })}
              {image("image_key", "Foto (opsional)")}
            </>
          )}
          {draft.type === "contact" && (
            <>
              {text("title", "Judul")}
              <p className="text-sm text-muted-foreground">Nomor WhatsApp diatur di tab Footer.</p>
            </>
          )}

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <SheetFooter className="flex-row justify-end gap-2 border-t pb-[calc(1rem+var(--safe-bottom,0px))]">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button type="button" onClick={save}>
            Simpan
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

type ItemListProps<T extends Item> = {
  items: T[];
  max: number;
  addLabel: string;
  fields: { key: keyof T & string; label: string; multiline?: boolean }[];
  blank: T;
  onChange: (items: T[]) => void;
};

/** A short editable list (testimonials, USPs), capped at `max`. */
function ItemList<T extends Item>({
  items,
  max,
  addLabel,
  fields,
  blank,
  onChange,
}: ItemListProps<T>) {
  const uid = useId();
  const edit = (i: number, key: string, value: string) =>
    onChange(items.map((it, j) => (j === i ? (patched(it, { [key]: value }) as T) : it)));

  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="space-y-2 rounded-md border p-3">
          {fields.map((f) => {
            const id = `${uid}-${i}-${f.key}`;
            const Field = f.multiline ? Textarea : Input;
            return (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={id}>{f.label}</Label>
                <Field
                  id={id}
                  value={it[f.key] ?? ""}
                  onChange={(e) => edit(i, f.key, e.target.value)}
                />
              </div>
            );
          })}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Hapus item"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            <Trash2 /> Hapus
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={items.length >= max}
        onClick={() => onChange([...items, { ...blank }])}
      >
        <Plus /> {addLabel}
      </Button>
    </div>
  );
}
