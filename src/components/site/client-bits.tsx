"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { captureAttribution } from "@/lib/attribution";
import { getConsent, setConsent, track, type Consent } from "@/lib/analytics";
import type { Lang } from "@/lib/i18n";

/** Captures attribution and records page_view / service_view once per page. */
export function PageTracker({ serviceType }: { serviceType?: string }) {
  const pathname = usePathname();
  useEffect(() => {
    captureAttribution();
    track("page_view");
    if (serviceType) track("service_view", { service_type: serviceType });
  }, [pathname, serviceType]);
  return null;
}

/** Loads GA4 / Meta Pixel only after the visitor accepts analytics. */
export function AnalyticsScripts({ ga4Id, pixelId }: { ga4Id: string; pixelId: string }) {
  const [consent, setC] = useState<Consent>(null);
  useEffect(() => {
    setC(getConsent());
    const on = (e: Event) => setC((e as CustomEvent).detail);
    window.addEventListener("mi-consent", on);
    return () => window.removeEventListener("mi-consent", on);
  }, []);
  if (consent !== "granted") return null;
  return (
    <>
      {ga4Id && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga4Id}',{anonymize_ip:true});`}
          </Script>
        </>
      )}
      {pixelId && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}

const CONSENT_COPY = {
  ar: {
    text: "بنستخدم أدوات تحليل لقياس أداء الموقع ومصادر الزيارات، من غير ما نرسل بياناتك الشخصية لأي أداة تحليل.",
    accept: "موافق",
    decline: "رفض",
    more: "سياسة الخصوصية",
  },
  en: {
    text: "We use analytics to measure site performance and traffic sources. We never send your personal details to analytics tools.",
    accept: "Accept",
    decline: "Decline",
    more: "Privacy policy",
  },
};

export function ConsentBanner({ lang, privacyHref }: { lang: Lang; privacyHref: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(getConsent() === null);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.consentOpen = show ? "1" : "0";
  }, [show]);
  if (!show) return null;
  const c = CONSENT_COPY[lang];
  const choose = (v: "granted" | "denied") => {
    setConsent(v);
    setShow(false);
    if (v === "granted") track("page_view");
  };
  return (
    <div
      role="region"
      aria-label={lang === "ar" ? "إعدادات الخصوصية" : "Privacy settings"}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 p-4 shadow-[0_-4px_20px_rgba(20,40,62,0.08)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink">
          {c.text}{" "}
          <a href={privacyHref} className="underline underline-offset-2">
            {c.more}
          </a>
        </p>
        <div className="flex shrink-0 gap-2">
          <button onClick={() => choose("denied")} className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold text-ink">
            {c.decline}
          </button>
          <button onClick={() => choose("granted")} className="min-h-11 rounded-lg bg-navy px-5 text-sm font-semibold text-white">
            {c.accept}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Mobile-only sticky CTA that hides while the application form is on screen. */
export function StickyCta({ label, target = "apply", serviceType }: { label: string; target?: string; serviceType?: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = document.getElementById(target);
    const onScroll = () => {
      const past = window.scrollY > 500;
      let formInView = false;
      if (el) {
        const r = el.getBoundingClientRect();
        formInView = r.top < window.innerHeight && r.bottom > 0;
      }
      setVisible(past && !formInView && document.documentElement.dataset.consentOpen !== "1");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [target]);
  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 p-3 backdrop-blur transition-transform md:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
    >
      <a
        href={`#${target}`}
        tabIndex={visible ? 0 : -1}
        onClick={() => track("cta_click", { cta: "sticky_mobile", service_type: serviceType ?? "" })}
        className="flex min-h-12 w-full items-center justify-center rounded-lg bg-navy px-4 text-base font-semibold text-white"
      >
        {label}
      </a>
    </div>
  );
}

/** Keeps <html lang/dir> correct after client-side navigation between /x and /en/x. */
export function HtmlLangSync() {
  const pathname = usePathname();
  useEffect(() => {
    const en = pathname === "/en" || pathname.startsWith("/en/") || pathname.startsWith("/admin");
    document.documentElement.lang = en ? "en" : "ar";
    document.documentElement.dir = en ? "ltr" : "rtl";
  }, [pathname]);
  return null;
}
