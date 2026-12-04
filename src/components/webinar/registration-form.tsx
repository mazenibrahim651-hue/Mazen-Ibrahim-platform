"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useForm, type FieldError, type FieldErrors, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarPlus, CheckCircle2, Loader2 } from "lucide-react";
import { getAttribution } from "@/lib/attribution";
import { track } from "@/lib/analytics";
import { clientCrossFieldIssues, clientFormSchema, composePhone, type ClientForm } from "@/lib/webinar/validation";
import {
  COMPANY_CATEGORIES,
  DIAL_CODES,
  PROFESSIONAL_CATEGORIES,
  RESIDENCE_COUNTRIES,
  TEAM_SIZES,
  WEBINAR_INDUSTRIES,
  type ProfessionalCategory,
} from "@/lib/webinar/options";
import type { Lang } from "@/lib/i18n";

const MSG: Record<string, { ar: string; en: string }> = {
  required: { ar: "الحقل ده مطلوب.", en: "This field is required." },
  email: { ar: "اكتب بريد إلكتروني صحيح.", en: "Enter a valid email address." },
  phone: { ar: "الرقم مش مكتمل. اختار كود الدولة واكتب الرقم.", en: "Incomplete number. Choose the country code and enter the number." },
  mobile: { ar: "اكتب رقم موبايل صحيح (عليه واتساب) للدولة المختارة.", en: "Enter a valid mobile (WhatsApp) number for the selected country." },
  choose: { ar: "اختار إجابة.", en: "Please choose an option." },
  too_long: { ar: "النص أطول من المسموح.", en: "This is too long." },
  consent: { ar: "الموافقة دي مطلوبة علشان نبعتلك تأكيد التسجيل ورابط الحضور.", en: "This consent is required so we can send your confirmation and join link." },
};

const T = {
  ar: {
    heading: "سجّل مكانك مجانًا",
    sub: "دقيقة واحدة. التسجيل مجاني بالكامل.",
    name: "الاسم بالكامل",
    email: "البريد الإلكتروني",
    phone: "رقم الموبايل",
    phoneHint: "اختار كود الدولة واكتب الرقم",
    same: "رقم الواتساب هو نفس رقم الموبايل",
    wa: "رقم الواتساب",
    country: "بلد الإقامة",
    category: "إنت مين؟",
    company: "اسم الشركة",
    team: "حجم فريق المبيعات",
    job: "المسمى الوظيفي",
    jobPh: "مثال: مدير مبيعات إقليمي",
    jobPhAspiring: "مثال: طالب، حديث التخرج، باحث عن عمل",
    industry: "مجال العمل",
    select: "اختار…",
    other: "كود آخر",
    consentEvent: "أوافق على استلام رسائل خاصة بالويبينار (تأكيد التسجيل، التذكير، ورابط الحضور) على الإيميل والواتساب.",
    consentMarketing: "أوافق على استلام عروض وبرامج تدريبية مناسبة ليّا من مازن إبراهيم. (اختياري — تقدر تلغيها في أي وقت)",
    privacy: "سياسة الخصوصية",
    submit: "سجّل مجانًا واحجز مكانك",
    sending: "جاري التسجيل…",
    done: (n: string) => `تم تسجيلك${n ? ` يا ${n}` : ""}!`,
    doneAlready: "إنت مسجّل بالفعل في الويبينار ده.",
    doneEmail: (e: string) => `هيوصلك إيميل تأكيد على ${e}، وهنبعتلك رابط الحضور قبل الموعد.`,
    doneNoEmail: "هنبعتلك رابط الحضور قبل الموعد على الواتساب أو الإيميل.",
    calendar: "أضف الموعد لتقويم Google",
    closed: "التسجيل في الويبينار ده اتقفل.",
    rate: "محاولات كتير في وقت قصير. استنى دقايق وجرّب تاني.",
    error: "حصلت مشكلة ومقدرناش نسجلك. جرّب تاني بعد شوية.",
    preview: "معاينة فقط: قاعدة البيانات غير مربوطة في البيئة دي.",
    waHelp: "أو كلّمنا على واتساب",
  },
  en: {
    heading: "Save your free seat",
    sub: "Takes a minute. Registration is completely free.",
    name: "Full name",
    email: "Email address",
    phone: "Mobile number",
    phoneHint: "Choose the country code, then enter the number",
    same: "My WhatsApp number is the same as my mobile number",
    wa: "WhatsApp number",
    country: "Country of residence",
    category: "Which describes you best?",
    company: "Company name",
    team: "Sales team size",
    job: "Job title",
    jobPh: "e.g. Regional Sales Manager",
    jobPhAspiring: "e.g. Student, recent graduate, job seeker",
    industry: "Industry",
    select: "Select…",
    other: "Other code",
    consentEvent: "I agree to receive messages about this webinar (registration confirmation, reminders and the join link) by email and WhatsApp.",
    consentMarketing: "I agree to receive relevant training offers and programs from Mazen Ibrahim. (Optional — you can opt out any time)",
    privacy: "Privacy policy",
    submit: "Register free & save your seat",
    sending: "Registering…",
    done: (n: string) => `You're registered${n ? `, ${n}` : ""}!`,
    doneAlready: "You're already registered for this webinar.",
    doneEmail: (e: string) => `A confirmation is on its way to ${e}. We'll send the join link before the webinar.`,
    doneNoEmail: "We'll send you the join link before the webinar by WhatsApp or email.",
    calendar: "Add to Google Calendar",
    closed: "Registration for this webinar is closed.",
    rate: "Too many attempts. Please wait a few minutes and try again.",
    error: "Something went wrong and we couldn't register you. Please try again shortly.",
    preview: "Preview only: no database is connected in this environment.",
    waHelp: "or message us on WhatsApp",
  },
};

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16),
  );
}

