import type { EmailKind } from "@/lib/webinar/options";

const H = 3600_000;
const M = 60_000;

export type ScheduleInput = {
  now: Date;
  startsAt: string;
  durationMinutes: number;
  hasMeetingUrl: boolean;
  followupEnabled: boolean;
  registeredAt: string;
};

/**
 * Which emails are due for one registration right now. Pure: the processor calls it on
 * every run, and the email log's UNIQUE (registration_id, kind) guarantees each kind
 * goes out at most once, so a kind that is "due" on several runs is still sent once.
 *
 * - confirmation: any time until the webinar ends (with the link if one is configured).
 * - reminder_24h: from T-24h to T-1h, only for people who registered before T-24h,
 *   and only once a meeting URL exists (a reminder without the link is not useful).
 * - reminder_1h: from T-1h to T+30min, registered before T-1h, meeting URL required.
 * - follow_up: from end+1h to start+7 days, only when the owner has enabled it.
 *   (Whether it may include a commercial offer is decided separately, by consent.)
 */
export function dueKinds(i: ScheduleInput): EmailKind[] {
  const now = i.now.getTime();
  const start = new Date(i.startsAt).getTime();
  const end = start + i.durationMinutes * M;
  const reg = new Date(i.registeredAt).getTime();
  const out: EmailKind[] = [];

  if (now < end) out.push("confirmation");
  if (i.hasMeetingUrl && now >= start - 24 * H && now < start - H && reg < start - 24 * H) out.push("reminder_24h");
  if (i.hasMeetingUrl && now >= start - H && now < start + 30 * M && reg < start - H) out.push("reminder_1h");
  if (i.followupEnabled && now >= end + H && now < start + 7 * 24 * H) out.push("follow_up");
  return out;
}

/** A commercial offer may be included only with marketing consent and the owner's switch on. */
export function mayIncludeOffer(opts: { consentMarketing: boolean; offersEnabled: boolean }): boolean {
  return opts.consentMarketing === true && opts.offersEnabled === true;
}

export const MAX_ATTEMPTS = 3;
const RETRY_AFTER_MS = 10 * M;
const STUCK_AFTER_MS = 15 * M;

/** Whether an existing log row should be retried now. Sent/skipped rows never are. */
export function shouldRetry(row: { status: string; attempts: number; updated_at: string }, now: Date): boolean {
  if (row.attempts >= MAX_ATTEMPTS) return false;
  const age = now.getTime() - new Date(row.updated_at).getTime();
  if (row.status === "failed") return age >= RETRY_AFTER_MS;
  if (row.status === "sending") return age >= STUCK_AFTER_MS; // crashed mid-send; provider idempotency key prevents a double send
  return false;
}
