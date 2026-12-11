import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { readPage, writeParams } from "@/lib/url-params";

import { DetailButton } from "../detail-button";
import { ListFilters } from "../list-filters";
import { ListEmpty, ListError } from "../list-states";

describe("url params", () => {
  beforeEach(() => window.history.replaceState(null, "", "/produk?modal=x&page=3"));

  it("writes and clears params without touching others", () => {
    writeParams({ search: "kaos", page: undefined, status: "" });
    expect(window.location.search).toBe("?modal=x&search=kaos");
  });

  it("drops the query string when nothing is left", () => {
    window.history.replaceState(null, "", "/produk?page=2");
    writeParams({ page: undefined });
    expect(window.location.href).toMatch(/\/produk$/);
  });

  it("reads a positive page number", () => {
    expect(readPage(new URLSearchParams("page=3"))).toBe(3);
    expect(readPage(new URLSearchParams("page=-1"))).toBe(1);
    expect(readPage(new URLSearchParams("page=abc"))).toBe(1);
    expect(readPage(new URLSearchParams(""))).toBe(1);
  });
});

describe("DetailButton", () => {
  it("links to the record with an accessible name", () => {
    render(<DetailButton href="/produk/p1" label="Kaos Polos" />);
    const link = screen.getByRole("link", { name: "Lihat detail Kaos Polos" });
    expect(link).toHaveAttribute("href", "/produk/p1");
    expect(link).toHaveTextContent("Lihat detail");
  });
});

describe("list states", () => {
  it("retries after an error", async () => {
    const onRetry = vi.fn();
    render(<ListError message="Gagal memuat produk" onRetry={onRetry} />);
    expect(screen.getByText("Gagal memuat produk")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("shows an empty message with an optional action", () => {
    render(
      <ListEmpty message="Belum ada produk">
        <span>aksi</span>
      </ListEmpty>
    );
    expect(screen.getByText("Belum ada produk")).toBeInTheDocument();
    expect(screen.getByText("aksi")).toBeInTheDocument();
  });
});

describe("ListEmpty for a search", () => {
  it("says hello when the search is Monexa", () => {
    render(<ListEmpty message="Tidak ada produk yang cocok" search="monexa" />);
    expect(screen.getByRole("img", { name: "Monexa" })).toBeInTheDocument();
    expect(screen.queryByText("Tidak ada produk yang cocok")).not.toBeInTheDocument();
  });

  it("keeps the message for any other search", () => {
    render(<ListEmpty message="Tidak ada produk yang cocok" search="kaos" />);
    expect(screen.getByText("Tidak ada produk yang cocok")).toBeInTheDocument();
  });
});

describe("ListFilters", () => {
  const STATUS = {
    name: "status",
    label: "Status",
    allLabel: "Semua status",
    options: [
      { value: "active", label: "Aktif" },
      { value: "draft", label: "Draf" },
    ],
  };

  it("reports a chosen option, and undefined for all", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ListFilters
        searchLabel="Cari"
        values={{ search: "", status: undefined }}
        selects={[STATUS]}
        onChange={onChange}
      />
    );
    await userEvent.click(screen.getByRole("combobox", { name: /status/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Draf" }));
    expect(onChange).toHaveBeenCalledWith({ status: "draft" });

    rerender(
      <ListFilters
        searchLabel="Cari"
        values={{ search: "", status: "draft" }}
        selects={[STATUS]}
        onChange={onChange}
      />
    );
    await userEvent.click(screen.getByRole("combobox", { name: /status/i }));
    await userEvent.click(await screen.findByRole("option", { name: "Semua status" }));
    expect(onChange).toHaveBeenLastCalledWith({ status: undefined });
  });

  it("debounces typed search", async () => {
    const onChange = vi.fn();
    render(
      <ListFilters searchLabel="Cari" values={{ search: "" }} selects={[]} onChange={onChange} />
    );
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "kaos" } });
    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ search: "kaos" }), {
      timeout: 1000,
    });
  });

  it("caps the search at the API's 100 characters", async () => {
    const onChange = vi.fn();
    render(
      <ListFilters searchLabel="Cari" values={{ search: "" }} selects={[]} onChange={onChange} />
    );
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "a".repeat(120) } });
    expect(screen.getByRole("searchbox")).toHaveValue("a".repeat(100));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ search: "a".repeat(100) }), {
      timeout: 1000,
    });
  });

  it("follows a search changed from outside without reporting it", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ListFilters searchLabel="Cari" values={{ search: "abc" }} selects={[]} onChange={onChange} />
    );
    rerender(
      <ListFilters searchLabel="Cari" values={{ search: "" }} selects={[]} onChange={onChange} />
    );
    await waitFor(() => expect(screen.getByRole("searchbox")).toHaveValue(""));
    await new Promise((r) => setTimeout(r, 400));
    expect(onChange).not.toHaveBeenCalled();
  });
});
