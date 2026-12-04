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

const PATH = "/business-growth";

export async function generateMetadata() {
  return pageMetadata({
    path: PATH,
    title: { ar: "تطوير الأعمال وبناء أنظمة المبيعات", en: "Business Growth & Sales Systems" },
    description: {
      ar: "تشخيص المشكلة التجارية الحقيقية وبناء نظام نمو ومبيعات قابل للقياس، من غير ما البيزنس يفضل واقف على شخص واحد.",
      en: "Diagnose the real commercial problem and build a measurable growth and sales system that does not depend on one person.",
    },
  });
}

const PROBLEMS = {
  ar: [
    "المبيعات بتزيد وتقل من غير ما تعرف السبب.",
    "الشركة واقفة على صاحبها.",
    "بتغير موظفين المبيعات والمشكلة مستمرة.",
    "بتصرف على التسويق ومش شايف عائد واضح.",
    "عندك اجتماعات وعروض أسعار لكن الصفقات مش بتتقفل.",
    "المبيعات بتزيد لكن الأرباح بتقل.",
    "مدير المبيعات مش قادر يتوقع النتائج.",
    "مفيش نظام واضح لتوظيف وتدريب وتقييم الفريق.",
  ],
  en: [
    "Sales rise and fall and you can't tell why.",
    "The company still runs through its owner.",
    "You keep replacing salespeople and the problem stays.",
    "You spend on marketing without a clear return.",
    "You have meetings and proposals, but deals don't close.",
    "Sales are growing while profits shrink.",
    "Your sales manager can't forecast results.",
    "There is no clear system to hire, train and evaluate the team.",
  ],
};

const FAILS = [
  {
    t: { ar: "تعيين سيلز أكتر من غير إصلاح النظام", en: "Hiring more salespeople without fixing the system" },
    b: {
      ar: "لو العملية نفسها فيها خلل، كل موظف جديد بيكرر نفس النتيجة بتكلفة أعلى.",
      en: "If the process is broken, every new hire repeats the same result at a higher cost.",
    },
  },
  {
    t: { ar: "زيادة ميزانية التسويق من غير إصلاح التحويل", en: "Raising marketing spend without fixing conversion" },
    b: {
      ar: "عملاء محتملين أكتر مع نسبة تحويل ضعيفة معناها هدر أكبر، مش نمو.",
      en: "More leads with weak conversion means more waste, not more growth.",
    },
  },
  {
    t: { ar: "تارجت من غير حساب النشاط المطلوب", en: "Targets without calculating the required activity" },
    b: {
      ar: "الرقم النهائي لازم يتترجم لعدد مكالمات واجتماعات وعروض أسعار يقدر الفريق يتابعها.",
      en: "A revenue number has to translate into calls, meetings and proposals the team can manage.",
    },
  },
  {
    t: { ar: "تدريب الموظفين من غير متابعة إدارية", en: "Training staff without management follow-up" },
    b: {
      ar: "التدريب من غير مدير بيتابع التطبيق بيتنسي خلال أسابيع.",
      en: "Training without a manager reinforcing it fades within weeks.",
    },
  },
  {
    t: { ar: "خصومات من غير فهم الهوامش", en: "Discounting without understanding margins" },
    b: {
      ar: "الخصم ممكن يقفل الصفقة ويخسرك الربح. القرار لازم يتبني على الأرقام.",
      en: "A discount can close the deal and lose the profit. The decision has to rest on the numbers.",
    },
  },
];

const STEPS = [
  { title: { ar: "التشخيص — Diagnose", en: "Diagnose" }, body: { ar: "تشخيص الوضع التجاري الحالي وتحديد أسباب المشكلة.", en: "Assess the current commercial situation and identify the causes of the problem." } },
  { title: { ar: "التصميم — Design", en: "Design" }, body: { ar: "تصميم استراتيجية النمو ونظام المبيعات المناسب.", en: "Design the growth strategy and the right sales system." } },
  { title: { ar: "التطبيق — Implement", en: "Implement" }, body: { ar: "تطبيق النظام وتطوير الإدارة والفريق.", en: "Implement the system and develop management and the team." } },
  { title: { ar: "القياس — Measure", en: "Measure" }, body: { ar: "قياس الأداء وتحسين النتائج بناءً على البيانات.", en: "Measure performance and improve results based on data." } },
];

