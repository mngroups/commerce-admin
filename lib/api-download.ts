import "server-only";

import { getAccessToken } from "@/lib/session";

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

/**
 * Streams a file (e.g. the customer CSV) from the API with the session's bearer token. A
 * route handler is the only way a browser can download from the API: Server Actions return
 * JSON, and the token never leaves the server. Errors come back as plain text.
 */
export async function proxyDownload(path: string, fallbackMessage: string): Promise<Response> {
  const token = await getAccessToken();
  if (!token) return text(401, SESSION_EXPIRED);
  const res = await fetch(`${process.env.API_BASE_URL}${path}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: "no-store",
  });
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
