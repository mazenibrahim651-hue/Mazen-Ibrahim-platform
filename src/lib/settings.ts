import "server-only";
import { cache } from "react";
import { createAnonClient } from "@/lib/supabase/server";

export type SocialLinks = {
  instagram: string;
  tiktok: string;
  linkedin: string;
  youtube: string;
  facebook: string;
  x: string;
};

export type PublicSettings = {
  whatsappNumber: string; // digits only, international format
  contactEmail: string;
  profilePhotoUrl: string;
  aboutPhotoUrl: string;
  social: SocialLinks;
  ga4Id: string;
  metaPixelId: string;
  showPrices: boolean;
  responseTime: { ar: string; en: string };
  legalApproved: boolean;
  services: Record<string, { isActive: boolean; priceAr: string | null; priceEn: string | null; priceApproved: boolean }>;
};

const EMPTY_SOCIAL: SocialLinks = { instagram: "", tiktok: "", linkedin: "", youtube: "", facebook: "", x: "" };

export const DEFAULT_SETTINGS: PublicSettings = {
  whatsappNumber: "",
  contactEmail: "",
  // Real photos shipped in /public; an https URL in Admin → Settings overrides them.
  profilePhotoUrl: "/images/mazen-ibrahim-portrait.jpg",
  aboutPhotoUrl: "/images/mazen-ibrahim-jeddah.jpg",
  social: EMPTY_SOCIAL,
  ga4Id: "",
  metaPixelId: "",
  showPrices: false,
  responseTime: { ar: "", en: "" },
  legalApproved: false,
  services: {},
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Sanitise a URL from settings: only http(s) is allowed. */
export function safeUrl(v: string): string {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : "";
  } catch {
    return "";
  }
}

export const getPublicSettings = cache(async (): Promise<PublicSettings> => {
  const s: PublicSettings = structuredClone(DEFAULT_SETTINGS);
  // Environment fallbacks (useful before the database is configured)
  s.whatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(/\D/g, "");
  s.ga4Id = process.env.NEXT_PUBLIC_GA4_ID || "";
  s.metaPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";

  const db = createAnonClient();
  if (!db) return s;

  try {
    const [{ data: rows }, { data: services }] = await Promise.all([
      db.from("site_settings").select("key, value").eq("is_public", true),
      db.from("services").select("key, is_active, price_ar, price_en, price_approved"),
    ]);
    const map = new Map((rows || []).map((r) => [r.key as string, r.value as unknown]));
    const wa = str(map.get("whatsapp_number")).replace(/\D/g, "");
    if (wa) s.whatsappNumber = wa;
    s.contactEmail = str(map.get("contact_email"));
    s.profilePhotoUrl = safeUrl(str(map.get("profile_photo_url"))) || s.profilePhotoUrl;
    s.aboutPhotoUrl = safeUrl(str(map.get("about_photo_url"))) || s.aboutPhotoUrl;
    const social = (map.get("social_links") || {}) as Partial<SocialLinks>;
    s.social = Object.fromEntries(
      Object.keys(EMPTY_SOCIAL).map((k) => [k, safeUrl(str(social[k as keyof SocialLinks]))]),
    ) as SocialLinks;
    const ga = str(map.get("ga4_measurement_id"));
    if (/^G-[A-Z0-9]+$/i.test(ga)) s.ga4Id = ga;
    const px = str(map.get("meta_pixel_id"));
    if (/^\d+$/.test(px)) s.metaPixelId = px;
    s.showPrices = map.get("show_prices") === true;
    const rt = (map.get("response_time_text") || {}) as { ar?: string; en?: string };
    s.responseTime = { ar: str(rt.ar), en: str(rt.en) };
    s.legalApproved = map.get("legal_pages_approved") === true;
    for (const sv of services || []) {
      s.services[sv.key] = {
        isActive: sv.is_active,
        priceAr: sv.price_ar,
        priceEn: sv.price_en,
        priceApproved: sv.price_approved,
      };
    }
  } catch {
    // Fall back to defaults; never break public pages because settings failed to load.
  }
  return s;
});

/** Approved price for a service, or null when prices are hidden/unapproved. */
export function approvedPrice(s: PublicSettings, key: string, lang: "ar" | "en"): string | null {
  if (!s.showPrices) return null;
  const sv = s.services[key];
  if (!sv || !sv.priceApproved) return null;
  return (lang === "ar" ? sv.priceAr : sv.priceEn) || null;
}

export function isServiceActive(s: PublicSettings, key: string): boolean {
  return s.services[key]?.isActive ?? true;
}
