import type { Opt } from "@/lib/lead-options";

export const PROFESSIONAL_CATEGORIES = [
  { value: "business_owner", ar: "صاحب شركة / شريك", en: "Business Owner / Partner" },
  { value: "sales_manager", ar: "مدير مبيعات / مدير تجاري", en: "Sales Manager / Commercial Manager" },
  { value: "sales_professional", ar: "أخصائي مبيعات", en: "Sales Professional" },
  { value: "freelancer", ar: "فريلانسر / عمل حر", en: "Freelancer" },
  { value: "aspiring", ar: "حابب أبدأ في المبيعات", en: "Aspiring Sales Professional" },
] as const satisfies readonly Opt[];

export type ProfessionalCategory = (typeof PROFESSIONAL_CATEGORIES)[number]["value"];

/** Categories that must also give company name + sales team size. */
export const COMPANY_CATEGORIES: readonly ProfessionalCategory[] = ["business_owner", "sales_manager"];

export const TEAM_SIZES = [
  { value: "none", ar: "لسه مفيش فريق مبيعات", en: "No sales team yet" },
  { value: "1-5", ar: "١ – ٥", en: "1–5" },
  { value: "6-15", ar: "٦ – ١٥", en: "6–15" },
  { value: "16-30", ar: "١٦ – ٣٠", en: "16–30" },
  { value: "31-50", ar: "٣١ – ٥٠", en: "31–50" },
  { value: "51+", ar: "أكثر من ٥١", en: "51+" },
] as const satisfies readonly Opt[];

export const WEBINAR_INDUSTRIES = [
  { value: "real_estate", ar: "عقارات", en: "Real Estate" },
  { value: "construction_engineering", ar: "مقاولات وهندسة", en: "Construction & Engineering" },
  { value: "manufacturing", ar: "تصنيع", en: "Manufacturing" },
  { value: "trading_distribution", ar: "تجارة وتوزيع", en: "Trading & Distribution" },
  { value: "professional_services", ar: "خدمات مهنية", en: "Professional Services" },
  { value: "technology", ar: "تكنولوجيا", en: "Technology" },
  { value: "insurance_finance", ar: "تأمين وخدمات مالية", en: "Insurance & Financial Services" },
  { value: "retail", ar: "تجزئة", en: "Retail" },
  { value: "healthcare", ar: "رعاية صحية", en: "Healthcare" },
  { value: "hospitality", ar: "ضيافة", en: "Hospitality" },
  { value: "other", ar: "مجال آخر", en: "Other" },
  { value: "not_working", ar: "لا أعمل حاليًا", en: "Not working yet" },
] as const satisfies readonly Opt[];

/** Country of residence (ISO codes; same list as the rest of the CRM plus a few common ones). */
export const RESIDENCE_COUNTRIES = [
  { value: "SA", ar: "السعودية", en: "Saudi Arabia" },
  { value: "EG", ar: "مصر", en: "Egypt" },
  { value: "AE", ar: "الإمارات", en: "UAE" },
  { value: "QA", ar: "قطر", en: "Qatar" },
  { value: "KW", ar: "الكويت", en: "Kuwait" },
  { value: "BH", ar: "البحرين", en: "Bahrain" },
  { value: "OM", ar: "عُمان", en: "Oman" },
  { value: "JO", ar: "الأردن", en: "Jordan" },
  { value: "OTHER", ar: "دولة أخرى", en: "Other" },
] as const satisfies readonly Opt[];

/**
 * Dial codes offered next to phone inputs. `mobile` validates the national part for
 * WhatsApp-capable mobile numbers; "other" lets people type any international number.
 */
export const DIAL_CODES = [
  { value: "966", country: "SA", label: "🇸🇦 +966", mobile: /^5\d{8}$/, example: "5XXXXXXXX" },
  { value: "20", country: "EG", label: "🇪🇬 +20", mobile: /^1[0125]\d{8}$/, example: "10XXXXXXXX" },
  { value: "971", country: "AE", label: "🇦🇪 +971", mobile: /^5\d{8}$/, example: "5XXXXXXXX" },
  { value: "974", country: "QA", label: "🇶🇦 +974", mobile: /^[3567]\d{7}$/, example: "5XXXXXXX" },
  { value: "965", country: "KW", label: "🇰🇼 +965", mobile: /^[569]\d{7}$/, example: "5XXXXXXX" },
  { value: "973", country: "BH", label: "🇧🇭 +973", mobile: /^[36]\d{7}$/, example: "3XXXXXXX" },
  { value: "968", country: "OM", label: "🇴🇲 +968", mobile: /^[79]\d{7}$/, example: "9XXXXXXX" },
  { value: "962", country: "JO", label: "🇯🇴 +962", mobile: /^7[789]\d{7}$/, example: "7XXXXXXXX" },
] as const;

export type Segment = "corporate" | "manager" | "individual";
export type RecommendedProgram = "corporate_annual" | "corporate_or_individual" | "individual_annual";

export const SEGMENT_LABEL: Record<Segment, string> = {
  corporate: "Corporate",
  manager: "Manager",
  individual: "Individual",
};

export const PROGRAM_LABEL: Record<RecommendedProgram, { ar: string; en: string }> = {
  corporate_annual: { ar: "البرنامج السنوي للشركات", en: "Corporate Annual Program" },
  corporate_or_individual: { ar: "برنامج الشركات أو الأفراد (حسب التأهيل)", en: "Corporate or Individual (subject to qualification)" },
  individual_annual: { ar: "البرنامج السنوي للأفراد", en: "Individual Annual Program" },
};

export const ATTENDANCE = ["unknown", "attended", "no_show"] as const;
export type Attendance = (typeof ATTENDANCE)[number];
export const ATTENDANCE_LABEL: Record<Attendance, string> = { unknown: "Unknown", attended: "Attended", no_show: "No-show" };

export const EMAIL_KINDS = ["confirmation", "reminder_24h", "reminder_1h", "follow_up"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];
export const EMAIL_KIND_LABEL: Record<EmailKind, string> = {
  confirmation: "Confirmation",
  reminder_24h: "Reminder 24h",
  reminder_1h: "Reminder 1h",
  follow_up: "Follow-up",
};

export function optLabel(opts: readonly Opt[], value: string | null | undefined, lang: "ar" | "en" = "en"): string {
  if (!value) return "";
  return opts.find((o) => o.value === value)?.[lang] ?? value;
}
