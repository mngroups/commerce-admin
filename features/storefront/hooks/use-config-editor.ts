"use client";

import {
  SECTION_MODELS,
  type SectionType,
  type StorefrontConfig,
  type StorefrontSection,
  storefrontConfigSchema,
} from "@mono/commerce";
import { useCallback, useMemo, useReducer } from "react";

import { issueMessage } from "../helpers/issue-message";
import { newSection } from "../helpers/section-defaults";

type Brand = StorefrontConfig["brand"];
type Footer = StorefrontConfig["footer"];

/** Where an error belongs: a section id, or one of the config's other areas. */
export type EditorErrors = Record<string, string>;
export type Validation =
  | { ok: true; config: StorefrontConfig }
  | { ok: false; errors: EditorErrors };

/** What a save can carry now: everything but unfinished sections, or null when that is invalid too. */
export type Savable = { config: StorefrontConfig | null; errors: EditorErrors };

type State = { config: StorefrontConfig; saved: string };
type Action =
  | { kind: "edit"; edit: (c: StorefrontConfig) => void }
  | { kind: "saved"; config: StorefrontConfig };

/** Drops keys set to undefined, so a cleared optional field is absent (never `""` or undefined). */
function merge<T extends object>(target: T, patch: Partial<T>) {
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) delete (target as Record<string, unknown>)[k];
    else (target as Record<string, unknown>)[k] = v;
  }
}

const sections = (c: StorefrontConfig) => c.home.sections;

function check(config: StorefrontConfig): Validation {
  const res = storefrontConfigSchema.safeParse(config);
  if (res.success) return { ok: true, config: res.data };
  const errors: EditorErrors = {};
  for (const issue of res.error.issues) {
    const [area, , index] = issue.path;
    const key =
      area === "home" && typeof index === "number"
        ? (config.home.sections[index]?.id ?? "home")
        : String(area);
    errors[key] ??= issueMessage(issue);
  }
  return { ok: false, errors };
}

/** A section just added has no picks or items yet: it waits here while the rest is saved. */
function savablePart(config: StorefrontConfig): Savable {
  const all = check(config);
  if (all.ok) return { config, errors: {} };
  const finished = sections(config).filter((s) => !(s.id in all.errors));
  if (finished.length === sections(config).length) return { config: null, errors: all.errors };
  const part = { ...config, home: { ...config.home, sections: finished } };
  return { config: check(part).ok ? part : null, errors: all.errors };
}

function reducer(state: State, action: Action): State {
  if (action.kind === "saved") {
    // Only the baseline moves: edits typed while the save was in flight stay (and stay dirty).
    return { ...state, saved: JSON.stringify(action.config) };
  }
  const config = structuredClone(state.config);
  action.edit(config);
  return { ...state, config };
}

/**
 * The draft being edited on "Tampilan toko"; `useAutosave` sends it. Every edit works on a
 * copy, so the cached server view is never mutated.
 */
export function useConfigEditor(initial: StorefrontConfig) {
  const [state, dispatch] = useReducer(reducer, initial, (c) => ({
    config: structuredClone(c),
    saved: JSON.stringify(c),
  }));
  const edit = useCallback(
    (fn: (c: StorefrontConfig) => void) => dispatch({ kind: "edit", edit: fn }),
    []
  );
  const api = useMemo(
    () => ({
      setTheme: (patch: Partial<StorefrontConfig["theme"]>) => edit((c) => merge(c.theme, patch)),
      setBrand: (patch: Partial<Brand>) => edit((c) => merge(c.brand, patch)),
      setFooter: (patch: Partial<Footer>) => edit((c) => merge(c.footer, patch)),
      addSection: (type: SectionType) =>
        edit((c) => {
          sections(c).push(
            newSection(
              type,
              sections(c).map((s) => s.id)
            )
          );
        }),
      updateSection: (id: string, next: StorefrontSection) =>
        edit((c) => {
          c.home.sections = sections(c).map((s) => (s.id === id ? next : s));
        }),
      moveSection: (id: string, dir: -1 | 1) =>
        edit((c) => {
          const list = sections(c);
          const i = list.findIndex((s) => s.id === id);
          const j = i + dir;
          if (i < 0 || j < 0 || j >= list.length) return;
          [list[i], list[j]] = [list[j], list[i]];
        }),
      toggleSection: (id: string) =>
        edit((c) => {
          const s = sections(c).find((x) => x.id === id);
          if (s) s.visible = !s.visible;
        }),
      removeSection: (id: string) =>
        edit((c) => {
          c.home.sections = sections(c).filter((s) => s.id !== id);
        }),
      /** Every section on the theme's own layout, where its type has one. Content stays. */
      resetLayouts: () =>
        edit((c) => {
          c.home.sections = sections(c).map((s) =>
            (SECTION_MODELS[s.type] as readonly string[]).includes("theme")
              ? ({ ...s, model: "theme" } as StorefrontSection)
              : s
          );
        }),
      /** Swaps the whole draft, e.g. for the published look. */
      replaceAll: (next: StorefrontConfig) =>
        edit((c) => {
          Object.assign(c, structuredClone(next));
        }),
      /** Marks `sent` (the config the save request carried) as the saved baseline. */
      markSaved: (sent: StorefrontConfig) => dispatch({ kind: "saved", config: sent }),
    }),
    [edit]
  );

  const { config } = state;
  const validate = useCallback(() => check(config), [config]);
  const part = useMemo(() => savablePart(config), [config]);
  const savable = useCallback(() => part, [part]);

  return {
    config,
    /** Something differs from the last save, unfinished sections included. */
    dirty: JSON.stringify(config) !== state.saved,
    /** Something can be saved now and is not. */
    unsaved: part.config !== null && JSON.stringify(part.config) !== state.saved,
    validate,
    savable,
    ...api,
  };
}

export type ConfigEditor = ReturnType<typeof useConfigEditor>;
