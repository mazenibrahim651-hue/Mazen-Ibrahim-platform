import Link from "next/link";
import { Download } from "lucide-react";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/admin/auth";
import { LIST_COLUMNS, PAGE_SIZE, SERVICE_KEYS, SOURCES, applyLeadFilters, findDuplicates, type LeadFilters } from "@/lib/admin/leads";
import { LEAD_STATUSES, PRIORITIES, PRIORITY_LABEL, STATUS_LABEL } from "@/lib/validation";
import { SERVICE_LABEL_EN } from "@/lib/services";
import { LocalTime } from "@/components/admin/client";
import { PriorityBadge, StatusBadge, waLink } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/site/social-icons";

export const metadata = { title: "Leads" };

const sel = "min-h-10 rounded-lg border border-line bg-white px-2 text-sm";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<LeadFilters & { deleted?: string; e?: string }> }) {
  await requireStaff();
  const f = await searchParams;
  const page = Math.max(1, Number(f.page) || 1);
  const supabase = await createSessionClient();

  let query = supabase.from("leads").select(LIST_COLUMNS, { count: "exact" });
  query = applyLeadFilters(query, f);
  const { data: leads, count, error } = await query
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const { data: staff } = await supabase.from("profiles").select("id, full_name, email");
  const staffName = new Map((staff || []).map((s) => [s.id, s.full_name || s.email || "Staff"]));
  const dups = await findDuplicates(supabase, leads || []);

  const params = new URLSearchParams(Object.entries(f).filter(([k, v]) => v && k !== "page" && k !== "deleted" && k !== "e") as [string, string][]);
  const pages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));
  const pageHref = (p: number) => `/admin/leads?${new URLSearchParams({ ...Object.fromEntries(params), page: String(p) })}`;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Leads</h1>
          <p className="text-sm text-muted">{count ?? 0} matching</p>
        </div>
        <a href={`/admin/leads/export?${params}`} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-navy hover:border-navy">
          <Download className="size-4" aria-hidden /> Export CSV
        </a>
      </div>
      {f.deleted && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">Lead deleted.</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not load leads.</p>}

      <form method="get" className="mt-6 grid gap-2 rounded-xl border border-line bg-white p-3 sm:grid-cols-2 lg:grid-cols-8">
        <label className="sr-only" htmlFor="q">Search</label>
        <input id="q" name="q" defaultValue={f.q} placeholder="Search name, company, phone, email" className={`${sel} lg:col-span-2`} />
        <label className="sr-only" htmlFor="status">Status</label>
        <select id="status" name="status" defaultValue={f.status || ""} className={sel}>
          <option value="">All statuses</option>
          {LEAD_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <label className="sr-only" htmlFor="service">Service</label>
        <select id="service" name="service" defaultValue={f.service || ""} className={sel}>
          <option value="">All services</option>
          {SERVICE_KEYS.map((s) => <option key={s} value={s}>{SERVICE_LABEL_EN[s] ?? s}</option>)}
        </select>
        <label className="sr-only" htmlFor="source">Source</label>
        <select id="source" name="source" defaultValue={f.source || ""} className={sel}>
          <option value="">All sources</option>
          {SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="sr-only" htmlFor="priority">Priority</label>
        <select id="priority" name="priority" defaultValue={f.priority || ""} className={sel}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
        </select>
        <div className="flex gap-2 lg:col-span-2">
          <label className="sr-only" htmlFor="from">From</label>
          <input id="from" type="date" name="from" defaultValue={f.from} className={`${sel} min-w-0 flex-1`} aria-label="From date" />
          <label className="sr-only" htmlFor="to">To</label>
          <input id="to" type="date" name="to" defaultValue={f.to} className={`${sel} min-w-0 flex-1`} aria-label="To date" />
        </div>
        {f.followup && <input type="hidden" name="followup" value={f.followup} />}
        <div className="flex gap-2 lg:col-span-8">
          <button className="min-h-10 rounded-lg bg-navy px-4 text-sm font-semibold text-white">Apply filters</button>
          <Link href="/admin/leads" className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm text-muted hover:text-ink">Reset</Link>
          {f.followup === "due" && <span className="inline-flex items-center text-sm text-rose-700">Showing follow-ups due now</span>}
        </div>
      </form>

      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className="border-b border-line bg-ivory/60 text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="px-3 py-2.5">Name</th>
              <th className="px-3 py-2.5">Company</th>
              <th className="px-3 py-2.5">Service</th>
              <th className="px-3 py-2.5">WhatsApp</th>
              <th className="px-3 py-2.5">Source</th>
              <th className="px-3 py-2.5">Score</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5">Last contact</th>
              <th className="px-3 py-2.5">Next follow-up</th>
              <th className="px-3 py-2.5">Assigned</th>
              <th className="px-3 py-2.5">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {(leads || []).map((l) => {
              const dup = dups.phones.has(l.phone) || (l.email && dups.emails.has(l.email));
              const overdue = l.next_follow_up && new Date(l.next_follow_up) < new Date();
              return (
                <tr key={l.id} className="hover:bg-ivory/40">
                  <td className="px-3 py-2.5">
                    <Link href={`/admin/leads/${l.id}`} className="font-semibold text-navy hover:underline">{l.full_name}</Link>
                    {dup && <span className="ms-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">DUPLICATE?</span>}
                  </td>
                  <td className="px-3 py-2.5 text-ink">{l.company_name || "—"}</td>
                  <td className="px-3 py-2.5 text-ink">{SERVICE_LABEL_EN[l.service_type] ?? l.service_type}</td>
                  <td className="px-3 py-2.5">
                    <a href={waLink(l.phone, l.full_name)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[#1f8f4e] hover:underline" dir="ltr">
                      <WhatsAppIcon className="size-4" /> {l.phone}
                    </a>
                  </td>
                  <td className="px-3 py-2.5 capitalize text-ink">{l.source || "—"}</td>
                  <td className="px-3 py-2.5"><PriorityBadge priority={l.priority} override={l.priority_override} score={l.lead_score} /></td>
                  <td className="px-3 py-2.5"><StatusBadge status={l.status} /></td>
                  <td className="px-3 py-2.5 text-ink"><LocalTime iso={l.last_contacted_at} withTime={false} /></td>
                  <td className={`px-3 py-2.5 ${overdue ? "font-semibold text-rose-700" : "text-ink"}`}><LocalTime iso={l.next_follow_up} /></td>
                  <td className="px-3 py-2.5 text-ink">{l.assigned_to ? staffName.get(l.assigned_to) ?? "—" : "—"}</td>
                  <td className="px-3 py-2.5 text-muted"><LocalTime iso={l.created_at} withTime={false} /></td>
                </tr>
              );
            })}
            {!leads?.length && (
              <tr><td colSpan={11} className="px-3 py-10 text-center text-muted">No leads match these filters.</td></tr>
            )}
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
