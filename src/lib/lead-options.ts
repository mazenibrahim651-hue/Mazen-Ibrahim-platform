export type Opt = { value: string; ar: string; en: string };

export const COUNTRIES: Opt[] = [
  { value: "EG", ar: "مصر", en: "Egypt" },
  { value: "SA", ar: "السعودية", en: "Saudi Arabia" },
  { value: "AE", ar: "الإمارات", en: "UAE" },
  { value: "QA", ar: "قطر", en: "Qatar" },
  { value: "KW", ar: "الكويت", en: "Kuwait" },
  { value: "BH", ar: "البحرين", en: "Bahrain" },
  { value: "OM", ar: "عُمان", en: "Oman" },
  { value: "JO", ar: "الأردن", en: "Jordan" },
  { value: "OTHER", ar: "دولة أخرى", en: "Other" },
];

export const INDUSTRIES: Opt[] = [
  { value: "manufacturing", ar: "تصنيع / مصانع", en: "Manufacturing" },
  { value: "contracting", ar: "مقاولات وإنشاءات", en: "Contracting & construction" },
  { value: "real_estate", ar: "عقارات", en: "Real estate" },
  { value: "professional_services", ar: "خدمات مهنية / B2B", en: "Professional / B2B services" },
  { value: "trading", ar: "تجارة وتوزيع", en: "Trading & distribution" },
  { value: "retail", ar: "تجزئة", en: "Retail" },
  { value: "healthcare", ar: "رعاية صحية", en: "Healthcare" },
  { value: "education", ar: "تعليم وتدريب", en: "Education & training" },
  { value: "technology", ar: "تكنولوجيا", en: "Technology" },
  { value: "hospitality", ar: "ضيافة وسياحة", en: "Hospitality & tourism" },
  { value: "insurance_finance", ar: "تأمين وخدمات مالية", en: "Insurance & financial services" },
  { value: "other", ar: "مجال آخر", en: "Other" },
];

export const YEARS_IN_BUSINESS: Opt[] = [
  { value: "lt1", ar: "أقل من سنة", en: "Less than 1 year" },
  { value: "1-3", ar: "١ – ٣ سنوات", en: "1–3 years" },
  { value: "3-5", ar: "٣ – ٥ سنوات", en: "3–5 years" },
  { value: "5-10", ar: "٥ – ١٠ سنوات", en: "5–10 years" },
  { value: "10+", ar: "أكثر من ١٠ سنوات", en: "10+ years" },
];

export const COMPANY_SIZES: Opt[] = [
  { value: "1-10", ar: "١ – ١٠ موظفين", en: "1–10 employees" },
  { value: "11-50", ar: "١١ – ٥٠ موظف", en: "11–50 employees" },
  { value: "51-200", ar: "٥١ – ٢٠٠ موظف", en: "51–200 employees" },
  { value: "201-500", ar: "٢٠١ – ٥٠٠ موظف", en: "201–500 employees" },
  { value: "500+", ar: "أكثر من ٥٠٠ موظف", en: "500+ employees" },
];

export const SALES_TEAM_SIZES: Opt[] = [
  { value: "0", ar: "لا يوجد فريق مبيعات", en: "No sales team" },
  { value: "1-3", ar: "١ – ٣", en: "1–3" },
  { value: "4-10", ar: "٤ – ١٠", en: "4–10" },
  { value: "11-25", ar: "١١ – ٢٥", en: "11–25" },
  { value: "26-50", ar: "٢٦ – ٥٠", en: "26–50" },
  { value: "50+", ar: "أكثر من ٥٠", en: "50+" },
];

export const ROLES: Opt[] = [
  { value: "owner", ar: "صاحب البيزنس", en: "Business owner" },
  { value: "ceo", ar: "الرئيس التنفيذي", en: "CEO" },
  { value: "md", ar: "العضو المنتدب / المدير العام", en: "Managing director" },
  { value: "commercial_director", ar: "مدير تجاري", en: "Commercial director" },
  { value: "sales_manager", ar: "مدير مبيعات", en: "Sales manager" },
  { value: "hr_ld", ar: "موارد بشرية / تدريب وتطوير", en: "HR / L&D" },
  { value: "other", ar: "أخرى", en: "Other" },
];

