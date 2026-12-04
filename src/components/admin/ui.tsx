import { PRIORITY_LABEL, STATUS_LABEL, type LeadStatus, type Priority } from "@/lib/validation";
import { effectivePriority } from "@/lib/scoring";

const STATUS_TONE: Record<LeadStatus, string> = {
  new: "bg-blue-50 text-blue-800 border-blue-200",
  contacted: "bg-slate-50 text-slate-800 border-slate-200",
  qualified: "bg-emerald-50 text-emerald-800 border-emerald-200",
  not_qualified: "bg-zinc-100 text-zinc-700 border-zinc-200",
  meeting_scheduled: "bg-indigo-50 text-indigo-800 border-indigo-200",
  meeting_completed: "bg-indigo-50 text-indigo-800 border-indigo-200",
  proposal_sent: "bg-amber-50 text-amber-900 border-amber-200",
  negotiation: "bg-amber-50 text-amber-900 border-amber-200",
  won: "bg-emerald-100 text-emerald-900 border-emerald-300",
  lost: "bg-rose-50 text-rose-800 border-rose-200",
  follow_up: "bg-violet-50 text-violet-800 border-violet-200",
};

export function StatusBadge({ status }: { status: string }) {
  const s = status as LeadStatus;
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_TONE[s] ?? ""}`}>
      {STATUS_LABEL[s] ?? status}
    </span>
  );
}

export function PriorityBadge({ priority, override, score }: { priority: string | null; override: string | null; score: number | null }) {
  const p = effectivePriority(priority as Priority | null, override as Priority | null);
  const tone = p === "high" ? "text-emerald-800 bg-emerald-50" : p === "medium" ? "text-amber-900 bg-amber-50" : "text-zinc-700 bg-zinc-100";
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tone}`} title={PRIORITY_LABEL[p]}>
      {score ?? "—"} · {PRIORITY_LABEL[p]}
      {override ? " *" : ""}
    </span>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-white p-4">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="tabular mt-1 text-2xl font-bold text-navy">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function waLink(phone: string, name?: string | null): string {
  const digits = phone.replace(/\D/g, "");
  const msg = name ? `مرحبًا ${name.split(" ")[0]}، ` : "";
  return `https://wa.me/${digits}${msg ? `?text=${encodeURIComponent(msg)}` : ""}`;
}