const field =
  "min-h-12 rounded-lg border bg-white py-2.5 text-base text-neutral-900 placeholder:text-neutral-400 focus:border-wblack focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-wred";
const input = `${field} mt-1.5 block w-full px-3.5`;
/** Dial-code select and number box in one row (no w-full: widths are set per element). */
const dialSel = `${field} w-[7.5rem] shrink-0 border-neutral-300 px-2`;
const numIn = `${field} min-w-0 flex-1 px-3.5 text-left`;

function Err({ id, e, lang }: { id: string; e?: FieldError; lang: Lang }) {
  if (!e) return null;
  const code = (e.message as string) || "required";
  return (
    <p id={id} role="alert" className="mt-1 text-sm font-medium text-wred-700">
      {(MSG[code] ?? MSG.required)[lang]}
    </p>
  );
}

const baseResolver = zodResolver(clientFormSchema);
/** Field rules + cross-field rules together, so every error shows on the first attempt. */
const resolver: Resolver<ClientForm> = async (values, ctx, options) => {
  const res = await baseResolver(values, ctx, options);
  const extra = clientCrossFieldIssues(values);
  if (!extra.length) return res;
  const errors: FieldErrors<ClientForm> = { ...res.errors };
  for (const i of extra) if (!errors[i.path]) errors[i.path] = { type: "custom", message: i.message };
  return { values: {}, errors };
};

export type RegistrationFormProps = {
  lang: Lang;
  webinarId: string;
  calendarUrl: string;
  privacyHref: string;
  whatsappHref: string | null;
  preview: boolean;
};

type Status = "idle" | "sending" | "done" | "already" | "closed" | "rate" | "error";

