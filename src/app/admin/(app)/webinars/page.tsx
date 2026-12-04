import Link from "next/link";
import { AlertTriangle, Plus } from "lucide-react";
import { createSessionClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/admin/auth";
import { emailConfig } from "@/lib/webinar/email/provider";
import { formatEventDate, scheduleLine } from "@/lib/webinar/time";

export const metadata = { title: "Webinars" };

const STATUS_TONE: Record<string, string> = {
  open: "bg-emerald-50 text-emerald-800 border-emerald-200",
  closed: "bg-zinc-100 text-zinc-700 border-zinc-200",
  draft: "bg-amber-50 text-amber-900 border-amber-200",
};

export default async function WebinarsPage() {
  const staff = await requireStaff();
  const supabase = await createSessionClient();
  const { data: webinars, error } = await supabase
    .from("webinars")
    .select("id, title_en, title_ar, starts_at, timezone, duration_minutes, registration_status, meeting_url, created_at")
    .order("starts_at", { ascending: false })
    .limit(100);

  const counts = new Map<string, number>();
  await Promise.all(
    (webinars || []).map(async (w) => {
      const { count } = await supabase.from("webinar_registrations").select("id", { count: "exact", head: true }).eq("webinar_id", w.id);
      counts.set(w.id, count ?? 0);
    }),
  );
  const email = emailConfig();
  const now = Date.now();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">Webinars</h1>
          <p className="text-sm text-muted">Registrations flow into Leads automatically (service: Webinar).</p>
        </div>
        {staff.role === "owner" && (
          <Link href="/admin/webinars/new" className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white">
            <Plus className="size-4" aria-hidden /> New webinar
          </Link>
        )}
      </div>

      {!email.configured && (
        <p role="alert" className="mt-4 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="size-4 shrink-0 translate-y-0.5" aria-hidden />
          Email is not configured — no confirmation or reminder emails are being sent. Missing: {email.missing.join(", ")}.
        </p>
      )}
      {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not load webinars. Has the webinar database migration been applied?</p>}

      <ul className="mt-6 grid gap-3">
        {(webinars || []).map((w) => {
          const upcoming = new Date(w.starts_at).getTime() + w.duration_minutes * 60_000 > now;
          const missingUrl = upcoming && w.registration_status !== "draft" && !w.meeting_url;
          return (
            <li key={w.id}>
              <Link href={`/admin/webinars/${w.id}`} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-4 hover:border-navy">
                <div className="min-w-0">
                  <p className="font-bold text-navy">{w.title_en} <span className="font-normal text-muted" dir="rtl">· {w.title_ar}</span></p>
                  <p className="mt-0.5 text-sm text-ink">
                    {formatEventDate(w.starts_at, w.timezone, "en")} · {scheduleLine(w.starts_at, "en")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    <span className={`rounded-full border px-2 py-0.5 font-semibold capitalize ${STATUS_TONE[w.registration_status] ?? ""}`}>{w.registration_status}</span>
                    {!upcoming && <span className="rounded-full border border-line px-2 py-0.5 text-muted">Ended</span>}
                    {missingUrl && <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-800">Meeting URL missing</span>}
                  </div>
                </div>
                <div className="text-end">
                  <p className="tabular text-3xl font-bold text-navy">{counts.get(w.id) ?? 0}</p>
                  <p className="text-xs text-muted">registrations</p>
                </div>
              </Link>
            </li>
          );
        })}
        {!webinars?.length && !error && <li className="rounded-xl border border-line bg-white p-8 text-center text-muted">No webinars yet.</li>}
      </ul>
      <p className="mt-6 text-xs text-muted">Times are shown in Saudi Arabia and Egypt time.</p>
    </div>
  );
}
