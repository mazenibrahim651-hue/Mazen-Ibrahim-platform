import { ArrowUpLeft, ArrowUpRight } from "lucide-react";
import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings, isServiceActive } from "@/lib/settings";
import { SERVICES } from "@/lib/services";
import { whatsappLink } from "@/lib/whatsapp";
import { localePath } from "@/lib/i18n";
import { LangSwitch, Portrait, SocialRow } from "@/components/site/chrome";
import { AnalyticsScripts, ConsentBanner, PageTracker } from "@/components/site/client-bits";
import { TrackedLink } from "@/components/site/tracked-link";
import { WhatsAppIcon } from "@/components/site/social-icons";

export async function generateMetadata() {
  return pageMetadata({
    path: "/links",
    title: { ar: "روابط مازن إبراهيم", en: "Mazen Ibrahim — Links" },
    description: {
      ar: "استراتيجي نمو الأعمال. خدمات تطوير الأعمال، تدريب الشركات، الاستشارات، الأكاديمية، والاستشارات العقارية.",
      en: "Business Growth Strategist. Business growth, corporate training, consultations, academy and real estate advisory.",
    },
  });
}

const LINK_LABELS: Record<string, { ar: string; en: string }> = {
  business_growth: { ar: "تطوير الأعمال وبناء أنظمة المبيعات", en: "Business Growth & Sales Systems" },
  corporate_training: { ar: "تدريب الشركات وفرق المبيعات", en: "Corporate Training" },
  consultation: { ar: "جلسات استشارية فردية", en: "1:1 Business Consultations" },
  academy: { ar: "الأكاديمية: تدريب الأفراد", en: "Academy: Individual Training" },
  real_estate: { ar: "الاستشارات العقارية", en: "Real Estate Advisory" },
};

export default async function LinksPage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const wa = whatsappLink(
    settings.whatsappNumber,
    lang === "ar" ? "مرحبًا، وصلت من صفحة الروابط وحابب أستفسر." : "Hello, I came from your links page and have a question.",
  );
  const Arrow = lang === "ar" ? ArrowUpLeft : ArrowUpRight;
  const services = SERVICES.filter((s) => isServiceActive(settings, s.key));

  return (
    <main id="main" className="min-h-dvh bg-ivory">
      <PageTracker />
      <div className="mx-auto flex max-w-md flex-col items-center px-5 pt-6 pb-28">
        <div className="flex w-full justify-end">
          <LangSwitch lang={lang} path="/links" />
        </div>
        <Portrait
          src={settings.profilePhotoUrl}
          alt={lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}
          lang={lang}
          size="sm"
          className="mt-2 size-28 rounded-full"
        />
        <h1 className="mt-4 text-2xl font-bold text-navy">{lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}</h1>
        <p className="text-muted">{lang === "ar" ? "استراتيجي نمو الأعمال" : "Business Growth Strategist"}</p>
        <ul className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
          <li className="rounded-full border border-line bg-white px-3 py-1 text-ink">
            <span className="tabular font-bold text-navy" dir="ltr">+15</span> {lang === "ar" ? "سنة خبرة" : "years of experience"}
          </li>
          <li className="rounded-full border border-line bg-white px-3 py-1 text-ink">
            <span className="tabular font-bold text-navy" dir="ltr">+10,500</span> {lang === "ar" ? "اجتماع بيعي مع العملاء" : "sales meetings with clients"}
          </li>
        </ul>
        <SocialRow social={settings.social} className="mt-5 justify-center text-navy" />

        <nav aria-label={lang === "ar" ? "الخدمات" : "Services"} className="mt-8 w-full">
          <ul className="grid gap-3">
            {services.map((s, i) => (
              <li key={s.key}>
                <TrackedLink
                  href={localePath(s.path, lang)}
                  eventProps={{ link_id: s.key, location: "links_page", service_type: s.key }}
                  data-link-id={s.key}
                  className={`flex min-h-16 items-center justify-between gap-3 rounded-xl px-5 py-4 text-start font-semibold transition-colors ${
                    i === 0 ? "bg-navy text-white hover:bg-navy-700" : "border border-line bg-white text-navy hover:border-navy"
                  }`}
                >
                  <span>
                    <span className="block">{LINK_LABELS[s.key][lang]}</span>
                    <span className={`mt-0.5 block text-sm font-normal ${i === 0 ? "text-white/75" : "text-muted"}`}>{s.short[lang]}</span>
                  </span>
                  <Arrow className="size-5 shrink-0" aria-hidden />
                </TrackedLink>
              </li>
            ))}
          </ul>
        </nav>

        {wa && (
          <TrackedLink
            href={wa}
            event="whatsapp_click"
            eventProps={{ location: "links_page" }}
            className="mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#1f8f4e] px-5 font-semibold text-white hover:bg-[#1a7a43]"
          >
            <WhatsAppIcon />
            {lang === "ar" ? "تواصل على واتساب" : "Chat on WhatsApp"}
          </TrackedLink>
        )}

        <a href={localePath("/", lang)} className="mt-8 text-sm text-muted underline underline-offset-4">
          {lang === "ar" ? "الموقع الرئيسي" : "Main website"}
        </a>
      </div>
      <ConsentBanner lang={lang} privacyHref={localePath("/privacy", lang)} />
      <AnalyticsScripts ga4Id={settings.ga4Id} pixelId={settings.metaPixelId} />
    </main>
  );
}
