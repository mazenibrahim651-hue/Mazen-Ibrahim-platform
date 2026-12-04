import { z } from "zod";
import {
  ACADEMY_CATEGORIES,
  BUDGET_RANGES,
  CHALLENGES,
  COMPANY_SIZES,
  COUNTRIES,
  DECISION_AUTHORITY,
  INDUSTRIES,
  RE_BUDGETS,
  RE_LOCATIONS,
  RE_MARKETS,
  RE_SEGMENTS,
  RE_PAYMENT,
  RE_PURPOSES,
  RE_TIMELINES,
  REVENUE_RANGES,
  ROLES,
  SALES_TEAM_SIZES,
  START_TIMELINES,
  YEARS_IN_BUSINESS,
  values,
} from "@/lib/lead-options";

/** Error messages are codes; the UI translates them. */
export const ERR = {
  required: "required",
  phone: "phone",
  email: "email",
  url: "url",
  tooLong: "too_long",
  consent: "consent",
  choose: "choose",
} as const;

/** Normalise a phone number to E.164 (+ and digits). "00" prefix becomes "+". */
export function normalizePhone(input: string): string {
  let v = (input || "").trim().replace(/[\s\-().]/g, "");
  // Convert Arabic-Indic digits
  v = v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  v = v.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  if (v.startsWith("00")) v = `+${v.slice(2)}`;
  return v;
}

export const PHONE_RE = /^\+[1-9]\d{7,14}$/;

/** Strip control characters and trim. Output is always rendered as text (React escapes). */
export function cleanText(v: string): string {
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

const text = (max: number) =>
  z
    .string({ required_error: ERR.required })
    .transform(cleanText)
    .pipe(z.string().min(1, ERR.required).max(max, ERR.tooLong));

const optText = (max: number) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? cleanText(v) : ""))
    .pipe(z.string().max(max, ERR.tooLong));

const phone = z
  .string({ required_error: ERR.required })
  .transform(normalizePhone)
  .pipe(z.string().min(1, ERR.required).regex(PHONE_RE, ERR.phone));

const email = z
  .string({ required_error: ERR.required })
  .transform((v) => v.trim().toLowerCase())
  .pipe(z.string().min(1, ERR.required).max(254, ERR.tooLong).email(ERR.email));

const optEmail = z
  .string()
  .optional()
  .transform((v) => (v || "").trim().toLowerCase())
  .pipe(z.union([z.literal(""), z.string().max(254, ERR.tooLong).email(ERR.email)]));

const optUrl = z
  .string()
  .optional()
  .transform((v) => {
    const s = (v || "").trim();
    if (!s) return "";
    return /^https?:\/\//i.test(s) ? s : `https://${s}`;
  })
  .pipe(
    z.union([
      z.literal(""),
      z
        .string()
        .max(300, ERR.tooLong)
        .url(ERR.url)
        .refine((u) => /^https?:\/\/[^\s/]+\.[^\s/]+/i.test(u), ERR.url),
    ]),
  );

const pick = (opts: Parameters<typeof values>[0]) =>
  z.enum(values(opts), { errorMap: () => ({ message: ERR.choose }) });
const optPick = (opts: Parameters<typeof values>[0]) =>
  z
    .union([z.literal(""), z.enum(values(opts))])
    .optional()
    .transform((v) => v || "");

// ---------------------------------------------------------------------
// Field groups (also used per-step on the client)
// ---------------------------------------------------------------------
export const contactFields = {
  full_name: text(120),
  phone,
  email,
  country: pick(COUNTRIES),
  city: text(80),
};

export const businessFieldsRequired = {
  company_name: text(160),
  company_website: optUrl,
  industry: pick(INDUSTRIES),
  years_in_business: pick(YEARS_IN_BUSINESS),
  company_size: pick(COMPANY_SIZES),
  sales_team_size: pick(SALES_TEAM_SIZES),
};

// Consultations accept entrepreneurs without an established company.
export const businessFieldsOptional = {
  company_name: optText(160),
  company_website: optUrl,
  industry: optPick(INDUSTRIES),
  years_in_business: optPick(YEARS_IN_BUSINESS),
  company_size: optPick(COMPANY_SIZES),
  sales_team_size: optPick(SALES_TEAM_SIZES),
};

