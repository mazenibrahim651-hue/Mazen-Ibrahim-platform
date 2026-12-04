import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServiceClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/env";
import { localePath } from "@/lib/i18n";
import { CRM_COLUMNS, linkRegistrationToLead, type RegistrationForCrm } from "@/lib/webinar/crm";
import { MAX_ATTEMPTS, dueKinds, mayIncludeOffer, shouldRetry } from "@/lib/webinar/email/schedule";
import { buildEmail, type EmailContext } from "@/lib/webinar/email/templates";
import { emailConfig, sendEmail, unsubscribeToken } from "@/lib/webinar/email/provider";
import { offerPrices, readOfferConfig } from "@/lib/webinar/segment";
import { googleCalendarUrl, scheduleLine } from "@/lib/webinar/time";
import type { EmailKind, RecommendedProgram } from "@/lib/webinar/options";

type WebinarRow = {
  id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  starts_at: string;
  timezone: string;
  duration_minutes: number;
  meeting_url: string | null;
  registration_status: string;
  followup_enabled: boolean;
  offers_enabled: boolean;
  offer_config: unknown;
};

type RegRow = {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  lang: "ar" | "en";
  country: string;
  recommended_program: RecommendedProgram;
  consent_marketing: boolean;
  lead_id: string | null;
};

type LogRow = { id: string; registration_id: string; kind: EmailKind; status: string; attempts: number; updated_at: string };

export type QueueReport = {
  configured: boolean;
  missing?: string[];
  sent: number;
  failed: number;
  skipped: number;
  pendingNoUrl: number;
  linked: number;
  stoppedEarly: boolean;
};

const WEBINAR_COLUMNS =
  "id, slug, title_ar, title_en, starts_at, timezone, duration_minutes, meeting_url, registration_status, followup_enabled, offers_enabled, offer_config";
const REG_COLUMNS = "id, created_at, full_name, email, lang, country, recommended_program, consent_marketing, lead_id";

const SEND_SPACING_MS = 550; // stay under the provider's default 2 requests/second
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function emailContext(w: WebinarRow, r: Pick<RegRow, "id" | "full_name" | "lang" | "country" | "recommended_program" | "consent_marketing">, kind: EmailKind): EmailContext {
  const lang = r.lang === "en" ? "en" : "ar";
  const title = lang === "ar" ? w.title_ar : w.title_en;
  const withOffer = kind === "follow_up" && mayIncludeOffer({ consentMarketing: r.consent_marketing, offersEnabled: w.offers_enabled });
  const corporateUrl = `${SITE_URL}${localePath("/corporate-training", lang)}`;
  const individualUrl = `${SITE_URL}${localePath("/academy", lang)}`;
  const token = withOffer ? unsubscribeToken(r.id) : null;
  return {
    lang,
    fullName: r.full_name,
    webinar: { title, startsAt: w.starts_at, timezone: w.timezone, durationMinutes: w.duration_minutes },
    meetingUrl: w.meeting_url,
    calendarUrl: googleCalendarUrl({
      title,
      startsAt: w.starts_at,
      durationMinutes: w.duration_minutes,
      details: `${scheduleLine(w.starts_at, lang)}${w.meeting_url ? `\n${w.meeting_url}` : ""}`,
      location: w.meeting_url || undefined,
    }),
    offer: withOffer
      ? {
          program: r.recommended_program,
          prices: offerPrices(r.recommended_program, r.country, readOfferConfig(w.offer_config)),
          programUrl: r.recommended_program === "individual_annual" ? individualUrl : corporateUrl,
          corporateUrl,
          individualUrl,
        }
      : null,
    unsubscribeUrl: token ? `${SITE_URL}/api/webinar/unsubscribe?r=${r.id}&t=${token}` : null,
  };
}

async function loadAll<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q(from, from + 999);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

/** Re-link any registration whose CRM link failed at sign-up time. */
async function repairCrmLinks(db: SupabaseClient, now: Date): Promise<number> {
  const { data } = await db
    .from("webinar_registrations")
    .select(`${CRM_COLUMNS}, webinars(title_en, slug)`)
    .is("lead_id", null)
    .lt("created_at", new Date(now.getTime() - 2 * 60_000).toISOString())
    .limit(20);
  let n = 0;
  for (const row of (data || []) as unknown as (RegistrationForCrm & { webinars: { title_en: string; slug: string } | null })[]) {
    if (!row.webinars) continue;
    const r = await linkRegistrationToLead(db, row, row.webinars);
    if (r.leadId) n += 1;
  }
  return n;
}

/**
 * Send whatever is due. Safe to run concurrently and repeatedly: each (registration,
 * kind) is claimed by inserting into webinar_emails (UNIQUE), so it is sent once.
 */
