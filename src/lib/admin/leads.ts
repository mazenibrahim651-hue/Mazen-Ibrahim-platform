import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { LEAD_STATUSES, PRIORITIES } from "@/lib/validation";

export type LeadFilters = {
  q?: string;
  status?: string;
  service?: string;
  source?: string;
  priority?: string;
  from?: string;
  to?: string;
  followup?: string; // "due" = follow-up due by today
  page?: string;
};

export const SERVICE_KEYS = ["business_growth", "corporate_training", "consultation", "academy", "real_estate", "general", "webinar"];
export const SOURCES = ["instagram", "tiktok", "linkedin", "youtube", "whatsapp", "google", "facebook", "x", "direct", "referral"];
export const PAGE_SIZE = 50;

/** Strip characters that have meaning in PostgREST filter syntax. */
export function safeSearch(q: string): string {
  return q.replace(/[,()*%\\:"'.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyLeadFilters<T extends { [k: string]: any }>(query: T, f: LeadFilters): T {
  let q = query;
  if (f.status && (LEAD_STATUSES as readonly string[]).includes(f.status)) q = q.eq("status", f.status);
  if (f.service && SERVICE_KEYS.includes(f.service)) q = q.eq("service_type", f.service);
  if (f.source && SOURCES.includes(f.source)) q = q.eq("source", f.source);
  if (f.priority && (PRIORITIES as readonly string[]).includes(f.priority))
    q = q.or(`priority_override.eq.${f.priority},and(priority_override.is.null,priority.eq.${f.priority})`);
  if (isDate(f.from)) q = q.gte("created_at", `${f.from}T00:00:00Z`);
  if (isDate(f.to)) q = q.lte("created_at", `${f.to}T23:59:59Z`);
  if (f.followup === "due") q = q.not("next_follow_up", "is", null).lte("next_follow_up", new Date().toISOString());
  const s = f.q ? safeSearch(f.q) : "";
  if (s) {
    const like = `%${s}%`;
    q = q.or(`full_name.ilike.${like},company_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`);
  }
  return q;
}

export const LIST_COLUMNS =
  "id, created_at, full_name, company_name, service_type, phone, email, source, lead_score, priority, priority_override, status, last_contacted_at, next_follow_up, assigned_to";

/** Return the set of phones/emails among `leads` that appear on more than one lead. */
export async function findDuplicates(
  db: SupabaseClient,
  leads: { phone: string; email: string | null }[],
): Promise<{ phones: Set<string>; emails: Set<string> }> {
  const phones = [...new Set(leads.map((l) => l.phone).filter(Boolean))];
  const emails = [...new Set(leads.map((l) => l.email).filter((e): e is string => !!e))];
  const result = { phones: new Set<string>(), emails: new Set<string>() };
  if (phones.length) {
    const { data } = await db.from("leads").select("phone").in("phone", phones);
    const counts = new Map<string, number>();
    for (const r of data || []) counts.set(r.phone, (counts.get(r.phone) || 0) + 1);
    for (const [k, v] of counts) if (v > 1) result.phones.add(k);
  }
  if (emails.length) {
    const { data } = await db.from("leads").select("email").in("email", emails);
    const counts = new Map<string, number>();
    for (const r of data || []) if (r.email) counts.set(r.email, (counts.get(r.email) || 0) + 1);
    for (const [k, v] of counts) if (v > 1) result.emails.add(k);
  }
  return result;
}

/** Neutralise spreadsheet formula injection and quote for CSV. */
export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
