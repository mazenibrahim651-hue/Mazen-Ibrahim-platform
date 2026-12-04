import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { optLabel, PROFESSIONAL_CATEGORIES, SEGMENT_LABEL, type Segment } from "@/lib/webinar/options";

export type RegistrationForCrm = {
  id: string;
  webinar_id: string;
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
  consent_marketing: boolean;
  source: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  submission_id: string | null;
  metadata: Record<string, unknown>;
};

export const CRM_COLUMNS =
  "id, webinar_id, full_name, email, phone, whatsapp, country, professional_category, job_title, industry, company_name, team_size, segment, recommended_program, lang, consent_marketing, source, utm_source, utm_medium, utm_campaign, utm_content, utm_term, submission_id, metadata";

const PRIORITY: Record<Segment, "high" | "medium" | "review"> = { corporate: "high", manager: "medium", individual: "review" };

/**
 * Attach a webinar registration to the existing CRM. An existing lead with the same
 * email or WhatsApp/phone is reused and only gets a timeline entry — its fields,
 * status, owner and history are never overwritten. Otherwise a new lead is created
 * with service_type "webinar". Returns the lead id (or null on failure).
 */
export async function linkRegistrationToLead(
  db: SupabaseClient,
  reg: RegistrationForCrm,
  webinar: { title_en: string; slug: string },
): Promise<{ leadId: string | null; created: boolean }> {
  const phones = [...new Set([reg.whatsapp, reg.phone])];
  const orFilter = [`email.eq."${reg.email}"`, ...phones.map((p) => `phone.eq."${p}"`)].join(",");
  const { data: existing, error: findErr } = await db
    .from("leads")
    .select("id")
    .or(orFilter)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (findErr) {
    console.error("webinar crm lookup failed", findErr.code);
    return { leadId: null, created: false };
  }

  const categoryLabel = optLabel(PROFESSIONAL_CATEGORIES, reg.professional_category);
  const activity = {
    type: "webinar_registration",
    body: `Registered for webinar "${webinar.title_en}" · ${categoryLabel} · segment ${SEGMENT_LABEL[reg.segment as Segment] ?? reg.segment}${
      reg.consent_marketing ? " · marketing consent" : ""
    }`,
    data: {
      webinar_id: reg.webinar_id,
      webinar_slug: webinar.slug,
      registration_id: reg.id,
      professional_category: reg.professional_category,
      segment: reg.segment,
      recommended_program: reg.recommended_program,
      consent_marketing: reg.consent_marketing,
    },
  };

  let leadId = existing?.id as string | undefined;
  let created = false;

  if (!leadId) {
    const meta = reg.metadata || {};
    const { data: lead, error } = await db
      .from("leads")
      .insert({
        full_name: reg.full_name,
        email: reg.email,
        // The CRM's click-to-WhatsApp uses leads.phone, so store the WhatsApp number there.
        phone: reg.whatsapp,
        country: reg.country,
        company_name: reg.company_name || null,
        industry: reg.industry,
        role: reg.job_title,
        sales_team_size: reg.team_size || null,
        service_type: "webinar",
        source: reg.source,
        utm_source: reg.utm_source,
        utm_medium: reg.utm_medium,
        utm_campaign: reg.utm_campaign,
        utm_content: reg.utm_content,
        utm_term: reg.utm_term,
        lead_score: null,
        priority: PRIORITY[reg.segment as Segment] ?? "review",
        consent_at: new Date().toISOString(),
        submission_id: reg.submission_id,
        metadata: {
          lang: reg.lang,
          ip_hash: meta.ip_hash ?? null,
          landing_page: meta.landing_page ?? null,
          referrer: meta.referrer ?? null,
          first_touch_source: meta.first_touch_source ?? null,
          consent_version: meta.consent_version ?? null,
          webinar: {
            webinar_id: reg.webinar_id,
            registration_id: reg.id,
            professional_category: reg.professional_category,
            segment: reg.segment,
            recommended_program: reg.recommended_program,
            job_title: reg.job_title,
            call_phone: reg.phone !== reg.whatsapp ? reg.phone : null,
            consent_marketing: reg.consent_marketing,
          },
        },
      })
      .select("id")
      .single();
    if (error || !lead) {
      console.error("webinar lead insert failed", error?.code);
      return { leadId: null, created: false };
    }
    leadId = lead.id as string;
    created = true;
    await db.from("lead_activities").insert({
      lead_id: leadId,
      type: "created",
      body: "Lead created from webinar registration.",
      data: { source: reg.source, service_type: "webinar" },
    });
  }

  await db.from("lead_activities").insert({ ...activity, lead_id: leadId });
  const { error: linkErr } = await db.from("webinar_registrations").update({ lead_id: leadId }).eq("id", reg.id);
  if (linkErr) console.error("webinar registration link failed", linkErr.code);
  return { leadId, created };
}
