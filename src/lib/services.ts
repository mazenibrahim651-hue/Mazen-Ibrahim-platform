import type { L } from "@/lib/i18n";

export type ServiceKey = "business_growth" | "corporate_training" | "consultation" | "academy" | "real_estate";

export type ServiceDef = {
  key: ServiceKey;
  path: string;
  name: L;
  short: L;
  whatsappMessage: L;
};

export const SERVICES: ServiceDef[] = [
  {
    key: "business_growth",
    path: "/business-growth",
    name: { ar: "تطوير الأعمال وبناء أنظمة المبيعات", en: "Business Growth & Sales Systems" },
    short: {
      ar: "تشخيص المشكلة التجارية الحقيقية وبناء نظام نمو ومبيعات قابل للقياس.",
      en: "Diagnose the real commercial problem and build a measurable growth and sales system.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أنا مهتم بخدمة تطوير الأعمال وبناء نظام المبيعات للشركات، وأرغب في معرفة التفاصيل.",
      en: "Hello, I'm interested in the Business Growth & Sales Systems service and would like to know more.",
    },
  },
  {
    key: "corporate_training",
    path: "/corporate-training",
    name: { ar: "البرنامج السنوي لتطوير المبيعات للشركات", en: "Annual Corporate Sales Training" },
    short: {
      ar: "برنامج سنوي على ثلاثة مستويات: صاحب الشركة، مدير المبيعات، وفريق المبيعات.",
      en: "A year-long program across three levels: owner, sales manager and sales team.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أنا مهتم بالبرنامج السنوي لتطوير المبيعات لفريق شركتي، وأرغب في معرفة التفاصيل.",
      en: "Hello, I'm interested in the Annual Sales Development Program for my company's team.",
    },
  },
  {
    key: "consultation",
    path: "/consultation",
    name: { ar: "جلسات استشارية فردية", en: "1:1 Business Consultations" },
    short: {
      ar: "قبل ما تاخد قرار جديد في البيزنس، اتأكد إنك بتحل المشكلة الصح.",
      en: "Before your next business decision, make sure you are solving the right problem.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أرغب في تقديم طلب جلسة استشارية فردية، وأحب أعرف الخطوات.",
      en: "Hello, I'd like to apply for a 1:1 business consultation and know the next steps.",
    },
  },
  {
    key: "academy",
    path: "/academy",
    name: { ar: "أكاديمية وأدوات المبيعات", en: "Sales Academy & Toolkit" },
    short: {
      ar: "برامج وأدوات عملية للمبيعات والإدارة. سجّل اهتمامك ليصلك الإطلاق.",
      en: "Practical sales and management programs and tools. Register your interest.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أنا مهتم بأكاديمية وأدوات المبيعات، وأحب أعرف عند الإطلاق.",
      en: "Hello, I'm interested in the Sales Academy & Toolkit and would like to hear when it launches.",
    },
  },
  {
    key: "real_estate",
    path: "/real-estate",
    name: { ar: "استشارات عقارية", en: "Real Estate Consultations" },
    short: {
      ar: "استشارات للمصريين بالخارج لفهم السوق وتقييم الفرص قبل قرار الشراء.",
      en: "Advisory for Egyptians abroad to understand the market and evaluate opportunities.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أنا مقيم بالخارج ومهتم باستشارة عقارية بخصوص الشراء في مصر.",
      en: "Hello, I live abroad and I'm interested in a real estate consultation about buying in Egypt.",
    },
  },
];

export function getService(key: ServiceKey): ServiceDef {
  return SERVICES.find((s) => s.key === key)!;
}

export const SERVICE_LABEL_EN: Record<string, string> = Object.fromEntries(
  SERVICES.map((s) => [s.key, s.name.en]),
);
SERVICE_LABEL_EN.general = "General";
