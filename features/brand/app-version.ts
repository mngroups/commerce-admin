/**
 * The app's version, inlined at build time by next.config.mjs from package.json (so the client
 * bundle carries one string, not the whole package.json). "dev" when nothing was inlined.
 */
export function appVersion(): string {
  return process.env.NEXT_PUBLIC_APP_VERSION || "dev";
}
