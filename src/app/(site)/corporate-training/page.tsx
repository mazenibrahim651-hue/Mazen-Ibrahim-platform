import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { approvedPrice, getPublicSettings } from "@/lib/settings";
import { getService } from "@/lib/services";
import { whatsappLink } from "@/lib/whatsapp";
import { SITE_URL } from "@/lib/env";
import { localePath, type L, type Lang } from "@/lib/i18n";
import { BulletList, Card, Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { ApplySection, Hero, JsonLd, PriceNote, ProofSection, TrustFacts } from "@/components/site/sections";
import { PageTracker, StickyCta } from "@/components/site/client-bits";

const PATH = "/corporate-training";

export async function generateMetadata() {
  return pageMetadata({
    path: PATH,
    title: { ar: "البرنامج السنوي لتطوير المبيعات للشركات", en: "Annual Sales Development Program" },
    description: {
      ar: "برنامج تطوير سنوي على ثلاثة مستويات: صاحب الشركة، مدير المبيعات، وفريق المبيعات. تطبيق عملي وقياس للأداء.",
      en: "A year-long sales development program across three levels: business owner, sales manager and sales team, with practical application and measurement.",
    },
  });
}

/** kind: "est" = established methodology (credited, not owned); "prog" = program working framework (naming under review). */
type Item = { l: L; kind?: "est" | "prog"; by?: string };

const TRACKS: { title: L; who: L; items: Item[] }[] = [
  {
    title: { ar: "المسار الأول: صاحب الشركة", en: "Track 1: Business owner" },
    who: { ar: "القرار التجاري والاستراتيجية", en: "Commercial strategy and decisions" },
    items: [
      { l: { ar: "الاستراتيجية التجارية", en: "Commercial strategy" } },
      { l: { ar: "نمو البيزنس", en: "Business growth" } },
      { l: { ar: "التموضع في السوق", en: "Market positioning" } },
      { l: { ar: "استراتيجية التسعير", en: "Pricing strategy" } },
      { l: { ar: "الربحية", en: "Profitability" } },
      { l: { ar: "اتخاذ القرار التجاري", en: "Commercial decision-making" } },
      { l: { ar: "اعتماد البيزنس على صاحبه", en: "Owner bottleneck" } },
      { l: { ar: "أربع جلسات استشارية خاصة", en: "Four private consultation sessions" } },
    ],
  },
  {
    title: { ar: "المسار الثاني: مدير المبيعات", en: "Track 2: Sales manager" },
    who: { ar: "التخطيط والقياس والقيادة", en: "Planning, measurement and leadership" },
    items: [
      { l: { ar: "تخطيط المبيعات", en: "Sales planning" } },
      { l: { ar: "وضع الأهداف", en: "Target setting" } },
      { l: { ar: "رياضيات المبيعات", en: "Sales mathematics" } },
      { l: { ar: "التوظيف", en: "Recruitment" } },
      { l: { ar: "تأهيل الموظفين الجدد", en: "Onboarding" } },
      { l: { ar: "مؤشرات أداء المبيعات", en: "Sales KPIs" } },
      { l: { ar: "إدارة خط الصفقات (Pipeline)", en: "Pipeline management" } },
      { l: { ar: "الكوتشينج", en: "Coaching" } },
      { l: { ar: "تقييم الأداء", en: "Performance evaluation" } },
      { l: { ar: "أنظمة العمولات", en: "Commission systems" } },
      { l: { ar: "التنبؤ بالمبيعات", en: "Forecasting" } },
    ],
  },
];

const MODULES: { title: L; items: Item[] }[] = [
  {
    title: { ar: "الوحدة ١: جلب العملاء في B2B", en: "Module 1: B2B Lead Generation" },
    items: [
      { l: { ar: "ملف العميل المثالي (ICP)", en: "Ideal Customer Profile" } },
      { l: { ar: "استخبارات السوق", en: "Market intelligence" } },
      { l: { ar: "إشارات الشراء", en: "Buying signals" } },
      { l: { ar: "صناع القرار", en: "Decision makers" } },
      { l: { ar: "البحث عن العملاء (Prospecting)", en: "Prospecting" } },
      { l: { ar: "التواصل البارد", en: "Cold outreach" } },
      { l: { ar: "رياضيات الـ Prospecting", en: "Prospecting mathematics" } },
    ],
  },
  {
    title: { ar: "الوحدة ٢: البيع الاستشاري", en: "Module 2: Consultative Selling" },
    items: [
      { l: { ar: "سيكولوجية الشراء", en: "Buying psychology" } },
      { l: { ar: "اجتماعات الاستكشاف", en: "Discovery meetings" } },
      { l: { ar: "SPIN Selling", en: "SPIN Selling" }, kind: "est", by: "Neil Rackham" },
      { l: { ar: "Gap Selling", en: "Gap Selling" }, kind: "est", by: "Keenan" },
      { l: { ar: "مبادئ Challenger", en: "Challenger principles" }, kind: "est", by: "Matthew Dixon & Brent Adamson" },
      { l: { ar: "MEDDPICC", en: "MEDDPICC" }, kind: "est" },
      { l: { ar: "تأهيل الفرص", en: "Qualification" } },
    ],
  },
  {
    title: { ar: "الوحدة ٣: بيع القيمة والتفاوض", en: "Module 3: Value Selling & Negotiation" },
    items: [
      { l: { ar: "السعر مقابل التكلفة مقابل القيمة", en: "Price vs Cost vs Value" } },
      { l: { ar: "نموذج FOX للقيمة", en: "FOX Value Model" }, kind: "prog" },
      { l: { ar: "القيمة المالية", en: "Financial value" } },
      { l: { ar: "القيمة التشغيلية", en: "Operational value" } },
      { l: { ar: "قيمة التجربة", en: "Experience value" } },
      { l: { ar: "العائد على الاستثمار ودراسات الجدوى", en: "ROI and business cases" } },
      { l: { ar: "تشخيص الاعتراضات", en: "Objection diagnosis" } },
      { l: { ar: "التفاوض", en: "Negotiation" } },
      { l: { ar: "BATNA", en: "BATNA" }, kind: "est", by: "Fisher & Ury" },
      { l: { ar: "ZOPA", en: "ZOPA" }, kind: "est" },
      { l: { ar: "مبدأ Give & Get", en: "Give & Get" } },
      { l: { ar: "حماية هامش الربح", en: "Profit margin protection" } },
    ],
  },
  {
    title: { ar: "الوحدة ٤: إدارة القرار والإغلاق", en: "Module 4: Decision Management & Closing" },
    items: [
      { l: { ar: "البيع المؤسسي", en: "Institutional selling" } },
      { l: { ar: "البيع لصاحب القرار المباشر", en: "Owner-led selling" } },
      { l: { ar: "سيكولوجية الشراء", en: "Buying psychology" } },
      { l: { ar: "ثقة العميل في القرار", en: "Decision confidence" } },
      { l: { ar: "إطار PASS", en: "PASS Framework" }, kind: "prog" },
      { l: { ar: "المناصر الداخلي (Internal Champion)", en: "Internal Champion" } },
      { l: { ar: "إطار CARE", en: "CARE Framework" }, kind: "prog" },
      { l: { ar: "الحلول المالية", en: "Financial solutions" } },
      { l: { ar: "الحلول التشغيلية", en: "Operational solutions" } },
      { l: { ar: "متابعة مرتبطة بمراحل واضحة", en: "Milestone-based follow-up" } },
      { l: { ar: "التعاقد", en: "Contracting" } },
      { l: { ar: "التحصيل", en: "Collection" } },
      { l: { ar: "التسليم", en: "Delivery" } },
      { l: { ar: "الاحتفاظ بالعميل", en: "Customer retention" } },
    ],
  },
  {
    title: { ar: "الوحدة ٥: تنمية الحسابات", en: "Module 5: Account Growth" },
    items: [
      { l: { ar: "Land and expand", en: "Land and expand" } },
      { l: { ar: "إدارة الحسابات", en: "Account management" } },
      { l: { ar: "الاحتفاظ بالعملاء", en: "Retention" } },
      { l: { ar: "البيع التكميلي (Cross-selling)", en: "Cross-selling" } },
      { l: { ar: "البيع الترقوي (Upselling)", en: "Upselling" } },
      { l: { ar: "القيمة الدائمة للعميل (CLV)", en: "Customer lifetime value" } },
    ],
  },
];

const METHOD = {
  ar: ["تشخيص مبدئي", "حالات حقيقية من البيزنس", "تمارين عملية", "لعب أدوار", "مراجعة صفقات حية", "مشاركة المديرين", "مواد تعليمية مسجلة", "متابعة التطبيق"],
  en: ["Initial diagnosis", "Real business cases", "Practical exercises", "Role-play", "Live deal reviews", "Manager involvement", "Recorded learning materials", "Implementation follow-up"],
};

const METRICS = {
  ar: [
    "عدد الفرص المؤهلة",
    "التحويل من اجتماع لعرض سعر",
    "التحويل من عرض سعر لتعاقد",
    "متوسط حجم الصفقة",
    "مدة دورة البيع",
    "نسبة الخصم",
    "هامش الربح الإجمالي",
    "صفقات ليها خطوة تالية موثقة",
  ],
  en: [
    "Qualified opportunities",
    "Meeting-to-proposal conversion",
    "Proposal-to-contract conversion",
    "Average deal size",
    "Sales cycle duration",
    "Discount percentage",
    "Gross margin",
    "Deals with documented next steps",
  ],
};

function ItemList({ items, lang }: { items: Item[]; lang: Lang }) {
  return (
    <ul className="mt-4 grid gap-2">
      {items.map((it) => (
        <li key={it.l.en} className="flex items-start gap-3 text-ink">
          <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-gold" />
          <span>
            <span dir="auto">{it.l[lang]}</span>
            {it.kind === "est" && (
              <span className="ms-2 inline-block rounded border border-line px-1.5 py-0.5 align-middle text-[11px] text-muted">
                {lang === "ar" ? "منهجية معروفة" : "Established method"}
                {it.by ? ` · ${it.by}` : ""}
              </span>
            )}
            {it.kind === "prog" && (
              <span className="ms-2 inline-block rounded border border-gold/50 px-1.5 py-0.5 align-middle text-[11px] text-gold-700">
                {lang === "ar" ? "إطار البرنامج" : "Program framework"}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function CorporateTrainingPage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const svc = getService("corporate_training");
  const wa = whatsappLink(settings.whatsappNumber, svc.whatsappMessage[lang]);
  const cta = lang === "ar" ? "قدم طلب لتدريب فريق شركتك" : "Apply for your team's training";

  return (
    <>
      <PageTracker serviceType="corporate_training" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: lang === "ar" ? "البرنامج السنوي لتطوير المبيعات للشركات" : "Annual Sales Development Program",
          serviceType: "Corporate sales training",
          areaServed: ["EG", "SA", "AE", "QA", "KW"],
          provider: { "@type": "Person", name: "Mazen Ibrahim" },
          url: `${SITE_URL}${localePath(PATH, lang)}`,
        }}
      />
      <Hero
        serviceType="corporate_training"
        eyebrow={lang === "ar" ? "تدريب الشركات وفرق المبيعات · حضوري وأونلاين" : "Corporate Training · Online & Offline"}
        title={
          lang === "ar" ? (
            <>فريق المبيعات مش محتاج معلومات أكتر وبس، محتاج نظام يقدر يطبقه، ومدير يقدر يقيس أداءه.</>
          ) : (
            <>Your sales team doesn&apos;t just need more information. It needs a system it can apply, and a manager who can measure it.</>
          )
        }
        body={
          lang === "ar"
            ? "برامج تدريبية حضورية وعن بُعد، مصممة حسب طبيعة نشاط الشركة وتحدياتها الفعلية، وأوسعها برنامج تطوير سنوي على ثلاثة مستويات: صاحب الشركة، مدير المبيعات، وفريق المبيعات."
            : "In-person and remote programs designed around your company's business and actual challenges, up to a year-long development program on three levels: the business owner, the sales manager and the sales team."
        }
        cta={cta}
        aside={
          <div className="grid gap-3">
            {[
              { ar: "صاحب الشركة", en: "Business owner" },
              { ar: "مدير المبيعات", en: "Sales manager" },
              { ar: "فريق المبيعات", en: "Sales team" },
            ].map((x, i) => (
              <div key={x.en} className="flex items-center gap-4 rounded-xl border border-line bg-white p-5">
                <span className="tabular flex size-10 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white" dir="ltr">
                  {i + 1}
                </span>
                <span className="font-semibold text-navy">{x[lang]}</span>
              </div>
            ))}
          </div>
        }
      />

      <Section labelledBy="tracks-title">
        <Eyebrow>{lang === "ar" ? "مسارات البرنامج" : "Program tracks"}</Eyebrow>
        <H2 id="tracks-title">{lang === "ar" ? "كل مستوى بيتعلم اللي محتاجه علشان النظام يشتغل." : "Each level learns what it needs for the system to work."}</H2>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {TRACKS.map((t) => (
            <Card key={t.title.en}>
              <h3 className="text-lg font-bold text-navy">{t.title[lang]}</h3>
              <p className="mt-1 text-sm text-muted">{t.who[lang]}</p>
              <ItemList items={t.items} lang={lang} />
            </Card>
          ))}
        </div>

        <div className="mt-12">
          <h3 className="text-xl font-bold text-navy">{lang === "ar" ? "المسار الثالث: فريق المبيعات" : "Track 3: Sales team"}</h3>
          <p className="mt-1 text-muted">{lang === "ar" ? "خمس وحدات عملية من أول جلب العميل لحد تنمية الحساب." : "Five practical modules, from finding the customer to growing the account."}</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <details key={m.title.en} className="group rounded-xl border border-line bg-white p-5 open:bg-ivory/40" open>
                <summary className="cursor-pointer list-none font-bold text-navy [&::-webkit-details-marker]:hidden">{m.title[lang]}</summary>
                <ItemList items={m.items} lang={lang} />
              </details>
            ))}
          </div>
          <div className="mt-6 rounded-xl bg-ivory p-5 text-sm text-muted">
            <p>
              <span className="font-semibold text-ink">{lang === "ar" ? "منهجية معروفة: " : "Established method: "}</span>
              {lang === "ar"
                ? "منهجيات وأطر مبيعات وتفاوض معروفة عالميًا، بنعلّمها ونطبقها وننسبها لأصحابها. البرنامج مش بيدّعي ملكيتها."
                : "Internationally recognised sales and negotiation methodologies, taught, applied and credited to their authors. The program claims no ownership of them."}
            </p>
            <p className="mt-2">
              <span className="font-semibold text-ink">{lang === "ar" ? "إطار البرنامج: " : "Program framework: "}</span>
              {lang === "ar"
                ? "أدوات تدريبية مختصرة اتصممت للبرنامج لتسهيل التطبيق، وأسماؤها لسه تحت المراجعة."
                : "Short training tools designed for this program to make application easier; their names are still under review."}
            </p>
          </div>
        </div>
      </Section>

      <Section tone="navy" labelledBy="method-title">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <Eyebrow light>{lang === "ar" ? "منهجية التدريب" : "Training methodology"}</Eyebrow>
            <H2 id="method-title" light>{lang === "ar" ? "تدريب مرتبط بالشغل الحقيقي، مش محاضرات." : "Training tied to real work, not lectures."}</H2>
            <BulletList items={METHOD[lang]} light />
          </div>
          <div>
            <Eyebrow light>{lang === "ar" ? "مؤشرات القياس" : "Measurable outcomes"}</Eyebrow>
            <h3 className="text-xl font-bold text-white">{lang === "ar" ? "أمثلة على مؤشرات بنتابعها" : "Example metrics we track"}</h3>
            <p className="mt-3 text-white/75">
              {lang === "ar"
                ? "دي مؤشرات للمتابعة والقياس، مش نتايج مضمونة. بنحدد خط الأساس في البداية ونقيس التغيير."
                : "These are tracking metrics, not guaranteed outcomes. We set a baseline at the start and measure change against it."}
            </p>
            <BulletList items={METRICS[lang]} light />
          </div>
        </div>
      </Section>

      <Section tone="ivory" labelledBy="trust-title">
        <H2 id="trust-title">{lang === "ar" ? "مين بيقدم البرنامج" : "Who delivers the program"}</H2>
        <Lead>
          {lang === "ar"
            ? "مازن إبراهيم: خبرة في المبيعات وإدارتها في التأمين والعقارات وتطوير الأعمال والمقاولات والعمليات التجارية، وبناء فرق المبيعات والأنظمة التجارية."
            : "Mazen Ibrahim: experience selling and leading sales across insurance, real estate, business development, contracting and commercial operations, and building sales teams and commercial systems."}
        </Lead>
        <div className="mt-8">
          <TrustFacts lang={lang} />
        </div>
        <PriceNote price={approvedPrice(settings, "corporate_training", lang)} lang={lang} />
      </Section>

      <ProofSection lang={lang} />

      <ApplySection
        lang={lang}
        variant="corporate_training"
        title={cta}
        intro={
          lang === "ar"
            ? "بنراجع الطلب علشان نفهم حجم الفريق والتحديات قبل ما نقترح شكل البرنامج المناسب لشركتك."
            : "We review your application to understand your team and challenges before proposing the right program shape for your company."
        }
        submitLabel={lang === "ar" ? "إرسال الطلب" : "Submit application"}
        whatsappHref={wa}
      />
      <StickyCta label={cta} serviceType="corporate_training" />
    </>
  );
}
