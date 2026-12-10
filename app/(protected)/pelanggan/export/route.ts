import { proxyDownload } from "@/lib/api-download";

export const dynamic = "force-dynamic";

/** The customer CSV, streamed from the API with the session's token. */
export function GET() {
  return proxyDownload("/v1/customers/export", "Gagal mengekspor pelanggan");
}
