import { type Mutation, MutationCache } from "@tanstack/react-query";

/**
 * `meta` key that lets a mutation skip the guard: one that changes the active shop or org itself
 * must run whatever the tab shows.
 */
export const SKIP_MUTATION_GUARD = "skipMutationGuard";

/** Runs before a mutation's `mutationFn`; throwing refuses the mutation. */
export type MutationGuard = {
  check: () => Promise<void>;
  /** Called with a refusal the mutation has no `onError` of its own to show. */
  unhandled: (error: unknown) => void;
};

const guards = new WeakMap<MutationCache, MutationGuard>();

const skips = (mutation: Mutation<unknown, unknown, unknown, unknown>) =>
  mutation.options.meta?.[SKIP_MUTATION_GUARD] === true;

/**
 * The app's mutation cache: every mutation of the app passes through the guard a mounted
 * component registered with `setMutationGuard` (see `ActiveShopGuard`). None registered: no check.
 */
export function guardedMutationCache(): MutationCache {
  const cache: MutationCache = new MutationCache({
    onMutate: async (_variables, mutation) => {
      if (!skips(mutation)) await guards.get(cache)?.check();
    },
    onError: (error, _variables, _context, mutation) => {
      if (!skips(mutation) && !mutation.options.onError) guards.get(cache)?.unhandled(error);
    },
  });
  return cache;
}

/** Registers `guard` for `cache`'s mutations; returns the unregister function. */
export function setMutationGuard(cache: MutationCache, guard: MutationGuard): () => void {
  guards.set(cache, guard);
  return () => {
    if (guards.get(cache) === guard) guards.delete(cache);
  };
}
