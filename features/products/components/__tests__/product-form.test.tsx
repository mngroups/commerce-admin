import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { OPEN_PLAN, SHOP_PLAN } from "@/test-utils/fixtures/plan";
import { waitForModalClosed } from "@/test-utils/modal";
import { fail, ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

import type { Product } from "../../schema";

const actions = {
  createProductAction: vi.fn(),
  updateProductAction: vi.fn(),
  replaceVariantsAction: vi.fn(),
  adjustStockAction: vi.fn(),
};
vi.mock("../../actions/products.actions", () => actions);
vi.mock("@/features/categories/actions/categories.actions", () => ({
  listCategoriesAction: vi.fn(async () => [
    { id: "c1", slug: "atasan", name: "Atasan", position: 0 },
  ]),
}));

const getShopPlanAction = vi.fn(async () => OPEN_PLAN);
vi.mock("@/features/plan/actions/plan.actions", () => ({
  getShopPlanAction,
  getStaffUsageAction: vi.fn(),
}));

vi.mock("../../actions/platform-categories.actions", () => ({
  listPlatformCategoriesAction: vi.fn(async () => [
    { id: "m1", slug: "fashion", name: "Fashion", parent_id: null },
    { id: "m2", slug: "pakaian-wanita", name: "Pakaian wanita", parent_id: "m1" },
    { id: "m3", slug: "lainnya", name: "Lainnya", parent_id: null },
  ]),
}));

const { ProductForm } = await import("../product-form");

const PRODUCT: Product = {
  id: "p1",
  slug: "kaos",
  name: "Kaos Polos",
  description: "Katun",
  category_id: null,
  platform_category_id: null,
  status: "active",
  variants: [
    {
      id: "v1",
      sku: "KAOS-M",
      options: { Ukuran: "M" },
      price: 75000,
      compare_at_price: null,
      weight_grams: 200,
      track_stock: true,
      on_hand: 10,
      reserved: 2,
    },
    {
      id: "v2",
      sku: "KAOS-L",
      options: { Ukuran: "L" },
      price: 80000,
      compare_at_price: 90000,
      weight_grams: 220,
      track_stock: true,
      on_hand: 4,
      reserved: 0,
    },
  ],
  media: [],
  seo_title: null,
  seo_description: null,
  faq: [],
  created_at: "2026-12-10T00:00:00Z",
  updated_at: "2026-12-10T00:00:00Z",
};

const user = userEvent.setup({ pointerEventsCheck: 0 });
const row = (n: number) => within(screen.getByRole("group", { name: `Varian ${n}` }));
const field = (scope: ReturnType<typeof within> | typeof screen, name: string) =>
  scope.getByRole("textbox", { name });
/** Matches a paragraph whose text, across its spans, is exactly `text`. */
const byText = (text: string) => (_: string, el: Element | null) =>
  el?.tagName === "P" && el.textContent === text;
const save = () => screen.getByRole("button", { name: "Simpan" });

async function fillSimple() {
  await user.type(field(screen, "Nama produk"), "Kaos Polos");
  await user.type(field(row(1), "SKU"), "KAOS-1");
  await user.type(field(row(1), "Harga"), "75.000");
  await user.type(field(row(1), "Berat (gram)"), "200");
  await user.type(field(row(1), "Stok awal"), "10");
}

describe("ProductForm (create)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopPlanAction.mockResolvedValue(OPEN_PLAN);
  });

  it("creates a simple product and opens it", async () => {
    actions.createProductAction.mockResolvedValue(ok({ ...PRODUCT, id: "p9" }));
    renderShop(<ProductForm mode="create" />);
    await fillSimple();
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.createProductAction).toHaveBeenCalledWith({
        name: "Kaos Polos",
        description: "",
        category_id: null,
        platform_category_id: null,
        status: "draft",
        seo_title: null,
        seo_description: null,
        faq: [],
        variants: [
          {
            sku: "KAOS-1",
            options: {},
            price: 75000,
            compare_at_price: null,
            weight_grams: 200,
            track_stock: true,
            initial_stock: 10,
          },
        ],
      })
    );
    await waitFor(() => expect(useRouter().push).toHaveBeenCalledWith("/produk/p9"));
    expect(await screen.findByText("Produk disimpan")).toBeInTheDocument();
  });

  it("sends option values per variant", async () => {
    actions.createProductAction.mockResolvedValue(ok({ ...PRODUCT, id: "p9" }));
    renderShop(<ProductForm mode="create" />);
    await user.click(screen.getByRole("button", { name: "Tambah opsi" }));
    await user.type(field(screen, "Nama opsi 1"), "Ukuran");
    await fillSimple();
    await user.type(field(row(1), "Ukuran"), "M");
    await user.click(screen.getByRole("button", { name: "Tambah varian" }));
    await user.type(field(row(2), "Ukuran"), "L");
    await user.type(field(row(2), "SKU"), "KAOS-2");
    await user.type(field(row(2), "Harga"), "80000");
    await user.type(field(row(2), "Berat (gram)"), "200");
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() => expect(actions.createProductAction).toHaveBeenCalled());
    const body = actions.createProductAction.mock.calls[0][0];
    expect(body.variants.map((v: { options: object }) => v.options)).toEqual([
      { Ukuran: "M" },
      { Ukuran: "L" },
    ]);
    expect(body.variants[1].initial_stock).toBe(0);
  });

  it("rejects duplicate SKUs", async () => {
    renderShop(<ProductForm mode="create" />);
    await fillSimple();
    await user.click(screen.getByRole("button", { name: "Tambah varian" }));
    await user.type(field(row(2), "SKU"), "kaos-1");
    await user.type(field(row(2), "Harga"), "80000");
    await user.type(field(row(2), "Berat (gram)"), "200");
    expect(await screen.findByText("SKU tidak boleh sama")).toBeInTheDocument();
    expect(save()).toBeDisabled();
  });

  it("guides the seller through three labelled steps", () => {
    renderShop(<ProductForm mode="create" />);
    for (const name of ["Informasi produk", "Opsi varian", "Harga, berat & stok"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    expect(
      screen.getByText("Nama dan deskripsi yang dilihat pembeli di toko.")
    ).toBeInTheDocument();
    expect(
      screen.getByText("Harga coret opsional, tampil dicoret di toko. Berat dipakai untuk ongkir.")
    ).toBeInTheDocument();
  });

  it("groups thousands as the seller types; a decimal cannot be typed", async () => {
    renderShop(<ProductForm mode="create" />);
    await user.type(field(row(1), "Harga"), "150000");
    expect(field(row(1), "Harga")).toHaveValue("150.000");
    await user.type(field(row(1), "Harga coret"), "12,5");
    expect(field(row(1), "Harga coret")).toHaveValue("125");
    await user.type(field(row(1), "Berat (gram)"), "1200");
    expect(field(row(1), "Berat (gram)")).toHaveValue("1.200");
    await user.type(field(row(1), "Stok awal"), "1500");
    expect(field(row(1), "Stok awal")).toHaveValue("1.500");
  });

  it("toasts the API's refusal as-is", async () => {
    actions.createProductAction.mockResolvedValue(fail("SKU KAOS-1 sudah dipakai", 409));
    renderShop(<ProductForm mode="create" />);
    await fillSimple();
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    expect(await screen.findByText("SKU KAOS-1 sudah dipakai")).toBeInTheDocument();
    expect(useRouter().push).not.toHaveBeenCalled();
  });
});

