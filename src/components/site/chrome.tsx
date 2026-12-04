import Link from "next/link";
import { Menu } from "lucide-react";
import { localePath, type Lang } from "@/lib/i18n";
import type { PublicSettings, SocialLinks } from "@/lib/settings";
import { SOCIAL_LABELS, SocialIcon } from "@/components/site/social-icons";
import { Container, cx } from "@/components/site/ui";

const NAV = [
  { path: "/", ar: "الرئيسية", en: "Home" },
  { path: "/business-growth", ar: "تطوير الأعمال", en: "Business Growth" },
  { path: "/corporate-training", ar: "تدريب الشركات", en: "Corporate Training" },
  { path: "/academy", ar: "الأكاديمية", en: "Academy" },
  { path: "/real-estate", ar: "الاستشارات العقارية", en: "Real Estate" },
  { path: "/about", ar: "عن مازن", en: "About" },
  { path: "/contact", ar: "تواصل معنا", en: "Contact" },
];

export function LangSwitch({ lang, path, className }: { lang: Lang; path: string; className?: string }) {
  const other: Lang = lang === "ar" ? "en" : "ar";
  return (
    // Plain <a>: switching language must be a full navigation so <html lang/dir> update.
    <a
      href={localePath(path, other)}
      hrefLang={other}
      lang={other}
      aria-label={other === "en" ? "Switch to English" : "التحويل إلى العربية"}
      className={cx(
        "inline-flex min-h-10 items-center rounded-md border border-line px-3 text-sm font-semibold text-navy hover:border-navy",
        className,
      )}
    >
      <span className={lang === "ar" ? "text-navy" : "text-muted"}>AR</span>
      <span className="mx-1.5 text-line" aria-hidden>
        /
      </span>
      <span className={lang === "en" ? "text-navy" : "text-muted"}>EN</span>
    </a>
  );
}

