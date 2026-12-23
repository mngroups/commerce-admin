import { describe, expect, it } from "vitest";

import {
  buildSupportMessage,
  deviceLabel,
  normalizeSupportNumber,
  pageAddress,
  SUPPORT_URL_LIMIT,
  type SupportContext,
  supportLink,
} from "../message";

const CONTEXT: SupportContext = {
  shopName: "Kopi Senja",
  shopId: "0f3c9a12-7b44-4c1e-9d55-aa01bb02cc03",
  page: "https://admin.omza.test/pesanan/abc",
  time: "22 Des 2026 14.07 WIB",
  device: "Chrome di Android, layar 390px",
  version: "1.4.0",
  reporter: "budi",
};

describe("buildSupportMessage", () => {
  it("writes every line in the SOP order, with the level from the kind", () => {
    const text = buildSupportMessage(
      { kind: "high", affected: "some", story: "Ongkir tidak muncul", orderNumber: "ORD-12" },
      CONTEXT
    );
    expect(text).toBe(
      [
        "[Bantuan Omza] Tingkat: Tinggi",
        "Toko: Kopi Senja (0f3c9a12)",
        "Terdampak: Sebagian pembeli",
        "Kejadian: Ongkir tidak muncul",
        "Nomor pesanan: ORD-12",
        "Halaman: https://admin.omza.test/pesanan/abc",
        "Waktu: 22 Des 2026 14.07 WIB",
        "Perangkat: Chrome di Android, layar 390px",
        "Versi admin: 1.4.0",
        "Pelapor: budi",
      ].join("\n")
    );
  });

  it("maps each kind to its level", () => {
    const level = (kind: "critical" | "high" | "normal") =>
      buildSupportMessage({ kind, affected: "all", story: "x", orderNumber: "" }, CONTEXT).split(
        "\n"
      )[0];
    expect(level("critical")).toBe("[Bantuan Omza] Tingkat: Kritis");
    expect(level("high")).toBe("[Bantuan Omza] Tingkat: Tinggi");
    expect(level("normal")).toBe("[Bantuan Omza] Tingkat: Biasa");
  });

  it("leaves out who is affected for a question, and writes - for no order number", () => {
    const text = buildSupportMessage(
      { kind: "normal", affected: "all", story: "Cara ganti logo?", orderNumber: "  " },
      CONTEXT
    );
    expect(text).not.toContain("Terdampak");
    expect(text).toContain("Nomor pesanan: -");
  });

  it("writes '-' for a shop without a name or id", () => {
    const text = buildSupportMessage(
      { kind: "normal", affected: "all", story: "x", orderNumber: "" },
      { ...CONTEXT, shopName: null, shopId: null }
    );
    expect(text).toContain("Toko: -");
  });

  it("keeps the story's line breaks and trims its ends", () => {
    const text = buildSupportMessage(
      { kind: "critical", affected: "admin", story: "  baris satu\nbaris dua  ", orderNumber: "" },
      CONTEXT
    );
    expect(text).toContain("Terdampak: Hanya saya di admin");
    expect(text).toContain("Kejadian: baris satu\nbaris dua\n");
  });
});

describe("supportLink", () => {
  it("opens WhatsApp to the number with the message", () => {
    expect(supportLink("6281234567890", "Halo\nToko: A&B")).toBe(
      "https://wa.me/6281234567890?text=Halo%0AToko%3A%20A%26B"
    );
  });
});

describe("buildSupportMessage under the URL limit", () => {
  it("cuts a long story with an ellipsis so the link stays under the limit", () => {
    const story = "pesanan tidak masuk ".repeat(400);
    const input = { kind: "high" as const, affected: "all" as const, story, orderNumber: "" };
    const text = buildSupportMessage(input, CONTEXT, "6281234567890");
    const link = supportLink("6281234567890", text);
    expect(link.length).toBeLessThanOrEqual(SUPPORT_URL_LIMIT);
    expect(text).toContain("…\nNomor pesanan: -");
    expect(text).toContain("Pelapor: budi");
  });

  it("leaves a short story whole", () => {
    const input = {
      kind: "high" as const,
      affected: "all" as const,
      story: "pendek",
      orderNumber: "",
    };
    expect(buildSupportMessage(input, CONTEXT, "6281234567890")).toContain("Kejadian: pendek\n");
  });
});

describe("normalizeSupportNumber", () => {
  it("accepts Indonesian numbers in common spellings", () => {
    expect(normalizeSupportNumber("6281234567890")).toBe("6281234567890");
    expect(normalizeSupportNumber("+62 812-3456-7890")).toBe("6281234567890");
  });

  it("refuses anything that would make a broken link", () => {
    expect(normalizeSupportNumber("081234567890")).toBeNull();
    expect(normalizeSupportNumber("62812")).toBeNull();
    expect(normalizeSupportNumber("62abc4567890")).toBeNull();
    expect(normalizeSupportNumber("")).toBeNull();
    expect(normalizeSupportNumber(undefined)).toBeNull();
  });
});

describe("pageAddress", () => {
  it("drops the query and the hash", () => {
    expect(pageAddress("https://admin.test/pesanan?q=budi&page=2#top")).toBe(
      "https://admin.test/pesanan"
    );
  });
});

describe("deviceLabel", () => {
  const UA = {
    androidChrome:
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
    iphoneSafari:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    iphoneChrome:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
    macSafari:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    windowsEdge:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0",
    linuxFirefox: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
    samsung:
      "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36",
    opera:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 OPR/115.0",
  };

  it("names the browser and the system", () => {
    expect(deviceLabel(UA.androidChrome, 390)).toBe("Chrome di Android, layar 390px");
    expect(deviceLabel(UA.iphoneSafari, 390)).toBe("Safari di iOS, layar 390px");
    expect(deviceLabel(UA.iphoneChrome, 390)).toBe("Chrome di iOS, layar 390px");
    expect(deviceLabel(UA.macSafari, 1440)).toBe("Safari di macOS, layar 1440px");
    expect(deviceLabel(UA.windowsEdge, 1920)).toBe("Edge di Windows, layar 1920px");
    expect(deviceLabel(UA.linuxFirefox, 1280)).toBe("Firefox di Linux, layar 1280px");
    expect(deviceLabel(UA.samsung, 412)).toBe("Samsung Internet di Android, layar 412px");
    expect(deviceLabel(UA.opera, 1366)).toBe("Opera di Windows, layar 1366px");
  });

  it("says what it does not know", () => {
    expect(deviceLabel("curl/8.0", 800)).toBe("Peramban lain di sistem lain, layar 800px");
  });
});
