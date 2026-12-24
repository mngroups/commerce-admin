import "server-only";

import { shopHeaders } from "@/lib/api";
import { getAccessToken, getRefreshToken, obtainRefreshedToken } from "@/lib/session";

export const SESSION_EXPIRED = "Sesi berakhir, muat ulang halaman";

const text = (status: number, message: string) =>
  new Response(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });

async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: unknown };
    if (typeof body.message === "string" && body.message) return body.message;
  } catch {
    // Not JSON: fall through to the fallback copy.
  }
  return fallback;
}

/** A new access token from the refresh cookie (deduped per session), or none when it is dead. */
async function refreshed(): Promise<string | undefined> {
  if (!(await getRefreshToken())) return undefined;
  try {
    return await obtainRefreshedToken();
  } catch {
    return undefined;
  }
}

/**
 * Streams a file (e.g. the customer CSV) from the API with the session's bearer token. A
 * route handler is the only way a browser can download from the API: Server Actions return
 * JSON, and the token never leaves the server. The access cookie expires with its token, so
 * a missing one (or a 401) is refreshed once, as `apiClient` does. Errors come back as plain
 * text.
 */
export async function proxyDownload(path: string, fallbackMessage: string): Promise<Response> {
  let token = (await getAccessToken()) ?? (await refreshed());
  if (!token) return text(401, SESSION_EXPIRED);
  const shop = await shopHeaders(path);
  const send = (bearer: string) =>
    fetch(`${process.env.API_BASE_URL}${path}`, {
      headers: { ...shop, authorization: `Bearer ${bearer}` },
      cache: "no-store",
    });
  let res: Response;
  try {
    res = await send(token);
    if (res.status === 401) {
      token = await refreshed();
      if (token) res = await send(token);
    }
  } catch {
    return text(502, fallbackMessage);
  }
  if (!res.ok) {
    return text(
      res.status,
      res.status === 401 ? SESSION_EXPIRED : await errorMessage(res, fallbackMessage)
    );
  }
  const headers = new Headers({
    "content-type": res.headers.get("content-type") ?? "application/octet-stream",
    "cache-control": "private, no-store",
  });
  const disposition = res.headers.get("content-disposition");
  if (disposition) headers.set("content-disposition", disposition);
  return new Response(res.body, { status: 200, headers });
}