export const DECISION_AUTHORITY: Opt[] = [
  { value: "self", ar: "أنا صاحب قرار الميزانية", en: "I approve it" },
  { value: "joins", ar: "صاحب قرار آخر هيحضر الاجتماع", en: "Another decision maker will join the meeting" },
  { value: "not_join", ar: "صاحب قرار آخر ومش هيحضر", en: "Another decision maker will not join" },
  { value: "not_sure", ar: "مش متأكد", en: "Not sure" },
];

export const CHALLENGES: Opt[] = [
  { value: "low_sales", ar: "حجم مبيعات منخفض", en: "Low sales volume" },
  { value: "low_conversion", ar: "نسبة تحويل ضعيفة", en: "Low conversion rate" },
  { value: "weak_leadgen", ar: "ضعف في جلب العملاء المحتملين", en: "Weak lead generation" },
  { value: "weak_management", ar: "ضعف في إدارة المبيعات", en: "Weak sales management" },
  { value: "pricing", ar: "مشاكل في التسعير", en: "Pricing problems" },
  { value: "discounting", ar: "خصومات زيادة عن اللزوم", en: "Excessive discounting" },
  { value: "low_margins", ar: "هوامش ربح منخفضة", en: "Low profit margins" },
  { value: "recruitment", ar: "مشاكل في التوظيف", en: "Recruitment problems" },
  { value: "no_system", ar: "مفيش نظام مبيعات واضح", en: "Lack of sales system" },
  { value: "owner_dependency", ar: "البيزنس معتمد على صاحبه", en: "Business owner dependency" },
  { value: "expansion", ar: "التوسع في سوق جديد", en: "Market expansion" },
  { value: "other", ar: "أخرى", en: "Other" },
];

export const REVENUE_RANGES: Opt[] = [
  { value: "lt10k", ar: "أقل من ١٠ آلاف دولار شهريًا", en: "Under $10k / month" },
  { value: "10-50k", ar: "١٠ – ٥٠ ألف دولار", en: "$10k–50k / month" },
  { value: "50-200k", ar: "٥٠ – ٢٠٠ ألف دولار", en: "$50k–200k / month" },
  { value: "200k-1m", ar: "٢٠٠ ألف – مليون دولار", en: "$200k–1M / month" },
  { value: "1m+", ar: "أكثر من مليون دولار", en: "Over $1M / month" },
  { value: "undisclosed", ar: "أفضل عدم الإفصاح", en: "Prefer not to say" },
];

export const BUDGET_RANGES: Opt[] = [
  { value: "lt2k", ar: "أقل من ٢٠٠٠ دولار", en: "Under $2,000" },
  { value: "2-5k", ar: "٢٠٠٠ – ٥٠٠٠ دولار", en: "$2,000–5,000" },
  { value: "5-15k", ar: "٥٠٠٠ – ١٥٠٠٠ دولار", en: "$5,000–15,000" },
  { value: "15-50k", ar: "١٥٠٠٠ – ٥٠٠٠٠ دولار", en: "$15,000–50,000" },
  { value: "50k+", ar: "أكثر من ٥٠٠٠٠ دولار", en: "Over $50,000" },
  { value: "not_sure", ar: "لسه مش محدد", en: "Not decided yet" },
];

export const START_TIMELINES: Opt[] = [
  { value: "now", ar: "فورًا", en: "Immediately" },
  { value: "1m", ar: "خلال شهر", en: "Within a month" },
  { value: "1-3m", ar: "خلال ١ – ٣ شهور", en: "In 1–3 months" },
  { value: "3-6m", ar: "خلال ٣ – ٦ شهور", en: "In 3–6 months" },
  { value: "exploring", ar: "لسه بستكشف", en: "Just exploring" },
];

