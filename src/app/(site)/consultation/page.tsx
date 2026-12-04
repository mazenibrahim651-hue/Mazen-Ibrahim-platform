import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { approvedPrice, getPublicSettings } from "@/lib/settings";
import { getService } from "@/lib/services";
import { whatsappLink } from "@/lib/whatsapp";
import { SITE_URL } from "@/lib/env";
import { localePath } from "@/lib/i18n";
import { BulletList, Card, Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { ApplySection, Hero, JsonLd, PriceNote, ProcessSteps, ProofSection, TrustFacts } from "@/components/site/sections";
import { PageTracker, StickyCta } from "@/components/site/client-bits";

const PATH = "/consultation";

export async function generateMetadata() {
  return pageMetadata({
    path: PATH,
    title: { ar: "جلسات استشارية فردية", en: "1:1 Business Consultations" },
    description: {
      ar: "قبل ما تاخد قرار جديد في البيزنس، اتأكد إنك بتحل المشكلة الصح. جلسات استشارية فردية لأصحاب الأعمال ومديري المبيعات.",
      en: "Before your next business decision, make sure you are solving the right problem. 1:1 consultations for owners and sales leaders.",
    },
  });
}

const AUDIENCE = {
  ar: ["أصحاب الأعمال", "رواد الأعمال", "مديري المبيعات", "المديرين التجاريين"],
  en: ["Business owners", "Entrepreneurs", "Sales managers", "Commercial directors"],
};

const TOPICS = {
  ar: ["نمو البيزنس", "مشاكل المبيعات", "دخول سوق جديد", "الاستراتيجية التجارية", "التسعير", "هيكلة فريق المبيعات", "نموذج العمل", "جذب العملاء", "التفاوض", "اتخاذ القرارات في البيزنس"],
  en: ["Business growth", "Sales problems", "Market entry", "Commercial strategy", "Pricing", "Sales team structure", "Business model", "Customer acquisition", "Negotiation", "Business decision-making"],
};

const STEPS = [
  { title: { ar: "قدّم التحدي", en: "Submit your challenge" }, body: { ar: "اكتب وضعك والقرار أو المشكلة اللي قدامك.", en: "Describe your situation and the decision or problem in front of you." } },
  { title: { ar: "مراجعة الطلب", en: "Application review" }, body: { ar: "الفريق بيراجع الطلب علشان نفهم السياق.", en: "The team reviews your application to understand the context." } },
  { title: { ar: "تأكيد الملاءمة والشروط", en: "Confirm fit and terms" }, body: { ar: "بنأكد إن الجلسة مناسبة ليك، ونوضح شروطها قبل أي التزام.", en: "We confirm the session is a fit and share its terms before any commitment." } },
  { title: { ar: "تحديد الموعد", en: "Schedule" }, body: { ar: "بنحدد موعد الجلسة بعد التأكيد.", en: "We schedule the session after confirmation." } },
  { title: { ar: "خطوات عملية", en: "Practical next steps" }, body: { ar: "بنناقش التحدي ونخرج بخطوات عملية واضحة.", en: "We discuss the challenge and leave with clear, practical next steps." } },
];

export default async function ConsultationPage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const svc = getService("consultation");
  const wa = whatsappLink(settings.whatsappNumber, svc.whatsappMessage[lang]);
  const cta = lang === "ar" ? "قدم طلب جلسة استشارية" : "Apply for a consultation";

  return (
    <>
      <PageTracker serviceType="consultation" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: svc.name[lang],
          serviceType: "Business consultation",
          provider: { "@type": "Person", name: "Mazen Ibrahim" },
          url: `${SITE_URL}${localePath(PATH, lang)}`,
        }}
      />
      <Hero
        serviceType="consultation"
        eyebrow={lang === "ar" ? "جلسات استشارية فردية · 1:1 Business Consultations" : "1:1 Business Consultations"}
        title={
          lang === "ar" ? (
            <>
              قبل ما تاخد قرار جديد في البيزنس،
              <br />
              اتأكد إنك بتحل المشكلة الصح.
            </>
          ) : (
            <>Before your next business decision, make sure you are solving the right problem.</>
          )
        }
        body={
          lang === "ar"
            ? "جلسة مركزة مع مازن إبراهيم لمناقشة تحدي تجاري محدد، والخروج بتفكير أوضح وخطوات عملية."
            : "A focused session with Mazen Ibrahim on a specific commercial challenge, ending with clearer thinking and practical next steps."
        }
        cta={cta}
        aside={
          <Card>
            <h2 className="font-bold text-navy">{lang === "ar" ? "مناسبة لـ" : "Designed for"}</h2>
            <BulletList items={AUDIENCE[lang]} />
          </Card>
        }
      />

      <Section labelledBy="topics-title">
        <Eyebrow>{lang === "ar" ? "مواضيع الاستشارة" : "Consultation topics"}</Eyebrow>
        <H2 id="topics-title">{lang === "ar" ? "مواضيع بنشتغل عليها في الجلسات" : "Topics we work on"}</H2>
        <ul className="mt-8 flex flex-wrap gap-2">
          {TOPICS[lang].map((t) => (
            <li key={t} className="rounded-full border border-line bg-white px-4 py-2 text-ink">
              {t}
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="ivory" labelledBy="process-title">
        <Eyebrow>{lang === "ar" ? "طريقة الحجز" : "How it works"}</Eyebrow>
        <H2 id="process-title">{lang === "ar" ? "بنراجع الطلب الأول، وبعدين نحدد الموعد." : "We review your application first, then schedule."}</H2>
        <Lead>
          {lang === "ar"
            ? "مفيش حجز تلقائي. المراجعة بتضمن إن وقتك ووقتنا بيروح في جلسة مفيدة فعلًا."
            : "There is no automatic booking. The review makes sure your time and ours goes into a session that is genuinely useful."}
        </Lead>
        <ProcessSteps steps={STEPS} lang={lang} />
        <PriceNote price={approvedPrice(settings, "consultation", lang)} lang={lang} />
      </Section>

      <Section labelledBy="who-title">
        <H2 id="who-title">{lang === "ar" ? "مع مين هتتكلم" : "Who you will speak with"}</H2>
        <Lead>
          {lang === "ar"
            ? "مازن إبراهيم، استراتيجي نمو الأعمال وباني أنظمة المبيعات، بخبرة في التأمين والعقارات وتطوير الأعمال والمقاولات والعمليات التجارية."
            : "Mazen Ibrahim, Business Growth Strategist and Sales System Builder, with experience across insurance, real estate, business development, contracting and commercial operations."}
        </Lead>
        <div className="mt-8">
          <TrustFacts lang={lang} />
        </div>
      </Section>

      <ProofSection lang={lang} />

      <ApplySection
        lang={lang}
        variant="consultation"
        title={cta}
        intro={
          lang === "ar"
            ? "لو لسه مفيش شركة قائمة، عادي. بيانات الشركة اختيارية في الطلب ده."
            : "No established company yet? That's fine. Company details are optional on this application."
        }
        submitLabel={lang === "ar" ? "إرسال الطلب" : "Submit application"}
        whatsappHref={wa}
      />
      <StickyCta label={cta} serviceType="consultation" />
    </>
  );
}
