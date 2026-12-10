import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { waitForModalClosed } from "@/test-utils/modal";
import { ok } from "@/test-utils/query";
import { renderShop } from "@/test-utils/render-shop";

import type { Product } from "../../schema";

const actions = {
  presignMediaAction: vi.fn(),
  addMediaAction: vi.fn(),
  reorderMediaAction: vi.fn(),
  deleteMediaAction: vi.fn(),
};
vi.mock("../../actions/products.actions", () => actions);

const queue = {
  items: {},
  sync: vi.fn(),
  uploadAll: vi.fn(),
  retry: vi.fn(),
  cancel: vi.fn(),
  reset: vi.fn(),
  isUploading: false,
  hasErrors: false,
};
let presign: ((file: File) => Promise<unknown>) | undefined;
vi.mock("@mono/hooks/upload", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@mono/hooks/upload")>()),
  useUploadQueue: (options: { presign: (file: File) => Promise<unknown> }) => {
    presign = options.presign;
    return queue;
  },
}));

const { ProductMedia } = await import("../product-media");

const PRODUCT = {
  id: "p1",
  name: "Kaos",
  media: [
    { id: "m1", s3_key: "uploads/a/1.png", alt: "", position: 0, url: "https://cdn/1.png" },
    { id: "m2", s3_key: "uploads/b/2.png", alt: "", position: 1, url: "https://cdn/2.png" },
  ],
} as unknown as Product;

const user = userEvent.setup({ pointerEventsCheck: 0 });

describe("ProductMedia", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the photos in order, the first as the main one", () => {
    renderShop(<ProductMedia product={PRODUCT} />);
    const images = screen.getAllByRole("img");
    expect(images.map((i) => i.getAttribute("src"))).toEqual([
      "https://cdn/1.png",
      "https://cdn/2.png",
    ]);
    expect(screen.getByText("Utama")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Jadikan utama foto 1" })).not.toBeInTheDocument();
  });

  it("presigns through the Server Action", async () => {
    actions.presignMediaAction.mockResolvedValue(
      ok({ uploadId: "uploads/x/a.png", url: "https://s3" })
    );
    renderShop(<ProductMedia product={PRODUCT} />);
    const file = new File(["x"], "a.png", { type: "image/png" });
    expect(await presign?.(file)).toEqual({ uploadId: "uploads/x/a.png", url: "https://s3" });
    expect(actions.presignMediaAction).toHaveBeenCalledWith({
      name: "a.png",
      type: "image/png",
      size: 1,
    });
  });

  it("attaches every uploaded file by its s3 key", async () => {
    queue.uploadAll.mockResolvedValue([
      { file: new File(["x"], "a.png"), uploadId: "uploads/x/a.png" },
      { file: new File(["y"], "b.png"), uploadId: "uploads/y/b.png" },
    ]);
    actions.addMediaAction.mockResolvedValue(ok(PRODUCT));
    renderShop(<ProductMedia product={PRODUCT} />);
    await user.upload(
      screen.getByTestId("product-media-input"),
      new File(["x"], "a.png", { type: "image/png" })
    );
    await user.click(screen.getByRole("button", { name: "Unggah foto" }));
    await waitFor(() => expect(actions.addMediaAction).toHaveBeenCalledTimes(2));
    expect(actions.addMediaAction).toHaveBeenNthCalledWith(1, "p1", {
      s3_key: "uploads/x/a.png",
      alt: "",
    });
    expect(actions.addMediaAction).toHaveBeenNthCalledWith(2, "p1", {
      s3_key: "uploads/y/b.png",
      alt: "",
    });
    expect(queue.reset).toHaveBeenCalled();
    expect(await screen.findByText("Foto ditambahkan")).toBeInTheDocument();
  });

  it("keeps the files when an upload fails", async () => {
    queue.uploadAll.mockRejectedValue(new Error("network"));
    renderShop(<ProductMedia product={PRODUCT} />);
    await user.upload(
      screen.getByTestId("product-media-input"),
      new File(["x"], "a.png", { type: "image/png" })
    );
    await user.click(screen.getByRole("button", { name: "Unggah foto" }));
    await waitFor(() => expect(queue.uploadAll).toHaveBeenCalled());
    expect(actions.addMediaAction).not.toHaveBeenCalled();
    expect(queue.reset).not.toHaveBeenCalled();
  });

  it("makes a photo the main one", async () => {
    actions.reorderMediaAction.mockResolvedValue(ok(PRODUCT));
    renderShop(<ProductMedia product={PRODUCT} />);
    await user.click(screen.getByRole("button", { name: "Jadikan utama foto 2" }));
    await waitFor(() =>
      expect(actions.reorderMediaAction).toHaveBeenCalledWith("p1", ["m2", "m1"])
    );
  });

  it("deletes a photo after confirmation", async () => {
    actions.deleteMediaAction.mockResolvedValue(ok(PRODUCT));
    renderShop(<ProductMedia product={PRODUCT} />);
    await user.click(screen.getByRole("button", { name: "Hapus foto 1" }));
    await user.click(await screen.findByRole("button", { name: "Hapus foto" }));
    await waitFor(() => expect(actions.deleteMediaAction).toHaveBeenCalledWith("p1", "m1"));
    await waitForModalClosed();
  });

  it("says so when there are no photos", () => {
    renderShop(<ProductMedia product={{ ...PRODUCT, media: [] }} />);
    expect(screen.getByText("Belum ada foto")).toBeInTheDocument();
  });
});
