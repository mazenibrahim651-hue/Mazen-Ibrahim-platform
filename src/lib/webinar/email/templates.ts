import type { EmailKind, RecommendedProgram } from "@/lib/webinar/options";
import { formatMoney, type PriceLine } from "@/lib/webinar/segment";
import { formatEventDate, scheduleLine } from "@/lib/webinar/time";

export type EmailContext = {
  lang: "ar" | "en";
  fullName: string;
  webinar: { title: string; startsAt: string; timezone: string; durationMinutes: number };
  meetingUrl: string | null;
  calendarUrl: string;
  /** Present only when the person gave marketing consent and the owner enabled offers. */
  offer: null | { program: RecommendedProgram; prices: PriceLine[]; programUrl: string; corporateUrl: string; individualUrl: string };
  /** One-click marketing opt-out (present on emails that carry an offer). */
  unsubscribeUrl: string | null;
};

export type BuiltEmail = { subject: string; html: string; text: string };

export function firstName(fullName: string): string {
  const first = (fullName || "").trim().split(/\s+/)[0] || "";
  return first.slice(0, 40);
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type Block = { type: "p"; text: string } | { type: "button"; text: string; href: string } | { type: "link"; text: string; href: string } | { type: "box"; lines: string[] };

const COPY = {
  ar: {
    hi: (n: string) => (n ? `أهلًا ${n}،` : "أهلًا،"),
    when: "الموعد",
    join: "رابط الحضور",
    joinBtn: "ادخل الويبينار",
    noLinkYet: "هنبعتلك رابط الحضور على الإيميل قبل الموعد.",
    calendar: "أضف الموعد لتقويمك",
    reply: "لو عندك أي سؤال، رد على الإيميل ده مباشرة.",
    sign: "مازن إبراهيم · Sales to Business",
    why: (t: string) => `وصلتك الرسالة دي لأنك سجّلت في ويبينار «${t}».`,
    unsub: "إلغاء استلام العروض التسويقية",
    subjects: {
      confirmation: (t: string, d: string) => `تم تسجيلك: ${t} — ${d}`,
      reminder_24h: (t: string) => `بكرة: ${t}`,
      reminder_1h: (t: string) => `بعد ساعة: ${t}`,
      follow_up: (t: string) => `شكرًا لاهتمامك — ${t}`,
    },
    confirmation: (t: string) => `تم تسجيلك في الويبينار المجاني «${t}». مكانك محجوز.`,
    reminder_24h: (t: string) => `فاضل ٢٤ ساعة على ويبينار «${t}». جهّز أسئلتك عن مبيعاتك، هنشتغل على حالات عملية.`,
    reminder_1h: (t: string) => `ويبينار «${t}» هيبدأ بعد ساعة. ادخل قبل الموعد بدقايق علشان تلحق البداية.`,
    follow_up: (t: string) => `شكرًا لتسجيلك في ويبينار «${t}». الهدف كان إنك تطلع بتشخيص واضح: المشكلة في الفريق ولا في نظام الشركة.`,
    offerIntro: (p: string) => `بناءً على بياناتك، البرنامج الأنسب ليك هو: ${p}.`,
    offerManager: "ولأنك مدير مبيعات، البرنامج المناسب بيتحدد بعد مكالمة تأهيل قصيرة: برنامج الشركات لو القرار والفريق عندك، أو برنامج الأفراد لتطويرك أنت.",
    priceCorporate: (v: string) => `البرنامج السنوي للشركات: ${v} للشركة سنويًا`,
    priceIndividual: (v: string) => `البرنامج السنوي للأفراد: ${v} للفرد سنويًا`,
    offerCta: "تفاصيل البرنامج",
    offerReply: "لو حابب نتكلم، رد على الإيميل ده وهنحدد مكالمة.",
  },
  en: {
    hi: (n: string) => (n ? `Hi ${n},` : "Hi,"),
    when: "When",
    join: "Join link",
    joinBtn: "Join the webinar",
    noLinkYet: "We'll email you the join link before the webinar starts.",
    calendar: "Add to your calendar",
    reply: "Any questions? Just reply to this email.",
    sign: "Mazen Ibrahim · Sales to Business",
    why: (t: string) => `You're receiving this because you registered for the "${t}" webinar.`,
    unsub: "Unsubscribe from marketing offers",
    subjects: {
      confirmation: (t: string, d: string) => `You're registered: ${t} — ${d}`,
      reminder_24h: (t: string) => `Tomorrow: ${t}`,
      reminder_1h: (t: string) => `Starting in 1 hour: ${t}`,
      follow_up: (t: string) => `Thank you — ${t}`,
    },
    confirmation: (t: string) => `You're registered for the free webinar "${t}". Your seat is reserved.`,
    reminder_24h: (t: string) => `"${t}" is 24 hours away. Bring your sales questions — we'll work through real cases.`,
    reminder_1h: (t: string) => `"${t}" starts in one hour. Join a few minutes early so you don't miss the start.`,
    follow_up: (t: string) => `Thank you for registering for "${t}". The goal was a clear diagnosis: is the problem the team, or the company's system?`,
    offerIntro: (p: string) => `Based on your details, the best fit for you is the ${p}.`,
    offerManager: "As a sales manager, the right program is confirmed after a short qualification call: the Corporate program if you own the team and budget, or the Individual program for your own development.",
    priceCorporate: (v: string) => `Corporate Annual Program: ${v} per company per year`,
    priceIndividual: (v: string) => `Individual Annual Program: ${v} per person per year`,
    offerCta: "Program details",
    offerReply: "If you'd like to talk, reply to this email and we'll set up a call.",
  },
} as const;

const PROGRAM_NAME = {
  corporate_annual: { ar: "البرنامج السنوي للشركات", en: "Corporate Annual Program" },
  individual_annual: { ar: "البرنامج السنوي للأفراد", en: "Individual Annual Program" },
  corporate_or_individual: { ar: "برنامج الشركات أو برنامج الأفراد", en: "Corporate or Individual Annual Program" },
} as const;

function blocksFor(kind: EmailKind, c: EmailContext): Block[] {
  const L = COPY[c.lang];
  const t = c.webinar.title;
  const date = formatEventDate(c.webinar.startsAt, c.webinar.timezone, c.lang);
  const when = `${date} — ${scheduleLine(c.webinar.startsAt, c.lang)}`;
  const b: Block[] = [{ type: "p", text: L.hi(firstName(c.fullName)) }];

  if (kind === "follow_up") {
    b.push({ type: "p", text: L.follow_up(t) });
    if (c.offer) {
      b.push({ type: "p", text: L.offerIntro(PROGRAM_NAME[c.offer.program][c.lang]) });
      if (c.offer.program === "corporate_or_individual") b.push({ type: "p", text: L.offerManager });
      b.push({
        type: "box",
        lines: c.offer.prices.map((p) => (p.program === "corporate" ? L.priceCorporate(formatMoney(p, c.lang)) : L.priceIndividual(formatMoney(p, c.lang)))),
      });
      b.push({ type: "button", text: L.offerCta, href: c.offer.programUrl });
      b.push({ type: "p", text: L.offerReply });
    } else {
      b.push({ type: "p", text: L.reply });
    }
    return b;
  }

  b.push({ type: "p", text: L[kind](t) });
  b.push({ type: "box", lines: [`${L.when}: ${when}`] });
  if (c.meetingUrl) {
    b.push({ type: "button", text: L.joinBtn, href: c.meetingUrl });
    b.push({ type: "p", text: `${L.join}: ${c.meetingUrl}` });
  } else {
    b.push({ type: "p", text: L.noLinkYet });
  }
  if (kind !== "reminder_1h") b.push({ type: "link", text: L.calendar, href: c.calendarUrl });
  b.push({ type: "p", text: L.reply });
  return b;
}

function subjectFor(kind: EmailKind, c: EmailContext): string {
  const S = COPY[c.lang].subjects;
  if (kind === "confirmation") return S.confirmation(c.webinar.title, formatEventDate(c.webinar.startsAt, c.webinar.timezone, c.lang));
  return S[kind](c.webinar.title);
}

export function buildEmail(kind: EmailKind, c: EmailContext): BuiltEmail {
  const L = COPY[c.lang];
  const blocks = blocksFor(kind, c);
  const dir = c.lang === "ar" ? "rtl" : "ltr";
  const align = c.lang === "ar" ? "right" : "left";
  const font = c.lang === "ar" ? "Tahoma, 'Segoe UI', Arial, sans-serif" : "'Segoe UI', Arial, Helvetica, sans-serif";

  const htmlBlocks = blocks
    .map((x) => {
      if (x.type === "p") return `<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#1a1a1a">${escapeHtml(x.text)}</p>`;
      if (x.type === "box")
        return `<div style="margin:0 0 18px;padding:14px 16px;border-${align === "right" ? "right" : "left"}:4px solid #e0101d;background:#f6f6f6;font-size:15px;line-height:1.7;color:#111">${x.lines
          .map((l) => escapeHtml(l))
          .join("<br>")}</div>`;
      if (x.type === "button")
        return `<p style="margin:4px 0 20px"><a href="${escapeHtml(x.href)}" style="display:inline-block;background:#e0101d;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:13px 26px;border-radius:8px">${escapeHtml(x.text)}</a></p>`;
      return `<p style="margin:0 0 16px;font-size:15px"><a href="${escapeHtml(x.href)}" style="color:#b00b16">${escapeHtml(x.text)}</a></p>`;
    })
    .join("\n");

  const footer = [L.why(c.webinar.title)];
  const html = `<!doctype html>
<html lang="${c.lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(subjectFor(kind, c))}</title></head>
<body style="margin:0;padding:0;background:#efefef">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#efefef"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden" dir="${dir}">
<tr><td style="background:#0b0b0d;padding:20px 24px;text-align:${align};font-family:${font}">
<span style="display:inline-block;background:#e0101d;color:#fff;font-weight:bold;font-size:12px;letter-spacing:1px;padding:4px 10px;border-radius:4px">LIVE WEBINAR</span>
<div style="color:#ffffff;font-size:22px;font-weight:bold;margin-top:10px">${escapeHtml(c.webinar.title)}</div>
</td></tr>
<tr><td style="padding:28px 24px 8px;text-align:${align};font-family:${font}" dir="${dir}">
${htmlBlocks}
<p style="margin:8px 0 0;font-size:15px;font-weight:bold;color:#111">${escapeHtml(L.sign)}</p>
</td></tr>
<tr><td style="padding:18px 24px 24px;text-align:${align};font-family:${font};font-size:12px;line-height:1.6;color:#666" dir="${dir}">
${footer.map((f) => escapeHtml(f)).join("<br>")}${
    c.unsubscribeUrl ? `<br><a href="${escapeHtml(c.unsubscribeUrl)}" style="color:#666">${escapeHtml(L.unsub)}</a>` : ""
  }
</td></tr>
</table></td></tr></table></body></html>`;

  const textLines = blocks.map((x) => {
    if (x.type === "p") return x.text;
    if (x.type === "box") return x.lines.join("\n");
    return `${x.text}: ${x.href}`;
  });
  const text = [...textLines, "", L.sign, "", ...footer, ...(c.unsubscribeUrl ? [`${L.unsub}: ${c.unsubscribeUrl}`] : [])].join("\n\n").replace(/\n{3,}/g, "\n\n");

  return { subject: subjectFor(kind, c), html, text };
}
