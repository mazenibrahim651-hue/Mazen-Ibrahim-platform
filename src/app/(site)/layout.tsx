import { SiteFooter, SiteHeader } from "@/components/site/chrome";
import { AnalyticsScripts, ConsentBanner } from "@/components/site/client-bits";
import { localePath } from "@/lib/i18n";
import { getLang } from "@/lib/lang-server";
import { getPathname } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [lang, path, settings] = await Promise.all([getLang(), getPathname(), getPublicSettings()]);
  return (
    <>
      <a href="#main" className="skip-link">
        {lang === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}
      </a>
      <SiteHeader lang={lang} path={path} />
      <main id="main">{children}</main>
      <SiteFooter lang={lang} settings={settings} />
      <ConsentBanner lang={lang} privacyHref={localePath("/privacy", lang)} />
      <AnalyticsScripts ga4Id={settings.ga4Id} pixelId={settings.metaPixelId} />
    </>
  );
}
