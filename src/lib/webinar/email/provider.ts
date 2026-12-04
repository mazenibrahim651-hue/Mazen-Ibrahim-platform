import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Transactional email via Resend's HTTP API. Keys stay server-side; nothing here is
 * imported by client components. When credentials are missing the system reports
 * "not configured" and sends nothing — it never pretends delivery works.
 */
export type EmailConfig = {
  configured: boolean;
  missing: string[];
  from: string;
  replyTo: string | null;
  senderDomain: string | null;
};

export function emailConfig(): EmailConfig {
  const key = process.env.RESEND_API_KEY || "";
  const from = (process.env.EMAIL_FROM || "").trim();
  const missing: string[] = [];
  if (!key) missing.push("RESEND_API_KEY");
  if (!from) missing.push("EMAIL_FROM");
  const m = /@([^>\s]+)>?\s*$/.exec(from);
  return {
    configured: missing.length === 0,
    missing,
    from,
    replyTo: (process.env.EMAIL_REPLY_TO || "").trim() || null,
    senderDomain: m ? m[1].toLowerCase() : null,
  };
}

const API = () => (process.env.RESEND_API_BASE || "https://api.resend.com").replace(/\/$/, "");

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  tags?: Record<string, string>;
  headers?: Record<string, string>;
  /** Same key → provider sends at most once (protects retries after a crash). */
  idempotencyKey: string;
};

export type SendResult = { ok: true; id: string } | { ok: false; error: string; retryable: boolean; rateLimited?: boolean };

export async function sendEmail(msg: OutgoingEmail): Promise<SendResult> {
  const cfg = emailConfig();
  if (!cfg.configured) return { ok: false, error: "not_configured", retryable: false };
  const body: Record<string, unknown> = {
    from: cfg.from,
    to: [msg.to],
    subject: msg.subject,
    html: msg.html,
    text: msg.text,
  };
  if (cfg.replyTo) body.reply_to = cfg.replyTo;
  if (msg.headers) body.headers = msg.headers;
  if (msg.tags) body.tags = Object.entries(msg.tags).map(([name, value]) => ({ name, value: value.replace(/[^A-Za-z0-9_-]/g, "_") }));

  try {
    const res = await fetch(`${API()}/emails`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "content-type": "application/json",
        "idempotency-key": createHash("sha256").update(msg.idempotencyKey).digest("hex").slice(0, 64),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (res.ok && data.id) return { ok: true, id: data.id };
    const error = `${res.status} ${data.name || ""} ${data.message || ""}`.trim().slice(0, 300);
    return { ok: false, error, retryable: res.status === 429 || res.status >= 500, rateLimited: res.status === 429 };
  } catch (e) {
    return { ok: false, error: `network ${(e as Error)?.name || "error"}`.slice(0, 300), retryable: true };
  }
}

export type SenderStatus = "verified" | "not_verified" | "not_found" | "unknown" | "not_configured";

/** Checks whether the EMAIL_FROM domain is verified at the provider (best effort). */
export async function senderStatus(): Promise<{ status: SenderStatus; detail?: string }> {
  const cfg = emailConfig();
  if (!cfg.configured || !cfg.senderDomain) return { status: "not_configured" };
  try {
    const res = await fetch(`${API()}/domains`, {
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) return { status: "unknown", detail: "API key cannot list domains (sending-only key)." };
    if (!res.ok) return { status: "unknown", detail: `Provider returned ${res.status}` };
    const data = (await res.json()) as { data?: { name: string; status: string }[] };
    const d = (data.data || []).find((x) => x.name.toLowerCase() === cfg.senderDomain);
    if (!d) return { status: "not_found", detail: `${cfg.senderDomain} is not added in Resend.` };
    return d.status === "verified" ? { status: "verified" } : { status: "not_verified", detail: `Domain status: ${d.status}` };
  } catch {
    return { status: "unknown", detail: "Could not reach the email provider." };
  }
}

// ---------------------------------------------------------------------
// Signed links (marketing opt-out). No secret → no link is generated.
// ---------------------------------------------------------------------
function linkSecret(): string {
  return process.env.EMAIL_LINK_SECRET || process.env.LEAD_IP_SALT || "";
}

export function unsubscribeToken(registrationId: string): string | null {
  const s = linkSecret();
  if (!s) return null;
  return createHmac("sha256", s).update(`unsub:${registrationId}`).digest("base64url").slice(0, 32);
}

export function verifyUnsubscribeToken(registrationId: string, token: string): boolean {
  const expected = unsubscribeToken(registrationId);
  if (!expected || typeof token !== "string" || token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

/** Constant-time check of the scheduler's bearer token. */
export function verifyCronSecret(header: string | null): boolean {
  const secret = process.env.CRON_SECRET || "";
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const got = Buffer.from(header);
  return expected.length === got.length && timingSafeEqual(expected, got);
}
