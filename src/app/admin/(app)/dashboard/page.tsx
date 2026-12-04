import Link from "next/link";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/admin/auth";
import { SERVICE_LABEL_EN } from "@/lib/services";
import { LocalTime } from "@/components/admin/client";
import { Stat, StatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Dashboard" };

const RANGES: Record<string, number | null> = { "30": 30, "90": 90, all: null };

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <div className="rounded-xl border border-line bg-white p-5">
      <h2 className="font-bold text-navy">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No data yet.</p>
      ) : (
        <ul className="mt-4 grid gap-2.5">
          {rows.map(([label, n]) => (
            <li key={label} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
              <span className="truncate text-ink" title={label}>{label}</span>
              <span className="h-2.5 rounded-full bg-ivory">
                <span className="block h-2.5 rounded-full bg-navy" style={{ width: `${(n / max) * 100}%` }} />
              </span>
              <span className="tabular text-end font-semibold text-navy">{n}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string; e?: string }> }) {
  await requireStaff();
  const sp = await searchParams;
  const rangeKey = sp.range && sp.range in RANGES ? sp.range : "90";
  const days = RANGES[rangeKey];
  const supabase = await createSessionClient();

  let q = supabase.from("leads").select("id, status, service_type, source, created_at").limit(10000);
  if (days) q = q.gte("created_at", new Date(Date.now() - days * 86400_000).toISOString());
  const { data: leads, error } = await q;

  const { data: upcoming } = await supabase
    .from("leads")
    .select("id, full_name, company_name, status, next_follow_up")
    .not("next_follow_up", "is", null)
    .lte("next_follow_up", new Date(Date.now() + 7 * 86400_000).toISOString())
    .not("status", "in", "(won,lost,not_qualified)")
    .order("next_follow_up")
    .limit(15);

  // Webinars that are open/closed, not yet over, and still have no join link.
  const { data: missingUrl } = await supabase
    .from("webinars")
    .select("id, title_en, starts_at")
    .neq("registration_status", "draft")
    .is("meeting_url", null)
    .gte("starts_at", new Date(Date.now() - 6 * 3600_000).toISOString())
    .order("starts_at")
    .limit(5);

  const all = leads || [];
  const count = (s: string) => all.filter((l) => l.status === s).length;
  const won = count("won");
  const lost = count("lost");
  const reachedQualified = all.filter((l) =>
    ["qualified", "meeting_scheduled", "meeting_completed", "proposal_sent", "negotiation", "won"].includes(l.status),
  ).length;
  const by = (key: "service_type" | "source", label?: (v: string) => string) => {
    const m = new Map<string, number>();
    for (const l of all) {
      const k = (l[key] as string) || "unknown";
      m.set(k, (m.get(k) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => [label ? label(k) : k, n] as [string, number]);
  };
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Dashboard</h1>
          <p className="text-sm text-muted">Leads created in the selected period.</p>
        </div>
        <nav aria-label="Date range" className="flex gap-1 rounded-lg border border-line bg-white p-1 text-sm">
          {Object.keys(RANGES).map((k) => (
            <Link
              key={k}
              href={`/admin/dashboard?range=${k}`}
              aria-current={k === rangeKey ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 ${k === rangeKey ? "bg-navy text-white" : "text-ink hover:bg-ivory"}`}
            >
              {k === "all" ? "All time" : `Last ${k} days`}
            </Link>
          ))}
        </nav>
      </div>
      {sp.e === "owner_only" && <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">That area is restricted to the owner.</p>}
      {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not load leads.</p>}
      {(missingUrl || []).map((w) => (
        <p key={w.id} role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          Webinar <b>{w.title_en}</b> (<LocalTime iso={w.starts_at} />) has no meeting URL yet — reminders are on hold.{" "}
          <Link href={`/admin/webinars/${w.id}`} className="font-semibold underline">Add it</Link>
        </p>
      ))}

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-8">
        <Stat label="Total leads" value={all.length} />
        <Stat label="New" value={count("new")} />
        <Stat label="Qualified+" value={reachedQualified} hint="Qualified or later" />
        <Stat label="Meetings" value={count("meeting_scheduled")} hint="Scheduled" />
        <Stat label="Proposals" value={count("proposal_sent")} />
        <Stat label="Won" value={won} />
        <Stat label="Lost" value={lost} />
        <Stat label="Conversion" value={pct(won, all.length)} hint={`Win rate of closed: ${pct(won, won + lost)}`} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Bars title="Leads by service" rows={by("service_type", (k) => SERVICE_LABEL_EN[k] ?? k)} />
        <Bars title="Leads by source" rows={by("source", (k) => k.charAt(0).toUpperCase() + k.slice(1))} />
        <div className="rounded-xl border border-line bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-navy">Upcoming follow-ups</h2>
            <Link href="/admin/leads?followup=due" className="text-sm text-navy underline">Due now</Link>
          </div>
          {!upcoming?.length ? (
            <p className="mt-3 text-sm text-muted">Nothing scheduled in the next 7 days.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {upcoming.map((l) => {
                const overdue = l.next_follow_up && new Date(l.next_follow_up) < new Date();
                return (
                  <li key={l.id} className="py-2.5">
                    <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-2 hover:underline">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink">{l.full_name}</span>
                        <span className="block truncate text-xs text-muted">{l.company_name || "—"}</span>
                      </span>
                      <span className={`shrink-0 text-xs ${overdue ? "font-semibold text-rose-700" : "text-muted"}`}>
                        <LocalTime iso={l.next_follow_up} />
                      </span>
                    </Link>
                    <div className="mt-1"><StatusBadge status={l.status} /></div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