const DELIVERABLES = {
  ar: [
    "تشخيص تجاري",
    "تحليل السوق والمنافسين",
    "ملف العميل المثالي (ICP)",
    "عرض القيمة",
    "استراتيجية المبيعات",
    "مراحل عملية البيع",
    "سكريبتات المبيعات",
    "دليل التعامل مع الاعتراضات",
    "هيكل الـ CRM",
    "أهداف المبيعات",
    "لوحة مؤشرات الأداء (KPIs)",
    "إطار التوظيف",
    "هيكل العمولات",
    "نظام إدارة المبيعات",
    "تقارير الأداء التجاري",
    "شراكة استراتيجية مستمرة للتسويق والمبيعات",
  ],
  en: [
    "Commercial diagnosis",
    "Market and competitor analysis",
    "Ideal Customer Profile",
    "Value proposition",
    "Sales strategy",
    "Sales process",
    "Sales scripts",
    "Objection handling manual",
    "CRM structure",
    "Sales targets",
    "KPI dashboard",
    "Recruitment framework",
    "Commission structure",
    "Sales management system",
    "Commercial performance reporting",
    "Ongoing strategic marketing & sales partnership",
  ],
};

const FOR = {
  ar: ["أصحاب الأعمال", "الرؤساء التنفيذيين", "الشركات الصغيرة والمتوسطة", "المصانع", "شركات المقاولات", "شركات الخدمات", "الشركات العقارية", "أي بيزنس بيدور على نمو منظم"],
  en: ["Business owners", "CEOs", "SMEs", "Factories", "Contractors", "Service companies", "Real estate companies", "Businesses seeking structured growth"],
};

const NOT_FOR = {
  ar: [
    "بيزنس متوقع نتايج فورية ومضمونة.",
    "بيزنس مش مستعد يشارك المعلومات اللازمة.",
    "بيزنس مش مستعد ينفذ التغييرات المتفق عليها.",
    "بيزنس بيدور على تدريب تحفيزي وبس.",
  ],
  en: [
    "Businesses expecting instant, guaranteed results.",
    "Businesses unwilling to share the necessary information.",
    "Businesses unwilling to implement agreed changes.",
    "Businesses looking only for motivational training.",
  ],
};

