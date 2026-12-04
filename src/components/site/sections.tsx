import type { ReactNode } from "react";
import type { Lang, L } from "@/lib/i18n";
import { Container, Eyebrow, H2, Lead, Section, btn, cx } from "@/components/site/ui";
import { LeadForm, type FormVariant } from "@/components/forms/lead-form";
import { TrackedLink } from "@/components/site/tracked-link";
import { WhatsAppIcon } from "@/components/site/social-icons";
import { createAnonClient } from "@/lib/supabase/server";

export function Hero({
  eyebrow,
  title,
  sub,
  body,
  cta,
  aside,
  serviceType,
}: {
  eyebrow: string;
  title: ReactNode;
  sub?: string;
  body?: string;
  cta: string;
  aside?: ReactNode;
  serviceType?: string;
}) {
  return (
    <section className="bg-ivory">
      <Container className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="text-3xl leading-tight font-bold text-balance text-navy sm:text-4xl lg:text-5xl">{title}</h1>
          {sub && <p className="mt-5 max-w-2xl text-lg text-ink sm:text-xl">{sub}</p>}
          {body && <p className="mt-4 max-w-2xl text-base text-muted sm:text-lg">{body}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <TrackedLink href="#apply" eventProps={{ cta: "hero", service_type: serviceType ?? "" }} className={btn.primary}>
              {cta}
            </TrackedLink>
          </div>
        </div>
        {aside}
      </Container>
    </section>
  );
}

export function TrustFacts({ lang, light }: { lang: Lang; light?: boolean }) {
  const facts = [
    { n: "+15", l: { ar: "سنة خبرة", en: "years of experience" } },
    { n: "+10,500", l: { ar: "اجتماع بيعي مع العملاء", en: "sales meetings with clients" } },
    { n: lang === "ar" ? "مصر · السعودية · الخليج" : "Egypt · KSA · Gulf", l: { ar: "الأسواق", en: "markets served" } },
  ];
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {facts.map((f) => (
        <div key={f.l.en} className={cx("flex flex-col-reverse rounded-xl border p-5", light ? "border-white/15" : "border-line bg-white")}>
          <dt className={cx("mt-1 text-sm", light ? "text-white/70" : "text-muted")}>{f.l[lang]}</dt>
          <dd className={cx("tabular text-2xl font-bold", light ? "text-white" : "text-navy")}>
            <bdi dir="ltr">{f.n}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ProcessSteps({ steps, lang }: { steps: { title: L; body: L }[]; lang: Lang }) {
  return (
    <ol className={cx("mt-10 grid gap-4 sm:grid-cols-2", steps.length === 5 ? "lg:grid-cols-5" : steps.length === 6 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
      {steps.map((s, i) => (
        <li key={s.title.en} className="rounded-xl border border-line bg-white p-6">
          <span className="tabular text-sm font-bold text-gold-700" dir="ltr">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3 className="mt-2 text-lg font-bold text-navy">{s.title[lang]}</h3>
          <p className="mt-2 text-muted">{s.body[lang]}</p>
        </li>
      ))}
    </ol>
  );
}

export function ApplySection({
  lang,
  variant,
  title,
  intro,
  submitLabel,
  whatsappHref,
}: {
  lang: Lang;
  variant: FormVariant;
  title: string;
  intro: string;
  submitLabel: string;
  whatsappHref: string | null;
}) {
  return (
    <Section id="apply" tone="ivory" labelledBy="apply-title" className="scroll-mt-16">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <Eyebrow>{lang === "ar" ? "الخطوة التالية" : "Next step"}</Eyebrow>
          <H2 id="apply-title">{title}</H2>
          <Lead>{intro}</Lead>
          {whatsappHref && (
            <div className="mt-8 rounded-xl border border-line bg-white p-5">
              <p className="text-sm text-muted">
                {lang === "ar" ? "عندك سؤال قبل التقديم؟" : "A question before applying?"}
              </p>
              <TrackedLink
                href={whatsappHref}
                event="whatsapp_click"
                eventProps={{ service_type: variant, location: "apply_section" }}
                className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-navy underline-offset-4 hover:underline"
              >
                <WhatsAppIcon className="size-5 text-[#1f8f4e]" />
                {lang === "ar" ? "راسلنا على واتساب" : "Message us on WhatsApp"}
              </TrackedLink>
            </div>
          )}
        </div>
        <LeadForm variant={variant} lang={lang} submitLabel={submitLabel} whatsappHref={whatsappHref} />
      </div>
    </Section>
  );
}

/**
 * Verified social proof. Renders nothing unless the owner has verified,
 * approved and published entries (enforced by RLS as well).
 */
export async function ProofSection({ lang }: { lang: Lang }) {
  const db = createAnonClient();
  if (!db) return null;
  const [{ data: testimonials }, { data: cases }] = await Promise.all([
    db
      .from("testimonials")
      .select("id, author_name, author_title, company, quote_ar, quote_en, kind, video_url")
      .eq("is_verified", true)
      .eq("owner_approved", true)
      .eq("is_published", true)
      .order("sort_order")
      .limit(6),
    db
      .from("case_studies")
      .select("id, title_ar, title_en, business_context, initial_challenge, diagnosis, actions_implemented, measured_results, measurement_period, limitations, client_display_name")
      .eq("is_verified", true)
      .eq("owner_approved", true)
      .eq("is_published", true)
      .order("sort_order")
      .limit(3),
  ]);
  const t = (testimonials || []).filter((x) => (lang === "ar" ? x.quote_ar : x.quote_en) || x.video_url);
  const c = cases || [];
  if (!t.length && !c.length) return null;
  return (
    <Section tone="white" labelledBy="proof-title">
      <H2 id="proof-title">{lang === "ar" ? "من تجارب العملاء" : "Client experiences"}</H2>
      {t.length > 0 && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {t.map((x) => (
            <figure key={x.id} className="rounded-xl border border-line p-6">
              <blockquote className="text-ink">“{lang === "ar" ? x.quote_ar : x.quote_en}”</blockquote>
              <figcaption className="mt-4 text-sm text-muted">
                <span className="font-semibold text-navy">{x.author_name}</span>
                {x.author_title ? ` · ${x.author_title}` : ""}
                {x.company ? ` · ${x.company}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {c.length > 0 && (
        <div className="mt-8 grid gap-4">
          {c.map((x) => (
            <article key={x.id} className="rounded-xl border border-line p-6">
              <h3 className="text-lg font-bold text-navy">{lang === "ar" ? x.title_ar : x.title_en}</h3>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                {(
                  [
                    ["business_context", "سياق البيزنس", "Business context"],
                    ["initial_challenge", "التحدي", "Initial challenge"],
                    ["diagnosis", "التشخيص", "Diagnosis"],
                    ["actions_implemented", "اللي اتنفذ", "Actions implemented"],
                    ["measured_results", "النتائج المقاسة", "Measured results"],
                    ["measurement_period", "فترة القياس", "Measurement period"],
                    ["limitations", "حدود النتائج", "Limitations"],
                  ] as const
                )
                  .filter(([k]) => x[k])
                  .map(([k, ar, en]) => (
                    <div key={k}>
                      <dt className="font-semibold text-navy">{lang === "ar" ? ar : en}</dt>
                      <dd className="mt-1 text-muted">{x[k]}</dd>
                    </div>
                  ))}
              </dl>
            </article>
          ))}
        </div>
      )}
    </Section>
  );
}

export function PriceNote({ price, lang }: { price: string | null; lang: Lang }) {
  if (!price) return null;
  return (
    <p className="mt-6 inline-block rounded-lg border border-gold/40 bg-white px-4 py-2 text-sm text-ink">
      <span className="font-semibold text-navy">{lang === "ar" ? "الاستثمار: " : "Investment: "}</span>
      {price}
    </p>
  );
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
