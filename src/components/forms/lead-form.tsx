"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type FieldErrors, type FieldValues, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import {
  ACADEMY_CATEGORIES,
  BUDGET_RANGES,
  CHALLENGES,
  COMPANY_SIZES,
  COUNTRIES,
  DECISION_AUTHORITY,
  INDUSTRIES,
  RE_MARKETS,
  RE_PAYMENT,
  RE_PURPOSES,
  RE_SEGMENTS,
  RE_TIMELINES,
  reOptionsForMarket,
  REVENUE_RANGES,
  ROLES,
  SALES_TEAM_SIZES,
  START_TIMELINES,
  YEARS_IN_BUSINESS,
} from "@/lib/lead-options";
import {
  academyFields,
  authorityFields,
  businessFieldsOptional,
  businessFieldsRequired,
  challengeFields,
  contactFields,
  ERR,
  realEstateFields,
} from "@/lib/validation";
import { getAttribution } from "@/lib/attribution";
import { track } from "@/lib/analytics";
import { localePath, type Lang } from "@/lib/i18n";
import { CheckboxGroup, RadioGroup, SelectField, TextArea, TextField } from "@/components/forms/fields";
import { WhatsAppIcon } from "@/components/site/social-icons";

export type FormVariant = "business_growth" | "corporate_training" | "consultation" | "real_estate" | "academy";

type StepDef = { key: string; title: { ar: string; en: string }; fields: string[] };

const consent = { consent: z.literal(true, { errorMap: () => ({ message: ERR.consent }) }) };

function schemaFor(v: FormVariant) {
  switch (v) {
    case "business_growth":
    case "corporate_training":
      return z.object({ ...contactFields, ...businessFieldsRequired, ...authorityFields, ...challengeFields, ...consent });
    case "consultation":
      return z.object({ ...contactFields, ...businessFieldsOptional, ...authorityFields, ...challengeFields, ...consent });
    case "real_estate":
      return z.object({ ...realEstateFields, ...consent });
    case "academy":
      return z.object({ ...academyFields, ...consent });
  }
}

const BUSINESS_STEPS: StepDef[] = [
  { key: "contact", title: { ar: "بيانات التواصل", en: "Contact" }, fields: ["full_name", "phone", "email", "country", "city"] },
  {
    key: "business",
    title: { ar: "عن البيزنس", en: "Your business" },
    fields: ["company_name", "company_website", "industry", "years_in_business", "company_size", "sales_team_size"],
  },
  { key: "authority", title: { ar: "دورك والقرار", en: "Role & decision" }, fields: ["role", "decision_authority"] },
  {
    key: "challenge",
    title: { ar: "التحدي التجاري", en: "Commercial challenge" },
    fields: ["main_challenges", "challenge_description", "start_timeline", "revenue_range", "budget_range"],
  },
  { key: "submit", title: { ar: "المراجعة والإرسال", en: "Review & submit" }, fields: ["consent"] },
];

const RE_STEPS: StepDef[] = [
  { key: "contact", title: { ar: "بيانات التواصل", en: "Contact" }, fields: ["full_name", "phone", "country", "buyer_segment"] },
  {
    key: "investment",
    title: { ar: "هدف الشراء", en: "Your purchase" },
    fields: ["target_market", "investment_purpose", "preferred_location", "budget_range", "payment_method", "start_timeline", "challenge_description"],
  },
  { key: "submit", title: { ar: "الإرسال", en: "Submit" }, fields: ["consent"] },
];

const ACADEMY_STEPS: StepDef[] = [
  { key: "interest", title: { ar: "سجّل اهتمامك", en: "Register interest" }, fields: ["full_name", "phone", "email", "country", "interests", "challenge_description"] },
  { key: "submit", title: { ar: "الإرسال", en: "Submit" }, fields: ["consent"] },
];

const DRAFT_PREFIX = "mi_form_draft:";