describe("ProductForm mall category", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists child categories under their parent and sends the pick", async () => {
    actions.createProductAction.mockResolvedValue(ok({ ...PRODUCT, id: "p9" }));
    renderShop(<ProductForm mode="create" />);
    await fillSimple();
    expect(
      screen.getByText("Pilih kategori agar produk aktif tampil di mall Omza.")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("combobox", { name: /kategori mall/i }));
    expect(await screen.findByRole("option", { name: "Tidak tampil di mall" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Fashion" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Lainnya" })).toBeInTheDocument();
    await user.click(screen.getByRole("option", { name: "Fashion › Pakaian wanita" }));
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.createProductAction).toHaveBeenCalledWith(
        expect.objectContaining({ platform_category_id: "m2" })
      )
    );
  });

  it("patches only the mall category when it alone changes, and can clear it", async () => {
    actions.updateProductAction.mockResolvedValue(ok({ ...PRODUCT, platform_category_id: null }));
    renderShop(<ProductForm mode="edit" product={{ ...PRODUCT, platform_category_id: "m2" }} />);
    await user.click(screen.getByRole("combobox", { name: /kategori mall/i }));
    await user.click(await screen.findByRole("option", { name: "Tidak tampil di mall" }));
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.updateProductAction).toHaveBeenCalledWith("p1", { platform_category_id: null })
    );
  });

  it("is absent in a single-shop deployment", () => {
    renderShop(<ProductForm mode="create" />, { singleShop: true });
    expect(screen.queryByRole("combobox", { name: /kategori mall/i })).not.toBeInTheDocument();
  });
});

