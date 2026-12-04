import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, CheckCircle2, Download, ExternalLink } from "lucide-react";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/admin/auth";
import {
  WEBINAR_ADMIN_COLUMNS,
  countBy,
  emailSummary,
  filterRegistrations,
  loadEmailLog,
  loadRegistrations,
  type AdminWebinar,
  type RegFilters,
} from "@/lib/admin/webinars";
import {
  ATTENDANCE,
  ATTENDANCE_LABEL,
  EMAIL_KINDS,
  EMAIL_KIND_LABEL,
  PROFESSIONAL_CATEGORIES,
  PROGRAM_LABEL,
  RESIDENCE_COUNTRIES,
  SEGMENT_LABEL,
  TEAM_SIZES,
  WEBINAR_INDUSTRIES,
  optLabel,
  type RecommendedProgram,
  type Segment,
} from "@/lib/webinar/options";
import { emailConfig, senderStatus } from "@/lib/webinar/email/provider";
import { formatEventDate, scheduleLine } from "@/lib/webinar/time";
import { SOURCES } from "@/lib/admin/leads";
import { LocalTime } from "@/components/admin/client";
import { Stat, waLink } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/social-icons";
import { WebinarForm } from "@/components/admin/webinar-form";
import { markAttendance, runEmailQueue, sendTestEmail, updateRegistration } from "../actions";

