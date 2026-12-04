import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ATTENDANCE, EMAIL_KINDS, PROFESSIONAL_CATEGORIES, RESIDENCE_COUNTRIES, WEBINAR_INDUSTRIES, type EmailKind } from "@/lib/webinar/options";
import { safeSearch } from "@/lib/admin/leads";
import { normalizeEmail } from "@/lib/webinar/validation";

export type RegFilters = {
  q?: string;
  category?: string;
  country?: string;
  industry?: string;
  source?: string;
  attendance?: string;
  marketing?: string; // "yes" | "no"
  email?: string; // confirmation status: sent | failed | none
  page?: string;
};

export const REG_LIST_COLUMNS =
  "id, created_at, lead_id, full_name, email, phone, whatsapp, country, professional_category, job_title, industry, company_name, team_size, segment, recommended_program, lang, consent_event, consent_event_at, consent_marketing, consent_marketing_at, registration_status, attendance_status, source, utm_source, utm_medium, utm_campaign, utm_content, utm_term";

export type RegRow = {
  id: string;
  created_at: string;
  lead_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  whatsapp: string;
  country: string;
  professional_category: string;
  job_title: string;
  industry: string;
  company_name: string | null;
  team_size: string | null;
  segment: string;
  recommended_program: string;
  lang: string;
  consent_event: boolean;
  consent_event_at: string;
  consent_marketing: boolean;
  consent_marketing_at: string | null;
  registration_status: string;
  attendance_status: string;
  source: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
};

export type EmailLog = { registration_id: string; kind: EmailKind; status: string; attempts: number; error: string | null; sent_at: string | null; included_meeting_url: boolean; included_offer: boolean };

export const WEBINAR_ADMIN_COLUMNS =
  "id, created_at, slug, title_ar, title_en, subtitle_ar, subtitle_en, description_ar, description_en, topics_ar, topics_en, poster_url, starts_at, timezone, duration_minutes, meeting_url, registration_status, followup_enabled, offers_enabled, offer_config";

export type AdminWebinar = {
  id: string;
  created_at: string;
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
  meeting_url: string | null;
  registration_status: "draft" | "open" | "closed";
  followup_enabled: boolean;
  offers_enabled: boolean;
  offer_config: unknown;
};

async function loadAll<T>(q: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown }>, max = 10000): Promise<T[]> {
  const out: T[] = [];
  for (let a = 0; a < max; a += 1000) {
    const { data, error } = await q(a, a + 999);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export async function loadRegistrations(db: SupabaseClient, webinarId: string): Promise<RegRow[]> {
  return loadAll<RegRow>((a, b) =>
    db.from("webinar_registrations").select(REG_LIST_COLUMNS).eq("webinar_id", webinarId).order("created_at", { ascending: false }).range(a, b),
  );
}

export async function loadEmailLog(db: SupabaseClient, webinarId: string): Promise<Map<string, Partial<Record<EmailKind, EmailLog>>>> {
  const rows = await loadAll<EmailLog>((a, b) =>
    db
      .from("webinar_emails")
      .select("registration_id, kind, status, attempts, error, sent_at, included_meeting_url, included_offer")
      .eq("webinar_id", webinarId)
      .range(a, b),
  );
  const m = new Map<string, Partial<Record<EmailKind, EmailLog>>>();
  for (const r of rows) {
    const e = m.get(r.registration_id) || {};
    e[r.kind] = r;
    m.set(r.registration_id, e);
  }
  return m;
}

/** In-memory filtering (webinar lists are small: hundreds to a few thousand rows). */
export function filterRegistrations(rows: RegRow[], f: RegFilters, emails: Map<string, Partial<Record<EmailKind, EmailLog>>>): RegRow[] {
  const valid = <T extends readonly { value: string }[]>(o: T, v?: string) => !!v && o.some((x) => x.value === v);
  const q = f.q ? safeSearch(f.q).toLowerCase() : "";
  const qDigits = q.replace(/\D/g, "");
  return rows.filter((r) => {
    if (valid(PROFESSIONAL_CATEGORIES, f.category) && r.professional_category !== f.category) return false;
    if (valid(RESIDENCE_COUNTRIES, f.country) && r.country !== f.country) return false;
    if (valid(WEBINAR_INDUSTRIES, f.industry) && r.industry !== f.industry) return false;
    if (f.source && /^[a-z]{1,20}$/.test(f.source) && (r.source || "direct") !== f.source) return false;
    if (f.attendance && (ATTENDANCE as readonly string[]).includes(f.attendance) && r.attendance_status !== f.attendance) return false;
    if (f.marketing === "yes" && !r.consent_marketing) return false;
    if (f.marketing === "no" && r.consent_marketing) return false;
    if (f.email) {
      const c = emails.get(r.id)?.confirmation;
      if (f.email === "sent" && c?.status !== "sent") return false;
      if (f.email === "failed" && c?.status !== "failed") return false;
      if (f.email === "none" && c) return false;
    }
    if (q) {
      const hay = [r.full_name, r.email, r.company_name || "", r.job_title].join(" ").toLowerCase();
      const phoneHit = qDigits.length >= 4 && (r.phone.includes(qDigits) || r.whatsapp.includes(qDigits));
      if (!hay.includes(q) && !phoneHit) return false;
    }
    return true;
  });
}

export function countBy<T>(rows: T[], key: (r: T) => string): [string, number][] {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

/** Per-kind delivery summary: { kind: { sent, failed, sending, skipped } }. */
export function emailSummary(emails: Map<string, Partial<Record<EmailKind, EmailLog>>>) {
  const out = Object.fromEntries(EMAIL_KINDS.map((k) => [k, { sent: 0, failed: 0, sending: 0, skipped: 0 }])) as Record<
    EmailKind,
    { sent: number; failed: number; sending: number; skipped: number }
  >;
  for (const e of emails.values()) {
    for (const k of EMAIL_KINDS) {
      const s = e[k]?.status as keyof (typeof out)[EmailKind] | undefined;
      if (s && s in out[k]) out[k][s] += 1;
    }
  }
  return out;
}

export function parseEmailList(raw: string): string[] {
  return [
    ...new Set(
      raw
        .split(/[\s,;]+/)
        .map((s) => s.trim())
        .filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s))
        .map(normalizeEmail),
    ),
  ].slice(0, 5000);
}

export const REG_CSV_COLUMNS = [
  "created_at", "full_name", "email", "phone", "whatsapp", "country", "professional_category", "segment", "recommended_program",
  "job_title", "company_name", "team_size", "industry", "lang", "consent_event", "consent_event_at", "consent_marketing",
  "consent_marketing_at", "registration_status", "attendance_status", "email_confirmation", "email_reminder_24h",
  "email_reminder_1h", "email_follow_up", "source", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "lead_id", "id",
] as const;
