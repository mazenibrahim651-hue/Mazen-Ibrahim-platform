import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { localePath } from "@/lib/i18n";

const PAGES = ["/", "/links", "/business-growth", "/corporate-training", "/consultation", "/academy", "/real-estate", "/about", "/contact", "/webinar"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({
    url: `${SITE_URL}${localePath(p, "ar")}`,
    changeFrequency: "monthly" as const,
    priority: p === "/" ? 1 : 0.8,
    alternates: {
      languages: { ar: `${SITE_URL}${localePath(p, "ar")}`, en: `${SITE_URL}${localePath(p, "en")}` },
    },
  }));
}
