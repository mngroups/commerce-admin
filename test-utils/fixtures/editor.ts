import type { StorefrontConfig } from "@mono/commerce";
import { vi } from "vitest";

import type { ConfigEditor } from "@/features/storefront/hooks/use-config-editor";

import { DRAFT } from "./storefront";

/** A `useConfigEditor` stand-in with spy setters, for testing one tab in isolation. */
export function fakeEditor(config: StorefrontConfig = DRAFT): ConfigEditor {
  return {
    config: structuredClone(config),
    dirty: false,
    unsaved: false,
    savable: vi.fn(() => ({ config, errors: {} })),
    validate: vi.fn(() => ({ ok: true as const, config })),
    setTheme: vi.fn(),
    setBrand: vi.fn(),
    setFooter: vi.fn(),
    addSection: vi.fn(),
    addMissingSections: vi.fn(),
    updateSection: vi.fn(),
    moveSection: vi.fn(),
    toggleSection: vi.fn(),
    removeSection: vi.fn(),
    resetLayouts: vi.fn(),
    replaceAll: vi.fn(),
    markSaved: vi.fn(),
  };
}
