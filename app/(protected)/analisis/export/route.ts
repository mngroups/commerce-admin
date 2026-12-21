import { parseRange } from "@/features/analytics/schema";
import { proxyDownload } from "@/lib/api-download";

export const dynamic = "force-dynamic";

/** The analytics CSV (`?range=7|30|90`), streamed from the API with the session's token. */
export function GET(request: Request) {
  const range = parseRange(new URL(request.url).searchParams.get("range")) ?? 30;
  return proxyDownload(`/v1/analytics/export.csv?range=${range}`, "Gagal mengunduh analisis");
}
