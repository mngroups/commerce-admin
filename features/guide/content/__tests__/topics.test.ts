import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { ORDER_STATUS_LABEL } from "@/components/order-status-label";
import { MENU_ITEMS } from "@/features/app-shell/constants/menu-items";
import { SETTINGS_PAGE_HREFS } from "@/features/shop/settings-links";

import { GUIDE_SECTIONS } from "../sections";
import { GUIDE_TOPICS } from "../topics";

const ROOT = path.resolve(__dirname, "../../../..");

/**
 * Labels a guide quotes that are on screen but not typed in this repo's source:
 * they come from @mono/ui components or from the API. Keep this list short.
 */
const EXTERNAL_LABELS = new Set<string>([
  // @mono/ui DynamicModal footer
  "Simpan",
  "Batal",
]);

/** Menu screens, plus the Pengaturan sub-pages its overview links to (shown like it). */
const menuHrefs = [
  ...MENU_ITEMS.flatMap((entry) =>
    "children" in entry ? entry.children.map((c) => c.href) : [entry.href]
  ),
  ...SETTINGS_PAGE_HREFS,
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === "__tests__" ? [] : sourceFiles(full);
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

/** The screen's code with comments removed, so a label only in a comment does not count. */
const screenCode = (files: string[]) =>
  files
    .map((file) =>
      readFileSync(file, "utf8")
        .replace(/(^|[\s{])\/\*[\s\S]*?\*\//g, "$1")
        .replace(/(^|[\s;{}])\/\/.*$/gm, "$1")
    )
    .join("\n");

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether the code shows `label` whole: as a whole string literal or a whole JSX text. */
const shows = (code: string, label: string) =>
  new RegExp(`(["'\`]${escapeRegExp(label)}["'\`])|(>\\s*${escapeRegExp(label)}\\s*<)`).test(code);

/** Where each guide's screen lives. Shared pieces (menu, components) count for every guide. */
const SCREEN_DIRS: Record<string, string[]> = {
  "/pengaturan": ["features/shop", "features/storefront", "features/products"],
  "/pengaturan/toko": ["features/shop"],
  "/pengaturan/pembayaran": ["features/shop"],
  "/pengaturan/pengiriman": ["features/shop"],
  "/pengaturan/pemasaran": ["features/shop"],
  "/pengaturan/info-toko": ["features/shop"],
  "/tampilan-toko": ["features/storefront"],
  "/pengaturan/paket": ["features/plan"],
  "/pengaturan/staf": ["features/staff"],
  "/pengaturan/tagihan": ["features/billing"],
  "/dashboard": ["features/dashboard"],
  "/pesanan": ["features/orders"],
  "/produk": ["features/products", "features/categories"],
  "/stok": ["features/stock", "features/products"],
  "/voucher": ["features/vouchers"],
  "/pelanggan": ["features/customers"],
  "/add-ons": ["features/addons"],
  "/platform/toko": ["features/platform-shops"],
  "/platform/tagihan": ["features/platform-billing"],
  "/platform/tema": ["features/platform-themes"],
};

const SHARED = ["components", "features/app-shell", "features/support"].flatMap((d) =>
  sourceFiles(path.join(ROOT, d))
);

const noteText = (n: string | { text: string }) => (typeof n === "string" ? n : n.text);

const texts = (t: (typeof GUIDE_TOPICS)[number]) => [
  t.title,
  t.summary,
  ...t.steps.map((s) => s.text),
  ...(t.notes ?? []).map(noteText),
];

const topic = (id: string) => {
  const t = GUIDE_TOPICS.find((x) => x.id === id);
  if (!t) throw new Error(id);
  return t;
};
const all = (id: string) => texts(topic(id)).join("\n");

const quoted = (text: string) => [...text.matchAll(/“([^”]+)”/g)].map((m) => m[1]);

describe("guide content", () => {
  it("has the 16 topics of the design, in order", () => {
    expect(GUIDE_TOPICS.map((t) => t.id)).toEqual([
      "mulai",
      "pengaturan-toko",
      "tampilan-toko",
      "paket",
      "staf",
      "tagihan",
      "dashboard",
      "pesanan",
      "produk",
      "stok",
      "voucher",
      "pelanggan",
      "add-ons",
      "platform-toko",
      "platform-tagihan",
      "platform-tema",
    ]);
  });

  it("has unique ids", () => {
    const ids = GUIDE_TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts every topic in a known section", () => {
    const sections = GUIDE_SECTIONS.map((s) => s.id);
    expect(sections).toEqual(["setup", "daily", "platform"]);
    for (const t of GUIDE_TOPICS) expect(sections).toContain(t.section);
  });

  it("links every topic and step to a menu screen that has a page", () => {
    const hrefs = GUIDE_TOPICS.flatMap((t) => [
      t.href,
      ...t.steps.flatMap((s) => (s.href ? [s.href] : [])),
    ]);
    for (const href of hrefs) {
      expect(menuHrefs, href).toContain(href);
      expect(existsSync(path.join(ROOT, "app", "(protected)", href, "page.tsx")), href).toBe(true);
    }
  });

  it("keeps each topic short", () => {
    for (const t of GUIDE_TOPICS) {
      expect(t.steps.length, t.id).toBeGreaterThanOrEqual(1);
      expect(t.steps.length, t.id).toBeLessThanOrEqual(7);
      expect(t.summary.length, t.id).toBeLessThan(140);
      expect(t.linkLabel, t.id).not.toBe("");
    }
  });

  it("quotes only labels that the guide's own screen shows", () => {
    const statusLabels = new Set(Object.values(ORDER_STATUS_LABEL));
    const missing = GUIDE_TOPICS.flatMap((t) => {
      const dirs = new Set(
        [t.href, ...t.steps.flatMap((s) => (s.href ? [s.href] : []))].flatMap(
          (h) => SCREEN_DIRS[h] ?? []
        )
      );
      const code = screenCode([
        ...SHARED,
        ...[...dirs].flatMap((d) => sourceFiles(path.join(ROOT, d))),
      ]);
      return texts(t)
        .flatMap(quoted)
        .filter((label) => !shows(code, label))
        .filter((label) => !statusLabels.has(label) && !EXTERNAL_LABELS.has(label))
        .map((label) => `${t.id}: “${label}”`);
    });
    expect(missing).toEqual([]);
  });

  it("maps every guide screen to its source folders", () => {
    for (const t of GUIDE_TOPICS) expect(Object.keys(SCREEN_DIRS), t.href).toContain(t.href);
  });

  it("stops a voucher the way the screen does", () => {
    expect(all("voucher")).toMatch(/“Ubah”.*“Aktif”/);
    expect(
      topic("voucher")
        .steps.map((s) => s.text)
        .join(" ")
    ).not.toContain("“Akhiri”");
  });

  it("says how a new shop can be paid and shipped, with and without a masa awal", () => {
    const { steps } = topic("mulai");
    const shown = (singleShop: boolean) =>
      steps
        .filter((s) => !(singleShop && s.saasOnly))
        .map((s) => s.text)
        .join("\n");
    for (const text of [shown(true), shown(false)]) {
      expect(text).toMatch(/“Pembayaran online” \(Midtrans disarankan.*“Rekening transfer”/);
      expect(text).toMatch(/Biteship.*[Ww]ajib.*masa awal/);
    }
    expect(shown(false)).toMatch(/masa awal tidak bisa memakai transfer bank.*“Setujui”/);
    expect(shown(true)).not.toContain("“Setujui”");
  });

  it("uploads product photos after the product is saved", () => {
    const steps = topic("produk").steps.map((s) => s.text);
    const saved = steps.findIndex((s) => s.includes("“Simpan”"));
    const photo = steps.findIndex((s) => s.includes("foto"));
    expect(saved).toBeGreaterThan(-1);
    expect(photo).toBeGreaterThan(saved);
  });

  it("ships an order with and without Biteship, and says COD needs a courier", () => {
    expect(all("pesanan")).toContain("“Kirim pesanan”");
    expect(all("pesanan")).toMatch(/COD[^.]*“Pesan kurir”/);
    expect(all("pesanan")).toContain("7 hari");
  });

  it("shows the Dashboard guide only to who can see orders", () => {
    for (const s of topic("dashboard").steps) expect(s.href, s.text).toBe("/pesanan");
  });

  it("saves COD after switching it on, and keeps Lokasi toko out of single-shop guides", () => {
    expect(all("pengaturan-toko")).toContain("“Simpan COD”");
    const lokasi = (topic("pengaturan-toko").notes ?? []).find((n) =>
      noteText(n).includes("Lokasi")
    );
    expect(typeof lokasi === "object" && lokasi.saasOnly).toBe(true);
  });

  it("names the real buttons for staff passwords and theme access", () => {
    expect(all("staf")).toMatch(/kalau muncul/i);
    expect(all("platform-tema")).toContain("tekan “Beri akses”");
  });

  it("uses no jargon and mentions nothing unbuilt", () => {
    const banned = [
      /webhook/i,
      /permission/i,
      /\bslug\b/i,
      /\bRLS\b/,
      /shopee/i,
      /tiktok/i,
      /impor produk/i,
      /CSV produk/i,
    ];
    for (const t of GUIDE_TOPICS) {
      for (const text of texts(t)) {
        const unquoted = text.replace(/“[^”]+”/g, "");
        for (const word of banned) expect(unquoted, `${t.id}: ${text}`).not.toMatch(word);
      }
    }
  });

  it("draws the order flows with real statuses", () => {
    const pesanan = GUIDE_TOPICS.find((t) => t.id === "pesanan");
    expect(pesanan?.flows?.map((f) => f.statuses[0])).toEqual([
      "pending_payment",
      "awaiting_confirmation",
    ]);
  });
});
