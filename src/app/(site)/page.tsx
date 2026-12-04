import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings, isServiceActive } from "@/lib/settings";
import type { ServiceKey } from "@/lib/services";
import { SITE_URL } from "@/lib/env";
import { localePath, type L } from "@/lib/i18n";
import { ButtonLink, Container, Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { JsonLd, ProcessSteps, ProofSection, TrustFacts } from "@/components/site/sections";
import { Portrait, SocialRow } from "@/components/site/chrome";
import { PageTracker } from "@/components/site/client-bits";

export async function generateMetadata() {
  return pageMetadata({
    path: "/",
    title: {
      ar: "مازن إبراهيم | استراتيجي نمو الأعمال وباني أنظمة المبيعات",
      en: "Mazen Ibrahim | Business Growth Strategist & Sales System Builder",
    },
    description: {
      ar: "بساعد الشركات تكبّر مبيعاتها بنظام، مش بأفراد: تطوير المنتج والسوق المستهدف والميزة التنافسية، وبناء أنظمة تسويق ومبيعات ونمو قابلة للقياس والتوسع.",
      en: "I help companies grow sales through systems, not individuals: product, target market and competitive advantage, turned into measurable, scalable marketing, sales and growth systems.",
    },
  });
}

const APPROACH = [
  { title: { ar: "المنتج", en: "Product" }, body: { ar: "تقييم وتطوير المنتج والخدمة.", en: "Assess and develop the product or service." } },
  { title: { ar: "السوق المستهدف", en: "Target Market" }, body: { ar: "تحديد السوق والعميل المستهدف الصح.", en: "Define the right market and the right target customer." } },
  { title: { ar: "الميزة التنافسية", en: "Competitive Advantage" }, body: { ar: "تحديد وبناء الميزة التنافسية.", en: "Identify and build a real competitive advantage." } },
  { title: { ar: "نظام التسويق", en: "Marketing System" }, body: { ar: "بناء نظام لجذب العملاء المناسبين.", en: "Build a system that attracts the right customers." } },
  { title: { ar: "نظام المبيعات", en: "Sales System" }, body: { ar: "بناء العمليات البيعية والفريق والأدوات ومؤشرات الأداء.", en: "Build the sales process, team, tools and KPIs." } },
  { title: { ar: "نظام النمو", en: "Growth System" }, body: { ar: "بناء نظام نمو قابل للقياس والتوسع والاستمرار.", en: "Build a growth system that is measurable, scalable and sustainable." } },
];

const HOME_SERVICES: { key: ServiceKey; path: string; label: string; title: L; body: L }[] = [
  {
    key: "business_growth",
    path: "/business-growth",
    label: "Strategic Marketing & Sales Partner",
    title: { ar: "شريك استراتيجي للتسويق والمبيعات", en: "Strategic Marketing & Sales Partner" },
    body: {
      ar: "شراكة مستمرة مع صاحب البيزنس لتطوير الاستراتيجية التجارية ومراجعة الأداء والمساهمة في اتخاذ القرارات وتنفيذ خطط النمو.",
      en: "An ongoing partnership with the business owner to develop the commercial strategy, review performance, support key decisions and execute growth plans.",
    },
  },
  {
    key: "business_growth",
    path: "/business-growth",
    label: "Sales System Development",
    title: { ar: "بناء أنظمة المبيعات للشركات", en: "Sales System Development" },
    body: {
      ar: "بناء وتطوير إدارة المبيعات بداية من الهيكل والتوظيف والعمليات، وصولًا إلى CRM وKPIs والتارجيت والعمولات.",
      en: "Building and developing the sales function, from structure, hiring and processes to CRM, KPIs, targets and commissions.",
    },
  },
  {
    key: "corporate_training",
    path: "/corporate-training",
    label: "Corporate Training — Online & Offline",
    title: { ar: "تدريب الشركات وفرق المبيعات", en: "Corporate Training — Online & Offline" },
    body: {
      ar: "برامج تدريبية حضورية وعن بُعد، مصممة حسب طبيعة نشاط الشركة وتحدياتها الفعلية.",
      en: "In-person and remote training programs, designed around the company's business and its actual challenges.",
    },
  },
  {
    key: "academy",
    path: "/academy",
    label: "Individual Training — Online",
    title: { ar: "تدريب وتطوير الأفراد", en: "Individual Training — Online" },
    body: {
      ar: "برامج تعليمية وتطبيقية في المبيعات والتفاوض وتطوير الأعمال للمبتدئين والمحترفين وأصحاب المنتجات والخدمات.",
      en: "Practical learning programs in sales, negotiation and business development for beginners, professionals and owners of products and services.",
    },
  },
  {
    key: "real_estate",
    path: "/real-estate",
    label: "Real Estate Advisory",
    title: { ar: "الاستشارات العقارية", en: "Real Estate Advisory" },
    body: {
      ar: "مساعدة العملاء على اتخاذ قرارات عقارية مدروسة للسكن والاستثمار وفقًا لأهدافهم وقدراتهم المالية.",
      en: "Helping clients make well-informed property decisions, for living or investment, based on their goals and financial capacity.",
    },
  },
];

const AUDIENCES: { title: L; body: L }[] = [
  { title: { ar: "أصحاب البيزنس", en: "Business owners" }, body: { ar: "تطوير الشركات وبناء أنظمة نمو مستدامة.", en: "Develop the company and build sustainable growth systems." } },
  { title: { ar: "الشركات والمؤسسات", en: "Companies & organizations" }, body: { ar: "تطوير فرق المبيعات وتحسين نتائجها.", en: "Develop sales teams and improve their results." } },
  { title: { ar: "مديرو المبيعات", en: "Sales managers" }, body: { ar: "إدارة الفرق بالأرقام والأنظمة.", en: "Manage teams through numbers and systems." } },
  { title: { ar: "Freelancers", en: "Freelancers" }, body: { ar: "تسويق وبيع المهارات والخدمات والوصول للعملاء.", en: "Market and sell your skills and services, and reach clients." } },
  { title: { ar: "أصحاب المنتجات والخدمات", en: "Product & service owners" }, body: { ar: "تحديد العميل المناسب وتحقيق المبيعات.", en: "Identify the right customer and turn it into sales." } },
  { title: { ar: "Career Shifters", en: "Career shifters" }, body: { ar: "بدء مسار مهني جديد في المبيعات.", en: "Start a new career path in sales." } },
  { title: { ar: "محترفو المبيعات", en: "Sales professionals" }, body: { ar: "تطوير المهارات والانتقال لمستوى مهني أعلى.", en: "Sharpen your skills and move to the next professional level." } },
  { title: { ar: "رواد الأعمال", en: "Entrepreneurs" }, body: { ar: "بناء النموذج التجاري ونظام المبيعات من البداية.", en: "Build the business model and the sales system from day one." } },
];

export default async function HomePage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const services = HOME_SERVICES.filter((s) => isServiceActive(settings, s.key));
  const sameAs = Object.values(settings.social).filter(Boolean);

  return (
    <>
      <PageTracker />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Mazen Ibrahim",
          jobTitle: "Business Growth Strategist & Sales System Builder",
          url: SITE_URL,
          ...(settings.profilePhotoUrl ? { image: new URL(settings.profilePhotoUrl, SITE_URL).toString() } : {}),
          ...(sameAs.length ? { sameAs } : {}),
          areaServed: ["Egypt", "Saudi Arabia", "United Arab Emirates", "Qatar", "Kuwait"],
        }}
      />
      <section className="bg-ivory">
        <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <Eyebrow>
              {lang === "ar" ? "استراتيجي نمو الأعمال وباني أنظمة المبيعات" : "Business Growth Strategist & Sales System Builder"}
            </Eyebrow>
            <h1 className="text-3xl leading-tight font-bold text-balance text-navy sm:text-4xl lg:text-5xl">
              {lang === "ar" ? "بساعد الشركات تكبّر مبيعاتها بنظام، مش بأفراد." : "I help companies grow their sales through systems, not individuals."}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted">
              {lang === "ar"
                ? "بنطوّر المنتج والخدمة، ونحدد السوق المستهدف الصح، ونبني الميزة التنافسية، ونحوّل ده كله لأنظمة تسويق ومبيعات ونمو قابلة للقياس والتوسع والاستمرار."
                : "We develop the product and service, define the right target market, build the competitive advantage, and turn all of it into marketing, sales and growth systems that are measurable, scalable and built to last."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="#services">{lang === "ar" ? "اكتشف إزاي أقدر أساعدك" : "Discover how I can help"}</ButtonLink>
              <ButtonLink href={localePath("/about", lang)} variant="outline">
                {lang === "ar" ? "تعرّف على مازن" : "Meet Mazen"}
              </ButtonLink>
            </div>
          </div>
          <Portrait
            src={settings.aboutPhotoUrl || settings.profilePhotoUrl}
            alt={lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}
            lang={lang}
            className="aspect-[4/5] w-full max-w-sm justify-self-center rounded-2xl"
          />
        </Container>
      </section>

      <Section labelledBy="facts-title">
        <h2 id="facts-title" className="sr-only">{lang === "ar" ? "الخبرة" : "Experience"}</h2>
        <TrustFacts lang={lang} />
        <p className="mt-6 max-w-3xl text-muted">
          {lang === "ar"
            ? "خبرة في المبيعات وإدارتها في التأمين والعقارات وتطوير الأعمال والمقاولات والعمليات التجارية، وبناء فرق المبيعات والأنظمة التجارية."
            : "Experience selling and leading sales across insurance, real estate, business development, contracting and commercial operations, and building sales teams and commercial systems."}
        </p>
      </Section>

      <Section tone="ivory" labelledBy="approach-title">
        <Eyebrow>{lang === "ar" ? "منهجيتنا" : "Our approach"}</Eyebrow>
        <H2 id="approach-title">{lang === "ar" ? "المبيعات مش بتبدأ من فريق المبيعات." : "Sales doesn't start with the sales team."}</H2>
        <ProcessSteps steps={APPROACH} lang={lang} />
      </Section>

      <Section id="services" labelledBy="services-title" className="scroll-mt-16">
        <Eyebrow>{lang === "ar" ? "خدماتنا" : "Our services"}</Eyebrow>
        <H2 id="services-title">{lang === "ar" ? "اختار المدخل المناسب لوضعك" : "Choose the entry point that fits your situation"}</H2>
        <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <li key={s.label}>
              <Link
                href={localePath(s.path, lang)}
                className="group flex h-full flex-col rounded-xl border border-line bg-white p-6 hover:border-navy"
              >
                {lang === "ar" && (
                  <span className="mb-1 text-xs font-semibold text-gold-700">
                    <bdi>{s.label}</bdi>
                  </span>
                )}
                <h3 className="text-lg font-bold text-navy">{s.title[lang]}</h3>
                <p className="mt-2 flex-1 text-muted">{s.body[lang]}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-navy">
                  {lang === "ar" ? "التفاصيل" : "Details"} <Arrow className="size-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="ivory" labelledBy="audience-title">
        <Eyebrow>{lang === "ar" ? "لمين الخدمات دي" : "Who we help"}</Eyebrow>
        <H2 id="audience-title">{lang === "ar" ? "مين يقدر يستفيد من خدماتنا؟" : "Who can benefit from our services?"}</H2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((a) => (
            <li key={a.title.en} className="rounded-xl border border-line bg-white p-6">
              <h3 className="text-lg font-bold text-navy">{a.title[lang]}</h3>
              <p className="mt-2 text-muted">{a.body[lang]}</p>
            </li>
          ))}
        </ul>
      </Section>

      <ProofSection lang={lang} />

      <Section tone="navy" labelledBy="cta-title">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            {lang === "ar" && (
              <p className="mb-3 text-sm font-semibold tracking-wide text-gold">
                <bdi>Growth by Design, Not by Chance.</bdi>
              </p>
            )}
            <H2 id="cta-title" light>
              {lang === "ar" ? "النمو بالنظام، مش بالصدفة." : "Growth by Design, Not by Chance."}
            </H2>
            <Lead light className="max-w-3xl">
              {lang === "ar"
                ? "سواء عندك شركة، أو بتبيع منتج، أو بتقدم خدمة، أو عاوز تطور نفسك في المبيعات، هدفنا إنك تحقق نمو مبني على فهم السوق والعميل والنظام، مش على الاجتهاد الفردي."
                : "Whether you run a company, sell a product, offer a service or want to grow in sales, our goal is growth built on understanding the market, the customer and the system, not on individual effort."}
            </Lead>
            <SocialRow social={settings.social} className="mt-6 text-white" />
          </div>
          <ButtonLink href={localePath("/business-growth", lang) + "#apply"} variant="gold" className="shrink-0">
            {lang === "ar" ? "قدم طلب لتطوير أعمالك" : "Apply for business growth"}
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}
