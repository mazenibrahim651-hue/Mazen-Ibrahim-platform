/**
 * Traffic-source attribution. Pure functions are unit-tested; the browser
 * helpers persist first- and last-touch attribution in localStorage.
 */
export type Channel =
  | "instagram"
  | "tiktok"
  | "linkedin"
  | "youtube"
  | "whatsapp"
  | "google"
  | "facebook"
  | "x"
  | "direct"
  | "referral";

export const CHANNELS: Channel[] = [
  "instagram", "tiktok", "linkedin", "youtube", "whatsapp", "google", "facebook", "x", "direct", "referral",
];

export type Attribution = {
  source: Channel;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  landing_page?: string;
  referrer?: string;
  ts?: number;
};

const RULES: [Channel, RegExp][] = [
  ["instagram", /(^|\W)(instagram|ig|insta)(\W|$)|instagram\.com/i],
  ["tiktok", /tiktok/i],
  ["linkedin", /linkedin|lnkd\.in/i],
  ["youtube", /youtube|youtu\.be|(^|\W)yt(\W|$)/i],
  ["whatsapp", /whatsapp|wa\.me|(^|\W)wa(\W|$)/i],
  ["google", /google/i],
  ["facebook", /facebook|fb\.com|(^|\W)fb(\W|$)|meta/i],
  ["x", /(^|\W)(twitter|x)(\W|$)|t\.co|x\.com/i],
];

function match(value: string): Channel | null {
  for (const [channel, re] of RULES) if (re.test(value)) return channel;
  return null;
}

/**
 * Classify a visit. Priority: utm_source → referrer host → in-app browser
 * user agent → direct.
 */
export function classifySource(input: {
  utmSource?: string | null;
  referrer?: string | null;
  userAgent?: string | null;
  ownHost?: string | null;
}): Channel {
  const utm = (input.utmSource || "").trim();
  if (utm) return match(utm) ?? "referral";

  let refHost = "";
  try {
    refHost = input.referrer ? new URL(input.referrer).hostname : "";
  } catch {
    refHost = "";
  }
  if (refHost && input.ownHost && refHost.endsWith(input.ownHost)) refHost = "";
  if (refHost) return match(refHost) ?? "referral";

  // In-app browsers often strip the referrer but identify themselves in the UA.
  const ua = input.userAgent || "";
  if (/Instagram/i.test(ua)) return "instagram";
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return "tiktok";
  if (/LinkedInApp/i.test(ua)) return "linkedin";
  if (/FBAN|FBAV/i.test(ua)) return "facebook";

  return "direct";
}

const KEY_FIRST = "mi_attr_first";
const KEY_LAST = "mi_attr_last";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

function safeGet(key: string): Attribution | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    return null;
  }
}
function safeSet(key: string, value: Attribution) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode / in-app restrictions) */
  }
}

/** Capture attribution on page load. Last touch only updates on a new campaign/referrer signal. */
export function captureAttribution(): Attribution {
  const params = new URLSearchParams(window.location.search);
  const hasUtm = UTM_KEYS.some((k) => params.get(k));
  const referrer = document.referrer || "";
  let externalRef = false;
  try {
    externalRef = !!referrer && new URL(referrer).hostname !== window.location.hostname;
  } catch {
    externalRef = false;
  }

  const current: Attribution = {
    source: classifySource({
      utmSource: params.get("utm_source"),
      referrer,
      userAgent: navigator.userAgent,
      ownHost: window.location.hostname,
    }),
    landing_page: window.location.pathname,
    referrer: externalRef ? referrer.slice(0, 200) : undefined,
    ts: Date.now(),
  };
  for (const k of UTM_KEYS) {
    const v = params.get(k);
    if (v) current[k] = v.slice(0, 200);
  }

  const first = safeGet(KEY_FIRST);
  if (!first) safeSet(KEY_FIRST, current);

  const last = safeGet(KEY_LAST);
  if (!last || hasUtm || externalRef || (current.source !== "direct" && last.source === "direct")) {
    safeSet(KEY_LAST, current);
    return current;
  }
  return last;
}

export function getAttribution(): { last: Attribution | null; first: Attribution | null } {
  return { last: safeGet(KEY_LAST), first: safeGet(KEY_FIRST) };
}
