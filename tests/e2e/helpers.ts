import { createClient } from "@supabase/supabase-js";
import type { Page } from "@playwright/test";

export const db = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)!, {
    auth: { persistSession: false },
  });

export const OWNER = { email: "e2e-owner@example.test", password: "E2E-owner-pass-123!" };
export const ASSISTANT = { email: "e2e-assistant@example.test", password: "E2E-assistant-pass-123!" };

export function uniquePhone() {
  return `+9665${String(Date.now()).slice(-8)}`;
}

export async function acceptConsent(page: Page) {
  await page.evaluate(() => localStorage.setItem("mi_consent", "granted"));
}

export async function declineConsentBanner(page: Page) {
  await page.evaluate(() => localStorage.setItem("mi_consent", "denied"));
}

export async function login(page: Page, who: { email: string; password: string }) {
  await page.goto("/admin/login");
  await page.getByLabel("Email", { exact: true }).fill(who.email);
  await page.getByLabel("Password", { exact: true }).fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/admin/dashboard");
}

/** Fill the 5-step business form (Arabic UI). */
export async function fillBusinessForm(page: Page, d: { name: string; phone: string; email: string }) {
  const form = page.locator("#apply form");
  await form.getByLabel("الاسم بالكامل", { exact: true }).fill(d.name);
  await form.getByLabel("رقم الواتساب بكود الدولة", { exact: true }).fill(d.phone);
  await form.getByLabel("البريد الإلكتروني للعمل", { exact: true }).fill(d.email);
  await form.getByLabel("الدولة", { exact: true }).selectOption("SA");
  await form.getByLabel("المدينة", { exact: true }).fill("الرياض");
  await form.getByRole("button", { name: "التالي" }).click();

  await form.getByLabel("اسم الشركة", { exact: true }).fill("شركة الاختبار");
  await form.getByLabel("المجال", { exact: true }).selectOption("manufacturing");
  await form.getByLabel("سنوات في السوق", { exact: true }).selectOption("5-10");
  await form.getByLabel("عدد الموظفين", { exact: true }).selectOption("51-200");
  await form.getByLabel("حجم فريق المبيعات", { exact: true }).selectOption("4-10");
  await form.getByRole("button", { name: "التالي" }).click();

  await form.getByLabel("دورك في الشركة", { exact: true }).selectOption("owner");
  await form.getByLabel("أنا صاحب قرار الميزانية", { exact: true }).check();
  await form.getByRole("button", { name: "التالي" }).click();

  await form.getByLabel("نسبة تحويل ضعيفة", { exact: true }).check();
  await form.getByLabel("مفيش نظام مبيعات واضح", { exact: true }).check();
  await form.getByLabel("إيه أهم تحدي عايز تحله؟", { exact: true }).fill("العروض بتتقدم لكن الصفقات بتقف بعد مرحلة عرض السعر، ومش عارفين السبب بالظبط.");
  await form.getByLabel("إمتى عايز تبدأ؟", { exact: true }).selectOption("1m");
  await form.getByLabel(/^الميزانية التقديرية/).selectOption("15-50k");
  await form.getByRole("button", { name: "التالي" }).click();
}