describe("ProductForm (edit)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("prefills the product and shows stock read-only", () => {
    renderShop(<ProductForm mode="edit" product={PRODUCT} />);
    expect(field(screen, "Nama produk")).toHaveValue("Kaos Polos");
    expect(field(screen, "Nama opsi 1")).toHaveValue("Ukuran");
    expect(field(row(1), "Harga")).toHaveValue("75.000");
    expect(field(row(2), "Harga coret")).toHaveValue("90.000");
    expect(row(1).getByText(byText("Tersedia 8 · dipesan 2 · fisik 10"))).toBeInTheDocument();
    expect(row(2).getByText(byText("Tersedia 4 · dipesan 0 · fisik 4"))).toBeInTheDocument();
    expect(row(1).queryByRole("textbox", { name: "Stok awal" })).not.toBeInTheDocument();
  });

  it("adjusts a saved variant's stock from its row, without submitting the form", async () => {
    actions.adjustStockAction.mockResolvedValue(
      ok({ variant_id: "v2", on_hand: 9, reserved: 0, available: 9 })
    );
    renderShop(<ProductForm mode="edit" product={PRODUCT} />);
    expect(row(1).getByRole("link", { name: "Riwayat stok KAOS-M" })).toHaveAttribute(
      "href",
      "/riwayat-stok?variant_id=v1"
    );
    await user.click(row(2).getByRole("button", { name: "Atur stok KAOS-L" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText("KAOS-L · fisik 4")).toBeInTheDocument();
    await user.type(dialog.getByRole("textbox", { name: "Jumlah" }), "5");
    await user.click(dialog.getByRole("button", { name: "Simpan" }));
    await waitFor(() =>
      expect(actions.adjustStockAction).toHaveBeenCalledWith({
        variant_id: "v2",
        type: "receive",
        qty: 5,
      })
    );
    expect(actions.updateProductAction).not.toHaveBeenCalled();
    expect(actions.replaceVariantsAction).not.toHaveBeenCalled();
  });

  it("offers no stock adjustment for an untracked variant", () => {
    const untracked = {
      ...PRODUCT,
      variants: [{ ...PRODUCT.variants[0]!, track_stock: false }],
    };
    renderShop(<ProductForm mode="edit" product={untracked} />);
    expect(row(1).getByText("Stok tidak dilacak")).toBeInTheDocument();
    expect(row(1).queryByRole("button", { name: /Atur stok/ })).not.toBeInTheDocument();
  });

  it("saves a name change without touching the variants", async () => {
    actions.updateProductAction.mockResolvedValue(ok({ ...PRODUCT, name: "Kaos Premium" }));
    renderShop(<ProductForm mode="edit" product={PRODUCT} />);
    await user.clear(field(screen, "Nama produk"));
    await user.type(field(screen, "Nama produk"), "Kaos Premium");
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.updateProductAction).toHaveBeenCalledWith("p1", { name: "Kaos Premium" })
    );
    expect(actions.replaceVariantsAction).not.toHaveBeenCalled();
    expect(await screen.findByText("Produk disimpan")).toBeInTheDocument();
  });

  it("confirms removing a saved variant, then sends the rest with their ids", async () => {
    actions.replaceVariantsAction.mockResolvedValue(ok(PRODUCT));
    renderShop(<ProductForm mode="edit" product={PRODUCT} />);
    await user.click(screen.getByRole("button", { name: "Hapus varian 2" }));
    expect(
      await screen.findByText("Varian ini tidak akan dijual lagi. Lanjutkan?")
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hapus varian" }));
    await waitForModalClosed();
    expect(screen.queryByRole("group", { name: "Varian 2", hidden: true })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Simpan", hidden: true }));
    await waitFor(() =>
      expect(actions.replaceVariantsAction).toHaveBeenCalledWith("p1", [
        {
          id: "v1",
          sku: "KAOS-M",
          options: { Ukuran: "M" },
          price: 75000,
          compare_at_price: null,
          weight_grams: 200,
          track_stock: true,
        },
      ])
    );
    expect(actions.updateProductAction).not.toHaveBeenCalled();
  });

  it("keeps a variant when removal is cancelled", async () => {
    renderShop(<ProductForm mode="edit" product={PRODUCT} />);
    await user.click(screen.getByRole("button", { name: "Hapus varian 2" }));
    await user.click(await screen.findByRole("button", { name: "Batal" }));
    await waitForModalClosed();
    expect(screen.getByRole("group", { name: "Varian 2", hidden: true })).toBeInTheDocument();
  });
});

