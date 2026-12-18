import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { ORDER_STATUS_LABEL } from "@/components/order-status-label";
import { MENU_ITEMS } from "@/features/app-shell/constants/menu-items";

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

const menuHrefs = MENU_ITEMS.flatMap((entry) =>
  "children" in entry ? entry.children.map((c) => c.href) : [entry.href]
);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      return name === "__tests__" || full.endsWith(path.join("features", "guide"))
        ? []
        : sourceFiles(full);
    }
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

const SOURCE = ["features", "components", "lib"]
  .flatMap((d) => sourceFiles(path.join(ROOT, d)))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");

const texts = (t: (typeof GUIDE_TOPICS)[number]) => [
  t.title,
  t.summary,
  ...t.steps.map((s) => s.text),
  ...(t.notes ?? []),
];

const quoted = (text: string) => [...text.matchAll(/“([^”]+)”/g)].map((m) => m[1]);

describe("guide content", () => {
  it("has the 15 topics of the design, in order", () => {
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

  it("quotes only labels that are on screen", () => {
    const statusLabels = new Set(Object.values(ORDER_STATUS_LABEL));
    const missing = GUIDE_TOPICS.flatMap((t) =>
      texts(t)
        .flatMap(quoted)
        .filter((label) => !SOURCE.includes(label))
        .filter((label) => !statusLabels.has(label) && !EXTERNAL_LABELS.has(label))
        .map((label) => `${t.id}: “${label}”`)
    );
    expect(missing).toEqual([]);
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
