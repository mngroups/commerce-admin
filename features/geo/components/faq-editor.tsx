"use client";

import { Button, Input, Label, Textarea } from "@mono/ui";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useId } from "react";

import { ANSWER_MAX, type FaqRow, moveItem, QUESTION_MAX } from "../schema";

const EMPTY: FaqRow = { question: "", answer: "" };

/**
 * An editable list of questions and answers: add (up to `max`), delete and move up or down.
 * Controlled; the form around it validates the rows.
 */
export function FaqEditor({
  label,
  items,
  onChange,
  max,
  disabled,
  errors,
}: {
  label: string;
  items: FaqRow[];
  onChange: (items: FaqRow[]) => void;
  max: number;
  disabled?: boolean;
  /** Messages by row index, from the form's validation. */
  errors?: ({ question?: string; answer?: string } | undefined)[];
}) {
  const uid = useId();
  const set = (i: number, patch: Partial<FaqRow>) =>
    onChange(items.map((item, j) => (j === i ? { ...item, ...patch } : item)));

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium">{label}</p>
        <p aria-live="polite" className="text-xs text-muted-foreground tabular-nums">
          {items.length}/{max}
        </p>
      </div>
      {items.length === 0 && <p className="text-sm text-muted-foreground">Belum ada pertanyaan.</p>}
      <ol className="space-y-3">
        {items.map((item, i) => {
          const n = i + 1;
          const err = errors?.[i];
          return (
            // Rows have no id and are reordered by index, so the index is their identity.
            <li key={i} className="space-y-2 rounded-xl border bg-background p-3">
              <div className="space-y-1">
                <Label htmlFor={`${uid}-q-${i}`}>{`Pertanyaan ${n}`}</Label>
                <Input
                  id={`${uid}-q-${i}`}
                  className="min-h-10"
                  value={item.question}
                  maxLength={QUESTION_MAX + 50}
                  disabled={disabled}
                  onChange={(e) => set(i, { question: e.target.value })}
                />
                <div className="flex items-start gap-2 text-xs">
                  <p role={err?.question ? "alert" : undefined} className="flex-1 text-destructive">
                    {err?.question}
                  </p>
                  <p
                    className={`ml-auto shrink-0 tabular-nums ${item.question.length > QUESTION_MAX ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {item.question.length}/{QUESTION_MAX}
                  </p>
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`${uid}-a-${i}`}>{`Jawaban ${n}`}</Label>
                <Textarea
                  id={`${uid}-a-${i}`}
                  rows={3}
                  className="min-h-20"
                  value={item.answer}
                  disabled={disabled}
                  onChange={(e) => set(i, { answer: e.target.value })}
                />
                <div className="flex items-start gap-2 text-xs">
                  <p role={err?.answer ? "alert" : undefined} className="flex-1 text-destructive">
                    {err?.answer}
                  </p>
                  <p
                    className={`ml-auto shrink-0 tabular-nums ${item.answer.length > ANSWER_MAX ? "text-destructive" : "text-muted-foreground"}`}
                  >
                    {item.answer.length}/{ANSWER_MAX}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-10"
                  aria-label={`Naikkan pertanyaan ${n}`}
                  disabled={disabled || i === 0}
                  onClick={() => onChange(moveItem(items, i, i - 1))}
                >
                  <ArrowUp />
                  Naik
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-10"
                  aria-label={`Turunkan pertanyaan ${n}`}
                  disabled={disabled || i === items.length - 1}
                  onClick={() => onChange(moveItem(items, i, i + 1))}
                >
                  <ArrowDown />
                  Turun
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-10"
                  aria-label={`Hapus pertanyaan ${n}`}
                  disabled={disabled}
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                >
                  <Trash2 />
                  Hapus
                </Button>
              </div>
            </li>
          );
        })}
      </ol>
      <Button
        type="button"
        variant="outline"
        className="min-h-10"
        disabled={disabled || items.length >= max}
        onClick={() => onChange([...items, EMPTY])}
      >
        <Plus />
        Tambah pertanyaan
      </Button>
    </div>
  );
}