describe("ProductForm SEO", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopPlanAction.mockResolvedValue(OPEN_PLAN);
  });

  it("shows the automatic values as placeholders and counts characters", async () => {
    renderShop(<ProductForm mode="create" />);
    expect(screen.getByRole("heading", { name: "SEO" })).toBeInTheDocument();
    const title = field(screen, "Judul SEO");
    const description = field(screen, "Deskripsi SEO");
    expect(title).toHaveAttribute("placeholder", "Nama produk");
    await user.type(field(screen, "Nama produk"), "Kaos Polos");
    await user.type(field(screen, "Deskripsi"), "Katun   combed\n30s");
    expect(title).toHaveAttribute("placeholder", "Kaos Polos");
    expect(description).toHaveAttribute("placeholder", "Katun combed 30s");
    expect(screen.getByText("0/70")).toBeInTheDocument();
    expect(screen.getByText("0/160")).toBeInTheDocument();
    await user.type(title, "Kaos polos murah");
    expect(screen.getByText("16/70")).toBeInTheDocument();
    await user.type(title, "x".repeat(60));
    expect(await screen.findByText("Maksimal 70 karakter")).toBeInTheDocument();
    expect(screen.getByText("76/70")).toHaveClass("text-destructive");
  });

  it("creates with the typed SEO title and an empty description as null", async () => {
    actions.createProductAction.mockResolvedValue(ok({ ...PRODUCT, id: "p9" }));
    renderShop(<ProductForm mode="create" />);
    await fillSimple();
    await user.type(field(screen, "Judul SEO"), "  Kaos Polos Katun  ");
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.createProductAction).toHaveBeenCalledWith(
        expect.objectContaining({ seo_title: "Kaos Polos Katun", seo_description: null })
      )
    );
  });

  it("patches only the SEO field that changed, and clears it as null", async () => {
    const saved = { ...PRODUCT, seo_title: "Lama", seo_description: "Deskripsi lama" };
    actions.updateProductAction.mockResolvedValue(ok({ ...saved, seo_description: null }));
    renderShop(<ProductForm mode="edit" product={saved} />);
    expect(field(screen, "Judul SEO")).toHaveValue("Lama");
    await user.clear(field(screen, "Deskripsi SEO"));
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.updateProductAction).toHaveBeenCalledWith("p1", { seo_description: null })
    );
  });

  it("is locked with the plan upsell on a plan without seo_overrides", async () => {
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    renderShop(<ProductForm mode="create" />);
    expect(
      await screen.findByText(
        "SEO per produk tidak termasuk paket Omza Mulai. Tersedia di paket Omza Tumbuh."
      )
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Lihat paket" })[0]).toHaveAttribute(
      "href",
      "/pengaturan/paket"
    );
    expect(field(screen, "Judul SEO")).toBeDisabled();
    expect(field(screen, "Deskripsi SEO")).toBeDisabled();
  });
});