export function RegistrationForm({ lang, webinarId, calendarUrl, privacyHref, whatsappHref, preview }: RegistrationFormProps) {
  const t = T[lang];
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const mountedAt = useRef(Date.now());
  const submissionId = useRef<string>("");
  const started = useRef(false);
  const dialTouched = useRef(false);
  const [status, setStatus] = useState<Status>("idle");
  const [emailSent, setEmailSent] = useState(false);
  const [doneName, setDoneName] = useState("");
  const [doneEmail, setDoneEmail] = useState("");

  const form = useForm<ClientForm>({
    resolver,
    mode: "onTouched",
    defaultValues: {
      full_name: "",
      email: "",
      phone_dial: "966",
      phone_local: "",
      whatsapp_same: true,
      wa_dial: "966",
      wa_local: "",
      country: undefined as unknown as ClientForm["country"],
      professional_category: undefined as unknown as ClientForm["professional_category"],
      job_title: "",
      industry: undefined as unknown as ClientForm["industry"],
      company_name: "",
      team_size: "",
      consent_event: false,
      consent_marketing: false,
    },
  });
  const { register, handleSubmit, watch, setValue, setError, formState } = form;
  const errors = formState.errors;
  const category = watch("professional_category") as ProfessionalCategory | undefined;
  const same = watch("whatsapp_same");
  const country = watch("country");
  const needsCompany = !!category && COMPANY_CATEGORIES.includes(category);

  useEffect(() => {
    submissionId.current = newId();
  }, []);

  // Pre-select the dial code from the country of residence until the person changes it.
  useEffect(() => {
    if (dialTouched.current || !country) return;
    const d = DIAL_CODES.find((x) => x.country === country);
    if (d) {
      setValue("phone_dial", d.value);
      setValue("wa_dial", d.value);
    }
  }, [country, setValue]);

  const onFocus = () => {
    if (started.current) return;
    started.current = true;
    track("form_start", { service_type: "webinar" });
  };

  const onSubmit = handleSubmit(async (v) => {
    setStatus("sending");
    const { last, first } = getAttribution();
    const honeypot = (document.getElementById(id("website_url")) as HTMLInputElement | null)?.value || "";
    const payload = {
      webinar_id: webinarId,
      full_name: v.full_name,
      email: v.email,
      phone: composePhone(v.phone_dial, v.phone_local),
      whatsapp_same: v.whatsapp_same,
      whatsapp: v.whatsapp_same ? "" : composePhone(v.wa_dial, v.wa_local || ""),
      country: v.country,
      professional_category: v.professional_category,
      job_title: v.job_title,
      industry: v.industry,
      company_name: needsCompany ? v.company_name : "",
      team_size: needsCompany ? v.team_size : "",
      consent_event: v.consent_event,
      consent_marketing: v.consent_marketing,
      submission_id: submissionId.current,
      lang,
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
      website_url: honeypot,
      elapsed_ms: Date.now() - mountedAt.current,
    };
    try {
      const res = await fetch("/api/webinar/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; email?: boolean; already_registered?: boolean; fields?: { path: string; code: string }[] };
      if (res.ok && body.ok) {
        setDoneName(v.full_name.trim().split(/\s+/)[0] || "");
        setDoneEmail(v.email.trim());
        setEmailSent(!!body.email);
        setStatus(body.already_registered ? "already" : "done");
        track("generate_lead", { service_type: "webinar" });
        track("application_submitted", { service_type: "webinar" });
        document.getElementById("register")?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (res.status === 422 && body.fields) {
        const map: Record<string, keyof ClientForm> = { phone: "phone_local", whatsapp: "wa_local" };
        for (const f of body.fields) {
          const key = (map[f.path] || f.path) as keyof ClientForm;
          setError(key, { message: f.code });
        }
        setStatus("idle");
        return;
      }
      setStatus(res.status === 409 ? "closed" : res.status === 429 ? "rate" : "error");
    } catch {
      setStatus("error");
    }
  });

  if (status === "done" || status === "already") {
    return (
      <div role="status" className="text-center">
        <CheckCircle2 className="mx-auto size-14 text-wred" aria-hidden />
        <h2 className="mt-3 text-2xl font-bold text-neutral-900">{status === "already" ? t.doneAlready : t.done(doneName)}</h2>
        <p className="mt-2 text-neutral-700">{emailSent && status === "done" ? t.doneEmail(doneEmail) : t.doneNoEmail}</p>
        <a
          href={calendarUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border-2 border-wblack px-5 font-semibold text-wblack hover:bg-wblack hover:text-white"
        >
          <CalendarPlus className="size-5" aria-hidden /> {t.calendar}
        </a>
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form onSubmit={onSubmit} onFocus={onFocus} noValidate aria-describedby={id("sub")} className="grid gap-4">
      <div>
        <h2 className="text-xl font-bold text-neutral-900 sm:text-2xl">{t.heading}</h2>
        <p id={id("sub")} className="mt-0.5 text-sm text-neutral-600">{t.sub}</p>
        {preview && <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">{t.preview}</p>}
      </div>

      {/* Honeypot: hidden from people and assistive tech */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor={id("website_url")}>Website</label>
        <input id={id("website_url")} name="website_url" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label htmlFor={id("full_name")} className="block text-sm font-semibold text-neutral-900">{t.name}</label>
        <input id={id("full_name")} autoComplete="name" aria-invalid={!!errors.full_name || undefined} aria-describedby={errors.full_name ? id("full_name-err") : undefined} className={`${input} ${errors.full_name ? "border-wred-700" : "border-neutral-300"}`} {...register("full_name")} />
        <Err id={id("full_name-err")} e={errors.full_name} lang={lang} />
      </div>

      <div>
        <label htmlFor={id("email")} className="block text-sm font-semibold text-neutral-900">{t.email}</label>
        <input id={id("email")} type="email" inputMode="email" autoComplete="email" dir="ltr" aria-invalid={!!errors.email || undefined} aria-describedby={errors.email ? id("email-err") : undefined} className={`${input} text-left ${errors.email ? "border-wred-700" : "border-neutral-300"}`} {...register("email")} />
        <Err id={id("email-err")} e={errors.email} lang={lang} />
      </div>

      <div>
        <label htmlFor={id("phone_local")} className="block text-sm font-semibold text-neutral-900">{t.phone}</label>
        <p id={id("phone-hint")} className="text-xs text-neutral-500">{t.phoneHint}</p>
        <div className="mt-1.5 flex gap-2" dir="ltr">
          <label htmlFor={id("phone_dial")} className="sr-only">{lang === "ar" ? "كود الدولة" : "Country code"}</label>
          <select id={id("phone_dial")} className={dialSel} {...register("phone_dial", { onChange: () => (dialTouched.current = true) })}>
            {DIAL_CODES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
            <option value="">{t.other} (+)</option>
          </select>
          <input id={id("phone_local")} type="tel" inputMode="tel" autoComplete="tel-national" aria-invalid={!!errors.phone_local || undefined} aria-describedby={[id("phone-hint"), errors.phone_local ? id("phone-err") : ""].join(" ").trim()} className={`${numIn} ${errors.phone_local ? "border-wred-700" : "border-neutral-300"}`} {...register("phone_local")} />
        </div>
        <Err id={id("phone-err")} e={errors.phone_local} lang={lang} />
        <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 text-sm text-neutral-800">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-wred" {...register("whatsapp_same")} />
          <span>{t.same}</span>
        </label>
      </div>

      {!same && (
        <div>
          <label htmlFor={id("wa_local")} className="block text-sm font-semibold text-neutral-900">{t.wa}</label>
          <div className="mt-1.5 flex gap-2" dir="ltr">
            <label htmlFor={id("wa_dial")} className="sr-only">{lang === "ar" ? "كود الدولة للواتساب" : "WhatsApp country code"}</label>
            <select id={id("wa_dial")} className={dialSel} {...register("wa_dial")}>
              {DIAL_CODES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              <option value="">{t.other} (+)</option>
            </select>
            <input id={id("wa_local")} type="tel" inputMode="tel" aria-invalid={!!errors.wa_local || undefined} aria-describedby={errors.wa_local ? id("wa-err") : undefined} className={`${numIn} ${errors.wa_local ? "border-wred-700" : "border-neutral-300"}`} {...register("wa_local")} />
          </div>
          <Err id={id("wa-err")} e={errors.wa_local} lang={lang} />
        </div>
      )}

      <div>
        <label htmlFor={id("country")} className="block text-sm font-semibold text-neutral-900">{t.country}</label>
        <select id={id("country")} aria-invalid={!!errors.country || undefined} aria-describedby={errors.country ? id("country-err") : undefined} className={`${input} ${errors.country ? "border-wred-700" : "border-neutral-300"}`} defaultValue="" {...register("country")}>
          <option value="" disabled>{t.select}</option>
          {RESIDENCE_COUNTRIES.map((c) => <option key={c.value} value={c.value}>{c[lang]}</option>)}
        </select>
        <Err id={id("country-err")} e={errors.country} lang={lang} />
      </div>

      <fieldset aria-describedby={errors.professional_category ? id("cat-err") : undefined}>
        <legend className="text-sm font-semibold text-neutral-900">{t.category}</legend>
        <div className="mt-1.5 grid gap-2">
          {PROFESSIONAL_CATEGORIES.map((c) => (
            <label key={c.value} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-neutral-900 has-[:checked]:border-wred has-[:checked]:bg-red-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-wred">
              <input type="radio" value={c.value} className="size-4 accent-wred" {...register("professional_category")} />
              <span>{c[lang]}</span>
            </label>
          ))}
        </div>
        <Err id={id("cat-err")} e={errors.professional_category} lang={lang} />
      </fieldset>

      {needsCompany && (
        <div className="grid gap-4 rounded-lg border border-neutral-200 bg-neutral-50 p-3 sm:grid-cols-2">
          <div>
            <label htmlFor={id("company_name")} className="block text-sm font-semibold text-neutral-900">{t.company}</label>
            <input id={id("company_name")} autoComplete="organization" aria-invalid={!!errors.company_name || undefined} aria-describedby={errors.company_name ? id("company-err") : undefined} className={`${input} ${errors.company_name ? "border-wred-700" : "border-neutral-300"}`} {...register("company_name")} />
            <Err id={id("company-err")} e={errors.company_name} lang={lang} />
          </div>
          <div>
            <label htmlFor={id("team_size")} className="block text-sm font-semibold text-neutral-900">{t.team}</label>
            <select id={id("team_size")} aria-invalid={!!errors.team_size || undefined} aria-describedby={errors.team_size ? id("team-err") : undefined} className={`${input} ${errors.team_size ? "border-wred-700" : "border-neutral-300"}`} {...register("team_size")}>
              <option value="">{t.select}</option>
              {TEAM_SIZES.map((s) => <option key={s.value} value={s.value}>{s[lang]}</option>)}
            </select>
            <Err id={id("team-err")} e={errors.team_size} lang={lang} />
          </div>
        </div>
      )}

      <div>
        <label htmlFor={id("job_title")} className="block text-sm font-semibold text-neutral-900">{t.job}</label>
        <input id={id("job_title")} autoComplete="organization-title" placeholder={category === "aspiring" ? t.jobPhAspiring : t.jobPh} aria-invalid={!!errors.job_title || undefined} aria-describedby={errors.job_title ? id("job-err") : undefined} className={`${input} ${errors.job_title ? "border-wred-700" : "border-neutral-300"}`} {...register("job_title")} />
        <Err id={id("job-err")} e={errors.job_title} lang={lang} />
      </div>

      <div>
        <label htmlFor={id("industry")} className="block text-sm font-semibold text-neutral-900">{t.industry}</label>
        <select id={id("industry")} aria-invalid={!!errors.industry || undefined} aria-describedby={errors.industry ? id("industry-err") : undefined} className={`${input} ${errors.industry ? "border-wred-700" : "border-neutral-300"}`} defaultValue="" {...register("industry")}>
          <option value="" disabled>{t.select}</option>
          {WEBINAR_INDUSTRIES.map((c) => <option key={c.value} value={c.value}>{c[lang]}</option>)}
        </select>
        <Err id={id("industry-err")} e={errors.industry} lang={lang} />
      </div>

      <div className="grid gap-3 border-t border-neutral-200 pt-4">
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-neutral-800">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-wred" aria-invalid={!!errors.consent_event || undefined} aria-describedby={errors.consent_event ? id("consent-err") : undefined} {...register("consent_event")} />
          <span>
            {t.consentEvent}{" "}
            <a href={privacyHref} target="_blank" rel="noopener" className="font-semibold text-wred-700 underline underline-offset-2">{t.privacy}</a>
          </span>
        </label>
        <Err id={id("consent-err")} e={errors.consent_event} lang={lang} />
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-neutral-700">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-wred" {...register("consent_marketing")} />
          <span>{t.consentMarketing}</span>
        </label>
      </div>

      {(status === "closed" || status === "rate" || status === "error") && (
        <div role="alert" className="rounded-lg border border-wred/30 bg-red-50 p-3 text-sm text-wred-700">
          {status === "closed" ? t.closed : status === "rate" ? t.rate : t.error}
          {status === "error" && whatsappHref && (
            <>
              {" "}
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{t.waHelp}</a>
            </>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={sending}
        className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-wred px-5 text-lg font-bold text-white shadow-[0_8px_24px_-8px_rgba(224,16,29,0.7)] transition hover:bg-wred-700 disabled:opacity-70"
      >
        {sending && <Loader2 className="size-5 animate-spin" aria-hidden />}
        {sending ? t.sending : t.submit}
      </button>
    </form>
  );
}