export const authorityFields = {
  role: pick(ROLES),
  decision_authority: pick(DECISION_AUTHORITY),
};

export const challengeFields = {
  main_challenges: z
    .array(z.enum(values(CHALLENGES)))
    .min(1, ERR.choose)
    .max(CHALLENGES.length),
  revenue_range: optPick(REVENUE_RANGES),
  budget_range: optPick(BUDGET_RANGES),
  start_timeline: pick(START_TIMELINES),
  challenge_description: text(2000),
};

export const realEstateFields = {
  full_name: text(120),
  phone,
  country: pick(COUNTRIES),
  buyer_segment: pick(RE_SEGMENTS),
  target_market: pick(RE_MARKETS),
  investment_purpose: pick(RE_PURPOSES),
  preferred_location: pick(RE_LOCATIONS),
  budget_range: pick(RE_BUDGETS),
  payment_method: pick(RE_PAYMENT),
  start_timeline: pick(RE_TIMELINES),
  challenge_description: optText(2000),
};

export const academyFields = {
  full_name: text(120),
  phone,
  email: optEmail,
  country: pick(COUNTRIES),
  interests: z.array(z.enum(values(ACADEMY_CATEGORIES))).min(1, ERR.choose),
  challenge_description: optText(1000),
};

// ---------------------------------------------------------------------
// Attribution + anti-abuse envelope (not user-entered)
// ---------------------------------------------------------------------
const attrStr = z
  .string()
  .optional()
  .transform((v) => (v ? cleanText(v).slice(0, 200) : ""));

export const attributionSchema = z
  .object({
    source: attrStr,
    utm_source: attrStr,
    utm_medium: attrStr,
    utm_campaign: attrStr,
    utm_content: attrStr,
    utm_term: attrStr,
    landing_page: attrStr,
    referrer: attrStr,
    first_touch_source: attrStr,
  })
  .partial()
  .default({});

const envelope = {
  consent: z.literal(true, { errorMap: () => ({ message: ERR.consent }) }),
  submission_id: z.string().uuid(),
  lang: z.enum(["ar", "en"]).default("ar"),
  attribution: attributionSchema,
  // Honeypot: real users never fill this hidden field.
  website_url: z.string().max(0).optional().default(""),
  // Milliseconds the form was open before submit (bot timing check).
  elapsed_ms: z.number().int().nonnegative().optional(),
};

export const businessLeadSchema = z.object({
  service_type: z.enum(["business_growth", "corporate_training"]),
  ...contactFields,
  ...businessFieldsRequired,
  ...authorityFields,
  ...challengeFields,
  ...envelope,
});

export const consultationLeadSchema = z.object({
  service_type: z.literal("consultation"),
  ...contactFields,
  ...businessFieldsOptional,
  ...authorityFields,
  ...challengeFields,
  ...envelope,
});

export const realEstateLeadSchema = z.object({
  service_type: z.literal("real_estate"),
  ...realEstateFields,
  ...envelope,
});

export const academyLeadSchema = z.object({
  service_type: z.literal("academy"),
  ...academyFields,
  ...envelope,
});

export const leadSubmissionSchema = z.discriminatedUnion("service_type", [
  businessLeadSchema,
  consultationLeadSchema,
  realEstateLeadSchema,
  academyLeadSchema,
]);

export type LeadSubmission = z.infer<typeof leadSubmissionSchema>;
export type BusinessLead = z.infer<typeof businessLeadSchema> | z.infer<typeof consultationLeadSchema>;

// ---------------------------------------------------------------------
// Admin-side schemas
// ---------------------------------------------------------------------
export const LEAD_STATUSES = [
  "new",
  "contacted",
  "qualified",
  "not_qualified",
  "meeting_scheduled",
  "meeting_completed",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
  "follow_up",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  not_qualified: "Not Qualified",
  meeting_scheduled: "Meeting Scheduled",
  meeting_completed: "Meeting Completed",
  proposal_sent: "Proposal Sent",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
  follow_up: "Follow Up",
};

export const PRIORITIES = ["high", "medium", "review"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABEL: Record<Priority, string> = {
  high: "High Priority",
  medium: "Medium Priority",
  review: "Needs Review",
};