export async function processWebinarEmails(opts: { now?: Date; registrationId?: string; budgetMs?: number } = {}): Promise<QueueReport> {
  const now = opts.now ?? new Date();
  const started = Date.now();
  const budget = opts.budgetMs ?? 45_000;
  const report: QueueReport = { configured: false, sent: 0, failed: 0, skipped: 0, pendingNoUrl: 0, linked: 0, stoppedEarly: false };

  const db = createServiceClient();
  if (!db) return { ...report, missing: ["SUPABASE_SECRET_KEY"] };

  if (!opts.registrationId) report.linked = await repairCrmLinks(db, now).catch(() => 0);

  const cfg = emailConfig();
  report.configured = cfg.configured;
  if (!cfg.configured) return { ...report, missing: cfg.missing };

  // Webinars in the active email window (from 60 days ahead back to 7 days after).
  let wq = db
    .from("webinars")
    .select(WEBINAR_COLUMNS)
    .neq("registration_status", "draft")
    .gte("starts_at", new Date(now.getTime() - 8 * 86400_000).toISOString())
    .lte("starts_at", new Date(now.getTime() + 60 * 86400_000).toISOString());
  if (opts.registrationId) {
    const { data: one } = await db.from("webinar_registrations").select("webinar_id").eq("id", opts.registrationId).maybeSingle();
    if (!one) return report;
    wq = wq.eq("id", one.webinar_id);
  }
  const { data: webinars, error: wErr } = await wq;
  if (wErr) throw wErr;

  outer: for (const w of (webinars || []) as WebinarRow[]) {
    const regs = await loadAll<RegRow>((a, b) => {
      let q = db.from("webinar_registrations").select(REG_COLUMNS).eq("webinar_id", w.id).eq("registration_status", "registered");
      if (opts.registrationId) q = q.eq("id", opts.registrationId);
      return q.order("created_at").range(a, b);
    });
    if (!regs.length) continue;
    const logs = await loadAll<LogRow>((a, b) => {
      let q = db.from("webinar_emails").select("id, registration_id, kind, status, attempts, updated_at").eq("webinar_id", w.id);
      if (opts.registrationId) q = q.eq("registration_id", opts.registrationId);
      return q.range(a, b);
    });
    const logMap = new Map(logs.map((l) => [`${l.registration_id}:${l.kind}`, l]));

    for (const r of regs) {
      const kinds = dueKinds({
        now,
        startsAt: w.starts_at,
        durationMinutes: w.duration_minutes,
        hasMeetingUrl: !!w.meeting_url,
        followupEnabled: w.followup_enabled,
        registeredAt: r.created_at,
      });
      if (!w.meeting_url) {
        // Reminders wait for the meeting link; count what is being held back.
        const withUrl = dueKinds({ now, startsAt: w.starts_at, durationMinutes: w.duration_minutes, hasMeetingUrl: true, followupEnabled: w.followup_enabled, registeredAt: r.created_at });
        report.pendingNoUrl += withUrl.filter((k) => !kinds.includes(k) && !logMap.has(`${r.id}:${k}`)).length;
      }

      for (const kind of kinds) {
        if (Date.now() - started > budget) {
          report.stoppedEarly = true;
          break outer;
        }
        const existing = logMap.get(`${r.id}:${kind}`);
        let claimed: { id: string; attempts: number } | null = null;

        if (!existing) {
          const { data, error } = await db
            .from("webinar_emails")
            .upsert({ webinar_id: w.id, registration_id: r.id, kind, status: "sending", attempts: 1, provider: "resend" }, {
              onConflict: "registration_id,kind",
              ignoreDuplicates: true,
            })
            .select("id, attempts");
          if (error) throw error;
          if (data && data.length) claimed = data[0] as { id: string; attempts: number };
        } else if (shouldRetry(existing, now)) {
          const { data } = await db
            .from("webinar_emails")
            .update({ status: "sending", attempts: existing.attempts + 1, error: null })
            .eq("id", existing.id)
            .eq("attempts", existing.attempts)
            .in("status", ["failed", "sending"])
            .select("id, attempts");
          if (data && data.length) claimed = data[0] as { id: string; attempts: number };
        }
        if (!claimed) continue; // already sent / being sent by another run

        const ctx = emailContext(w, r, kind);
        const built = buildEmail(kind, ctx);
        const headers: Record<string, string> = {};
        if (ctx.unsubscribeUrl) {
          headers["List-Unsubscribe"] = `<${ctx.unsubscribeUrl}>`;
          headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
        }
        const res = await sendEmail({
          to: r.email,
          subject: built.subject,
          html: built.html,
          text: built.text,
          headers: Object.keys(headers).length ? headers : undefined,
          tags: { kind, webinar: w.slug },
          idempotencyKey: `webinar-email:${r.id}:${kind}`,
        });

        if (res.ok) {
          report.sent += 1;
          await db
            .from("webinar_emails")
            .update({
              status: "sent",
              provider_message_id: res.id,
              sent_at: new Date().toISOString(),
              included_meeting_url: !!ctx.meetingUrl && kind !== "follow_up",
              included_offer: !!ctx.offer,
              error: null,
            })
            .eq("id", claimed.id);
          if (ctx.offer && r.lead_id) {
            await db.from("lead_activities").insert({
              lead_id: r.lead_id,
              type: "email",
              body: `Post-webinar offer email sent (${r.recommended_program.replace(/_/g, " ")}).`,
              data: { webinar_id: w.id, kind },
            });
          }
        } else {
          report.failed += 1;
          // Permanent errors (e.g. invalid address, unverified sender) are not retried.
          await db
            .from("webinar_emails")
            .update({ status: "failed", error: res.error, ...(res.retryable ? {} : { attempts: MAX_ATTEMPTS }) })
            .eq("id", claimed.id);
          if (res.rateLimited) {
            report.stoppedEarly = true;
            break outer;
          }
        }
        await sleep(SEND_SPACING_MS);
      }
    }
  }
  return report;
}

export type { WebinarRow, RegRow };
