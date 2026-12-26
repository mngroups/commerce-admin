import { redirect } from "next/navigation";

import { PLATFORM_HREF } from "@/features/app-shell/constants/menu-items";

/** The Dashboard Platform's old address: kept for bookmarks and links. */
export default function Page() {
  redirect(PLATFORM_HREF);
}
