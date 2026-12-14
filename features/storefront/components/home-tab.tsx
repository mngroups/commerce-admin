"use client";

import type { ConfigEditor, EditorErrors } from "../hooks/use-config-editor";

export type HomeTabProps = {
  editor: ConfigEditor;
  errors: EditorErrors;
  media: Record<string, string>;
};

/** Filled in by the homepage task. */
export function HomeTab(_: HomeTabProps) {
  return null;
}
