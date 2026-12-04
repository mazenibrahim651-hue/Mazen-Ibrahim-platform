import Link from "next/link";
import { notFound } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/admin/auth";
import { LEAD_STATUSES, PRIORITIES, PRIORITY_LABEL, STATUS_LABEL } from "@/lib/validation";
import { SERVICE_LABEL_EN } from "@/lib/services";
import {
  BUDGET_RANGES, CHALLENGES, COMPANY_SIZES, COUNTRIES, DECISION_AUTHORITY, INDUSTRIES, RE_LOCATIONS, RE_PAYMENT,
  RE_PURPOSES, RE_BUDGETS, RE_BUDGETS_LEGACY, RE_MARKETS, RE_SEGMENTS, REVENUE_RANGES, ROLES, SALES_TEAM_SIZES, START_TIMELINES, RE_TIMELINES, YEARS_IN_BUSINESS,
  ACADEMY_CATEGORIES, labelOf,
} from "@/lib/lead-options";
import { FollowUpInput, LocalTime } from "@/components/admin/client";
import { PriorityBadge, StatusBadge, waLink } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/social-icons";
import { addNote, deleteLead, updateLead } from "../../actions";
import { ATTENDANCE_LABEL, PROFESSIONAL_CATEGORIES, PROGRAM_LABEL, SEGMENT_LABEL, TEAM_SIZES, WEBINAR_INDUSTRIES, optLabel, type RecommendedProgram, type Segment } from "@/lib/webinar/options";

export const metadata = { title: "Lead" };

const ERRORS: Record<string, string> = {
  save_failed: "Saving failed. Please try again.",
  confirm_delete: "Type DELETE to confirm deletion.",
  delete_failed: "Delete failed.",
};

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[10rem_1fr] gap-3 py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="break-words text-ink">{value || <span className="text-muted">—</span>}</dd>
    </div>
  );
}