describe("ProductForm FAQ", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getShopPlanAction.mockResolvedValue(OPEN_PLAN);
  });

  it("adds, fills and saves FAQ items with the create body", async () => {
    actions.createProductAction.mockResolvedValue(ok({ ...PRODUCT, id: "p9" }));
    renderShop(<ProductForm mode="create" />);
    expect(screen.getByRole("heading", { name: "FAQ produk" })).toBeInTheDocument();
    await fillSimple();
    await user.click(screen.getByRole("button", { name: "Tambah pertanyaan" }));
    await user.type(field(screen, "Pertanyaan 1"), "  Bahannya apa?  ");
    await user.type(field(screen, "Jawaban 1"), "Katun combed 30s");
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.createProductAction).toHaveBeenCalledWith(
        expect.objectContaining({
          faq: [{ question: "Bahannya apa?", answer: "Katun combed 30s" }],
        })
      )
    );
  });

  it("flags a half-filled item and stops at ten items", async () => {
    renderShop(<ProductForm mode="create" />);
    await fillSimple();
    const add = screen.getByRole("button", { name: "Tambah pertanyaan" });
    await user.click(add);
    await user.type(field(screen, "Pertanyaan 1"), "Bahannya apa?");
    expect(await screen.findByText("Tulis jawabannya")).toBeInTheDocument();
    await waitFor(() => expect(save()).toBeDisabled());
    for (let i = 0; i < 9; i++) await user.click(add);
    expect(screen.getByText("10/10")).toBeInTheDocument();
    expect(add).toBeDisabled();
  });

  it("patches only the FAQ when only it changed", async () => {
    const saved = { ...PRODUCT, faq: [{ question: "Satu?", answer: "A" }] };
    actions.updateProductAction.mockResolvedValue(ok(saved));
    renderShop(<ProductForm mode="edit" product={saved} />);
    expect(field(screen, "Pertanyaan 1")).toHaveValue("Satu?");
    await user.click(screen.getByRole("button", { name: "Hapus pertanyaan 1" }));
    await waitFor(() => expect(save()).toBeEnabled());
    await user.click(save());
    await waitFor(() =>
      expect(actions.updateProductAction).toHaveBeenCalledWith("p1", { faq: [] })
    );
  });

  it("is locked on Mulai and open on Tumbuh", async () => {
    getShopPlanAction.mockResolvedValue(SHOP_PLAN);
    const { unmount } = renderShop(<ProductForm mode="create" />);
    expect(
      await screen.findByText(/Info toko, FAQ & Dibaca AI tidak termasuk paket Omza Mulai/)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tambah pertanyaan" })).toBeDisabled();
    unmount();
    getShopPlanAction.mockResolvedValue(OPEN_PLAN);
    renderShop(<ProductForm mode="create" />);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Tambah pertanyaan" })).toBeEnabled()
    );
    expect(screen.queryByText(/laporan Dibaca AI tersedia/)).not.toBeInTheDocument();
  });
});