export function SiteHeader({ lang, path }: { lang: Lang; path: string }) {
  const L = (p: string) => localePath(p, lang);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href={L("/")} className="flex flex-col leading-tight">
          <span className="text-base font-bold text-navy">{lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}</span>
          <span className="text-xs text-muted">{lang === "ar" ? "استراتيجي نمو الأعمال" : "Business Growth Strategist"}</span>
        </Link>
        <nav aria-label={lang === "ar" ? "القائمة الرئيسية" : "Main"} className="hidden items-center gap-6 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.path}
              href={L(n.path)}
              aria-current={path === n.path ? "page" : undefined}
              className={cx("text-sm font-medium hover:text-navy", path === n.path ? "text-navy" : "text-muted")}
            >
              {n[lang]}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LangSwitch lang={lang} path={path} />
          <details className="relative lg:hidden">
            <summary
              className="flex size-10 cursor-pointer list-none items-center justify-center rounded-md border border-line text-navy [&::-webkit-details-marker]:hidden"
              aria-label={lang === "ar" ? "القائمة" : "Menu"}
            >
              <Menu className="size-5" aria-hidden />
            </summary>
            <nav
              aria-label={lang === "ar" ? "القائمة الرئيسية" : "Main"}
              className="absolute end-0 top-12 w-64 rounded-xl border border-line bg-white p-2 shadow-lg"
            >
              {NAV.map((n) => (
                <Link key={n.path} href={L(n.path)} className="block rounded-md px-3 py-3 text-ink hover:bg-ivory">
                  {n[lang]}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </Container>
    </header>
  );
}

export function SocialRow({ social, className }: { social: SocialLinks; className?: string }) {
  const entries = (Object.keys(social) as (keyof SocialLinks)[]).filter((k) => social[k]);
  if (!entries.length) return null;
  return (
    <ul className={cx("flex flex-wrap items-center gap-2", className)}>
      {entries.map((k) => (
        <li key={k}>
          <a
            href={social[k]}
            target="_blank"
            rel="noopener noreferrer me"
            aria-label={SOCIAL_LABELS[k]}
            className="flex size-11 items-center justify-center rounded-full border border-current/20 hover:border-current"
          >
            <SocialIcon name={k} />
          </a>
        </li>
      ))}
    </ul>
  );
}

export function SiteFooter({ lang, settings }: { lang: Lang; settings: PublicSettings }) {
  const L = (p: string) => localePath(p, lang);
  const year = new Date().getFullYear();
  return (
    <footer className="bg-navy text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold">{lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}</p>
          <p className="mt-2 text-sm text-white/70">
            {lang === "ar"
              ? "استراتيجي نمو الأعمال وباني أنظمة المبيعات. مصر والسعودية والخليج."
              : "Business Growth Strategist & Sales System Builder. Egypt, Saudi Arabia and the Gulf."}
          </p>
          <SocialRow social={settings.social} className="mt-5 text-white" />
        </div>
        <nav aria-label={lang === "ar" ? "الخدمات" : "Services"}>
          <p className="mb-3 text-sm font-semibold text-gold">{lang === "ar" ? "الخدمات" : "Services"}</p>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link href={L("/business-growth")} className="hover:text-white">{lang === "ar" ? "تطوير الأعمال وأنظمة المبيعات" : "Business Growth & Sales Systems"}</Link></li>
            <li><Link href={L("/corporate-training")} className="hover:text-white">{lang === "ar" ? "تدريب الشركات وفرق المبيعات" : "Corporate Training"}</Link></li>
            <li><Link href={L("/consultation")} className="hover:text-white">{lang === "ar" ? "جلسات استشارية فردية" : "1:1 Consultations"}</Link></li>
            <li><Link href={L("/academy")} className="hover:text-white">{lang === "ar" ? "الأكاديمية: تدريب الأفراد" : "Academy: Individual Training"}</Link></li>
            <li><Link href={L("/real-estate")} className="hover:text-white">{lang === "ar" ? "الاستشارات العقارية" : "Real Estate Advisory"}</Link></li>
          </ul>
        </nav>
        <nav aria-label={lang === "ar" ? "روابط" : "Links"}>
          <p className="mb-3 text-sm font-semibold text-gold">{lang === "ar" ? "روابط" : "Links"}</p>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link href={L("/about")} className="hover:text-white">{lang === "ar" ? "عن مازن" : "About"}</Link></li>
            <li><Link href={L("/contact")} className="hover:text-white">{lang === "ar" ? "تواصل معنا" : "Contact"}</Link></li>
            <li><Link href={L("/privacy")} className="hover:text-white">{lang === "ar" ? "سياسة الخصوصية" : "Privacy policy"}</Link></li>
            <li><Link href={L("/terms")} className="hover:text-white">{lang === "ar" ? "الشروط والأحكام" : "Terms"}</Link></li>
          </ul>
        </nav>
      </Container>
      <div className="border-t border-white/10">
        <Container className="py-5 text-xs text-white/60">
          © {year} {lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}
        </Container>
      </div>
    </footer>
  );
}

/**
 * Portrait: shows the configured photo, otherwise a clearly-marked placeholder.
 * Never generates or alters a face.
 */
export function Portrait({
  src,
  alt,
  className,
  size = "lg",
  lang,
}: {
  src: string;
  alt: string;
  className?: string;
  size?: "sm" | "lg";
  lang: Lang;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={size === "sm" ? "eager" : "lazy"} className={cx("object-cover", className)} />;
  }
  return (
    <div
      role="img"
      aria-label={lang === "ar" ? "مكان صورة مازن إبراهيم (لم تُرفع بعد)" : "Placeholder for Mazen Ibrahim's photo (not uploaded yet)"}
      data-placeholder="portrait"
      className={cx(
        "flex items-center justify-center border-2 border-dashed border-gold/60 bg-ivory text-center text-gold-700",
        className,
      )}
    >
      <span className={cx("px-3 font-semibold", size === "sm" ? "text-[10px] leading-tight" : "text-sm")}>
        {lang === "ar" ? "صورة مازن — للاستبدال" : "Mazen photo — replace"}
      </span>
    </div>
  );
}
