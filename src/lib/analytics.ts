/**
 * Client analytics. Events only fire after the visitor accepts analytics.
 * Only an allow-list of non-personal properties is ever sent: no names,
 * emails, phone numbers or business details.
 */
import { getAttribution } from "@/lib/attribution";

export const EVENTS = [
  "page_view",
  "service_view",
  "cta_click",
  "form_start",
  "form_step_completed",
  "generate_lead",
  "whatsapp_click",
  "application_submitted",
] as const;
export type EventName = (typeof EVENTS)[number];

const ALLOWED_PROPS = ["service_type", "link_id", "step", "step_name", "cta", "location", "lang", "path"] as const;
export type EventProps = Partial<Record<(typeof ALLOWED_PROPS)[number], string | number>>;

export const CONSENT_KEY = "mi_consent";
export type Consent = "granted" | "denied" | null;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function getConsent(): Consent {
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(v: "granted" | "denied") {
  try {
    window.localStorage.setItem(CONSENT_KEY, v);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("mi-consent", { detail: v }));
}

/** Remove anything not on the allow-list and anything that looks like contact data. */
export function sanitizeProps(props: Record<string, unknown> = {}): EventProps {
  const out: EventProps = {};
  for (const key of ALLOWED_PROPS) {
    const v = props[key];
    if (typeof v === "number" && Number.isFinite(v)) out[key] = v;
    else if (typeof v === "string") {
      const s = v.slice(0, 100);
      if (/@/.test(s) || /\+?\d[\d\s-]{6,}/.test(s)) continue; // looks like email/phone
      out[key] = s;
    }
  }
  return out;
}

const META_STANDARD: Partial<Record<EventName, string>> = {
  generate_lead: "Lead",
  application_submitted: "SubmitApplication",
  whatsapp_click: "Contact",
};

export function track(event: EventName, props: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  if (getConsent() !== "granted") return;
  const clean = sanitizeProps({ path: window.location.pathname, ...props });

  try {
    window.gtag?.("event", event, clean);
  } catch {
    /* ignore */
  }
  try {
    if (window.fbq) {
      const std = META_STANDARD[event];
      if (std) window.fbq("track", std, clean);
      else if (event !== "page_view") window.fbq("trackCustom", event, clean);
    }
  } catch {
    /* ignore */
  }

  // First-party event log (PII-free).
  try {
    const { last } = getAttribution();
    const body = JSON.stringify({
      event_name: event,
      path: clean.path,
      service_type: clean.service_type,
      lang: document.documentElement.lang,
      source: last?.source,
      utm_source: last?.utm_source,
      utm_medium: last?.utm_medium,
      utm_campaign: last?.utm_campaign,
      props: clean,
    });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    else void fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true });
  } catch {
    /* ignore */
  }
}
