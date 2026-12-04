import { z } from "zod";
import { ERR, PHONE_RE, attributionSchema, cleanText, normalizePhone } from "@/lib/validation";
import {
  COMPANY_CATEGORIES,
  DIAL_CODES,
  PROFESSIONAL_CATEGORIES,
  RESIDENCE_COUNTRIES,
  TEAM_SIZES,
  WEBINAR_INDUSTRIES,
  type ProfessionalCategory,
} from "@/lib/webinar/options";

const vals = <T extends readonly { value: string }[]>(o: T) => o.map((x) => x.value) as [T[number]["value"], ...T[number]["value"][]];

/**
 * Normalised email used for duplicate detection: trimmed + lower-cased; for Gmail
 * addresses dots and "+tags" in the local part are ignored (Gmail delivers them all
 * to the same inbox).
 */
export function normalizeEmail(email: string): string {
  const e = (email || "").trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (at < 1) return e;
  let local = e.slice(0, at);
  let domain = e.slice(at + 1);
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.split("+")[0].replace(/\./g, "");
  return `${local}@${domain}`;
}

/**
 * Combine a dial code and a national number into E.164. If the person typed a full
 * international number (+… or 00…) into the number box, that wins. Leading trunk
 * zeros are dropped (Egyptian 010… becomes +2010…).
 */
export function composePhone(dial: string, local: string): string {
  const raw = normalizePhone(local || "");
  if (raw.startsWith("+")) return raw;
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return "";
  const code = (dial || "").replace(/\D/g, "");
  if (!code) return `+${digits}`;
  // Pasted with the country code but no "+" (e.g. 9665…): don't double it.
  if (digits.startsWith(code) && digits.length > code.length + 7) return `+${digits}`;
  return `+${code}${digits}`;
}

/** For dial codes we know, require a mobile (WhatsApp-capable) national number. */
export function isPlausibleMobile(e164: string): boolean {
  if (!PHONE_RE.test(e164)) return false;
  const digits = e164.slice(1);
  const known = [...DIAL_CODES].sort((a, b) => b.value.length - a.value.length).find((d) => digits.startsWith(d.value));
  if (!known) return true;
  return known.mobile.test(digits.slice(known.value.length));
}

const text = (max: number, min = 1) =>
  z
    .string({ required_error: ERR.required })
    .transform(cleanText)
    .pipe(z.string().min(min, ERR.required).max(max, ERR.tooLong));

const phone = z
  .string({ required_error: ERR.required })
  .transform(normalizePhone)
  .pipe(
    z
      .string()
      .min(1, ERR.required)
      .regex(PHONE_RE, ERR.phone)
      .refine(isPlausibleMobile, "mobile"),
  );

const email = z
  .string({ required_error: ERR.required })
  .transform((v) => v.trim().toLowerCase())
  .pipe(z.string().min(1, ERR.required).max(254, ERR.tooLong).email(ERR.email));

const pick = <T extends readonly { value: string }[]>(o: T) =>
  z.enum(vals(o), { errorMap: () => ({ message: ERR.choose }) });

