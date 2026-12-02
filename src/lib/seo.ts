import "server-only";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/env";
import { localePath, type Lang, type L } from "@/lib/i18n";
import { getLang } from "@/lib/lang-server";

export async function getPathname(): Promise<string> {
  const h = await headers();
  return h.get("x-pathname") || "/";
}

/** Page metadata with canonical + hreflang alternates for AR/EN. */
export async function pageMetadata(opts: { path: string; title: L; description: L; noindex?: boolean }): Promise<Metadata> {
  const lang: Lang = await getLang();
  const title = opts.title[lang];
  const description = opts.description[lang];
  const url = `${SITE_URL}${localePath(opts.path, lang)}`;
  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        ar: `${SITE_URL}${localePath(opts.path, "ar")}`,
        en: `${SITE_URL}${localePath(opts.path, "en")}`,
        "x-default": `${SITE_URL}${localePath(opts.path, "ar")}`,
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim",
      locale: lang === "ar" ? "ar_EG" : "en_US",
      alternateLocale: lang === "ar" ? ["en_US"] : ["ar_EG"],
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
  };
}
