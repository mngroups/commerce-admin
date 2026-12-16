"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { ConfigEditor } from "./use-config-editor";
import { useSaveDraft } from "./use-storefront";

/** Long enough to let typing settle, short enough for the preview to feel live. */
const DELAY_MS = 600;

/**
 * Saves the draft shortly after each edit, one request at a time. `onSaved` runs after every
 * save. A failed save waits for the next edit, or for `flush`. Publishing stays a separate act.
 */
export function useAutosave(editor: ConfigEditor, onSaved: () => void) {
  const { mutateAsync } = useSaveDraft();
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");
  const latest = useRef({ editor, onSaved });
  latest.current = { editor, onSaved };
  const running = useRef<Promise<boolean> | null>(null);
  /** The last config sent, until React has rendered it as the saved one. */
  const sent = useRef<string | null>(null);

  /** Saves what is savable now; false when the request failed. */
  const flush = useCallback(async (): Promise<boolean> => {
    while (running.current) await running.current;
    const { editor: now } = latest.current;
    const { config } = now.savable();
    const body = JSON.stringify(config);
    if (!config || !now.unsaved || body === sent.current) return true;
    sent.current = body;
    setStatus("saving");
    running.current = mutateAsync(config).then(
      () => {
        latest.current.editor.markSaved(config);
        setStatus("idle");
        latest.current.onSaved();
        return true;
      },
      () => {
        sent.current = null;
        setStatus("failed"); // the hook already showed the API's message
        return false;
      }
    );
    const done = await running.current;
    running.current = null;
    return done;
  }, [mutateAsync]);

  // Each edit restarts the wait.
  useEffect(() => {
    if (!latest.current.editor.unsaved) {
      // Undone by hand after a failed save: nothing is missing any more.
      setStatus((s) => (s === "failed" ? "idle" : s));
      return;
    }
    const timer = setTimeout(() => void flush(), DELAY_MS);
    return () => clearTimeout(timer);
  }, [editor.config, flush]);

  // Leaving within the wait still saves.
  useEffect(
    () => () => {
      void flush();
    },
    [flush]
  );

  return { status, flush };
}
