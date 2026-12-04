import { NextResponse, type NextRequest } from "next/server";
import { createHmac } from "node:crypto";
import { leadSubmissionSchema, type LeadSubmission } from "@/lib/validation";
import { scoreBusinessLead, scoreRealEstateLead, type ScoreResult, type ScoringWeights } from "@/lib/scoring";
import { createServiceClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CHANNELS, classifySource, type Channel } from "@/lib/attribution";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_FILL_MS = 3000; // faster than this is almost certainly a bot
const DB_LIMIT_PER_HOUR = Number(process.env.LEAD_RATE_LIMIT_PER_HOUR) || 6;
const BURST_LIMIT = Number(process.env.LEAD_RATE_LIMIT_BURST) || 8; // per 10 minutes, per instance
const DUPLICATE_WINDOW_HOURS = 24;

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
}

function ipHash(ip: string) {
  const salt = process.env.LEAD_IP_SALT || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-salt";
  return createHmac("sha256", salt).update(ip).digest("hex").slice(0, 32);
}

function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // some in-app browsers omit Origin on same-origin POST
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

/** Map a validated submission to a leads row (without server-only fields). */
function toRow(d: LeadSubmission) {
  const a = d.attribution || {};
  const base = {
    full_name: d.full_name,
    phone: d.phone,
    country: d.country,
    service_type: d.service_type,
    challenge_description: d.challenge_description || null,
    start_timeline: ("start_timeline" in d && d.start_timeline) || null,
    utm_source: a.utm_source || null,
    utm_medium: a.utm_medium || null,
    utm_campaign: a.utm_campaign || null,
    utm_content: a.utm_content || null,
    utm_term: a.utm_term || null,
    submission_id: d.submission_id,
  };
  switch (d.service_type) {
    case "business_growth":
    case "corporate_training":
    case "consultation":
      return {
        ...base,
        email: d.email,
        city: d.city,
        company_name: d.company_name || null,
        company_website: d.company_website || null,
        industry: d.industry || null,
        years_in_business: d.years_in_business || null,
        company_size: d.company_size || null,
        sales_team_size: d.sales_team_size || null,
        role: d.role,
        decision_authority: d.decision_authority,
        main_challenges: d.main_challenges,
        revenue_range: d.revenue_range || null,
        budget_range: d.budget_range || null,
      };
    case "real_estate":
      return { ...base, budget_range: d.budget_range };
    case "academy":
      return { ...base, email: d.email || null, main_challenges: d.interests };
  }
}

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json(403, { ok: false, error: "forbidden" });

  const ip = clientIp(req.headers);
  if (!rateLimit(`lead:${ip}`, BURST_LIMIT, 10 * 60 * 1000)) return json(429, { ok: false, error: "rate_limited" });

  let body: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 20_000) return json(413, { ok: false, error: "too_large" });
    body = JSON.parse(raw);
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }

  // Honeypot / timing: pretend success so bots get no signal.
  const hp = body as { website_url?: unknown; elapsed_ms?: unknown };
  if ((typeof hp?.website_url === "string" && hp.website_url.length > 0) ||
      (typeof hp?.elapsed_ms === "number" && hp.elapsed_ms < MIN_FILL_MS)) {
    return json(200, { ok: true });
  }

  const parsed = leadSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    // Return field paths + codes only; never echo submitted values.
    const fields = parsed.error.issues.map((i) => ({ path: i.path.join("."), code: i.message }));
    return json(422, { ok: false, error: "validation", fields });
  }
  const d = parsed.data;

  const db = createServiceClient();
  if (!db) return json(503, { ok: false, error: "not_configured" });

  const hash = ipHash(ip);
  try {
    // Idempotency: the same submission_id is never stored twice (double-click / retry).
    const { data: existingSubmission } = await db
      .from("leads")
      .select("id")
      .eq("submission_id", d.submission_id)
      .maybeSingle();
    if (existingSubmission) return json(200, { ok: true, duplicate: true });

    // Database-backed rate limit per hashed IP.
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await db
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("metadata->>ip_hash", hash)
      .gte("created_at", since);
    if ((count ?? 0) >= DB_LIMIT_PER_HOUR) return json(429, { ok: false, error: "rate_limited" });

    // Duplicate detection: same phone + same service within the window → log, don't create.
    const dupSince = new Date(Date.now() - DUPLICATE_WINDOW_HOURS * 3600 * 1000).toISOString();
    const { data: dup } = await db
      .from("leads")
      .select("id")
      .eq("phone", d.phone)
      .eq("service_type", d.service_type)
      .gte("created_at", dupSince)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (dup) {
      await db.from("lead_activities").insert({
        lead_id: dup.id,
        type: "duplicate_submission",
        body: "The same contact submitted this form again.",
        data: { submission_id: d.submission_id },
      });
      return json(200, { ok: true, duplicate: true });
    }

    // Scoring (weights are configurable in site_settings).
    let result: ScoreResult;
    if (d.service_type === "real_estate") {
      result = scoreRealEstateLead(d);
    } else if (d.service_type === "academy") {
      result = { score: null, priority: "review", breakdown: {} };
    } else {
      const { data: w } = await db.from("site_settings").select("value").eq("key", "scoring_weights").maybeSingle();
      result = scoreBusinessLead(d, (w?.value as Partial<ScoringWeights>) || undefined);
    }

    const a = d.attribution || {};
    // Trust only known channel names from the client; otherwise re-derive from UTM.
    const source = CHANNELS.includes(a.source as Channel)
      ? (a.source as Channel)
      : classifySource({ utmSource: a.utm_source });

    const metadata: Record<string, unknown> = {
      ip_hash: hash,
      lang: d.lang,
      score_breakdown: result.breakdown,
      landing_page: a.landing_page || null,
      referrer: a.referrer || null,
      first_touch_source: a.first_touch_source || null,
      consent_version: "2026-12-draft",
      user_agent: (req.headers.get("user-agent") || "").slice(0, 200),
    };
    if (d.service_type === "real_estate") {
      metadata.real_estate = {
        buyer_segment: d.buyer_segment,
        target_market: d.target_market,
        investment_purpose: d.investment_purpose,
        preferred_location: d.preferred_location,
        payment_method: d.payment_method,
      };
    }

    const { data: inserted, error } = await db
      .from("leads")
      .insert({
        ...toRow(d),
        source: source.slice(0, 40),
        lead_score: result.score,
        priority: result.priority,
        consent_at: new Date().toISOString(),
        metadata,
      })
      .select("id")
      .single();

    if (error || !inserted) {
      // Unique violation on submission_id = concurrent double submit.
      if (error?.code === "23505") return json(200, { ok: true, duplicate: true });
      console.error("lead insert failed", error?.code); // no payload logged
      return json(500, { ok: false, error: "server" });
    }

    await db.from("lead_activities").insert({
      lead_id: inserted.id,
      type: "created",
      body: "Application submitted via website.",
      data: { source, service_type: d.service_type, score: result.score },
    });

    return json(201, { ok: true });
  } catch (e) {
    console.error("lead route error", (e as Error)?.name);
    return json(500, { ok: false, error: "server" });
  }
}