const C = {
  next: { ar: "التالي", en: "Next" },
  back: { ar: "رجوع", en: "Back" },
  step: { ar: (a: number, b: number) => `الخطوة ${a} من ${b}`, en: (a: number, b: number) => `Step ${a} of ${b}` },
  submitting: { ar: "جاري الإرسال…", en: "Submitting…" },
  consentLabel: {
    ar: "أوافق على استخدام بياناتي لمراجعة طلبي والتواصل معي بخصوصه، وفقًا لـ",
    en: "I agree to my details being used to review my application and contact me about it, as described in the",
  },
  privacy: { ar: "سياسة الخصوصية", en: "privacy policy" },
  reviewNote: {
    ar: "بعد الإرسال، الفريق هيراجع بياناتك. التقديم مش التزام بأي حاجة، والهدف إننا نتأكد إن الخدمة مناسبة ليك قبل أي اجتماع.",
    en: "After you submit, the team reviews your details. Applying commits you to nothing; it lets us confirm the service fits before any meeting.",
  },
  draftNote: {
    ar: "بنحفظ تقدمك على جهازك بس، علشان لو قفلت الصفحة ترجع تكمل.",
    en: "Progress is saved on this device only, so you can come back and finish.",
  },
  errors: {
    rate_limited: {
      ar: "تم إرسال طلبات كتير من نفس الجهاز. حاول تاني بعد شوية أو تواصل معانا على واتساب.",
      en: "Too many submissions from this device. Please try again later or contact us on WhatsApp.",
    },
    validation: { ar: "في بيانات محتاجة مراجعة. راجع الحقول المظللة.", en: "Some details need attention. Please check the highlighted fields." },
    generic: {
      ar: "حصلت مشكلة ومقدرناش نستلم الطلب. حاول تاني، أو تواصل معانا على واتساب.",
      en: "Something went wrong and we couldn't receive your application. Please try again, or contact us on WhatsApp.",
    },
    offline: { ar: "يبدو إن مفيش اتصال بالإنترنت. اتأكد من الاتصال وحاول تاني.", en: "You appear to be offline. Check your connection and try again." },
  },
  whatsapp: { ar: "تواصل على واتساب", en: "Contact on WhatsApp" },
};

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (+c ^ (Math.random() * 16) >> (+c / 4)).toString(16),
  );
}