export default async function LeadDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; e?: string }>;
}) {
  const staff = await requireStaff();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createSessionClient();

  const { data: lead } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
  if (!lead) notFound();

  const [{ data: activities }, { data: staffList }, { data: related }, { data: webinarRegs }] = await Promise.all([
    supabase.from("lead_activities").select("id, created_at, type, body, actor_id").eq("lead_id", id).order("created_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("id, full_name, email, is_active"),
    supabase
      .from("leads")
      .select("id, full_name, service_type, status, created_at")
      .neq("id", id)
      .or(lead.email ? `phone.eq."${lead.phone}",email.eq."${lead.email}"` : `phone.eq."${lead.phone}"`)
      .limit(10),
    supabase
      .from("webinar_registrations")
      .select("id, created_at, webinar_id, professional_category, segment, recommended_program, job_title, company_name, team_size, industry, phone, consent_marketing, attendance_status, registration_status, webinars(title_en, starts_at)")
      .eq("lead_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const names = new Map((staffList || []).map((s) => [s.id, s.full_name || s.email || "Staff"]));
  const breakdown = (lead.metadata?.score_breakdown || {}) as Record<string, number>;
  const re = (lead.metadata?.real_estate || {}) as Record<string, string>;
  const isRE = lead.service_type === "real_estate";
  const isAcademy = lead.service_type === "academy";
  const isWebinar = lead.service_type === "webinar";
  type WebinarReg = {
    id: string; created_at: string; webinar_id: string; professional_category: string; segment: string; recommended_program: string;
    job_title: string; company_name: string | null; team_size: string | null; industry: string; phone: string; consent_marketing: boolean;
    attendance_status: string; registration_status: string; webinars: { title_en: string; starts_at: string } | null;
  };
  const wRegs = (webinarRegs || []) as unknown as WebinarReg[];
  const challenges = Array.isArray(lead.main_challenges) ? (lead.main_challenges as string[]) : [];

  return (
    <div>
      <Link href="/admin/leads" className="text-sm text-navy underline">← All leads</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">{lead.full_name}</h1>
          <p className="text-sm text-muted">
            {lead.company_name || "—"} · {SERVICE_LABEL_EN[lead.service_type] ?? lead.service_type} · received <LocalTime iso={lead.created_at} />
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <StatusBadge status={lead.status} />
            <PriorityBadge priority={lead.priority} override={lead.priority_override} score={lead.lead_score} />
          </div>
        </div>
        <a href={waLink(lead.phone, lead.full_name)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#1f8f4e] px-4 font-semibold text-white">
          <WhatsAppIcon /> WhatsApp {lead.phone}
        </a>
      </div>

      {sp.saved && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Saved.</p>}
      {sp.e && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{ERRORS[sp.e] ?? "Something went wrong."}</p>}
      {related && related.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-semibold">Possible duplicates (same phone or email):</p>
          <ul className="mt-1 list-disc ps-5">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/leads/${r.id}`} className="underline">{r.full_name}</Link> · {SERVICE_LABEL_EN[r.service_type] ?? r.service_type} · {STATUS_LABEL[r.status as keyof typeof STATUS_LABEL]} · <LocalTime iso={r.created_at} withTime={false} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="grid gap-6">
          <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="contact-h">
            <h2 id="contact-h" className="font-bold text-navy">Contact</h2>
            <dl className="mt-2 divide-y divide-line">
              <Row label="WhatsApp" value={<span dir="ltr">{lead.phone}</span>} />
              <Row label="Email" value={lead.email && <a href={`mailto:${lead.email}`} className="underline">{lead.email}</a>} />
              <Row label="Country / city" value={[labelOf(COUNTRIES, lead.country), lead.city].filter(Boolean).join(" · ")} />
              <Row label="Form language" value={lead.metadata?.lang === "en" ? "English" : "Arabic"} />
            </dl>
          </section>

          {wRegs.length > 0 && (
            <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="web-h">
              <h2 id="web-h" className="font-bold text-navy">Webinar registrations</h2>
              <ul className="mt-2 divide-y divide-line">
                {wRegs.map((r) => (
                  <li key={r.id} className="py-3 text-sm">
                    <Link href={`/admin/webinars/${r.webinar_id}?q=${encodeURIComponent(lead.full_name)}`} className="font-semibold text-navy underline">{r.webinars?.title_en ?? "Webinar"}</Link>
                    <span className="text-muted"> · registered <LocalTime iso={r.created_at} withTime={false} /></span>
                    <dl className="mt-1 divide-y divide-line">
                      <Row label="Category" value={`${optLabel(PROFESSIONAL_CATEGORIES, r.professional_category)} · ${SEGMENT_LABEL[r.segment as Segment] ?? r.segment}`} />
                      <Row label="Recommended" value={PROGRAM_LABEL[r.recommended_program as RecommendedProgram]?.en ?? r.recommended_program} />
                      <Row label="Job title" value={r.job_title} />
                      <Row label="Company / team" value={[r.company_name, r.team_size ? `team ${optLabel(TEAM_SIZES, r.team_size)}` : ""].filter(Boolean).join(" · ")} />
                      <Row label="Industry" value={optLabel(WEBINAR_INDUSTRIES, r.industry)} />
                      <Row label="Mobile" value={<span dir="ltr">{r.phone}</span>} />
                      <Row label="Marketing consent" value={r.consent_marketing ? "Yes" : "No"} />
                      <Row label="Attendance" value={`${ATTENDANCE_LABEL[r.attendance_status as keyof typeof ATTENDANCE_LABEL] ?? r.attendance_status}${r.registration_status === "cancelled" ? " (cancelled)" : ""}`} />
                    </dl>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!isRE && !isAcademy && !isWebinar && (
            <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="biz-h">
              <h2 id="biz-h" className="font-bold text-navy">Business & decision</h2>
              <dl className="mt-2 divide-y divide-line">
                <Row label="Company" value={lead.company_name} />
                <Row label="Website" value={lead.company_website && <a href={lead.company_website} target="_blank" rel="noopener noreferrer nofollow" className="underline">{lead.company_website}</a>} />
                <Row label="Industry" value={labelOf(INDUSTRIES, lead.industry)} />
                <Row label="Years in business" value={labelOf(YEARS_IN_BUSINESS, lead.years_in_business)} />
                <Row label="Employees" value={labelOf(COMPANY_SIZES, lead.company_size)} />
                <Row label="Sales team" value={labelOf(SALES_TEAM_SIZES, lead.sales_team_size)} />
                <Row label="Role" value={labelOf(ROLES, lead.role)} />
                <Row label="Budget approval" value={labelOf(DECISION_AUTHORITY, lead.decision_authority)} />
                <Row label="Revenue range" value={labelOf(REVENUE_RANGES, lead.revenue_range)} />
                <Row label="Budget range" value={labelOf(BUDGET_RANGES, lead.budget_range)} />
                <Row label="Start" value={labelOf(START_TIMELINES, lead.start_timeline)} />
              </dl>
            </section>
          )}
          {isRE && (
            <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="re-h">
              <h2 id="re-h" className="font-bold text-navy">Real estate request</h2>
              <dl className="mt-2 divide-y divide-line">
                <Row label="Buyer type" value={labelOf(RE_SEGMENTS, re.buyer_segment)} />
                <Row label="Market" value={labelOf(RE_MARKETS, re.target_market)} />
                <Row label="Purpose" value={labelOf(RE_PURPOSES, re.investment_purpose)} />
                <Row label="Location" value={labelOf(RE_LOCATIONS, re.preferred_location)} />
                <Row label="Budget" value={labelOf([...RE_BUDGETS, ...RE_BUDGETS_LEGACY], lead.budget_range)} />
                <Row label="Payment" value={labelOf(RE_PAYMENT, re.payment_method)} />
                <Row label="Timeline" value={labelOf(RE_TIMELINES, lead.start_timeline)} />
              </dl>
            </section>
          )}

          {!isWebinar && (
          <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="ch-h">
            <h2 id="ch-h" className="font-bold text-navy">{isAcademy ? "Interests" : isRE ? "Notes from applicant" : "Commercial challenge"}</h2>
            {challenges.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {challenges.map((c) => (
                  <li key={c} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink">{labelOf(isAcademy ? ACADEMY_CATEGORIES : CHALLENGES, c)}</li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-sm whitespace-pre-wrap text-ink" dir="auto">{lead.challenge_description || "—"}</p>
          </section>
          )}

          <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="attr-h">
            <h2 id="attr-h" className="font-bold text-navy">Attribution & scoring</h2>
            <dl className="mt-2 divide-y divide-line">
              <Row label="Source (last touch)" value={<span className="capitalize">{lead.source}</span>} />
              <Row label="First touch" value={<span className="capitalize">{lead.metadata?.first_touch_source}</span>} />
              <Row label="UTM" value={[lead.utm_source, lead.utm_medium, lead.utm_campaign, lead.utm_content, lead.utm_term].filter(Boolean).join(" / ")} />
              <Row label="Landing page" value={lead.metadata?.landing_page} />
              <Row label="Score breakdown" value={Object.keys(breakdown).length ? Object.entries(breakdown).map(([k, v]) => `${k}: ${v}`).join(" · ") : "Not scored"} />
              <Row label="Consent recorded" value={<LocalTime iso={lead.consent_at} />} />
            </dl>
            <p className="mt-2 text-xs text-muted">Scores are internal prioritisation indicators, not predictions of purchase.</p>
          </section>
        </div>

        <div className="grid content-start gap-6">
          <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="manage-h">
            <h2 id="manage-h" className="font-bold text-navy">Manage</h2>
            <form action={updateLead} className="mt-3 grid gap-3">
              <input type="hidden" name="id" value={lead.id} />
              <div>
                <label htmlFor="status" className="text-sm font-semibold text-ink">Status</label>
                <select id="status" name="status" defaultValue={lead.status} className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-white px-3">
                  {LEAD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="next_follow_up" className="text-sm font-semibold text-ink">Next follow-up</label>
                <FollowUpInput iso={lead.next_follow_up} />
              </div>
              <div>
                <label htmlFor="assigned_to" className="text-sm font-semibold text-ink">Assigned to</label>
                <select id="assigned_to" name="assigned_to" defaultValue={lead.assigned_to || ""} className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-white px-3">
                  <option value="">Unassigned</option>
                  {(staffList || []).filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="priority_override" className="text-sm font-semibold text-ink">Priority override</label>
                <select id="priority_override" name="priority_override" defaultValue={lead.priority_override || ""} className="mt-1 block min-h-11 w-full rounded-lg border border-line bg-white px-3">
                  <option value="">Automatic ({PRIORITY_LABEL[(lead.priority || "review") as keyof typeof PRIORITY_LABEL]})</option>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
                </select>
              </div>
              <button className="min-h-11 rounded-lg bg-navy font-semibold text-white">Save changes</button>
            </form>
          </section>

          <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="notes-h">
            <h2 id="notes-h" className="font-bold text-navy">Add note</h2>
            <form action={addNote} className="mt-3 grid gap-2">
              <input type="hidden" name="id" value={lead.id} />
              <label htmlFor="body" className="sr-only">Note</label>
              <textarea id="body" name="body" rows={3} maxLength={4000} className="block w-full rounded-lg border border-line px-3 py-2" placeholder="Internal note (not visible to the lead)" dir="auto" />
              <div className="flex flex-wrap gap-2">
                <button name="kind" value="note" className="min-h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white">Add note</button>
                <button name="kind" value="contact" className="min-h-10 rounded-lg border border-line px-4 text-sm font-semibold text-navy">Log contact</button>
              </div>
            </form>
          </section>

          <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="tl-h">
            <h2 id="tl-h" className="font-bold text-navy">Activity</h2>
            <ol className="mt-3 grid gap-3">
              {(activities || []).map((a) => (
                <li key={a.id} className="border-s-2 border-line ps-3 text-sm">
                  <p className="text-xs text-muted">
                    <LocalTime iso={a.created_at} /> · {a.type.replace(/_/g, " ")} · {a.actor_id ? names.get(a.actor_id) ?? "Staff" : "System"}
                  </p>
                  {a.body && <p className="mt-0.5 whitespace-pre-wrap text-ink" dir="auto">{a.body}</p>}
                </li>
              ))}
            </ol>
          </section>

          {staff.role === "owner" && (
            <section className="rounded-xl border border-rose-200 bg-white p-5" aria-labelledby="del-h">
              <h2 id="del-h" className="font-bold text-rose-800">Data request</h2>
              <p className="mt-1 text-sm text-muted">Export this lead&apos;s data, or permanently delete it on request.</p>
              <a href={`/admin/leads/export?id=${lead.id}&format=json`} className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-line px-3 text-sm font-semibold text-navy">Export JSON</a>
              <form action={deleteLead} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={lead.id} />
                <label htmlFor="confirm" className="sr-only">Type DELETE to confirm</label>
                <input id="confirm" name="confirm" placeholder="Type DELETE" className="min-h-10 rounded-lg border border-line px-3 text-sm" autoComplete="off" />
                <button className="min-h-10 rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white">Delete permanently</button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
