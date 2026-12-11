"use client";

import { FloatingSelect, Form, ListSearchInput } from "@mono/ui";
import { cn } from "@mono/utils";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { useDebouncedValue } from "@/lib/use-debounced-value";

const ALL = "all";
/** Every list endpoint takes `search` up to 100 characters; longer would be a 422. */
const SEARCH_MAX = 100;

export type FilterSelect = {
  name: string;
  label: string;
  /** The "no filter" option's label, e.g. "Semua status". */
  allLabel: string;
  options: { value: string; label: string }[];
};

type Values = { search: string } & Record<string, string | undefined>;

/**
 * Search (debounced) plus selects. The URL owns the values; this only reports what the user
 * changed: `{ search }` once typing settles, `{ [name]: value | undefined }` on a select.
 */
export function ListFilters({
  searchLabel,
  values,
  selects,
  onChange,
}: {
  searchLabel: string;
  values: Values;
  selects: FilterSelect[];
  onChange: (patch: Record<string, string | undefined>) => void;
}) {
  const [search, setSearch] = useState(values.search);
  const debounced = useDebouncedValue(search, 300);
  const typed = useRef(false);
  const lastPushed = useRef(values.search);
  const selectValues = Object.fromEntries(selects.map((s) => [s.name, values[s.name] ?? ALL]));
  const selectKey = JSON.stringify(selectValues);
  const form = useForm<Record<string, string>>({ defaultValues: selectValues });

  // Push only what the user typed; never write a stale debounced value over the URL.
  useEffect(() => {
    if (typed.current && debounced !== lastPushed.current) {
      typed.current = false;
      lastPushed.current = debounced;
      onChange({ search: debounced });
    }
  }, [debounced, onChange]);

  // The URL changed on its own (back/forward, a link, "Hapus filter"): follow it.
  useEffect(() => {
    if (values.search !== lastPushed.current) {
      lastPushed.current = values.search;
      typed.current = false;
      setSearch(values.search);
    }
  }, [values.search]);

  useEffect(() => {
    form.reset(JSON.parse(selectKey));
  }, [selectKey, form]);

  return (
    <Form {...form}>
      <div
        className={cn(
          "grid grid-cols-2 gap-3 md:gap-4",
          selects.length === 0 && "md:grid-cols-[minmax(0,1fr)]",
          selects.length === 1 && "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
          selects.length >= 2 && "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]"
        )}
      >
        <div className="col-span-2 md:col-span-1">
          <ListSearchInput
            value={search}
            onChange={(next) => {
              typed.current = true;
              setSearch(next.slice(0, SEARCH_MAX));
            }}
            label={searchLabel}
          />
        </div>
        {selects.map((select) => (
          <FloatingSelect
            key={select.name}
            control={form.control}
            name={select.name}
            label={select.label}
            options={[{ label: select.allLabel, value: ALL }, ...select.options]}
            onOptionSelect={({ value }) =>
              onChange({ [select.name]: value === ALL ? undefined : String(value) })
            }
          />
        ))}
      </div>
    </Form>
  );
}
