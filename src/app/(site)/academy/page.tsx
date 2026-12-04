import { getLang } from "@/lib/lang-server";
import { pageMetadata } from "@/lib/seo";
import { getPublicSettings } from "@/lib/settings";
import { getService } from "@/lib/services";
import { whatsappLink } from "@/lib/whatsapp";
import { ACADEMY_CATEGORIES } from "@/lib/lead-options";
import { createAnonClient } from "@/lib/supabase/server";
import { Eyebrow, H2, Lead, Section } from "@/components/site/ui";
import { ApplySection, Hero } from "@/components/site/sections";
import { PageTracker } from "@/components/site/client-bits";

export async function generateMetadata() {
  return pageMetadata({
    path: "/academy",
    title: { ar: "أكاديمية وأدوات المبيعات", en: "Sales Academy & Toolkit" },
    description: {
      ar: "برامج وأدوات عملية في المبيعات وإدارة المبيعات. سجّل اهتمامك ليصلك الإطلاق.",
      en: "Practical sales and sales-management programs and tools. Register your interest for launch updates.",
    },
  });
}

type Product = {
  id: string; slug: string; category: string; title_ar: string; title_en: string; description_ar: string | null; description_en: string | null;
  audience_ar: string | null; audience_en: string | null; image_url: string | null; price_label: string | null; price_approved: boolean; availability: string;
};

export default async function AcademyPage() {
  const [lang, settings] = await Promise.all([getLang(), getPublicSettings()]);
  const db = createAnonClient();
  const { data } = db ? await db.from("products").select("*").eq("is_published", true).order("sort_order") : { data: [] };
  const products = (data || []) as Product[];
  const wa = whatsappLink(settings.whatsappNumber, getService("academy").whatsappMessage[lang]);
  return (
    <>
      <PageTracker serviceType="academy" />
      <Hero
        serviceType="academy"
        eyebrow={lang === "ar" ? "الأكاديمية · تدريب وتطوير الأفراد أونلاين" : "Academy · Individual Training Online"}
        title={lang === "ar" ? "برامج تعليمية وتطبيقية في المبيعات والتفاوض وتطوير الأعمال." : "Practical learning programs in sales, negotiation and business development."}
        body={lang === "ar" ? "الأكاديمية تحت الإعداد. سجّل اهتمامك وقولنا إيه اللي يهمك علشان نبلغك أول ما المحتوى يكون جاهز." : "The academy is being prepared. Register your interest and tell us what matters to you; we'll let you know as content becomes available."}
        cta={lang === "ar" ? "سجّل اهتمامك" : "Register interest"}
      />
      <Section labelledBy="cats-title">
        <Eyebrow>{lang === "ar" ? "المجالات" : "Categories"}</Eyebrow>
        <H2 id="cats-title">{lang === "ar" ? "اللي بنجهزه" : "What we are preparing"}</H2>
        <ul className="mt-8 flex flex-wrap gap-2">
          {ACADEMY_CATEGORIES.map((c) => (
            <li key={c.value} className="rounded-full border border-line px-4 py-2 text-ink">{c[lang]}</li>
          ))}
        </ul>
        {products.length > 0 ? (
          <ul className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <li key={p.id} className="flex flex-col rounded-xl border border-line p-6">
                {p.image_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt="" loading="lazy" className="mb-4 aspect-video w-full rounded-lg object-cover" />
                )}
                <h3 className="text-lg font-bold text-navy">{lang === "ar" ? p.title_ar : p.title_en}</h3>
                <p className="mt-2 flex-1 text-muted">{lang === "ar" ? p.description_ar : p.description_en}</p>
                {(lang === "ar" ? p.audience_ar : p.audience_en) && (
                  <p className="mt-3 text-sm text-ink"><span className="font-semibold">{lang === "ar" ? "مناسب لـ: " : "For: "}</span>{lang === "ar" ? p.audience_ar : p.audience_en}</p>
                )}
                {settings.showPrices && p.price_approved && p.price_label && <p className="mt-3 font-semibold text-navy">{p.price_label}</p>}
                <a href="#apply" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg border border-navy px-4 font-semibold text-navy">
                  {lang === "ar" ? "سجّل اهتمامك" : "Register interest"}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <Lead>{lang === "ar" ? "المنتجات هتظهر هنا أول ما تكون جاهزة." : "Products will appear here once they are ready."}</Lead>
        )}
      </Section>
      <ApplySection
        lang={lang}
        variant="academy"
        title={lang === "ar" ? "سجّل اهتمامك" : "Register your interest"}
        intro={lang === "ar" ? "مفيش دفع ومفيش التزام. هنبلغك لما المحتوى اللي اخترته يكون متاح." : "No payment and no commitment. We'll let you know when the content you chose is available."}
        submitLabel={lang === "ar" ? "تسجيل الاهتمام" : "Register interest"}
        whatsappHref={wa}
      />
    </>
  );
}
