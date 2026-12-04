import { NextResponse, after, type NextRequest } from "next/server";
import { createHmac } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CHANNELS, classifySource, type Channel } from "@/lib/attribution";
import { registrationSchema, normalizeEmail } from "@/lib/webinar/validation";
import { segmentFor } from "@/lib/webinar/segment";
import { isRegistrationOpen } from "@/lib/webinar/data";
import { CRM_COLUMNS, linkRegistrationToLead, type RegistrationForCrm } from "@/lib/webinar/crm";
import { emailConfig } from "@/lib/webinar/email/provider";
import { processWebinarEmails } from "@/lib/webinar/email/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MIN_FILL_MS = 2500;
const DB_LIMIT_PER_HOUR = Number(process.env.WEBINAR_RATE_LIMIT_PER_HOUR) || 10;
const BURST_LIMIT = Number(process.env.LEAD_RATE_LIMIT_BURST) || 8;
const CONSENT_VERSION = "webinar-2026-12";

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
}

function ipHash(ip: string) {
  const salt = process.env.LEAD_IP_SALT || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-salt";
  return createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);
}

function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // some in-app browsers (Instagram) omit Origin on same-origin POST
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json(403, { ok: false, error: "forbidden" });

  const ip = clientIp(req.headers);
  if (!rateLimit(`webinar:${ip}`, BURST_LIMIT, 10 * 60 * 1000)) return json(429, { ok: false, error: "rate_limited" });

  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 12_000) return json(413, { ok: false, error: "too_large" });
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }

  // Honeypot / timing: pretend success so bots learn nothing.
  const hp = body as { website_url?: unknown; elapsed_ms?: unknown };
  if ((typeof hp?.website_url === "string" && hp.website_url.length > 0) || (typeof hp?.elapsed_ms === "number" && hp.elapsed_ms < MIN_FILL_MS)) {
    return json(200, { ok: true });
  }

  const parsed = registrationSchema.safeParse(body);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => ({ path: i.path.join("."), code: i.message }));
    return json(422, { ok: false, error: "validation", fields });
  }
  const d = parsed.data;

  const db = createServiceClient();
  if (!db) return json(503, { ok: false, error: "not_configured" });

  try {
    const { data: webinar } = await db
      .from("webinars")
      .select("id, slug, title_en, starts_at, duration_minutes, registration_status")
      .eq("id", d.webinar_id)
      .maybeSingle();
    if (!webinar || !isRegistrationOpen(webinar)) return json(409, { ok: false, error: "closed" });

    // Idempotency: a retried/double-clicked submission is acknowledged, not stored twice.
    const { data: sameSubmission } = await db.from("webinar_registrations").select("id").eq("submission_id", d.submission_id).maybeSingle();
    if (sameSubmission) return json(200, { ok: true, duplicate: true });

    const hash = ipHash(ip);
    const { count } = await db
      .from("webinar_registrations")
      .select("id", { count: "exact", head: true })
      .eq("metadata->>ip_hash", hash)
      .gte("created_at", new Date(Date.now() - 3600_000).toISOString());
    if ((count ?? 0) >= DB_LIMIT_PER_HOUR) return json(429, { ok: false, error: "rate_limited" });

    const seg = segmentFor(d.professional_category);
    const a = d.attribution || {};
    const source = CHANNELS.includes(a.source as Channel) ? (a.source as Channel) : classifySource({ utmSource: a.utm_source });
    const nowIso = new Date().toISOString();

    const { data: inserted, error } = await db
      .from("webinar_registrations")
      .insert({
        webinar_id: webinar.id,
        full_name: d.full_name,
        email: d.email,
        email_normalized: normalizeEmail(d.email),
        phone: d.phone,
        whatsapp: d.whatsapp,
        country: d.country,
        professional_category: d.professional_category,
        job_title: d.job_title,
        industry: d.industry,
        company_name: d.company_name || null,
        team_size: d.team_size || null,
        segment: seg.segment,
        recommended_program: seg.recommendedProgram,
        lang: d.lang,
        consent_event: true,
        consent_event_at: nowIso,
        consent_marketing: d.consent_marketing,
        consent_marketing_at: d.consent_marketing ? nowIso : null,
        consent_version: CONSENT_VERSION,
        source: source.slice(0, 40),
        utm_source: a.utm_source || null,
        utm_medium: a.utm_medium || null,
        utm_campaign: a.utm_campaign || null,
        utm_content: a.utm_content || null,
        utm_term: a.utm_term || null,
        submission_id: d.submission_id,
        metadata: {
          ip_hash: hash,
          landing_page: a.landing_page || null,
          referrer: a.referrer || null,
          first_touch_source: a.first_touch_source || null,
          consent_version: CONSENT_VERSION,
          user_agent: (req.headers.get("user-agent") || "").slice(0, 200),
        },
      })
      .select(CRM_COLUMNS)
      .single();

    if (error || !inserted) {
      if (error?.code === "23505") {
        // Same normalised email already registered for this webinar (or a concurrent double submit).
        const already = /email/i.test(error.message || "") || /webinar_reg_unique_email/.test(error.details || error.message || "");
        return json(200, { ok: true, duplicate: true, already_registered: already });
      }
      console.error("webinar registration insert failed", error?.code); // never log the payload
      return json(500, { ok: false, error: "server" });
    }

    // CRM: reuse the existing lead (same email/phone) or create one. A failure here is
    // repaired by the email scheduler, so the person's registration is never lost.
    await linkRegistrationToLead(db, inserted as unknown as RegistrationForCrm, webinar).catch((e) =>
      console.error("webinar crm link error", (e as Error)?.name),
    );

    const email = emailConfig();
    if (email.configured) {
      const registrationId = (inserted as { id: string }).id;
      after(async () => {
        try {
          await processWebinarEmails({ registrationId, budgetMs: 20_000 });
        } catch (e) {
          console.error("confirmation email error", (e as Error)?.name);
        }
      });
    }

    return json(201, { ok: true, email: email.configured });
  } catch (e) {
    console.error("webinar route error", (e as Error)?.name);
    return json(500, { ok: false, error: "server" });
  }
}
