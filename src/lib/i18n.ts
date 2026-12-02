export type Lang = "ar" | "en";
export const LANGS: Lang[] = ["ar", "en"];
export const DEFAULT_LANG: Lang = "ar";

/** A bilingual string. */
export type L = { ar: string; en: string };

export function t(value: L, lang: Lang): string {
  return value[lang];
}

export function dirOf(lang: Lang): "rtl" | "ltr" {
  return lang === "ar" ? "rtl" : "ltr";
}

/** Path for a given language. Arabic is unprefixed; English lives under /en. */
export function localePath(path: string, lang: Lang): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (lang === "ar") return clean;
  return clean === "/" ? "/en" : `/en${clean}`;
}

/** Strip the /en prefix from a pathname. */
export function basePath(pathname: string): string {
  if (pathname === "/en") return "/";
  if (pathname.startsWith("/en/")) return pathname.slice(3);
  return pathname;
}