/** Payload accepted by POST /api/webinar/register. */
export const registrationSchema = z
  .object({
    webinar_id: z.string().uuid(),
    full_name: text(120, 2),
    email,
    phone,
    whatsapp_same: z.boolean().default(true),
    whatsapp: z.string().optional().default(""),
    country: pick(RESIDENCE_COUNTRIES),
    professional_category: pick(PROFESSIONAL_CATEGORIES),
    job_title: text(120),
    industry: pick(WEBINAR_INDUSTRIES),
    company_name: z.string().optional().default("").transform(cleanText).pipe(z.string().max(160, ERR.tooLong)),
    team_size: z.union([z.literal(""), z.enum(vals(TEAM_SIZES))]).optional().default(""),
    consent_event: z.literal(true, { errorMap: () => ({ message: ERR.consent }) }),
    consent_marketing: z.boolean().default(false),
    submission_id: z.string().uuid(),
    lang: z.enum(["ar", "en"]).default("ar"),
    attribution: attributionSchema,
    website_url: z.string().max(0).optional().default(""),
    elapsed_ms: z.number().int().nonnegative().optional(),
  })
  .superRefine((d, ctx) => {
    if (!d.whatsapp_same) {
      const w = normalizePhone(d.whatsapp || "");
      if (!w) ctx.addIssue({ code: "custom", path: ["whatsapp"], message: ERR.required });
      else if (!PHONE_RE.test(w)) ctx.addIssue({ code: "custom", path: ["whatsapp"], message: ERR.phone });
      else if (!isPlausibleMobile(w)) ctx.addIssue({ code: "custom", path: ["whatsapp"], message: "mobile" });
    }
    if (COMPANY_CATEGORIES.includes(d.professional_category as ProfessionalCategory)) {
      if (!d.company_name) ctx.addIssue({ code: "custom", path: ["company_name"], message: ERR.required });
      if (!d.team_size) ctx.addIssue({ code: "custom", path: ["team_size"], message: ERR.choose });
    }
  })
  .transform((d) => {
    const needsCompany = COMPANY_CATEGORIES.includes(d.professional_category as ProfessionalCategory);
    return {
      ...d,
      whatsapp: d.whatsapp_same ? d.phone : normalizePhone(d.whatsapp),
      company_name: needsCompany ? d.company_name : "",
      team_size: needsCompany ? d.team_size : "",
    };
  });

export type RegistrationInput = z.input<typeof registrationSchema>;
export type Registration = z.output<typeof registrationSchema>;

// ---------------------------------------------------------------------
// Client form: phone inputs are split into dial code + national number.
// The same rules are applied, then the payload is built for the API.
// ---------------------------------------------------------------------
export const clientFormSchema = z
  .object({
    full_name: text(120, 2),
    email,
    phone_dial: z.string(),
    phone_local: z.string().min(1, ERR.required),
    whatsapp_same: z.boolean(),
    wa_dial: z.string(),
    wa_local: z.string().optional().default(""),
    country: pick(RESIDENCE_COUNTRIES),
    professional_category: pick(PROFESSIONAL_CATEGORIES),
    job_title: text(120),
    industry: pick(WEBINAR_INDUSTRIES),
    company_name: z.string().optional().default(""),
    team_size: z.string().optional().default(""),
    consent_event: z.boolean().refine((v) => v === true, ERR.consent),
    consent_marketing: z.boolean(),
  })
  .superRefine((d, ctx) => {
    for (const i of clientCrossFieldIssues(d)) ctx.addIssue({ code: "custom", path: [i.path], message: i.message });
  });

export type ClientForm = z.input<typeof clientFormSchema>;

type CrossField = "phone_local" | "wa_local" | "company_name" | "team_size";

/**
 * Rules that depend on more than one field (dial code + number, category → company).
 * Zod skips object refinements while any field is invalid, so the form also runs this
 * directly: people see every problem on the first attempt, not one round at a time.
 */
export function clientCrossFieldIssues(d: Partial<Record<keyof ClientForm, unknown>>): { path: CrossField; message: string }[] {
  const out: { path: CrossField; message: string }[] = [];
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  const phoneLocal = s(d.phone_local);
  if (phoneLocal) {
    const p = composePhone(s(d.phone_dial), phoneLocal);
    if (!PHONE_RE.test(p)) out.push({ path: "phone_local", message: ERR.phone });
    else if (!isPlausibleMobile(p)) out.push({ path: "phone_local", message: "mobile" });
  }
  if (d.whatsapp_same === false) {
    const waLocal = s(d.wa_local);
    const w = composePhone(s(d.wa_dial), waLocal);
    if (!waLocal) out.push({ path: "wa_local", message: ERR.required });
    else if (!PHONE_RE.test(w)) out.push({ path: "wa_local", message: ERR.phone });
    else if (!isPlausibleMobile(w)) out.push({ path: "wa_local", message: "mobile" });
  }
  if (COMPANY_CATEGORIES.includes(d.professional_category as ProfessionalCategory)) {
    if (!cleanText(s(d.company_name))) out.push({ path: "company_name", message: ERR.required });
    if (!s(d.team_size)) out.push({ path: "team_size", message: ERR.choose });
  }
  return out;
}
