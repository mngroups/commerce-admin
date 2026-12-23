import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import type { FaqRow } from "../../schema";
import { FaqEditor } from "../faq-editor";

function Harness({
  initial = [],
  max = 3,
  disabled,
  seen,
}: {
  initial?: FaqRow[];
  max?: number;
  disabled?: boolean;
  seen?: (items: FaqRow[]) => void;
}) {
  const [items, setItems] = useState(initial);
  return (
    <FaqEditor
      label="FAQ"
      items={items}
      max={max}
      disabled={disabled}
      errors={[{ question: "Tulis pertanyaannya" }]}
      onChange={(next) => {
        setItems(next);
        seen?.(next);
      }}
    />
  );
}

const rows = (...q: string[]): FaqRow[] =>
  q.map((question) => ({ question, answer: `a-${question}` }));
const questions = () =>
  screen.getAllByLabelText(/^Pertanyaan \d/).map((el) => (el as HTMLInputElement).value);

describe("FaqEditor", () => {
  it("adds until the maximum and then disables adding", async () => {
    render(<Harness />);
    const add = screen.getByRole("button", { name: "Tambah pertanyaan" });
    expect(screen.getByText("Belum ada pertanyaan.")).toBeInTheDocument();
    await userEvent.click(add);
    await userEvent.click(add);
    await userEvent.click(add);
    expect(screen.getByText("3/3")).toBeInTheDocument();
    expect(add).toBeDisabled();
  });

  it("types into a row and counts characters", async () => {
    let last: FaqRow[] = [];
    render(<Harness initial={rows("x")} seen={(i) => (last = i)} />);
    await userEvent.type(screen.getByLabelText("Jawaban 1"), "!");
    expect(last[0]).toEqual({ question: "x", answer: "a-x!" });
    expect(screen.getByText("4/1000")).toBeInTheDocument();
  });

  it("deletes a row", async () => {
    render(<Harness initial={rows("a", "b", "c")} />);
    await userEvent.click(screen.getByRole("button", { name: "Hapus pertanyaan 2" }));
    expect(questions()).toEqual(["a", "c"]);
  });

  it("moves a row up and down, with the ends disabled", async () => {
    render(<Harness initial={rows("a", "b", "c")} />);
    expect(screen.getByRole("button", { name: "Naikkan pertanyaan 1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Turunkan pertanyaan 3" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Turunkan pertanyaan 1" }));
    expect(questions()).toEqual(["b", "a", "c"]);
    await userEvent.click(screen.getByRole("button", { name: "Naikkan pertanyaan 3" }));
    expect(questions()).toEqual(["b", "c", "a"]);
  });

  it("shows row errors and disables everything when disabled", () => {
    render(<Harness initial={rows("a")} disabled />);
    expect(screen.getByRole("alert")).toHaveTextContent("Tulis pertanyaannya");
    expect(screen.getByLabelText("Pertanyaan 1")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hapus pertanyaan 1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Tambah pertanyaan" })).toBeDisabled();
  });
});