// ---- Real estate ----
export const RE_SEGMENTS: Opt[] = [
  { value: "home_buyer", ar: "مشتري عقار للسكن", en: "Buying a home to live in" },
  { value: "investor", ar: "مستثمر عقاري", en: "Real estate investor" },
  { value: "egyptian_abroad", ar: "مصري مقيم بالخارج", en: "Egyptian living abroad" },
  { value: "other", ar: "غير ذلك", en: "Other" },
];

export const RE_MARKETS: Opt[] = [
  { value: "egypt", ar: "السوق المصري", en: "Egypt" },
  { value: "saudi", ar: "السوق السعودي", en: "Saudi Arabia" },
  { value: "both", ar: "السوقين", en: "Both" },
  { value: "not_sure", ar: "مش متأكد / محتاج نصيحة", en: "Not sure / need advice" },
];

export const RE_PURPOSES: Opt[] = [
  { value: "residence", ar: "سكن شخصي / للعائلة", en: "Personal / family residence" },
  { value: "rental", ar: "استثمار بعائد إيجاري", en: "Investment for rental income" },
  { value: "resale", ar: "استثمار لإعادة البيع", en: "Investment for resale" },
  { value: "holiday", ar: "بيت مصيف / عطلات", en: "Holiday home" },
  { value: "mixed", ar: "أكثر من هدف", en: "Mixed purpose" },
];

export const RE_LOCATIONS_EG: Opt[] = [
  { value: "new_cairo", ar: "مصر · القاهرة الجديدة", en: "Egypt · New Cairo" },
  { value: "new_capital", ar: "مصر · العاصمة الإدارية", en: "Egypt · New Administrative Capital" },
  { value: "west_cairo", ar: "مصر · الشيخ زايد / ٦ أكتوبر", en: "Egypt · Sheikh Zayed / 6th of October" },
  { value: "north_coast", ar: "مصر · الساحل الشمالي", en: "Egypt · North Coast" },
  { value: "red_sea", ar: "مصر · العين السخنة / البحر الأحمر", en: "Egypt · Ain Sokhna / Red Sea" },
];

export const RE_LOCATIONS_SA: Opt[] = [
  { value: "riyadh", ar: "السعودية · الرياض", en: "Saudi Arabia · Riyadh" },
  { value: "jeddah", ar: "السعودية · جدة", en: "Saudi Arabia · Jeddah" },
  { value: "eastern", ar: "السعودية · الدمام / الخبر", en: "Saudi Arabia · Dammam / Khobar" },
  { value: "other_sa", ar: "السعودية · مدينة أخرى", en: "Saudi Arabia · Other city" },
];

const RE_NOT_SURE: Opt = { value: "not_sure", ar: "مش محدد / محتاج نصيحة", en: "Not sure / need advice" };

export const RE_LOCATIONS: Opt[] = [...RE_LOCATIONS_EG, ...RE_LOCATIONS_SA, RE_NOT_SURE];

export const RE_BUDGETS_EGP: Opt[] = [
  { value: "lt5m", ar: "أقل من ٥ مليون جنيه", en: "Under EGP 5M" },
  { value: "5-10m", ar: "٥ – ١٠ مليون جنيه", en: "EGP 5–10M" },
  { value: "10-20m", ar: "١٠ – ٢٠ مليون جنيه", en: "EGP 10–20M" },
  { value: "20-40m", ar: "٢٠ – ٤٠ مليون جنيه", en: "EGP 20–40M" },
  { value: "40m+", ar: "أكثر من ٤٠ مليون جنيه", en: "Over EGP 40M" },
];

