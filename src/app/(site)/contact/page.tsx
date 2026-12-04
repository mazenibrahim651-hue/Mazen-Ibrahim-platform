import Link from "next/link";
import { Mail } from "lucide-react";
import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { SERVICES } from "@/lib/services";
import { whatsappLink } from "@/lib/whatsapp";
import { localePath } from "@/lib/i18n";
import { Card, Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { SocialRow } from "@/components/site/chrome";
import { PageTracker } from "@/components/site/client-bits";
import { TrackedLink } from "@/components/site/tracked-link";
import { WhatsAppIcon } from "@/components/site/social-icons";

export async function generateMetadata() {
  return pageMetadata({
    path: "/contact",
    title: { ar: "تواصل مع مازن إبراهيم", en: "Contact Mazen Ibrahim" },
    description: { ar: "تواصل عبر واتساب أو قدّم طلبًا للخدمة المناسبة.", en: "Reach out on WhatsApp or apply for the right service." },
  });
}

export default async function ContactPage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const wa = whatsappLink(settings.whatsappNumber, lang === "ar" ? "مرحبًا، حابب أستفسر عن خدماتكم." : "Hello, I'd like to ask about your services.");
  return (
    <>
      <PageTracker />
      <Section tone="ivory" labelledBy="contact-title">
        <Eyebrow>{lang === "ar" ? "تواصل" : "Contact"}</Eyebrow>
        <h1 id="contact-title" className="text-3xl font-bold text-navy sm:text-4xl">{lang === "ar" ? "إزاي نتواصل" : "How to reach us"}</h1>
        <Lead>
          {lang === "ar"
            ? "أسرع طريقة لبدء الشغل هي تقديم طلب للخدمة المناسبة، علشان الفريق يفهم وضعك قبل التواصل."
            : "The fastest way to start is to apply for the relevant service, so the team understands your situation before reaching out."}
        </Lead>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <Card>
            <h2 className="text-lg font-bold text-navy">{lang === "ar" ? "قدّم طلب" : "Apply"}</h2>
            <ul className="mt-4 grid gap-2">
              {SERVICES.map((s) => (
                <li key={s.key}>
                  <Link href={localePath(s.path, lang) + "#apply"} className="text-navy underline-offset-4 hover:underline">{s.name[lang]}</Link>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="text-lg font-bold text-navy">{lang === "ar" ? "تواصل مباشر" : "Direct contact"}</h2>
            <div className="mt-4 grid gap-3">
              {wa && (
                <TrackedLink href={wa} event="whatsapp_click" eventProps={{ location: "contact_page" }} className="inline-flex min-h-11 items-center gap-2 font-semibold text-navy">
                  <WhatsAppIcon className="size-5 text-[#1f8f4e]" /> {lang === "ar" ? "واتساب" : "WhatsApp"}
                </TrackedLink>
              )}
              {settings.contactEmail && (
                <a href={`mailto:${settings.contactEmail}`} className="inline-flex min-h-11 items-center gap-2 font-semibold text-navy" dir="ltr">
                  <Mail className="size-5" aria-hidden /> {settings.contactEmail}
                </a>
              )}
              {!wa && !settings.contactEmail && (
                <p className="text-muted">{lang === "ar" ? "بيانات التواصل المباشر هتتضاف قريب." : "Direct contact details will be added soon."}</p>
              )}
              <SocialRow social={settings.social} className="text-navy" />
            </div>
          </Card>
        </div>
      </Section>
      <Section labelledBy="contact-note"><H2 id="contact-note">{lang === "ar" ? "ملاحظة" : "Note"}</H2><Lead>{lang === "ar" ? "مفيش رسائل واتساب تلقائية. كل تواصل بيتم من الفريق بعد مراجعة الطلب." : "No automated WhatsApp messages are sent. All contact is made by the team after reviewing your application."}</Lead></Section>
    </>
  );
}
