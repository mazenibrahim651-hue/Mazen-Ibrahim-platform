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
    title: { ar: "استشارات عقارية للمصريين بالخارج", en: "Real Estate Consultations for Egyptians Abroad" },
    description: {
      ar: "استشارات عقارية تساعد المصريين بالخارج على فهم السوق ومقارنة الفرص وتقييم المخاطر قبل قرار الشراء.",
      en: "Real estate advisory helping Egyptians abroad understand the market, compare opportunities and assess risk before buying.",
    },
  });
}

const SERVICES_LIST = {
  ar: ["استشارة عقارية", "تحليل الاستثمار", "مقارنة الكاش والتقسيط", "مقارنة المطورين والمشروعات", "تحليل العائد الإيجاري", "اختيار الوحدة المناسبة", "التسجيل في ويبينار تعليمي مجاني", "الانضمام لمجتمع المستثمرين"],
  en: ["Real estate consultation", "Investment analysis", "Cash versus installment comparison", "Developer and project comparison", "Rental income analysis", "Property selection", "Free educational webinar registration", "Investor community registration"],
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
        title={lang === "ar" ? <>قرار شراء عقار في مصر<br />مينفعش يكون مبني على إعلان أو ضغط بيع.</> : <>Buying property in Egypt shouldn&apos;t be decided by an ad or sales pressure.</>}
        body={lang === "ar"
          ? "استشارات عقارية تساعد المصريين بالخارج على فهم السوق، ومقارنة الفرص، وتقييم المخاطر، واتخاذ قرار شراء مناسب لأهدافهم."
          : "Advisory that helps Egyptians abroad understand the market, compare opportunities, assess risk, and make a purchase decision that fits their goals."}
        cta={cta}
      />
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
        intro={lang === "ar" ? "قولنا هدفك وميزانيتك وتوقيتك، والفريق هيراجع ويتواصل معاك." : "Tell us your goal, budget and timing; the team will review and contact you."}
        submitLabel={lang === "ar" ? "إرسال الطلب" : "Submit request"}
        whatsappHref={wa}
      />
      <StickyCta label={cta} serviceType="real_estate" />
    </>
  );
}
