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
      ar: "شراكة استراتيجية وبناء إدارة المبيعات من الهيكل والتوظيف والعمليات حتى CRM وKPIs والعمولات.",
      en: "Strategic partnership and building the sales function, from structure, hiring and processes to CRM, KPIs and commissions.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أنا مهتم بخدمة تطوير الأعمال وبناء نظام المبيعات للشركات، وأرغب في معرفة التفاصيل.",
      en: "Hello, I'm interested in the Business Growth & Sales Systems service and would like to know more.",
    },
  },
  {
    key: "corporate_training",
    path: "/corporate-training",
    name: { ar: "تدريب الشركات وفرق المبيعات", en: "Corporate Training — Online & Offline" },
    short: {
      ar: "برامج تدريبية حضورية وعن بُعد، مصممة حسب طبيعة نشاط الشركة وتحدياتها الفعلية.",
      en: "In-person and remote programs, designed around the company's business and its actual challenges.",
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
    name: { ar: "الأكاديمية: تدريب وتطوير الأفراد", en: "Academy: Individual Training — Online" },
    short: {
      ar: "برامج تعليمية وتطبيقية في المبيعات والتفاوض وتطوير الأعمال. سجّل اهتمامك ليصلك الإطلاق.",
      en: "Practical programs in sales, negotiation and business development. Register your interest.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أنا مهتم بأكاديمية وأدوات المبيعات، وأحب أعرف عند الإطلاق.",
      en: "Hello, I'm interested in the Sales Academy & Toolkit and would like to hear when it launches.",
    },
  },
  {
    key: "real_estate",
    path: "/real-estate",
    name: { ar: "الاستشارات العقارية", en: "Real Estate Advisory" },
    short: {
      ar: "قرارات عقارية مدروسة للسكن والاستثمار وفقًا لأهدافك وقدراتك المالية.",
      en: "Well-informed property decisions for living or investment, based on your goals and financial capacity.",
    },
    whatsappMessage: {
      ar: "مرحبًا، أنا مهتم باستشارة عقارية بخصوص شراء أو استثمار عقاري، وأحب أعرف الخطوات.",
      en: "Hello, I'm interested in a real estate consultation about buying or investing in property and would like to know the next steps.",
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
SERVICE_LABEL_EN.webinar = "Webinar";
