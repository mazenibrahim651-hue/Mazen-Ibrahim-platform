import "server-only";
import { headers } from "next/headers";
import type { Lang } from "@/lib/i18n";

/** Language for the current request, set by middleware from the URL (/en prefix). */
export async function getLang(): Promise<Lang> {
  const h = await headers();
  return h.get("x-lang") === "en" ? "en" : "ar";
}
