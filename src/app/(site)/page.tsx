import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings, isServiceActive } from "@/lib/settings";
import { SERVICES } from "@/lib/services";
import { SITE_URL } from "@/lib/env";
import { localePath } from "@/lib/i18n";
import { ButtonLink, Container, Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { JsonLd, ProcessSteps, ProofSection, TrustFacts } from "@/components/site/sections";
import { Portrait, SocialRow } from "@/components/site/chrome";
import { PageTracker } from "@/components/site/client-bits";

export async function generateMetadata() {
  return pageMetadata({
    path: "/",
    title: { ar: "مازن إبراهيم | استراتيجي نمو الأعمال", en: "Mazen Ibrahim | Business Growth Strategist" },
    description: {
      ar: "بساعد صاحب البيزنس يشوف الصورة كاملة، ويعرف المشكلة الحقيقية فين، ويبني نظام نمو ومبيعات يشتغل من غير ما البيزنس يفضل واقف على شخص واحد.",
      en: "I help business owners see the full picture, find the real problem, and build a growth and sales system that works without depending on one person.",
    },
  });
}

const APPROACH = [
  { title: { ar: "الصورة الكاملة", en: "See the full picture" }, body: { ar: "المنتج، التسعير، الاستهداف، الإدارة، ونظام المبيعات مع بعض.", en: "Product, pricing, targeting, management and the sales system, together." } },
  { title: { ar: "المشكلة الحقيقية", en: "Find the real problem" }, body: { ar: "تشخيص الأسباب قبل اقتراح أي حل.", en: "Diagnose causes before proposing any solution." } },
  { title: { ar: "نظام قابل للقياس", en: "Build a measurable system" }, body: { ar: "عمليات وأرقام ومؤشرات يقدر الفريق يشتغل بيها.", en: "Processes, numbers and KPIs the team can run on." } },
  { title: { ar: "من غير اعتماد على شخص", en: "Remove single-person dependency" }, body: { ar: "البيزنس يكمل يشتغل ويكبر بنظام، مش بمجهود فرد.", en: "The business keeps running and growing on a system, not on one individual." } },
];

export default async function HomePage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const services = SERVICES.filter((s) => isServiceActive(settings, s.key));
  const sameAs = Object.values(settings.social).filter(Boolean);

  return (
    <>
      <PageTracker />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          name: "Mazen Ibrahim",
          jobTitle: "Business Growth Strategist",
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
              {lang === "ar"
                ? "بساعد صاحب البيزنس يشوف الصورة كاملة، ويعرف المشكلة الحقيقية فين."
                : "I help business owners see the full picture and find where the real problem is."}
            </h1>
            <p className="mt-5 max-w-2xl text-lg text-muted">
              {lang === "ar"
                ? "ويبني نظام نمو ومبيعات يشتغل، من غير ما البيزنس يفضل واقف على شخص واحد."
                : "Then build a growth and sales system that works, without the business depending on one person."}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={localePath("/business-growth", lang)}>{lang === "ar" ? "قدم طلب لتطوير أعمالك" : "Apply for business growth"}</ButtonLink>
              <ButtonLink href={localePath("/about", lang)} variant="outline">
                {lang === "ar" ? "تعرّف على مازن" : "About Mazen"}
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

      <Section tone="ivory" labelledBy="services-title">
        <Eyebrow>{lang === "ar" ? "الخدمات" : "Services"}</Eyebrow>
        <H2 id="services-title">{lang === "ar" ? "اختار المدخل المناسب لوضعك" : "Choose the entry point that fits your situation"}</H2>
        <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <li key={s.key}>
              <Link
                href={localePath(s.path, lang)}
                className="group flex h-full flex-col rounded-xl border border-line bg-white p-6 hover:border-navy"
              >
                <h3 className="text-lg font-bold text-navy">{s.name[lang]}</h3>
                <p className="mt-2 flex-1 text-muted">{s.short[lang]}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-navy">
                  {lang === "ar" ? "التفاصيل" : "Details"} <Arrow className="size-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section labelledBy="approach-title">
        <Eyebrow>{lang === "ar" ? "طريقة التفكير" : "Approach"}</Eyebrow>
        <H2 id="approach-title">{lang === "ar" ? "مش تدريب مبيعات وبس. تشخيص وقرار ونظام." : "Not just sales training. Diagnosis, decisions and systems."}</H2>
        <Lead>
          {lang === "ar"
            ? "الهدف إن صاحب البيزنس ياخد قرارات تجارية أوضح، والفريق يشتغل بنظام يتقاس ويتطور."
            : "The goal: clearer commercial decisions for the owner, and a team that works on a system that can be measured and improved."}
        </Lead>
        <ProcessSteps steps={APPROACH} lang={lang} />
      </Section>

      <ProofSection lang={lang} />

      <Section tone="navy" labelledBy="cta-title">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <H2 id="cta-title" light>
              {lang === "ar" ? "ابدأ بتشخيص واضح لوضعك التجاري." : "Start with a clear diagnosis of your commercial situation."}
            </H2>
            <SocialRow social={settings.social} className="mt-6 text-white" />
          </div>
          <ButtonLink href={localePath("/business-growth", lang) + "#apply"} variant="gold">
            {lang === "ar" ? "قدم طلب لتطوير أعمالك" : "Apply for business growth"}
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}
