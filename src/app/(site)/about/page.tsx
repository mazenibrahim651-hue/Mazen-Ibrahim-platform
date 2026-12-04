import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { localePath } from "@/lib/i18n";
import { BulletList, ButtonLink, Container, Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { TrustFacts } from "@/components/site/sections";
import { Portrait, SocialRow } from "@/components/site/chrome";
import { PageTracker } from "@/components/site/client-bits";

export async function generateMetadata() {
  return pageMetadata({
    path: "/about",
    title: { ar: "عن مازن إبراهيم", en: "About Mazen Ibrahim" },
    description: {
      ar: "مازن إبراهيم، استراتيجي نمو الأعمال وباني أنظمة المبيعات، بخبرة أكثر من ١٥ سنة في المبيعات وأكثر من ١٠٥٠٠ اجتماع بيعي مع العملاء.",
      en: "Mazen Ibrahim, Business Growth Strategist and Sales System Builder, with 15+ years in sales and 10,500+ sales meetings with clients.",
    },
  });
}

const SECTORS = {
  ar: ["التأمين", "العقارات", "تطوير الأعمال", "المقاولات", "العمليات التجارية"],
  en: ["Insurance", "Real estate", "Business development", "Contracting", "Commercial operations"],
};

const WHAT = {
  ar: [
    "تشخيص المشاكل التجارية قبل اقتراح الحلول",
    "بناء أنظمة مبيعات قابلة للقياس والتوسع",
    "تطوير مديري المبيعات وفرق البيع",
    "تحسين جودة القرارات التجارية لأصحاب الأعمال",
  ],
  en: [
    "Diagnosing commercial problems before proposing solutions",
    "Building sales systems that can be measured and scaled",
    "Developing sales managers and sales teams",
    "Improving the quality of owners' commercial decisions",
  ],
};

export default async function AboutPage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  return (
    <>
      <PageTracker />
      <section className="bg-ivory">
        <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr]">
          <Portrait
            src={settings.aboutPhotoUrl || settings.profilePhotoUrl}
            alt={lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}
            lang={lang}
            className="aspect-[4/5] w-full max-w-sm justify-self-center rounded-2xl"
          />
          <div>
            <Eyebrow>{lang === "ar" ? "عن مازن" : "About"}</Eyebrow>
            <h1 className="text-3xl font-bold text-navy sm:text-4xl">{lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}</h1>
            <p className="mt-2 text-lg text-gold-700">
              {lang === "ar" ? "استراتيجي نمو الأعمال وباني أنظمة المبيعات" : "Business Growth Strategist & Sales System Builder"}
            </p>
            <p className="mt-6 text-lg text-ink">
              {lang === "ar"
                ? "بساعد صاحب البيزنس يشوف الصورة كاملة، ويعرف المشكلة الحقيقية فين، ويبني نظام نمو ومبيعات يشتغل من غير ما البيزنس يفضل واقف على شخص واحد."
                : "I help business owners see the full picture, find where the real problem is, and build a growth and sales system that works without the business depending on one person."}
            </p>
            <SocialRow social={settings.social} className="mt-6 text-navy" />
          </div>
        </Container>
      </section>
      <Section labelledBy="bg-title">
        <H2 id="bg-title">{lang === "ar" ? "الخلفية المهنية" : "Professional background"}</H2>
        <Lead>
          {lang === "ar"
            ? "أكثر من ١٥ سنة في المبيعات، بين البيع المباشر وإدارة المبيعات وقيادة الفرق، مع خبرة في بناء فرق المبيعات والأنظمة التجارية، وخدمة شركات في مصر والسعودية والخليج."
            : "15+ years in sales, spanning direct selling, sales management and team leadership, with experience building sales teams and commercial systems for businesses in Egypt, Saudi Arabia and the Gulf."}
        </Lead>
        <div className="mt-8"><TrustFacts lang={lang} /></div>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="text-lg font-bold text-navy">{lang === "ar" ? "قطاعات الخبرة" : "Sector experience"}</h3>
            <BulletList items={SECTORS[lang]} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-navy">{lang === "ar" ? "إيه اللي بقدمه" : "What I do"}</h3>
            <BulletList items={WHAT[lang]} />
          </div>
        </div>
      </Section>
      <Section tone="navy" labelledBy="about-cta">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <H2 id="about-cta" light>{lang === "ar" ? "عايز تبدأ؟ اختار الخدمة المناسبة." : "Ready to start? Choose the right service."}</H2>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href={localePath("/business-growth", lang)} variant="gold">{lang === "ar" ? "تطوير الأعمال" : "Business growth"}</ButtonLink>
            <ButtonLink href={localePath("/consultation", lang)} variant="outlineLight">{lang === "ar" ? "جلسة استشارية" : "Consultation"}</ButtonLink>
          </div>
        </div>
      </Section>
    </>
  );
}
