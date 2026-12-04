import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { getService } from "@/lib/services";
import { whatsappLink } from "@/lib/whatsapp";
import { BulletList, Card, Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { ApplySection, Hero } from "@/components/site/sections";
import { PageTracker, StickyCta } from "@/components/site/client-bits";

export async function generateMetadata() {
  return pageMetadata({
    path: "/real-estate",
    title: { ar: "الاستشارات العقارية | مصر والسعودية", en: "Real Estate Advisory | Egypt & Saudi Arabia" },
    description: {
      ar: "استشارات عقارية لمشتري السكن والمستثمرين والمصريين بالخارج في السوقين المصري والسعودي: فهم السوق، مقارنة الفرص، وتقييم المخاطر قبل قرار الشراء.",
      en: "Real estate advisory for home buyers, investors and Egyptians abroad across the Egyptian and Saudi markets: understand the market, compare opportunities and assess risk before you buy.",
    },
  });
}

const SEGMENTS = [
  { title: { ar: "مشتري السكن", en: "Home buyers" }, body: { ar: "اختيار المنطقة والمشروع والوحدة المناسبة لاحتياجات الأسرة وميزانيتها.", en: "Choosing the right area, project and unit for your family's needs and budget." } },
  { title: { ar: "المستثمرين العقاريين", en: "Real estate investors" }, body: { ar: "تقييم العائد والمخاطر والسيولة قبل ما تحط رأس المال في أي فرصة.", en: "Assessing return, risk and liquidity before committing capital to any opportunity." } },
  { title: { ar: "المصريين المقيمين بالخارج", en: "Egyptians living abroad" }, body: { ar: "قرار شراء واضح في مصر من غير ما تكون موجود، مع متابعة للخطوات والأوراق.", en: "A clear buying decision in Egypt without being there, with guidance on the steps and paperwork." } },
  { title: { ar: "المهتمين بالسوقين المصري والسعودي", en: "Buyers in the Egyptian & Saudi markets" }, body: { ar: "مقارنة الفرص في مصر والسعودية حسب أهدافك وقدراتك المالية.", en: "Comparing opportunities in Egypt and Saudi Arabia against your goals and financial capacity." } },
];

const SERVICES_LIST = {
  ar: ["استشارة عقارية", "تحليل الاستثمار", "مقارنة الفرص بين السوق المصري والسعودي", "مقارنة الكاش والتقسيط", "مقارنة المطورين والمشروعات", "تحليل العائد الإيجاري", "اختيار الوحدة المناسبة", "التسجيل في ويبينار تعليمي مجاني", "الانضمام لمجتمع المستثمرين"],
  en: ["Real estate consultation", "Investment analysis", "Egypt vs. Saudi market comparison", "Cash versus installment comparison", "Developer and project comparison", "Rental income analysis", "Property selection", "Free educational webinar registration", "Investor community registration"],
};

export default async function RealEstatePage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const wa = whatsappLink(settings.whatsappNumber, getService("real_estate").whatsappMessage[lang]);
  const cta = lang === "ar" ? "اطلب استشارة عقارية" : "Request a consultation";
  return (
    <>
      <PageTracker serviceType="real_estate" />
      <Hero
        serviceType="real_estate"
        eyebrow={lang === "ar" ? "الاستشارات العقارية · للسكن والاستثمار" : "Real Estate Advisory · Living & Investment"}
        title={lang === "ar" ? <>قرار شراء عقار<br />مينفعش يكون مبني على إعلان أو ضغط بيع.</> : <>A property decision shouldn&apos;t be made by an ad or sales pressure.</>}
        body={lang === "ar"
          ? "استشارات عقارية لمشتري السكن والمستثمرين والمصريين المقيمين بالخارج، في السوقين المصري والسعودي: نفهم السوق، ونقارن الفرص، ونقيّم المخاطر، علشان تاخد قرار مدروس للسكن أو الاستثمار وفقًا لأهدافك وقدراتك المالية."
          : "Advisory for home buyers, investors and Egyptians living abroad, across the Egyptian and Saudi markets. We read the market, compare opportunities and assess risk, so you make a well-informed decision to live or invest, based on your goals and financial capacity."}
        cta={cta}
      />
      <Section tone="ivory" labelledBy="re-who">
        <Eyebrow>{lang === "ar" ? "لمين الخدمة دي" : "Who we help"}</Eyebrow>
        <H2 id="re-who">{lang === "ar" ? "بنخدم كل مشتري ومستثمر، أيًا كانت جنسيته." : "We serve every buyer and investor, whatever their nationality."}</H2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SEGMENTS.map((g) => (
            <li key={g.title.en} className="rounded-xl border border-line bg-white p-6">
              <h3 className="text-lg font-bold text-navy">{g.title[lang]}</h3>
              <p className="mt-2 text-muted">{g.body[lang]}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section labelledBy="re-services">
        <Eyebrow>{lang === "ar" ? "الخدمات" : "Services"}</Eyebrow>
        <H2 id="re-services">{lang === "ar" ? "إزاي بنساعدك" : "How we help"}</H2>
        <Card className="mt-8"><BulletList items={SERVICES_LIST[lang]} /></Card>
        <Lead className="text-sm">
          {lang === "ar"
            ? "الاستشارة مش بتضمن أي عائد استثماري. دورنا نوضح الصورة والأرقام والمخاطر علشان القرار يكون قرارك عن فهم."
            : "Advisory does not guarantee any investment return. Our role is to clarify the picture, the numbers and the risks so the decision is yours, made with understanding."}
        </Lead>
      </Section>
      <ApplySection
        lang={lang}
        variant="real_estate"
        title={cta}
        intro={lang === "ar" ? "قولنا السوق اللي مهتم بيه، وهدفك وميزانيتك وتوقيتك، والفريق هيراجع ويتواصل معاك." : "Tell us the market you're interested in, your goal, budget and timing; the team will review and contact you."}
        submitLabel={lang === "ar" ? "إرسال الطلب" : "Submit request"}
        whatsappHref={wa}
      />
      <StickyCta label={cta} serviceType="real_estate" />
    </>
  );
}
