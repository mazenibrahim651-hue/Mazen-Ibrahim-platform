/**
 * Time helpers for webinars. Event instants are stored as timestamptz; display and
 * editing happen in named IANA zones (Asia/Riyadh by default) so DST elsewhere
 * (e.g. Egypt in summer) is handled by the platform's time-zone database.
 */
export const DISPLAY_ZONES = [
  { tz: "Asia/Riyadh", ar: "السعودية", en: "Saudi Arabia" },
  { tz: "Africa/Cairo", ar: "مصر", en: "Egypt" },
] as const;

type Parts = { year: number; month: number; day: number; hour: number; minute: number; weekday: number };

function partsIn(date: Date, tz: string): Parts {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
    weekday: "short",
  });
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { year: +p.year, month: +p.month, day: +p.day, hour: +p.hour % 24, minute: +p.minute, weekday: wd };
}

/** Offset of `tz` from UTC at the given instant, in minutes (Riyadh = +180). */
export function tzOffsetMinutes(date: Date, tz: string): number {
  const p = partsIn(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return Math.round((asUtc - Math.floor(date.getTime() / 60000) * 60000) / 60000);
}

/** Wall-clock date ("YYYY-MM-DD") and time ("HH:MM") in a zone → ISO instant. */
export function zonedToIso(date: string, time: string, tz: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m || !t) return null;
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +t[1], +t[2]);
  let off = tzOffsetMinutes(new Date(guess), tz);
  let ts = guess - off * 60000;
  const off2 = tzOffsetMinutes(new Date(ts), tz); // second pass across DST edges
  if (off2 !== off) {
    off = off2;
    ts = guess - off * 60000;
  }
  return new Date(ts).toISOString();
}

/** ISO instant → wall-clock inputs in a zone (for the admin form). */
export function isoToZoned(iso: string, tz: string): { date: string; time: string } {
  const p = partsIn(new Date(iso), tz);
  const pad = (n: number) => String(n).padStart(2, "0");
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, time: `${pad(p.hour)}:${pad(p.minute)}` };
}

const AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const EN_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "السبت 19 ديسمبر 2026" / "Saturday, December 19, 2026" in the event's zone. */
export function formatEventDate(iso: string, tz: string, lang: "ar" | "en"): string {
  const p = partsIn(new Date(iso), tz);
  return lang === "ar"
    ? `${AR_DAYS[p.weekday]} ${p.day} ${AR_MONTHS[p.month - 1]} ${p.year}`
    : `${EN_DAYS[p.weekday]}, ${EN_MONTHS[p.month - 1]} ${p.day}, ${p.year}`;
}

/** "9 مساءً" / "9 PM" (minutes shown only when not on the hour). */
export function formatClock(iso: string, tz: string, lang: "ar" | "en"): string {
  const p = partsIn(new Date(iso), tz);
  const pm = p.hour >= 12;
  const h = p.hour % 12 || 12;
  const mm = p.minute ? `:${String(p.minute).padStart(2, "0")}` : "";
  if (lang === "ar") return `${h}${mm} ${pm ? "مساءً" : "صباحًا"}`;
  return `${h}${mm} ${pm ? "PM" : "AM"}`;
}

/** Times in every display zone: [{label, time}] e.g. Saudi Arabia 9 PM, Egypt 8 PM. */
export function zoneTimes(iso: string, lang: "ar" | "en") {
  return DISPLAY_ZONES.map((z) => ({ tz: z.tz, label: z[lang], time: formatClock(iso, z.tz, lang) }));
}

/** One-line schedule, e.g. "9 مساءً بتوقيت السعودية · 8 مساءً بتوقيت مصر". */
export function scheduleLine(iso: string, lang: "ar" | "en"): string {
  return zoneTimes(iso, lang)
    .map((z) => (lang === "ar" ? `${z.time} بتوقيت ${z.label}` : `${z.time} ${z.label} time`))
    .join(" · ");
}

function icsStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Google Calendar "add event" link (no account data involved). */
export function googleCalendarUrl(opts: { title: string; startsAt: string; durationMinutes: number; details?: string; location?: string }): string {
  const start = new Date(opts.startsAt);
  const end = new Date(start.getTime() + opts.durationMinutes * 60000);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    dates: `${icsStamp(start)}/${icsStamp(end)}`,
  });
  if (opts.details) q.set("details", opts.details);
  if (opts.location) q.set("location", opts.location);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
