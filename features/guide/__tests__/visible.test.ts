import { describe, expect, it } from "vitest";

import type { GuideSection, GuideTopic } from "../types";
import { matchTopic, visibleSections } from "../visible";

const SECTIONS: GuideSection[] = [
  { id: "setup", title: "Menyiapkan toko", hint: "Biasanya pemilik toko" },
  { id: "daily", title: "Pekerjaan harian", hint: "Pemilik dan staf" },
];

const topic = (over: Partial<GuideTopic>): GuideTopic => ({
  id: "t",
  section: "daily",
  title: "Judul",
  summary: "Ringkas",
  href: "/pesanan",
  linkLabel: "Pesanan",
  steps: [{ text: "Langkah" }],
  ...over,
});

const all = () => true;

describe("visibleSections", () => {
  it("drops a topic whose screen the user cannot open", () => {
    const result = visibleSections(
      SECTIONS,
      [topic({ id: "a", href: "/produk" }), topic({ id: "b" })],
      (h) => h !== "/produk",
      false
    );
    expect(result.flatMap((s) => s.topics.map((t) => t.id))).toEqual(["b"]);
  });

  it("drops a step whose screen the user cannot open, keeping order", () => {
    const t = topic({ steps: [{ text: "a" }, { text: "b", href: "/produk" }, { text: "c" }] });
    const [section] = visibleSections(SECTIONS, [t], (h) => h !== "/produk", false);
    expect(section.topics[0].steps).toEqual(["a", "c"]);
  });

  it("drops saasOnly steps in a single-shop deployment only", () => {
    const t = topic({ steps: [{ text: "a" }, { text: "domain", saasOnly: true }] });
    expect(visibleSections(SECTIONS, [t], all, true)[0].topics[0].steps).toEqual(["a"]);
    expect(visibleSections(SECTIONS, [t], all, false)[0].topics[0].steps).toEqual(["a", "domain"]);
  });

  it("filters notes like steps; plain-string notes always show", () => {
    const t = topic({
      notes: ["plain", { text: "lokasi", saasOnly: true }, { text: "stok", href: "/produk" }],
    });
    const single = visibleSections(SECTIONS, [t], (h) => h !== "/produk", true);
    expect(single[0].topics[0].notes).toEqual(["plain"]);
    const saas = visibleSections(SECTIONS, [t], all, false);
    expect(saas[0].topics[0].notes).toEqual(["plain", "lokasi", "stok"]);
  });

  it("shows a note about the Bantuan button only when the deployment has one", () => {
    const t = topic({ notes: ["biasa", { text: "bantuan", supportOnly: true }] });
    expect(visibleSections(SECTIONS, [t], all, false)[0].topics[0].notes).toEqual(["biasa"]);
    expect(visibleSections(SECTIONS, [t], all, false, true)[0].topics[0].notes).toEqual([
      "biasa",
      "bantuan",
    ]);
  });

  it("leaves no empty notes list when every note is hidden", () => {
    const t = topic({ notes: [{ text: "lokasi", saasOnly: true }] });
    expect(visibleSections(SECTIONS, [t], all, true)[0].topics[0].notes).toBeUndefined();
  });

  it("drops a topic left with no steps", () => {
    const t = topic({ steps: [{ text: "x", href: "/produk" }] });
    expect(visibleSections(SECTIONS, [t], (h) => h !== "/produk", false)).toEqual([]);
  });

  it("hides a section with no visible topics and keeps section order", () => {
    const result = visibleSections(
      SECTIONS,
      [topic({ id: "d", section: "daily" }), topic({ id: "s", section: "setup", href: "/x" })],
      (h) => h !== "/x",
      false
    );
    expect(result.map((s) => s.id)).toEqual(["daily"]);
    expect(result[0].title).toBe("Pekerjaan harian");
  });
});

describe("matchTopic", () => {
  const [{ topics }] = visibleSections(
    SECTIONS,
    [
      topic({
        title: "Memproses pesanan",
        steps: [{ text: "Tekan “Lihat detail” pada pesanan." }],
        notes: ["Pesanan COD wajib diterima dalam 24 jam."],
      }),
    ],
    all,
    false
  );
  const t = topics[0];

  it("matches everything on an empty query", () => {
    expect(matchTopic(t, "  ")).toBe(true);
  });

  it("matches step text without the curly quotes, case-insensitive", () => {
    expect(matchTopic(t, "lihat detail")).toBe(true);
    expect(matchTopic(t, "“Lihat")).toBe(true);
  });

  it("matches notes and titles", () => {
    expect(matchTopic(t, "24 jam")).toBe(true);
    expect(matchTopic(t, "MEMPROSES")).toBe(true);
  });

  it("rejects a query that is nowhere", () => {
    expect(matchTopic(t, "zzz")).toBe(false);
  });
});