export const metadata = { title: "Webinar" };
const PAGE = 50;
const sel = "min-h-10 rounded-lg border border-line bg-white px-2 text-sm";

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <h2 className="font-bold text-navy">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No data yet.</p>
      ) : (
        <ul className="mt-4 grid gap-2.5">
          {rows.slice(0, 12).map(([label, n]) => (
            <li key={label} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 text-sm">
              <span className="truncate text-ink" title={label}>{label}</span>
              <span className="h-2.5 rounded-full bg-ivory"><span className="block h-2.5 rounded-full bg-navy" style={{ width: `${(n / max) * 100}%` }} /></span>
              <span className="tabular text-end font-semibold text-navy">{n}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const EMAIL_TONE: Record<string, string> = {
  sent: "bg-emerald-50 text-emerald-800 border-emerald-200",
  failed: "bg-rose-50 text-rose-800 border-rose-200",
  sending: "bg-blue-50 text-blue-800 border-blue-200",
  skipped: "bg-zinc-100 text-zinc-700 border-zinc-200",
};
const SHORT: Record<string, string> = { confirmation: "Conf", reminder_24h: "24h", reminder_1h: "1h", follow_up: "F/U" };

const ERRORS: Record<string, string> = { save_failed: "Saving failed. Please try again.", not_found: "Not found." };

export default async function WebinarDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<RegFilters & { saved?: string; e?: string; queue?: string; test?: string; attendance?: string }>;
}) {
  const staff = await requireStaff();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sp = await searchParams;
  const supabase = await createSessionClient();

  const { data: wRow } = await supabase.from("webinars").select(WEBINAR_ADMIN_COLUMNS).eq("id", id).maybeSingle();
  if (!wRow) notFound();
  const w = wRow as unknown as AdminWebinar;

  const [regs, emails, { data: staffList }] = await Promise.all([
    loadRegistrations(supabase, id),
    loadEmailLog(supabase, id),
    supabase.from("profiles").select("id, full_name, email, is_active"),
  ]);
  const staffName = new Map((staffList || []).map((s) => [s.id, s.full_name || s.email || "Staff"]));

  // Lead assignment lives on the CRM lead.
  const leadIds = [...new Set(regs.map((r) => r.lead_id).filter((x): x is string => !!x))];
  const leadInfo = new Map<string, { assigned_to: string | null; status: string }>();
  for (let i = 0; i < leadIds.length; i += 200) {
    const { data } = await supabase.from("leads").select("id, assigned_to, status").in("id", leadIds.slice(i, i + 200));
    for (const l of data || []) leadInfo.set(l.id, { assigned_to: l.assigned_to, status: l.status });
  }

  const active = regs.filter((r) => r.registration_status === "registered");
  const byCat = (c: string) => active.filter((r) => r.professional_category === c).length;
  const now = Date.now();
  const upcoming = new Date(w.starts_at).getTime() + w.duration_minutes * 60_000 > now;
  const email = emailConfig();
  const sender = staff.role === "owner" && email.configured ? await senderStatus() : null;
  const cronConfigured = !!process.env.CRON_SECRET;
  const summary = emailSummary(emails);

  const filtered = filterRegistrations(regs, sp, emails);
  const page = Math.max(1, Number(sp.page) || 1);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice((page - 1) * PAGE, page * PAGE);
  const keep = new URLSearchParams(
    Object.entries(sp).filter(([k, v]) => v && ["q", "category", "country", "industry", "source", "attendance", "marketing", "email"].includes(k)) as [string, string][],
  );
  const pageHref = (p: number) => `/admin/webinars/${id}?${new URLSearchParams({ ...Object.fromEntries(keep), page: String(p) })}`;
  const ret = new URLSearchParams({ ...Object.fromEntries(keep), ...(page > 1 ? { page: String(page) } : {}) }).toString();

  const [qMatched, qTotal, qNoShow] = (sp.attendance || "").split("-");
  const [qSent, qFailed, qHeld, qMore] = (sp.queue || "").split("-");

  return (
    <div>
      <Link href="/admin/webinars" className="text-sm text-navy underline">← All webinars</Link>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">{w.title_en} <span className="font-normal text-muted" dir="rtl">· {w.title_ar}</span></h1>
          <p className="text-sm text-ink">{formatEventDate(w.starts_at, w.timezone, "en")} · {scheduleLine(w.starts_at, "en")} · {w.duration_minutes} min</p>
          <p className="mt-1 text-xs text-muted">Status: <b className="capitalize">{w.registration_status}</b>{!upcoming && " · ended"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/webinar" target="_blank" rel="noopener" className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-navy hover:border-navy">
            <ExternalLink className="size-4" aria-hidden /> Public page
          </a>
          <a href={`/admin/webinars/${id}/export?${keep}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-navy hover:border-navy">
            <Download className="size-4" aria-hidden /> Export CSV
          </a>
        </div>
      </div>

      {/* Status messages */}
      {sp.saved && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Saved.</p>}
      {sp.e && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{ERRORS[sp.e] ?? sp.e}</p>}
      {sp.test && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Test email ({sp.test}) accepted by the provider. Check your inbox and spam folder.</p>}
      {sp.attendance && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Marked {qMatched} of {qTotal} pasted emails as attended{Number(qNoShow) ? `; ${qNoShow} remaining marked no-show` : ""}.</p>}
      {sp.queue && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Email run: {qSent} sent, {qFailed} failed, {qHeld} reminders waiting for the meeting URL{qMore ? " — more remain; run again" : ""}.</p>}

      {/* Operational alerts */}
      <div className="mt-4 grid gap-2">
        {upcoming && w.registration_status !== "draft" && !w.meeting_url && (
          <p role="alert" className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            <AlertTriangle className="size-4 shrink-0 translate-y-0.5" aria-hidden />
            <span><b>Meeting URL missing.</b> Confirmations go out without a join link, and the 24-hour and 1-hour reminders are held until you add it{staff.role === "owner" ? " below (Edit webinar)" : " (owner)"}.</span>
          </p>
        )}
        {!email.configured && (
          <p role="alert" className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="size-4 shrink-0 translate-y-0.5" aria-hidden />
            <span><b>Email is not configured.</b> No emails are being sent. Missing server variables: {email.missing.join(", ")}. Registrations are still stored and will receive their confirmation once email is configured (until the webinar ends).</span>
          </p>
        )}
        {sender && sender.status !== "verified" && (
          <p role="alert" className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="size-4 shrink-0 translate-y-0.5" aria-hidden />
            <span><b>Sender domain {sender.status === "unknown" ? "could not be checked" : "is not verified"}.</b> {sender.detail ?? ""}</span>
          </p>
        )}
        {email.configured && !cronConfigured && (
          <p role="alert" className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertTriangle className="size-4 shrink-0 translate-y-0.5" aria-hidden />
            <span><b>Scheduler not configured (CRON_SECRET missing).</b> Confirmations still send instantly, but reminders and follow-ups only go out when you press “Send due emails now”.</span>
          </p>
        )}
        {email.configured && sender?.status === "verified" && cronConfigured && (
          <p className="flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            <CheckCircle2 className="size-4 shrink-0 translate-y-0.5" aria-hidden /> Email delivery configured: provider key set, sender domain verified, scheduler secret set.
          </p>
        )}
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">
        <Stat label="Registrations" value={active.length} hint={regs.length !== active.length ? `${regs.length - active.length} cancelled` : undefined} />
        <Stat label="Business owners" value={byCat("business_owner")} hint="Corporate" />
        <Stat label="Sales managers" value={byCat("sales_manager")} hint="Manager" />
        <Stat label="Sales pros" value={byCat("sales_professional")} />
        <Stat label="Freelancers" value={byCat("freelancer")} />
        <Stat label="Beginners" value={byCat("aspiring")} hint="Aspiring" />
        <Stat label="Marketing consent" value={active.filter((r) => r.consent_marketing).length} />
        <Stat label="Attended" value={active.filter((r) => r.attendance_status === "attended").length} hint={`${active.filter((r) => r.attendance_status === "no_show").length} no-show`} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Bars title="By country" rows={countBy(active, (r) => optLabel(RESIDENCE_COUNTRIES, r.country))} />
        <Bars title="By industry" rows={countBy(active, (r) => optLabel(WEBINAR_INDUSTRIES, r.industry))} />
        <Bars title="By marketing source" rows={countBy(active, (r) => (r.source || "direct").replace(/^./, (c) => c.toUpperCase()))} />
        <Bars title="By UTM campaign" rows={countBy(active.filter((r) => r.utm_campaign), (r) => r.utm_campaign as string)} />
        <Bars title="Attendance" rows={countBy(active, (r) => ATTENDANCE_LABEL[r.attendance_status as keyof typeof ATTENDANCE_LABEL] ?? r.attendance_status)} />
        <div className="rounded-xl border border-line bg-white p-5">
          <h2 className="font-bold text-navy">Email delivery</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="text-xs text-muted"><tr><th className="text-start font-medium">Email</th><th className="text-end font-medium">Sent</th><th className="text-end font-medium">Failed</th><th className="text-end font-medium">In progress</th></tr></thead>
            <tbody className="divide-y divide-line">
              {EMAIL_KINDS.map((k) => (
                <tr key={k}><td className="py-1.5">{EMAIL_KIND_LABEL[k]}</td><td className="tabular text-end font-semibold text-emerald-800">{summary[k].sent}</td><td className="tabular text-end font-semibold text-rose-700">{summary[k].failed}</td><td className="tabular text-end text-muted">{summary[k].sending}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted">“Sent” = accepted by the email provider.</p>
        </div>
      </div>

      {/* Owner tools */}
      {staff.role === "owner" && (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-line bg-white p-5" aria-labelledby="ops-h">
            <h2 id="ops-h" className="font-bold text-navy">Email operations</h2>
            <p className="mt-1 text-sm text-muted">The scheduler sends due emails every few minutes. Use this to send anything due right now.</p>
            <form action={runEmailQueue} className="mt-3">
              <input type="hidden" name="webinar_id" value={id} />
              <button className="min-h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white" disabled={!email.configured}>Send due emails now</button>
            </form>
            <form action={sendTestEmail} className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
              <input type="hidden" name="webinar_id" value={id} />
              <label className="text-sm">
                <span className="block font-semibold text-ink">Test email to yourself</span>
                <select name="kind" className={`${sel} mt-1`}>{EMAIL_KINDS.map((k) => <option key={k} value={k}>{EMAIL_KIND_LABEL[k]}</option>)}</select>
              </label>
              <select name="lang" aria-label="Language" className={sel}><option value="ar">Arabic</option><option value="en">English</option></select>
              <button className="min-h-10 rounded-lg border border-line px-4 text-sm font-semibold text-navy" disabled={!email.configured}>Send test</button>
            </form>
          </section>
          <details className="rounded-xl border border-line bg-white p-5" open={!!sp.e && !sp.e.startsWith("Test")}>
            <summary className="cursor-pointer font-bold text-navy">Edit webinar (title, poster, date/time, description, meeting URL, status, offers)</summary>
            <div className="mt-4"><WebinarForm w={w} /></div>
          </details>
        </div>
      )}

      {/* Attendance import */}
      <details className="mt-6 rounded-xl border border-line bg-white p-5">
        <summary className="cursor-pointer font-bold text-navy">Mark attendance from a list of emails</summary>
        <form action={markAttendance} className="mt-3 grid gap-3">
          <input type="hidden" name="webinar_id" value={id} />
          <label className="text-sm text-muted" htmlFor="att-emails">Paste attendee emails (e.g. from the Zoom attendance report). Separated by new lines, commas or spaces.</label>
          <textarea id="att-emails" name="emails" rows={4} className="block w-full rounded-lg border border-line px-3 py-2 text-sm" dir="ltr" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="mark_rest_no_show" className="size-4 accent-navy" /> Mark everyone still “Unknown” as no-show</label>
          <div><button className="min-h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white">Update attendance</button></div>
        </form>
      </details>

      {/* Filters */}
      <form method="get" className="mt-6 grid gap-2 rounded-xl border border-line bg-white p-3 sm:grid-cols-2 lg:grid-cols-9">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={sp.q} placeholder="Search name, email, phone, company" className={`${sel} lg:col-span-2`} />
        <select name="category" aria-label="Category" defaultValue={sp.category || ""} className={sel}>
          <option value="">All categories</option>
          {PROFESSIONAL_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.en}</option>)}
        </select>
        <select name="country" aria-label="Country" defaultValue={sp.country || ""} className={sel}>
          <option value="">All countries</option>
          {RESIDENCE_COUNTRIES.map((c) => <option key={c.value} value={c.value}>{c.en}</option>)}
        </select>
        <select name="industry" aria-label="Industry" defaultValue={sp.industry || ""} className={sel}>
          <option value="">All industries</option>
          {WEBINAR_INDUSTRIES.map((c) => <option key={c.value} value={c.value}>{c.en}</option>)}
        </select>
        <select name="source" aria-label="Source" defaultValue={sp.source || ""} className={sel}>
          <option value="">All sources</option>
          {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select name="attendance" aria-label="Attendance" defaultValue={sp.attendance || ""} className={sel}>
          <option value="">Any attendance</option>
          {ATTENDANCE.map((a) => <option key={a} value={a}>{ATTENDANCE_LABEL[a]}</option>)}
        </select>
        <select name="marketing" aria-label="Marketing consent" defaultValue={sp.marketing || ""} className={sel}>
          <option value="">Any consent</option>
          <option value="yes">Marketing: yes</option>
          <option value="no">Marketing: no</option>
        </select>
        <select name="email" aria-label="Confirmation email" defaultValue={sp.email || ""} className={sel}>
          <option value="">Any confirmation</option>
          <option value="sent">Confirmation sent</option>
          <option value="failed">Confirmation failed</option>
          <option value="none">Not sent yet</option>
        </select>
        <div className="flex gap-2 lg:col-span-9">
          <button className="min-h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white">Apply filters</button>
          <Link href={`/admin/webinars/${id}`} className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm text-muted hover:text-ink">Reset</Link>
          <span className="ms-auto self-center text-sm text-muted">{filtered.length} matching</span>
        </div>
      </form>

      {/* Registrations */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[1280px] text-left text-sm">
          <thead className="border-b border-line bg-ivory/60 text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-3 py-2.5">Name</th>
              <th className="px-3 py-2.5">Category · Segment</th>
              <th className="px-3 py-2.5">Company / role</th>
              <th className="px-3 py-2.5">Country · Industry</th>
              <th className="px-3 py-2.5">WhatsApp</th>
              <th className="px-3 py-2.5">Source</th>
              <th className="px-3 py-2.5">Consent</th>
              <th className="px-3 py-2.5">Emails</th>
              <th className="px-3 py-2.5">Attendance · Assigned</th>
              <th className="px-3 py-2.5">Registered</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => {
              const e = emails.get(r.id) || {};
              const lead = r.lead_id ? leadInfo.get(r.lead_id) : undefined;
              return (
                <tr key={r.id} id={`r-${r.id}`} className={`align-top hover:bg-ivory/40 ${r.registration_status === "cancelled" ? "opacity-60" : ""}`}>
                  <td className="px-3 py-2.5">
                    {r.lead_id ? <Link href={`/admin/leads/${r.lead_id}`} className="font-semibold text-navy hover:underline">{r.full_name}</Link> : <span className="font-semibold text-ink">{r.full_name}</span>}
                    <a href={`mailto:${r.email}`} className="block text-xs text-muted hover:underline" dir="ltr">{r.email}</a>
                    {!r.lead_id && <span className="mt-0.5 inline-block rounded bg-amber-100 px-1.5 text-[10px] font-bold text-amber-900">CRM LINK PENDING</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block text-ink">{optLabel(PROFESSIONAL_CATEGORIES, r.professional_category)}</span>
                    <span className="text-xs text-muted">{SEGMENT_LABEL[r.segment as Segment] ?? r.segment} · {PROGRAM_LABEL[r.recommended_program as RecommendedProgram]?.en ?? r.recommended_program}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block text-ink">{r.company_name || "—"}</span>
                    <span className="text-xs text-muted">{r.job_title}{r.team_size ? ` · team ${optLabel(TEAM_SIZES, r.team_size)}` : ""}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block text-ink">{optLabel(RESIDENCE_COUNTRIES, r.country)}</span>
                    <span className="text-xs text-muted">{optLabel(WEBINAR_INDUSTRIES, r.industry)}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <a href={waLink(r.whatsapp, r.full_name)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#1f8f4e] hover:underline" dir="ltr">
                      <WhatsAppIcon className="size-4" /> {r.whatsapp}
                    </a>
                    {r.phone !== r.whatsapp && <span className="block text-xs text-muted" dir="ltr">Tel {r.phone}</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block capitalize text-ink">{r.source || "direct"}</span>
                    {r.utm_campaign && <span className="text-xs text-muted">{r.utm_campaign}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    <span className="block text-emerald-800">Event ✓</span>
                    <span className={r.consent_marketing ? "text-emerald-800" : "text-muted"}>Marketing {r.consent_marketing ? "✓" : "✗"}</span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex max-w-[11rem] flex-wrap gap-1">
                      {EMAIL_KINDS.map((k) => {
                        const x = e[k];
                        if (!x) return null;
                        return (
                          <span key={k} title={`${EMAIL_KIND_LABEL[k]}: ${x.status}${x.error ? ` — ${x.error}` : ""}${x.included_offer ? " (with offer)" : ""}`} className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${EMAIL_TONE[x.status] ?? ""}`}>
                            {SHORT[k]} {x.status === "sent" ? "✓" : x.status === "failed" ? "✗" : "…"}
                          </span>
                        );
                      })}
                      {!Object.keys(e).length && <span className="text-xs text-muted">—</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <form action={updateRegistration} className="flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="webinar_id" value={id} />
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="return" value={ret} />
                      <select name="attendance_status" aria-label={`Attendance for ${r.full_name}`} defaultValue={r.attendance_status} className={`${sel} min-h-9`}>
                        {ATTENDANCE.map((a) => <option key={a} value={a}>{ATTENDANCE_LABEL[a]}</option>)}
                      </select>
                      <select name="assigned_to" aria-label={`Assign ${r.full_name}`} defaultValue={lead?.assigned_to || ""} disabled={!r.lead_id} className={`${sel} min-h-9 max-w-[9rem]`}>
                        <option value="">Unassigned</option>
                        {(staffList || []).filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.full_name || s.email}</option>)}
                      </select>
                      <button className="min-h-9 rounded-lg border border-line px-2.5 text-xs font-semibold text-navy hover:border-navy">Save</button>
                    </form>
                    {lead?.assigned_to && <span className="mt-1 block text-[11px] text-muted">Owner: {staffName.get(lead.assigned_to) ?? "—"}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-muted"><LocalTime iso={r.created_at} /></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={10} className="px-3 py-10 text-center text-muted">No registrations match.</td></tr>}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
          {page > 1 ? <Link href={pageHref(page - 1)} className="text-navy underline">← Previous</Link> : <span />}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages ? <Link href={pageHref(page + 1)} className="text-navy underline">Next →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
