"use client";

import { unwrapServerAction } from "@mono/auth";
import { Button, Input, Label, PlainButton } from "@mono/ui";
import { getErrorMessage } from "@mono/utils";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useState } from "react";

import { searchRegionsAction } from "../actions/regions.actions";
import { MAX_QUERY, MIN_QUERY, type Region, regionSummary } from "../schema";

const DEBOUNCE_MS = 300;

function useDebounced(value: string) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

/**
 * One search box for kelurahan, kecamatan or postal code. A pick is summarised with "Ganti" to
 * search again. `summary` is what the stored value reads as before any pick (an address saved
 * without a village); `postalCode` is the stored code, so a pick that the form has since
 * replaced is not shown over it.
 *
 * Not `FloatingSelect`: that is bound to a react-hook-form field (the try-courier modal has
 * none), draws one plain line per option (no muted second line), cannot word "Mencari…" or
 * the empty and error states, and its dropdown would clip inside the modals.
 */
export function RegionSelect({
  summary,
  postalCode,
  onPick,
  error,
  label = "Kecamatan atau kelurahan",
}: {
  summary: string | null;
  postalCode: string;
  onPick: (region: Region) => void;
  error?: string;
  label?: string;
}) {
  const id = useId();
  const [picked, setPicked] = useState<Region | null>(null);
  const [changing, setChanging] = useState(false);
  const [text, setText] = useState("");
  const q = text.trim();
  const debounced = useDebounced(q);
  const enabled = debounced.length >= MIN_QUERY;
  const results = useQuery({
    queryKey: ["regions", debounced],
    queryFn: async () => unwrapServerAction(await searchRegionsAction(debounced)),
    enabled,
    staleTime: 5 * 60_000,
  });

  const shown = picked && picked.postal_code === postalCode ? regionSummary(picked) : summary;
  if (shown && !changing) {
    return (
      <div role="group" aria-labelledby={`${id}-label`} className="space-y-1.5">
        <Label id={`${id}-label`}>{label}</Label>
        <div className="flex min-w-0 items-center justify-between gap-3 rounded-xl border px-4 py-3">
          <p className="min-w-0 text-sm break-words">{shown}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10 shrink-0"
            onClick={() => {
              setText("");
              setChanging(true);
            }}
          >
            Ganti
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  const waiting = q.length >= MIN_QUERY && (q !== debounced || results.isFetching);
  const items = results.data ?? [];
  let status: React.ReactNode = null;
  if (waiting) status = <p className="text-sm text-muted-foreground">Mencari…</p>;
  else if (results.isError)
    status = (
      <p role="alert" className="text-sm text-destructive">
        {getErrorMessage(results.error)}
      </p>
    );
  else if (enabled && results.isSuccess && items.length === 0)
    status = (
      <p className="text-sm text-muted-foreground">
        Tidak ditemukan. Coba nama kecamatan atau kode pos.
      </p>
    );

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          className="min-w-0 flex-1"
          value={text}
          maxLength={MAX_QUERY}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          placeholder="Ketik nama kelurahan, kecamatan, atau kode pos"
          onChange={(e) => setText(e.target.value)}
        />
        {shown && (
          <Button
            type="button"
            variant="outline"
            className="min-h-10 shrink-0"
            onClick={() => setChanging(false)}
          >
            Batal
          </Button>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {status}
      {!waiting && items.length > 0 && enabled && (
        <ul className="max-h-72 divide-y overflow-y-auto rounded-xl border">
          {items.map((r) => (
            <li key={r.code}>
              <PlainButton
                type="button"
                className="flex min-h-12 w-full min-w-0 flex-col items-start px-4 py-2 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                onClick={() => {
                  setPicked(r);
                  setChanging(false);
                  onPick(r);
                }}
              >
                <span className="text-sm">{`${r.village}, ${r.district}`}</span>
                <span className="text-xs text-muted-foreground">
                  {`${r.city}, ${r.province} · ${r.postal_code}`}
                </span>
              </PlainButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
