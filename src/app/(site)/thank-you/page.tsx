import { CheckCircle2 } from "lucide-react";
import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { SERVICES, type ServiceKey } from "@/lib/services";
import { whatsappLink } from "@/lib/whatsapp";
import { localePath } from "@/lib/i18n";
import { ButtonLink, Container } from "@/components/site/ui";
import { TrackedLink } from "@/components/site/tracked-link";
import { WhatsAppIcon } from "@/components/site/social-icons";

export async function generateMetadata() {
  return pageMetadata({
    path: "/thank-you",
    title: { ar: "تم استلام طلبك", en: "Application received" },
    description: { ar: "تم استلام طلبك بنجاح.", en: "Your application was received." },
    noindex: true,
  });
}

export default async function ThankYouPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const [lang, settings, sp] = await Promise.all([getLang(), getPublicSettings(), searchParams]);
  const svc = SERVICES.find((s) => s.key === (sp.service as ServiceKey));
  const wa = whatsappLink(settings.whatsappNumber, svc?.whatsappMessage[lang]);
  const rt = settings.responseTime[lang];
  return (
    <section className="bg-ivory">
      <Container className="flex min-h-[60vh] max-w-2xl flex-col items-center justify-center py-20 text-center">
        <CheckCircle2 className="size-14 text-gold" aria-hidden />
        <h1 className="mt-6 text-2xl font-bold text-navy sm:text-3xl">
          {lang === "ar" ? "تم استلام طلبك بنجاح." : "Your application was received successfully."}
        </h1>
        <p className="mt-4 text-lg text-muted">
          {lang === "ar" ? "سيقوم فريقنا بمراجعة البيانات والتواصل معك." : "Our team will review your details and get in touch with you."}
          {rt ? ` ${rt}` : ""}
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href={localePath("/", lang)} variant="outline">{lang === "ar" ? "الرجوع للرئيسية" : "Back to home"}</ButtonLink>
          {wa && (
            <TrackedLink href={wa} event="whatsapp_click" eventProps={{ location: "thank_you", service_type: svc?.key ?? "" }} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#1f8f4e] px-6 font-semibold text-white">
              <WhatsAppIcon /> {lang === "ar" ? "تواصل على واتساب" : "WhatsApp"}
            </TrackedLink>
          )}
        </div>
      </Container>
    </section>
  );
}
