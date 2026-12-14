import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const queue = {
  items: {} as Record<string, unknown>,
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
const presignMediaAction = vi.fn();
vi.mock("@/features/products/actions/products.actions", () => ({ presignMediaAction }));

const { MediaField } = await import("../media-field");

const user = userEvent.setup();
const KEY = "uploads/33333333-3333-4333-8333-333333333333/logo.png";

describe("MediaField", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queue.items = {};
    URL.createObjectURL = vi.fn(() => "blob:logo");
    URL.revokeObjectURL = vi.fn();
  });

  it("uploads a picked image and hands back its key", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<MediaField label="Logo" onChange={onChange} />);
    const file = new File(["x"], "logo.png", { type: "image/png" });
    await user.upload(screen.getByTestId("media-logo-input"), file);
    expect(queue.sync).toHaveBeenCalledWith([file]);
    queue.items = { k: { key: "k", file, status: "done", progress: 1, uploadId: KEY } };
    rerender(<MediaField label="Logo" onChange={onChange} />);
    expect(onChange).toHaveBeenCalledWith(KEY);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(queue.reset).toHaveBeenCalled();
  });

  it("presigns through the media action", async () => {
    render(<MediaField label="Logo" onChange={vi.fn()} />);
    presignMediaAction.mockResolvedValue({ ok: true, data: { uploadId: KEY, url: "https://s3" } });
    await expect(presign?.(new File(["x"], "a.png", { type: "image/png" }))).resolves.toEqual({
      uploadId: KEY,
      url: "https://s3",
    });
    expect(presignMediaAction).toHaveBeenCalledWith({ name: "a.png", type: "image/png", size: 1 });
  });

  it("shows the saved image and removes it", async () => {
    const onChange = vi.fn();
    render(<MediaField label="Logo" value={KEY} url="https://cdn/logo.png" onChange={onChange} />);
    expect(screen.getByRole("img", { name: "Logo" })).toHaveAttribute(
      "src",
      "https://cdn/logo.png"
    );
    await user.click(screen.getByRole("button", { name: "Hapus gambar" }));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });
});
