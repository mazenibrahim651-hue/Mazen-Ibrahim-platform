"use client";

import type { FieldError, UseFormRegisterReturn } from "react-hook-form";
import type { Opt } from "@/lib/lead-options";
import type { Lang } from "@/lib/i18n";

const MESSAGES: Record<string, { ar: string; en: string }> = {
  required: { ar: "الحقل ده مطلوب.", en: "This field is required." },
  phone: {
    ar: "اكتب رقم الواتساب بكود الدولة، مثال: ‎+9665XXXXXXXX",
    en: "Enter your WhatsApp number with country code, e.g. +9665XXXXXXXX",
  },
  email: { ar: "اكتب بريد إلكتروني صحيح.", en: "Enter a valid email address." },
  url: { ar: "اكتب رابط موقع صحيح.", en: "Enter a valid website address." },
  too_long: { ar: "النص أطول من المسموح.", en: "This is too long." },
  consent: { ar: "لازم توافق على سياسة الخصوصية علشان نقدر نراجع طلبك.", en: "Please accept the privacy policy so we can review your application." },
  choose: { ar: "اختار إجابة.", en: "Please choose an option." },
};

export function errorText(err: FieldError | undefined, lang: Lang): string | null {
  if (!err) return null;
  const code = (err.message as string) || "required";
  return MESSAGES[code]?.[lang] ?? MESSAGES.required[lang];
}

const inputCls =
  "mt-2 block w-full min-h-12 rounded-lg border bg-white px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-gold aria-[invalid=true]:border-red-600";

function Label({ id, label, optional, lang }: { id: string; label: string; optional?: boolean; lang: Lang }) {
  return (
    <label htmlFor={id} className="block text-sm font-semibold text-ink">
      {label}
      {optional && <span className="ms-1 font-normal text-muted">({lang === "ar" ? "اختياري" : "optional"})</span>}
    </label>
  );
}

function ErrorMsg({ id, msg }: { id: string; msg: string | null }) {
  if (!msg) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm text-red-700">
      {msg}
    </p>
  );
}

type Base = {
  id: string;
  label: string;
  lang: Lang;
  reg: UseFormRegisterReturn;
  error?: FieldError;
  optional?: boolean;
  hint?: string;
};

export function TextField({
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  dir,
  ...p
}: Base & {
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "text" | "tel" | "email" | "url";
  dir?: "ltr" | "rtl";
}) {
  const msg = errorText(p.error, p.lang);
  const describedBy = [p.hint ? `${p.id}-hint` : null, msg ? `${p.id}-err` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <Label id={p.id} label={p.label} optional={p.optional} lang={p.lang} />
      {p.hint && (
        <p id={`${p.id}-hint`} className="mt-1 text-sm text-muted">
          {p.hint}
        </p>
      )}
      <input
        id={p.id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        dir={dir}
        aria-invalid={msg ? true : undefined}
        aria-describedby={describedBy}
        aria-required={!p.optional}
        className={`${inputCls} ${msg ? "border-red-600" : "border-line"} ${dir === "ltr" ? "text-left" : ""}`}
        {...p.reg}
      />
      <ErrorMsg id={`${p.id}-err`} msg={msg} />
    </div>
  );
}

export function TextArea(p: Base & { rows?: number; placeholder?: string }) {
  const msg = errorText(p.error, p.lang);
  return (
    <div>
      <Label id={p.id} label={p.label} optional={p.optional} lang={p.lang} />
      {p.hint && (
        <p id={`${p.id}-hint`} className="mt-1 text-sm text-muted">
          {p.hint}
        </p>
      )}
      <textarea
        id={p.id}
        rows={p.rows ?? 4}
        placeholder={p.placeholder}
        aria-invalid={msg ? true : undefined}
        aria-describedby={[p.hint ? `${p.id}-hint` : "", msg ? `${p.id}-err` : ""].join(" ").trim() || undefined}
        aria-required={!p.optional}
        className={`${inputCls} ${msg ? "border-red-600" : "border-line"}`}
        {...p.reg}
      />
      <ErrorMsg id={`${p.id}-err`} msg={msg} />
    </div>
  );
}

export function SelectField(p: Base & { options: Opt[] }) {
  const msg = errorText(p.error, p.lang);
  return (
    <div>
      <Label id={p.id} label={p.label} optional={p.optional} lang={p.lang} />
      <select
        id={p.id}
        aria-invalid={msg ? true : undefined}
        aria-describedby={msg ? `${p.id}-err` : undefined}
        aria-required={!p.optional}
        className={`${inputCls} ${msg ? "border-red-600" : "border-line"} appearance-auto`}
        {...p.reg}
      >
        <option value="">{p.lang === "ar" ? "اختار…" : "Select…"}</option>
        {p.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o[p.lang]}
          </option>
        ))}
      </select>
      <ErrorMsg id={`${p.id}-err`} msg={msg} />
    </div>
  );
}

export function RadioGroup(p: Base & { options: Opt[] }) {
  const msg = errorText(p.error, p.lang);
  return (
    <fieldset aria-describedby={msg ? `${p.id}-err` : undefined}>
      <legend className="text-sm font-semibold text-ink">{p.label}</legend>
      <div className="mt-2 grid gap-2">
        {p.options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 has-[:checked]:border-navy has-[:checked]:bg-ivory"
          >
            <input type="radio" value={o.value} className="size-4 accent-navy" {...p.reg} />
            <span className="text-ink">{o[p.lang]}</span>
          </label>
        ))}
      </div>
      <ErrorMsg id={`${p.id}-err`} msg={msg} />
    </fieldset>
  );
}

export function CheckboxGroup(p: Base & { options: Opt[] }) {
  const msg = errorText(p.error, p.lang);
  return (
    <fieldset aria-describedby={[p.hint ? `${p.id}-hint` : "", msg ? `${p.id}-err` : ""].join(" ").trim() || undefined}>
      <legend className="text-sm font-semibold text-ink">{p.label}</legend>
      {p.hint && (
        <p id={`${p.id}-hint`} className="mt-1 text-sm text-muted">
          {p.hint}
        </p>
      )}
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {p.options.map((o) => (
          <label
            key={o.value}
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-line bg-white px-4 py-3 has-[:checked]:border-navy has-[:checked]:bg-ivory"
          >
            <input type="checkbox" value={o.value} className="size-4 accent-navy" {...p.reg} />
            <span className="text-ink">{o[p.lang]}</span>
          </label>
        ))}
      </div>
      <ErrorMsg id={`${p.id}-err`} msg={msg} />
    </fieldset>
  );
}
