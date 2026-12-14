"use client";

import type { StorefrontConfig } from "@mono/commerce";
import { Input, Label, Switch, Textarea } from "@mono/ui";
import { useState } from "react";

import type { ConfigEditor } from "../hooks/use-config-editor";

type Socials = StorefrontConfig["footer"]["socials"];
type Social = keyof Socials;

const WHATSAPP = /^62\d{8,13}$/;

/** "0812-3456-7890" or "+62 812…" → "628123456789…"; the editor stores this form. */
export function normalizeWhatsapp(input: string): string {
  const digits = input.replace(/\D/g, "");
  return digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
}

/** Footer: about text, social links, WhatsApp number, payment logos. */
export function FooterTab({ editor }: { editor: ConfigEditor }) {
  const { footer } = editor.config;
  const [about, setAbout] = useState(footer.about ?? "");
  const [socials, setSocials] = useState<Record<Social, string>>({
    instagram: footer.socials.instagram ?? "",
    tiktok: footer.socials.tiktok ?? "",
    facebook: footer.socials.facebook ?? "",
    whatsapp: footer.socials.whatsapp ?? "",
  });
  const whatsapp = normalizeWhatsapp(socials.whatsapp);
  const whatsappInvalid = whatsapp !== "" && !WHATSAPP.test(whatsapp);

  const setSocial = (key: Social, raw: string) => {
    const next = { ...socials, [key]: raw };
    setSocials(next);
    const stored: Socials = {};
    for (const k of Object.keys(next) as Social[]) {
      const value = k === "whatsapp" ? normalizeWhatsapp(next[k]) : next[k].trim();
      if (value) stored[k] = value;
    }
    editor.setFooter({ socials: stored });
  };

  const social = (key: Social, label: string, placeholder: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`footer-${key}`}>{label}</Label>
      <Input
        id={`footer-${key}`}
        value={socials[key]}
        maxLength={100}
        placeholder={placeholder}
        onChange={(e) => setSocial(key, e.target.value)}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="footer-about">Tentang toko</Label>
        <Textarea
          id="footer-about"
          value={about}
          maxLength={500}
          rows={4}
          onChange={(e) => {
            setAbout(e.target.value);
            editor.setFooter({ about: e.target.value.trim() ? e.target.value : undefined });
          }}
        />
        <p className="text-right text-xs text-muted-foreground">{about.length}/500</p>
      </div>
      {social("instagram", "Instagram", "namatoko")}
      {social("tiktok", "TikTok", "namatoko")}
      {social("facebook", "Facebook", "namatoko")}
      <div className="space-y-1.5">
        <Label htmlFor="footer-whatsapp">WhatsApp</Label>
        <Input
          id="footer-whatsapp"
          inputMode="tel"
          value={socials.whatsapp}
          placeholder="0812…"
          aria-invalid={whatsappInvalid}
          aria-describedby={whatsappInvalid ? "footer-whatsapp-error" : undefined}
          onChange={(e) => setSocial("whatsapp", e.target.value)}
        />
        {whatsappInvalid && (
          <p id="footer-whatsapp-error" className="text-sm text-destructive">
            Nomor WhatsApp tidak valid
          </p>
        )}
      </div>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="footer-payment-logos">Tampilkan logo pembayaran</Label>
        <Switch
          id="footer-payment-logos"
          checked={footer.show_payment_logos}
          onCheckedChange={(on) => editor.setFooter({ show_payment_logos: on })}
        />
      </div>
    </div>
  );
}
