import "server-only";
import { cache } from "react";
import { createAnonClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

/** Columns anonymous visitors may read (matches the column grant in the migration). */
export const PUBLIC_WEBINAR_COLUMNS =
  "id, slug, title_ar, title_en, subtitle_ar, subtitle_en, description_ar, description_en, topics_ar, topics_en, poster_url, starts_at, timezone, duration_minutes, registration_status";

export type PublicWebinar = {
  id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  subtitle_ar: string | null;
  subtitle_en: string | null;
  description_ar: string | null;
  description_en: string | null;
  topics_ar: string[];
  topics_en: string[];
  poster_url: string | null;
  starts_at: string;
  timezone: string;
  duration_minutes: number;
  registration_status: "draft" | "open" | "closed";
};

/** Same content as the seed row; used only when Supabase is not configured (local preview). */
export const PREVIEW_WEBINAR: PublicWebinar = {
  id: "00000000-0000-4000-8000-000000000000",
  slug: "why-sales-drop-2026-12",
  title_ar: "ليه المبيعات بتقل؟",
  title_en: "Why Are Sales Dropping?",
  subtitle_ar: "المشكلة في السيلز ولا في الشركة؟",
  subtitle_en: "Is the problem the sales team, or the company?",
  description_ar:
    "ويبينار مباشر ومجاني لأصحاب الشركات ومديري ومحترفي المبيعات. هنشخّص سوا أسباب تراجع المبيعات، ونفرّق بين مشكلة في أداء الفريق ومشكلة في نظام الشركة نفسه.",
  description_en:
    "A free live webinar for business owners, sales managers and sales professionals. We diagnose why sales decline and separate team-performance problems from problems in the company's own sales system.",
  topics_ar: [
    "تحديد نقاط الاختناق في رحلة البيع من أول عميل محتمل لحد الإغلاق.",
    "تحسين تأهيل العملاء، والاجتماعات البيعية، والعروض، والمتابعة.",
    "التعامل مع اعتراض السعر من غير ما تجري على الخصم.",
    "ربط التارجت ومؤشرات الأداء (KPIs) بنتائج المبيعات الفعلية.",
  ],
  topics_en: [
    "Identify sales bottlenecks throughout the sales journey.",
    "Improve qualification, sales meetings, proposals and follow-ups.",
    "Handle price objections without immediately offering discounts.",
    "Connect sales targets and KPIs to actual sales results.",
  ],
  poster_url: "/webinar/why-sales-drop-poster.png",
  starts_at: "2026-12-19T18:00:00.000Z",
  timezone: "Asia/Riyadh",
  duration_minutes: 90,
  registration_status: "open",
};

function strArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];
}

export function toPublicWebinar(r: Record<string, unknown>): PublicWebinar {
  return {
    ...(r as unknown as PublicWebinar),
    topics_ar: strArray(r.topics_ar),
    topics_en: strArray(r.topics_en),
  };
}

export function endsAt(w: Pick<PublicWebinar, "starts_at" | "duration_minutes">): number {
  return new Date(w.starts_at).getTime() + w.duration_minutes * 60_000;
}

/** Registration is possible while the webinar is open and has not ended. */
export function isRegistrationOpen(w: Pick<PublicWebinar, "registration_status" | "starts_at" | "duration_minutes">, now = Date.now()): boolean {
  return w.registration_status === "open" && now < endsAt(w);
}

/**
 * Pick the webinar shown at /webinar: the next open one; otherwise the next
 * (closed) one; otherwise the most recent past one.
 */
export function pickFeatured(rows: PublicWebinar[], now = Date.now()): PublicWebinar | null {
  const upcoming = rows.filter((w) => endsAt(w) > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return (
    upcoming.find((w) => w.registration_status === "open") ||
    upcoming[0] ||
    rows.filter((w) => endsAt(w) <= now).sort((a, b) => b.starts_at.localeCompare(a.starts_at))[0] ||
    null
  );
}

export type FeaturedResult = { webinar: PublicWebinar | null; preview: boolean; error: boolean };

export const getFeaturedWebinar = cache(async (): Promise<FeaturedResult> => {
  if (!isSupabaseConfigured) return { webinar: PREVIEW_WEBINAR, preview: true, error: false };
  const db = createAnonClient();
  if (!db) return { webinar: null, preview: false, error: true };
  const { data, error } = await db
    .from("webinars")
    .select(PUBLIC_WEBINAR_COLUMNS)
    .neq("registration_status", "draft")
    .order("starts_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error("webinar load failed", error.code);
    return { webinar: null, preview: false, error: true };
  }
  return { webinar: pickFeatured((data || []).map((r) => toPublicWebinar(r as Record<string, unknown>))), preview: false, error: false };
});