export default async function BusinessGrowthPage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const svc = getService("business_growth");
  const wa = whatsappLink(settings.whatsappNumber, svc.whatsappMessage[lang]);
  const cta = lang === "ar" ? "قدم طلب لتطوير أعمالك" : "Apply for business growth";

  return (
    <>
      <PageTracker serviceType="business_growth" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: svc.name[lang],
          serviceType: "Business growth consulting",
          areaServed: ["EG", "SA", "AE", "QA", "KW"],
          provider: { "@type": "Person", name: "Mazen Ibrahim" },
          url: `${SITE_URL}${localePath(PATH, lang)}`,
        }}
      />
      <Hero
        serviceType="business_growth"
        eyebrow={svc.name[lang]}
        title={
          lang === "ar" ? (
            <>
              مش كل مشكلة في المبيعات،
              <br />
              حلها إنك تجيب سيلز أكتر.
            </>
          ) : (
            <>
              Your business may not need more salespeople.
              <br />
              It may need a better commercial system.
            </>
          )
        }
        sub={
          lang === "ar"
            ? "ممكن تكون المشكلة في المنتج، أو التسعير، أو الاستهداف، أو الإدارة، أو نظام المبيعات نفسه."
            : "The problem may be the product, the pricing, the targeting, the management, or the sales system itself."
        }
        body={
          lang === "ar"
            ? "بساعدك تعرف المشكلة الحقيقية فين، وتبني نظام نمو ومبيعات قابل للقياس والتطوير، من غير ما البيزنس يفضل واقف على شخص واحد."
            : "I help you find where the real problem is and build a growth and sales system that can be measured and improved, without the business depending on one person."
        }
        cta={cta}
        aside={
          <div className="rounded-2xl bg-navy p-6 text-white sm:p-8">
            <p className="text-sm font-semibold text-gold">{lang === "ar" ? "الخبرة اللي وراء التشخيص" : "Experience behind the diagnosis"}</p>
            <div className="mt-5">
              <TrustFacts lang={lang} light />
            </div>
          </div>
        }
      />

      <Section labelledBy="problems-title">
        <Eyebrow>{lang === "ar" ? "مشاكل بنشوفها كتير" : "Common business problems"}</Eyebrow>
        <H2 id="problems-title">{lang === "ar" ? "هل ده بيحصل عندك؟" : "Does any of this sound familiar?"}</H2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEMS[lang].map((p, i) => (
            <li key={p} className="rounded-xl border border-line bg-white p-5">
              <span className="tabular text-xs font-bold text-gold-700" dir="ltr">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-2 font-medium text-ink">{p}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="navy" labelledBy="fails-title">
        <Eyebrow light>{lang === "ar" ? "ليه الحلول التقليدية بتفشل" : "Why traditional solutions fail"}</Eyebrow>
        <H2 id="fails-title" light>
          {lang === "ar" ? "علاج العَرَض بيأجل المشكلة، مش بيحلها." : "Treating the symptom postpones the problem. It doesn't solve it."}
        </H2>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FAILS.map((f) => (
            <div key={f.t.en} className="rounded-xl border border-white/15 p-6">
              <h3 className="font-bold text-white">{f.t[lang]}</h3>
              <p className="mt-2 text-white/75">{f.b[lang]}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="ivory" labelledBy="how-title">
        <Eyebrow>{lang === "ar" ? "طريقة الشغل" : "How we work"}</Eyebrow>
        <H2 id="how-title">{lang === "ar" ? "أربع مراحل، كل مرحلة ليها مخرجات واضحة." : "Four stages, each with clear outputs."}</H2>
        <ProcessSteps steps={STEPS} lang={lang} />
      </Section>

      <Section labelledBy="deliverables-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <Eyebrow>{lang === "ar" ? "مخرجات محتملة" : "Possible deliverables"}</Eyebrow>
            <H2 id="deliverables-title">{lang === "ar" ? "إيه اللي ممكن نبنيه مع بعض" : "What we may build together"}</H2>
            <Lead>
              {lang === "ar"
                ? "النطاق النهائي بيتحدد بعد التشخيص. مش كل بيزنس محتاج كل المخرجات دي، وبنبدأ بالأهم."
                : "The final scope depends on the diagnosis. Not every business needs every item; we start with what matters most."}
            </Lead>
            <PriceNote price={approvedPrice(settings, "business_growth", lang)} lang={lang} />
          </div>
          <Card className="bg-ivory/40">
            <BulletList items={DELIVERABLES[lang]} />
          </Card>
        </div>
      </Section>

      <Section tone="ivory" labelledBy="fit-title">
        <H2 id="fit-title">{lang === "ar" ? "مين الخدمة دي مناسبة له؟" : "Who is this for?"}</H2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Card>
            <h3 className="text-lg font-bold text-navy">{lang === "ar" ? "مناسبة لـ" : "This service is for"}</h3>
            <BulletList items={FOR[lang]} />
          </Card>
          <Card>
            <h3 className="text-lg font-bold text-navy">{lang === "ar" ? "مش مناسبة لـ" : "This is not for"}</h3>
            <ul className="mt-6 grid gap-3">
              {NOT_FOR[lang].map((x) => (
                <li key={x} className="flex items-start gap-3">
                  <span aria-hidden className="mt-2.5 h-0.5 w-3 shrink-0 bg-muted" />
                  <span className="text-ink">{x}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </Section>

      <ProofSection lang={lang} />

      <ApplySection
        lang={lang}
        variant="business_growth"
        title={cta}
        intro={
          lang === "ar"
            ? "الطلب بياخد حوالي ٤ دقايق. بنستخدم إجاباتك علشان نفهم وضعك قبل أي اجتماع، ونتأكد إن الخدمة مناسبة ليك."
            : "The application takes about 4 minutes. Your answers help us understand your situation before any meeting and confirm the service is a fit."
        }
        submitLabel={lang === "ar" ? "إرسال الطلب" : "Submit application"}
        whatsappHref={wa}
      />
      <StickyCta label={cta} serviceType="business_growth" />
    </>
  );
}
