import { getErrorMessage } from "@mono/utils";

/** Why the API refused, inside the dialog that asked. */
export function MutationError({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm wrap-anywhere text-destructive">
      {getErrorMessage(error)}
    </p>
  );
}