export function LeadForm({
  variant,
  lang,
  submitLabel,
  whatsappHref,
}: {
  variant: FormVariant;
  lang: Lang;
  submitLabel: string;
  whatsappHref?: string | null;
}) {
  const router = useRouter();
  const steps = variant === "real_estate" ? RE_STEPS : variant === "academy" ? ACADEMY_STEPS : BUSINESS_STEPS;
  const schema = useMemo(() => schemaFor(variant), [variant]);
  const draftKey = DRAFT_PREFIX + variant;

  const form = useForm<FieldValues>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: { main_challenges: [], interests: [], consent: false },
  });
  const {
    register,
    handleSubmit,
    trigger,
    watch,
    reset,
    setError,
    getValues,
    setValue,
    formState: { errors },
  } = form;

  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [errorKey, setErrorKey] = useState<keyof typeof C.errors | null>(null);
  const submissionId = useRef<string>("");
  const mountedAt = useRef<number>(0);
  const started = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Restore a saved draft (never the consent box).
  useEffect(() => {
    mountedAt.current = Date.now();
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const saved = JSON.parse(raw) as { values: FieldValues; step: number; submissionId: string };
        reset({ main_challenges: [], interests: [], ...saved.values, consent: false });
        submissionId.current = saved.submissionId || newId();
        if (Number.isInteger(saved.step)) setStep(Math.min(Math.max(saved.step, 0), steps.length - 1));
      }
    } catch {
      /* ignore */
    }
    if (!submissionId.current) submissionId.current = newId();
  }, [draftKey, reset, steps.length]);

  // Save draft on change.
  useEffect(() => {
    const sub = watch((values) => {
      if (!started.current) {
        started.current = true;
        track("form_start", { service_type: variant });
      }
      try {
        const rest = { ...values };
        delete rest.consent;
        window.localStorage.setItem(draftKey, JSON.stringify({ values: rest, step, submissionId: submissionId.current }));
      } catch {
        /* ignore */
      }
    });
    return () => sub.unsubscribe();
  }, [watch, draftKey, step, variant]);

  // Move focus to the step heading when the step changes (not on first paint).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  // Real estate: location and budget options follow the chosen market.
  const reMarket = watch("target_market") as string | undefined;
  const reOpts = useMemo(() => reOptionsForMarket(reMarket), [reMarket]);
  useEffect(() => {
    if (variant !== "real_estate") return;
    for (const [name, opts] of [["preferred_location", reOpts.locations], ["budget_range", reOpts.budgets]] as const) {
      const v = getValues(name);
      if (v && !opts.some((o) => o.value === v)) setValue(name, "");
    }
  }, [reOpts, variant, getValues, setValue]);

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const id = (name: string) => `${variant}-${name}`;
  const T = (v: { ar: string; en: string }) => v[lang];

  async function next() {
    const ok = await trigger(current.fields as Path<FieldValues>[], { shouldFocus: true });
    if (!ok) return;
    track("form_step_completed", { service_type: variant, step: step + 1, step_name: current.key });
    setStep((s) => Math.min(s + 1, steps.length - 1));
  }

  function jumpToFirstError(errs: FieldErrors) {
    const names = Object.keys(errs);
    const idx = steps.findIndex((s) => s.fields.some((f) => names.includes(f)));
    if (idx >= 0) setStep(idx);
  }

  const onSubmit = handleSubmit(
    async (values) => {
      if (status === "submitting") return;
      setStatus("submitting");
      setErrorKey(null);
      const { last, first } = getAttribution();
      const honeypot = (document.getElementById(id("website_url")) as HTMLInputElement | null)?.value || "";
      const payload = {
        ...values,
        service_type: variant,
        submission_id: submissionId.current,
        lang,
        website_url: honeypot,
        elapsed_ms: Date.now() - mountedAt.current,
        attribution: {
          source: last?.source,
          utm_source: last?.utm_source,
          utm_medium: last?.utm_medium,
          utm_campaign: last?.utm_campaign,
          utm_content: last?.utm_content,
          utm_term: last?.utm_term,
          landing_page: last?.landing_page,
          referrer: last?.referrer,
          first_touch_source: first?.source,
        },
      };
      try {
        const res = await fetch("/api/leads", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          fields?: { path: string; code: string }[];
        };
        if (res.ok && data.ok) {
          track("form_step_completed", { service_type: variant, step: steps.length, step_name: "submit" });
          track("generate_lead", { service_type: variant });
          track("application_submitted", { service_type: variant });
          try {
            window.localStorage.removeItem(draftKey);
          } catch {
            /* ignore */
          }
          router.push(`${localePath("/thank-you", lang)}?service=${variant}`);
          return; // keep the button disabled while navigating
        }
        if (res.status === 422 && data.fields?.length) {
          const errs: FieldErrors = {};
          for (const f of data.fields) {
            const name = f.path.split(".")[0];
            setError(name as Path<FieldValues>, { type: "server", message: f.code });
            errs[name] = { type: "server", message: f.code };
          }
          jumpToFirstError(errs);
          setErrorKey("validation");
        } else if (res.status === 429) {
          setErrorKey("rate_limited");
        } else {
          setErrorKey("generic");
        }
        setStatus("error");
      } catch {
        setErrorKey(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "generic");
        setStatus("error");
      }
    },
    (errs) => jumpToFirstError(errs),
  );

  const f = (name: string) => ({ id: id(name), lang, reg: register(name), error: errors[name] as never });

  return (
    <form
      onSubmit={(e) => {
        if (!isLast) {
          e.preventDefault(); // Enter key on an earlier step advances instead of submitting
          void next();
          return;
        }
        void onSubmit(e);
      }}
      noValidate className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8" aria-busy={status === "submitting"}>
      {/* Progress */}
      <div className="mb-6">
        <p className="text-sm font-semibold text-gold-700" aria-live="polite">
          {C.step[lang](step + 1, steps.length)}
        </p>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {steps.map((s, i) => (
            <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-navy" : "bg-line"}`} />
          ))}
        </div>
        <h3 ref={headingRef} tabIndex={-1} className="mt-5 text-xl font-bold text-navy focus:outline-none">
          {T(current.title)}
        </h3>
      </div>

      {/* Honeypot (hidden from people and assistive tech) */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor={id("website_url")}>Website</label>
        <input id={id("website_url")} name="website_url" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-5">
        {/* ---------- Business / consultation ---------- */}
        {current.key === "contact" && variant !== "real_estate" && (
          <>
            <TextField {...f("full_name")} label={lang === "ar" ? "الاسم بالكامل" : "Full name"} autoComplete="name" />
            <TextField
              {...f("phone")}
              label={lang === "ar" ? "رقم الواتساب بكود الدولة" : "WhatsApp number with country code"}
              type="tel"
              inputMode="tel"
              dir="ltr"
              autoComplete="tel"
              placeholder="+9665XXXXXXXX"
            />
            <TextField
              {...f("email")}
              label={lang === "ar" ? "البريد الإلكتروني للعمل" : "Work email"}
              type="email"
              inputMode="email"
              dir="ltr"
              autoComplete="email"
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField {...f("country")} label={lang === "ar" ? "الدولة" : "Country"} options={COUNTRIES} />
              <TextField {...f("city")} label={lang === "ar" ? "المدينة" : "City"} autoComplete="address-level2" />
            </div>
          </>
        )}

        {current.key === "business" && (
          <>
            <TextField
              {...f("company_name")}
              label={lang === "ar" ? "اسم الشركة" : "Company name"}
              autoComplete="organization"
              optional={variant === "consultation"}
            />
            <TextField
              {...f("company_website")}
              label={lang === "ar" ? "موقع الشركة" : "Company website"}
              type="url"
              inputMode="url"
              dir="ltr"
              optional
              placeholder="example.com"
            />
            <SelectField {...f("industry")} label={lang === "ar" ? "المجال" : "Industry"} options={INDUSTRIES} optional={variant === "consultation"} />
            <div className="grid gap-5 sm:grid-cols-3">
              <SelectField
                {...f("years_in_business")}
                label={lang === "ar" ? "سنوات في السوق" : "Years in business"}
                options={YEARS_IN_BUSINESS}
                optional={variant === "consultation"}
              />
              <SelectField
                {...f("company_size")}
                label={lang === "ar" ? "عدد الموظفين" : "Employees"}
                options={COMPANY_SIZES}
                optional={variant === "consultation"}
              />
              <SelectField
                {...f("sales_team_size")}
                label={lang === "ar" ? "حجم فريق المبيعات" : "Sales team size"}
                options={SALES_TEAM_SIZES}
                optional={variant === "consultation"}
              />
            </div>
          </>
        )}

        {current.key === "authority" && (
          <>
            <SelectField {...f("role")} label={lang === "ar" ? "دورك في الشركة" : "Your role"} options={ROLES} />
            <RadioGroup {...f("decision_authority")} label={lang === "ar" ? "مين بيوافق على الميزانية؟" : "Who approves the budget?"} options={DECISION_AUTHORITY} />
          </>
        )}

        {current.key === "challenge" && (
          <>
            <CheckboxGroup
              {...f("main_challenges")}
              label={lang === "ar" ? "إيه التحديات اللي بتواجهها؟" : "Which challenges are you facing?"}
              hint={lang === "ar" ? "اختار كل اللي ينطبق." : "Select all that apply."}
              options={CHALLENGES}
            />
            <TextArea
              {...f("challenge_description")}
              label={lang === "ar" ? "إيه أهم تحدي عايز تحله؟" : "What is the main challenge you want to solve?"}
              hint={lang === "ar" ? "اكتب بإيجاز: إيه اللي بيحصل، ومن إمتى، وإيه اللي جربته." : "Briefly: what is happening, since when, and what you have tried."}
              rows={5}
            />
            <SelectField {...f("start_timeline")} label={lang === "ar" ? "إمتى عايز تبدأ؟" : "Desired start"} options={START_TIMELINES} />
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField {...f("revenue_range")} label={lang === "ar" ? "متوسط الإيرادات الشهرية" : "Monthly revenue range"} options={REVENUE_RANGES} optional />
              <SelectField {...f("budget_range")} label={lang === "ar" ? "الميزانية التقديرية" : "Estimated budget"} options={BUDGET_RANGES} optional />
            </div>
          </>
        )}

        {/* ---------- Real estate ---------- */}
        {current.key === "contact" && variant === "real_estate" && (
          <>
            <TextField {...f("full_name")} label={lang === "ar" ? "الاسم بالكامل" : "Full name"} autoComplete="name" />
            <TextField
              {...f("phone")}
              label={lang === "ar" ? "رقم الواتساب بكود الدولة" : "WhatsApp number with country code"}
              type="tel"
              inputMode="tel"
              dir="ltr"
              autoComplete="tel"
              placeholder="+9665XXXXXXXX"
            />
            <SelectField {...f("country")} label={lang === "ar" ? "دولة الإقامة" : "Country of residence"} options={COUNTRIES} />
            <SelectField {...f("buyer_segment")} label={lang === "ar" ? "أقرب وصف ليك" : "Which best describes you?"} options={RE_SEGMENTS} />
          </>
        )}
        {current.key === "investment" && (
          <>
            <SelectField {...f("target_market")} label={lang === "ar" ? "السوق العقاري المستهدف" : "Target property market"} options={RE_MARKETS} />
            <SelectField {...f("investment_purpose")} label={lang === "ar" ? "هدف الشراء" : "Purpose"} options={RE_PURPOSES} />
            <SelectField {...f("preferred_location")} label={lang === "ar" ? "المنطقة المفضلة" : "Preferred location"} options={reOpts.locations} />
            <SelectField {...f("budget_range")} label={lang === "ar" ? "الميزانية" : "Budget range"} options={reOpts.budgets} />
            <RadioGroup {...f("payment_method")} label={lang === "ar" ? "كاش ولا تقسيط؟" : "Cash or installments?"} options={RE_PAYMENT} />
            <SelectField {...f("start_timeline")} label={lang === "ar" ? "توقيت الشراء" : "Purchase timeline"} options={RE_TIMELINES} />
            <TextArea {...f("challenge_description")} label={lang === "ar" ? "ملاحظات إضافية" : "Additional notes"} optional rows={3} />
          </>
        )}

        {/* ---------- Academy ---------- */}
        {current.key === "interest" && (
          <>
            <TextField {...f("full_name")} label={lang === "ar" ? "الاسم بالكامل" : "Full name"} autoComplete="name" />
            <TextField
              {...f("phone")}
              label={lang === "ar" ? "رقم الواتساب بكود الدولة" : "WhatsApp number with country code"}
              type="tel"
              inputMode="tel"
              dir="ltr"
              autoComplete="tel"
              placeholder="+9665XXXXXXXX"
            />
            <TextField {...f("email")} label={lang === "ar" ? "البريد الإلكتروني" : "Email"} type="email" inputMode="email" dir="ltr" optional autoComplete="email" />
            <SelectField {...f("country")} label={lang === "ar" ? "الدولة" : "Country"} options={COUNTRIES} />
            <CheckboxGroup {...f("interests")} label={lang === "ar" ? "مهتم بإيه؟" : "What interests you?"} options={ACADEMY_CATEGORIES} />
            <TextArea {...f("challenge_description")} label={lang === "ar" ? "حابب تتعلم إيه بالظبط؟" : "What do you want to learn?"} optional rows={3} />
          </>
        )}

        {/* ---------- Submit ---------- */}
        {current.key === "submit" && (
          <>
            <p className="rounded-lg bg-ivory p-4 text-sm text-ink">{T(C.reviewNote)}</p>
            <div>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-navy"
                  aria-invalid={errors.consent ? true : undefined}
                  aria-describedby={errors.consent ? id("consent-err") : undefined}
                  {...register("consent")}
                />
                <span className="text-sm text-ink">
                  {T(C.consentLabel)}{" "}
                  <a href={localePath("/privacy", lang)} target="_blank" rel="noopener" className="underline underline-offset-2">
                    {T(C.privacy)}
                  </a>
                  .
                </span>
              </label>
              {errors.consent && (
                <p id={id("consent-err")} role="alert" className="mt-1.5 text-sm text-red-700">
                  {lang === "ar"
                    ? "لازم توافق على سياسة الخصوصية علشان نقدر نراجع طلبك."
                    : "Please accept the privacy policy so we can review your application."}
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {status === "error" && errorKey && (
        <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p>{T(C.errors[errorKey])}</p>
          {whatsappHref && errorKey !== "validation" && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_click", { service_type: variant, location: "form_error" })}
              className="mt-3 inline-flex items-center gap-2 font-semibold text-red-900 underline"
            >
              <WhatsAppIcon className="size-4" /> {T(C.whatsapp)}
            </a>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="min-h-12 rounded-lg border border-line px-6 font-semibold text-navy hover:border-navy"
          >
            {T(C.back)}
          </button>
        ) : (
          <span className="hidden sm:block" />
        )}
        {isLast ? (
          <button
            type="submit"
            disabled={status === "submitting"}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-navy px-6 font-semibold text-white hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {status === "submitting" && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {status === "submitting" ? T(C.submitting) : submitLabel}
          </button>
        ) : (
          <button type="button" onClick={next} className="min-h-12 rounded-lg bg-navy px-8 font-semibold text-white hover:bg-navy-700">
            {T(C.next)}
          </button>
        )}
      </div>
      <p className="mt-4 text-xs text-muted">{T(C.draftNote)}</p>
    </form>
  );
}
