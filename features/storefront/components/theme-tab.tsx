"use client";

import type { StorefrontConfig } from "@mono/commerce";
import { Badge, Input, Label, PlainButton, RadioGroup, RadioGroupItem, Switch } from "@mono/ui";
import { useState } from "react";

import type { ConfigEditor } from "../hooks/use-config-editor";
import { MODE_LABELS, PRESET_LABELS, type SellerView } from "../schema";
import { MediaField } from "./media-field";

export type ThemeTabProps = {
  editor: ConfigEditor;
  view: SellerView;
  media: Record<string, string>;
};

const HEX = /^#[0-9a-f]{6}$/i;
const SWATCHES = ["#16a34a", "#0ea5e9", "#7c3aed", "#db2777", "#ea580c", "#0f172a"];

/** An optional text: blank clears the field instead of storing "". */
const optional = (v: string) => (v.trim() ? v : undefined);

/** Tema: preset, brand colour, mode, logo and favicon, tagline, announcement. */
export function ThemeTab({ editor, view, media }: ThemeTabProps) {
  const { theme, brand } = editor.config;
  const [color, setColor] = useState(theme.brand_color);
  const colorValid = HEX.test(color);

  const pickColor = (next: string) => {
    setColor(next);
    if (HEX.test(next)) editor.setTheme({ brand_color: next.toLowerCase() });
  };

  return (
    <div className="space-y-6 pt-4">
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-medium">Tema</legend>
        <RadioGroup
          value={theme.preset}
          onValueChange={(v) =>
            editor.setTheme({ preset: v as StorefrontConfig["theme"]["preset"] })
          }
          className="grid grid-cols-2 gap-3"
        >
          {view.all_presets.map((p) => {
            const locked = !view.allowed_presets.includes(p);
            return (
              <Label
                key={p}
                htmlFor={`preset-${p}`}
                className="flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-3 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60"
              >
                <span className="flex items-center gap-2">
                  <RadioGroupItem
                    id={`preset-${p}`}
                    value={p}
                    disabled={locked && theme.preset !== p}
                  />
                  {PRESET_LABELS[p]}
                </span>
                {locked && <Badge variant="secondary">Tersedia di paket lebih tinggi</Badge>}
              </Label>
            );
          })}
        </RadioGroup>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="brand-color">Warna utama</Label>
        <div className="flex items-center gap-3">
          <span
            aria-hidden
            className="size-9 shrink-0 rounded-lg border"
            style={{ background: colorValid ? color : theme.brand_color }}
          />
          <Input
            id="brand-color"
            value={color}
            maxLength={7}
            onChange={(e) => pickColor(e.target.value)}
            aria-invalid={!colorValid}
          />
        </div>
        {!colorValid && <p className="text-sm text-destructive">Format warna #RRGGBB</p>}
        <div className="flex flex-wrap gap-2">
          {SWATCHES.map((hex) => (
            <PlainButton
              key={hex}
              type="button"
              aria-label={`Warna ${hex}`}
              className="size-8 rounded-full border"
              style={{ background: hex }}
              onClick={() => pickColor(hex)}
            />
          ))}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Mode</legend>
        <RadioGroup
          value={theme.mode}
          onValueChange={(v) => editor.setTheme({ mode: v as StorefrontConfig["theme"]["mode"] })}
          className="flex flex-wrap gap-4"
        >
          {Object.entries(MODE_LABELS).map(([mode, label]) => (
            <Label key={mode} htmlFor={`mode-${mode}`} className="flex items-center gap-2">
              <RadioGroupItem id={`mode-${mode}`} value={mode} />
              {label}
            </Label>
          ))}
        </RadioGroup>
      </fieldset>

      <MediaField
        label="Logo"
        value={brand.logo_key}
        url={brand.logo_key && media[brand.logo_key]}
        onChange={(key) => editor.setBrand({ logo_key: key })}
      />
      <MediaField
        label="Favicon"
        value={brand.favicon_key}
        url={brand.favicon_key && media[brand.favicon_key]}
        onChange={(key) => editor.setBrand({ favicon_key: key })}
      />

      <div className="space-y-2">
        <Label htmlFor="tagline">Slogan</Label>
        <Input
          id="tagline"
          maxLength={120}
          value={brand.tagline ?? ""}
          onChange={(e) => editor.setBrand({ tagline: optional(e.target.value) })}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="announcement">Pengumuman</Label>
          <Switch
            id="announcement"
            checked={brand.announcement !== undefined}
            onCheckedChange={(on) =>
              editor.setBrand({ announcement: on ? { text: "" } : undefined })
            }
          />
        </div>
        {brand.announcement && (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="announcement-text">Teks pengumuman</Label>
              <Input
                id="announcement-text"
                maxLength={120}
                value={brand.announcement.text}
                onChange={(e) =>
                  editor.setBrand({ announcement: { ...brand.announcement, text: e.target.value } })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="announcement-href">Link pengumuman (opsional)</Label>
              <Input
                id="announcement-href"
                maxLength={200}
                placeholder="/kategori/promo"
                value={brand.announcement.href ?? ""}
                onChange={(e) =>
                  editor.setBrand({
                    announcement: {
                      text: brand.announcement?.text ?? "",
                      href: optional(e.target.value),
                    },
                  })
                }
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