export const RE_BUDGETS_SAR: Opt[] = [
  { value: "sar_lt500k", ar: "أقل من ٥٠٠ ألف ريال", en: "Under SAR 500,000" },
  { value: "sar_500k-1m", ar: "من ٥٠٠ ألف لأقل من ١ مليون ريال", en: "SAR 500,000 to under 1 million" },
  { value: "sar_1-2m", ar: "من ١ مليون لأقل من ٢ مليون ريال", en: "SAR 1 million to under 2 million" },
  { value: "sar_2-4m", ar: "من ٢ إلى ٤ مليون ريال", en: "SAR 2 million to 4 million" },
  { value: "sar_4m+", ar: "أكثر من ٤ مليون ريال", en: "Over SAR 4 million" },
];

/** Retired options: no longer offered, kept only so older CRM records still show a label. */
export const RE_BUDGETS_LEGACY: Opt[] = [{ value: "sar_lt1m", ar: "أقل من ١ مليون ريال (خيار قديم)", en: "Under SAR 1M (old option)" }];

const RE_BUDGET_NOT_SURE_EGP: Opt = { value: "not_sure", ar: "لسه مش محدد", en: "Not decided yet" };
const RE_BUDGET_NOT_SURE: Opt = { value: "not_sure", ar: "الميزانية لسه مش محددة", en: "Budget not decided yet" };

export const RE_BUDGETS: Opt[] = [...RE_BUDGETS_EGP, ...RE_BUDGETS_SAR, RE_BUDGET_NOT_SURE];

/** Location and budget options shown for the chosen target market. */
export function reOptionsForMarket(market: string | undefined) {
  const eg = market === "egypt";
  const sa = market === "saudi";
  return {
    locations: eg ? [...RE_LOCATIONS_EG, RE_NOT_SURE] : sa ? [...RE_LOCATIONS_SA, RE_NOT_SURE] : RE_LOCATIONS,
    budgets: eg ? [...RE_BUDGETS_EGP, RE_BUDGET_NOT_SURE_EGP] : sa ? [...RE_BUDGETS_SAR, RE_BUDGET_NOT_SURE] : RE_BUDGETS,
  };
}

export const RE_PAYMENT: Opt[] = [
  { value: "cash", ar: "كاش", en: "Cash" },
  { value: "installments", ar: "تقسيط", en: "Installments" },
  { value: "undecided", ar: "لسه بقارن", en: "Still comparing" },
];

export const RE_TIMELINES: Opt[] = [
  { value: "3m", ar: "خلال ٣ شهور", en: "Within 3 months" },
  { value: "3-6m", ar: "خلال ٣ – ٦ شهور", en: "In 3–6 months" },
  { value: "6-12m", ar: "خلال ٦ – ١٢ شهر", en: "In 6–12 months" },
  { value: "exploring", ar: "لسه بستكشف", en: "Just exploring" },
];

// ---- Academy ----
export const ACADEMY_CATEGORIES: Opt[] = [
  { value: "b2b_courses", ar: "كورسات مبيعات B2B", en: "B2B Sales Courses" },
  { value: "re_courses", ar: "كورسات مبيعات عقارية", en: "Real Estate Sales Courses" },
  { value: "mgmt_courses", ar: "كورسات إدارة المبيعات", en: "Sales Management Courses" },
  { value: "owner_programs", ar: "برامج لأصحاب الأعمال", en: "Business Owner Programs" },
  { value: "scripts", ar: "سكريبتات مبيعات", en: "Sales Scripts" },
  { value: "crm_templates", ar: "قوالب CRM", en: "CRM Templates" },
  { value: "calculators", ar: "حاسبات المبيعات", en: "Sales Calculators" },
  { value: "negotiation_tools", ar: "أدوات التفاوض", en: "Negotiation Tools" },
  { value: "frameworks", ar: "أطر عمل المبيعات", en: "Sales Frameworks" },
];

export const values = (opts: Opt[]) => opts.map((o) => o.value) as [string, ...string[]];
export const labelOf = (opts: Opt[], v: string | null | undefined, lang: "ar" | "en" = "en") =>
  opts.find((o) => o.value === v)?.[lang] ?? v ?? "";
