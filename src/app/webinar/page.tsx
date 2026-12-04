import type { Metadata } from "next";
import Image from "next/image";
import { CalendarDays, Clock, Radio } from "lucide-react";
import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { whatsappLink } from "@/lib/whatsapp";
import { localePath, type Lang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/env";
import { LangSwitch } from "@/components/site/chrome";
import { AnalyticsScripts, ConsentBanner, PageTracker } from "@/components/site/client-bits";
import { RegistrationForm } from "@/components/webinar/registration-form";
import { getFeaturedWebinar, isRegistrationOpen, type PublicWebinar } from "@/lib/webinar/data";
import { formatEventDate, googleCalendarUrl, scheduleLine, zoneTimes } from "@/lib/webinar/time";

export const dynamic = "force-dynamic";

const COPY = {
  ar: {
    live: "LIVE WEBINAR",
    free: "مجاني",
    online: "أونلاين · بث مباشر",
    learn: "هتطلع من الويبينار بإيه؟",
    speaker: "مين بيقدّم الويبينار؟",
    speakerName: "مازن إبراهيم",
    speakerTag: "Sales to Business",
    speakerExp: "أكتر من 15 سنة خبرة في المبيعات وتطوير الأعمال في مصر والسعودية والخليج.",
    cta: "سجّل مجانًا واحجز مكانك",
    closedTitle: "التسجيل مقفول حاليًا",
    closedBody: "التسجيل في الويبينار ده اتقفل. تابعنا علشان تعرف موعد الويبينار الجاي.",
    pastBody: "الويبينار ده خلص. تابعنا علشان تعرف موعد الويبينار الجاي.",
    noneTitle: "مفيش ويبينار مفتوح للتسجيل دلوقتي",
    errorTitle: "التسجيل مش متاح مؤقتًا",
    errorBody: "حصلت مشكلة مؤقتة. جرّب تاني بعد دقايق، أو كلّمنا على واتساب.",
    whatsapp: "تواصل على واتساب",
    privacy: "سياسة الخصوصية",
    home: "الموقع الرئيسي",
    poster: "بوستر الويبينار",
    times: "المواعيد",
  },
  en: {
    live: "LIVE WEBINAR",
    free: "Free",
    online: "Online · Live",
    learn: "What you'll take away",
    speaker: "Your host",
    speakerName: "Mazen Ibrahim",
    speakerTag: "Sales to Business",
    speakerExp: "15+ years of sales and business development experience across Egypt, Saudi Arabia and the Gulf.",
    cta: "Register free & save your seat",
    closedTitle: "Registration is closed",
    closedBody: "Registration for this webinar has closed. Follow us to hear about the next one.",
    pastBody: "This webinar has ended. Follow us to hear about the next one.",
    noneTitle: "No webinar is open for registration right now",
    errorTitle: "Registration is temporarily unavailable",
    errorBody: "A temporary problem occurred. Please try again in a few minutes, or message us on WhatsApp.",
    whatsapp: "Chat on WhatsApp",
    privacy: "Privacy policy",
    home: "Main website",
    poster: "Webinar poster",
    times: "Times",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const { webinar } = await getFeaturedWebinar();
  const lang = await getLang();
  const base = await pageMetadata({
    path: "/webinar",
    title: {
      ar: webinar ? `${webinar.title_ar} | ويبينار مجاني` : "ويبينار مازن إبراهيم",
      en: webinar ? `${webinar.title_en} | Free Webinar` : "Mazen Ibrahim Webinar",
    },
    description: {
      ar: webinar
        ? `${webinar.subtitle_ar ?? ""} ويبينار مباشر ومجاني مع مازن إبراهيم — ${formatEventDate(webinar.starts_at, webinar.timezone, "ar")}، ${scheduleLine(webinar.starts_at, "ar")}.`
        : "ويبينارات مجانية في المبيعات وتطوير الأعمال مع مازن إبراهيم.",
      en: webinar
        ? `${webinar.subtitle_en ?? ""} A free live webinar with Mazen Ibrahim — ${formatEventDate(webinar.starts_at, webinar.timezone, "en")}, ${scheduleLine(webinar.starts_at, "en")}.`
        : "Free sales and business growth webinars with Mazen Ibrahim.",
    },
  });
  const og = webinar?.poster_url ? (webinar.poster_url.startsWith("/") ? `${SITE_URL}${webinar.poster_url.replace(/\.png$/, ".jpg")}` : webinar.poster_url) : null;
  return {
    ...base,
    title: { absolute: (base.title as string) || "" },
    openGraph: { ...base.openGraph, ...(og ? { images: [{ url: og, width: 1122, height: 1402, alt: lang === "ar" ? "بوستر الويبينار" : "Webinar poster" }] } : {}) },
    twitter: { ...base.twitter, ...(og ? { images: [og] } : {}) },
  };
}

function Poster({ w, lang, priority, className }: { w: PublicWebinar; lang: Lang; priority?: boolean; className?: string }) {
  if (!w.poster_url) return null;
  const alt = `${COPY[lang].poster}: ${lang === "ar" ? w.title_ar : w.title_en}`;
  const cls = `block h-auto w-full rounded-xl ring-1 ring-white/10 shadow-[0_20px_60px_-20px_rgba(224,16,29,0.45)] ${className ?? ""}`;
  if (w.poster_url.startsWith("/")) {
    return (
      <a href={w.poster_url} target="_blank" rel="noopener" aria-label={alt}>
        <Image src={w.poster_url} alt={alt} width={1122} height={1402} priority={priority} sizes="(min-width: 1024px) 240px, 128px" className={cls} />
      </a>
    );
  }
  return (
    <a href={w.poster_url} target="_blank" rel="noopener noreferrer" aria-label={alt}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={w.poster_url} alt={alt} className={cls} loading={priority ? "eager" : "lazy"} />
    </a>
  );
}

export default async function WebinarPage() {
  const [lang, settings, featured] = await Promise.all([getLang(), getPublicSettings(), getFeaturedWebinar()]);
  const c = COPY[lang];
  const w = featured.webinar;
  const wa = whatsappLink(
    settings.whatsappNumber,
    lang === "ar" ? "مرحبًا، عندي سؤال بخصوص الويبينار." : "Hello, I have a question about the webinar.",
  );
  const dir = lang === "ar" ? "rtl" : "ltr";

  const shell = (children: React.ReactNode) => (
    <main id="main" className="min-h-dvh bg-wblack text-white" dir={dir}>
      <PageTracker serviceType="webinar" />
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-4 sm:px-6">
        <a href={localePath("/", lang)} className="text-sm font-bold tracking-wide text-white/90 hover:text-white">
          {lang === "ar" ? "مازن إبراهيم" : "Mazen Ibrahim"}
          <span className="ms-2 font-normal text-white/50">Sales to Business</span>
        </a>
        <LangSwitch lang={lang} path="/webinar" className="border-white/20 bg-transparent text-white [&_span]:text-white/90 hover:border-white/60" />
      </header>
      {children}
      <footer className="mx-auto max-w-6xl px-4 py-10 text-sm text-white/55 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-6">
          <span>© {new Date().getFullYear()} {c.speakerName}</span>
          <a href={localePath("/privacy", lang)} className="underline underline-offset-4 hover:text-white">{c.privacy}</a>
          <a href={localePath("/", lang)} className="underline underline-offset-4 hover:text-white">{c.home}</a>
          {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">{c.whatsapp}</a>}
        </div>
      </footer>
      <ConsentBanner lang={lang} privacyHref={localePath("/privacy", lang)} />
      <AnalyticsScripts ga4Id={settings.ga4Id} pixelId={settings.metaPixelId} />
    </main>
  );

  if (!w) {
    return shell(
      <section className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
        <h1 className="text-3xl font-bold">{featured.error ? c.errorTitle : c.noneTitle}</h1>
        {featured.error && <p className="mt-3 text-white/70">{c.errorBody}</p>}
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-wred px-6 font-bold text-white hover:bg-wred-700">
            {c.whatsapp}
          </a>
        )}
      </section>,
    );
  }

  const title = lang === "ar" ? w.title_ar : w.title_en;
  const subtitle = lang === "ar" ? w.subtitle_ar : w.subtitle_en;
  const description = lang === "ar" ? w.description_ar : w.description_en;
  const topics = lang === "ar" ? w.topics_ar : w.topics_en;
  const open = isRegistrationOpen(w);
  const ended = new Date(w.starts_at).getTime() + w.duration_minutes * 60_000 <= Date.now();
  const date = formatEventDate(w.starts_at, w.timezone, lang);
  const times = zoneTimes(w.starts_at, lang);
  const calendarUrl = googleCalendarUrl({
    title,
    startsAt: w.starts_at,
    durationMinutes: w.duration_minutes,
    details: `${subtitle ?? ""}\n${SITE_URL}${localePath("/webinar", lang)}`,
  });

  return shell(
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -top-40 start-1/2 h-[28rem] w-[46rem] -translate-x-1/2 rounded-full bg-wred/15 blur-3xl rtl:translate-x-1/2" />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-12 lg:pt-12">
          {/* Event summary */}
          <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] content-start items-start gap-4 sm:grid-cols-[minmax(0,1fr)_10rem] lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-8">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 rounded-md bg-wred px-2.5 py-1 text-xs font-extrabold tracking-wider text-white" dir="ltr">
                <Radio className="size-3.5" aria-hidden /> {c.live}
              </p>
              <h1 className="mt-4 text-4xl leading-tight font-extrabold sm:text-5xl lg:text-6xl">{title}</h1>
              {subtitle && <p className="mt-3 text-xl font-semibold text-white/90 sm:text-2xl">{subtitle}</p>}
              <span aria-hidden className="mt-4 block h-1 w-20 rounded-full bg-wred" />
            </div>
            <Poster w={w} lang={lang} priority className="mt-1" />

            <div className="col-span-2">
              <dl className="grid gap-3 rounded-2xl border border-white/10 bg-wcoal p-4 sm:grid-cols-2 sm:p-5">
                <div className="flex items-start gap-3">
                  <CalendarDays className="mt-1 size-5 shrink-0 text-wred" aria-hidden />
                  <div>
                    <dt className="sr-only">{lang === "ar" ? "التاريخ" : "Date"}</dt>
                    <dd className="font-bold">{date}</dd>
                    <dd className="text-sm text-white/60">{c.online} · <span className="font-semibold text-white">{c.free}</span></dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-1 size-5 shrink-0 text-wred" aria-hidden />
                  <div>
                    <dt className="sr-only">{c.times}</dt>
                    {times.map((z) => (
                      <dd key={z.tz} className="tabular">
                        <span className="font-bold">{z.time}</span> <span className="text-white/60">{lang === "ar" ? `بتوقيت ${z.label}` : `${z.label}`}</span>
                      </dd>
                    ))}
                  </div>
                </div>
              </dl>
              {description && <p className="mt-5 max-w-2xl leading-relaxed text-white/75">{description}</p>}
            </div>
          </div>

          {/* Registration */}
          <div id="register" className="scroll-mt-4 lg:sticky lg:top-6 lg:self-start">
            <div className="rounded-2xl bg-white p-5 text-neutral-900 shadow-2xl ring-1 ring-black/5 sm:p-6">
              {open ? (
                <RegistrationForm
                  lang={lang}
                  webinarId={w.id}
                  calendarUrl={calendarUrl}
                  privacyHref={localePath("/privacy", lang)}
                  whatsappHref={wa}
                  preview={featured.preview}
                />
              ) : (
                <div className="py-6 text-center">
                  <h2 className="text-2xl font-bold">{c.closedTitle}</h2>
                  <p className="mt-2 text-neutral-600">{ended ? c.pastBody : c.closedBody}</p>
                  {wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-12 items-center rounded-xl bg-wred px-6 font-bold text-white hover:bg-wred-700">
                      {c.whatsapp}
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {topics.length > 0 && (
        <section className="bg-white text-neutral-900" aria-labelledby="learn-h">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 id="learn-h" className="text-2xl font-extrabold sm:text-3xl">{c.learn}</h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {topics.map((tp, i) => (
                <li key={i} className="flex gap-4 rounded-2xl border border-neutral-200 p-5">
                  <span className="tabular flex size-10 shrink-0 items-center justify-center rounded-full bg-wblack text-lg font-extrabold text-white" aria-hidden>
                    {i + 1}
                  </span>
                  <p className="pt-1.5 text-lg leading-relaxed font-semibold">{tp}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="bg-wcoal" aria-labelledby="speaker-h">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:px-6 md:grid-cols-[auto_1fr]">
          {settings.profilePhotoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.profilePhotoUrl} alt={c.speakerName} loading="lazy" className="size-32 rounded-full object-cover ring-4 ring-wred/70 sm:size-40" />
          )}
          <div>
            <h2 id="speaker-h" className="text-sm font-bold tracking-wider text-wred uppercase">{c.speaker}</h2>
            <p className="mt-2 text-3xl font-extrabold">{c.speakerName}</p>
            <p className="mt-1 font-semibold text-white/80" dir="ltr">{c.speakerTag}</p>
            <p className="mt-3 max-w-2xl leading-relaxed text-white/75">{c.speakerExp}</p>
            {open && (
              <a href="#register" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-wred px-6 font-bold text-white hover:bg-wred-700">
                {c.cta}
              </a>
            )}
          </div>
        </div>
      </section>
    </>,
  );
}
