/**
 * Webinar landing page + registration form (browser). Runs with or without a database:
 * the registration API is intercepted so the UI flow is tested deterministically, and the
 * request payload the browser sends is asserted. Server-side storage/CRM linking is covered
 * by tests/sql (database rules) and tests/unit (validation, segmentation, scheduling).
 */
import { expect, test, type Page, type Route } from "@playwright/test";

const AR_URL = "/webinar?utm_source=instagram&utm_medium=social&utm_campaign=webinar-dec&utm_content=story";

async function mockRegister(page: Page, reply: (body: Record<string, unknown>) => { status: number; json: Record<string, unknown> }) {
  const calls: Record<string, unknown>[] = [];
  await page.route("**/api/webinar/register", async (route: Route) => {
    const body = route.request().postDataJSON() as Record<string, unknown>;
    calls.push(body);
    const r = reply(body);
    await route.fulfill({ status: r.status, contentType: "application/json", body: JSON.stringify(r.json) });
  });
  return calls;
}

async function fillCommon(page: Page, o: { name: string; email: string; phone: string; country: string; category: RegExp }) {
  const f = page.locator("#register form");
  await f.getByLabel("الاسم بالكامل").fill(o.name);
  await f.getByLabel("البريد الإلكتروني").fill(o.email);
  await f.getByLabel("بلد الإقامة").selectOption(o.country);
  await f.getByLabel("رقم الموبايل", { exact: true }).fill(o.phone);
  await f.getByRole("radio", { name: o.category }).check();
}

test.describe("webinar page", () => {
  test("Arabic page: RTL, details, times, poster, no paid offers", async ({ page }) => {
    await page.goto(AR_URL);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("ليه المبيعات بتقل؟");
    await expect(page.getByText("المشكلة في السيلز ولا في الشركة؟").first()).toBeVisible();
    await expect(page.getByText("السبت 19 ديسمبر 2026")).toBeVisible();
    await expect(page.getByText("9 مساءً", { exact: true })).toBeVisible();
    await expect(page.getByText("8 مساءً", { exact: true })).toBeVisible();
    await expect(page.getByRole("img", { name: /بوستر الويبينار/ })).toBeVisible();
    await expect(page.getByText("أكتر من 15 سنة خبرة", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: "سجّل مجانًا واحجز مكانك" })).toBeVisible();
    for (const topic of ["نقاط الاختناق", "اعتراض السعر", "مؤشرات الأداء"]) await expect(page.getByText(topic, { exact: false })).toBeVisible();
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(/1,?600|5,?990|\b480\b|1,?800|USD|SAR|دولار|ريال/);
  });

  test("English page: LTR and English copy", async ({ page }) => {
    await page.goto("/en/webinar");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why Are Sales Dropping?");
    await expect(page.getByText("Saturday, December 19, 2026")).toBeVisible();
    await expect(page.getByText("9 PM", { exact: true })).toBeVisible();
    await expect(page.getByText("8 PM", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Register free & save your seat" })).toBeVisible();
  });

  test("mobile: form starts on the first screen; no horizontal scroll at any width", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/webinar");
    const box = await page.getByRole("heading", { name: "سجّل مكانك مجانًا" }).boundingBox();
    expect(box && box.y).toBeLessThan(844);
    for (const lang of ["", "/en"]) {
      for (const width of [320, 375, 390, 430, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`${lang}/webinar`);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${lang || "/ar"} @${width}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});

test.describe("registration form", () => {
  test("validation: Arabic messages, consent required, nothing sent", async ({ page }) => {
    const calls = await mockRegister(page, () => ({ status: 201, json: { ok: true } }));
    await page.goto("/webinar");
    await page.getByRole("button", { name: "سجّل مجانًا واحجز مكانك" }).click();
    await expect(page.getByText("الحقل ده مطلوب.").first()).toBeVisible();
    await expect(page.getByText("الموافقة دي مطلوبة", { exact: false })).toBeVisible();
    await expect(page.getByLabel("الاسم بالكامل")).toHaveAttribute("aria-invalid", "true");
    // landline is rejected for WhatsApp
    await page.getByLabel("رقم الموبايل", { exact: true }).fill("0112345678");
    await page.getByLabel("الاسم بالكامل").click();
    await expect(page.getByText("اكتب رقم موبايل صحيح", { exact: false })).toBeVisible();
    expect(calls.length).toBe(0);
  });

  test("conditional fields: company + team size only for owners and managers; WhatsApp toggle", async ({ page }) => {
    await page.goto("/webinar");
    const f = page.locator("#register form");
    await expect(f.getByLabel("اسم الشركة")).toHaveCount(0);
    await f.getByRole("radio", { name: "صاحب شركة / شريك" }).check();
    await expect(f.getByLabel("اسم الشركة")).toBeVisible();
    await expect(f.getByLabel("حجم فريق المبيعات")).toBeVisible();
    await f.getByRole("radio", { name: "مدير مبيعات / مدير تجاري" }).check();
    await expect(f.getByLabel("اسم الشركة")).toBeVisible();
    await f.getByRole("radio", { name: "حابب أبدأ في المبيعات" }).check();
    await expect(f.getByLabel("اسم الشركة")).toHaveCount(0);
    await expect(f.getByLabel("المسمى الوظيفي")).toHaveAttribute("placeholder", /طالب/);
    // WhatsApp same as phone: checked by default
    const same = f.getByLabel("رقم الواتساب هو نفس رقم الموبايل");
    await expect(same).toBeChecked();
    await expect(f.getByLabel("رقم الواتساب", { exact: true })).toHaveCount(0);
    await same.uncheck();
    await expect(f.getByLabel("رقم الواتساب", { exact: true })).toBeVisible();
    // dial code follows the country of residence
    await f.getByLabel("بلد الإقامة").selectOption("EG");
    await expect(f.getByLabel("كود الدولة", { exact: true })).toHaveValue("20");
  });

  test("business owner registers: payload is complete and E.164-normalised", async ({ page }) => {
    const calls = await mockRegister(page, () => ({ status: 201, json: { ok: true, email: true } }));
    await page.goto(AR_URL);
    await page.evaluate(() => localStorage.setItem("mi_consent", "denied"));
    await page.waitForTimeout(2600); // the form rejects bot-fast submissions
    await fillCommon(page, { name: "أحمد محمود", email: "Ahmed@Example.com", phone: "0501234567", country: "SA", category: /صاحب شركة/ });
    const f = page.locator("#register form");
    await f.getByLabel("اسم الشركة").fill("شركة النمو");
    await f.getByLabel("حجم فريق المبيعات").selectOption("6-15");
    await f.getByLabel("المسمى الوظيفي").fill("المدير العام");
    await f.getByLabel("مجال العمل").selectOption("trading_distribution");
    await f.getByRole("checkbox", { name: /أوافق على استلام رسائل خاصة بالويبينار/ }).check();
    await f.getByRole("checkbox", { name: /عروض وبرامج تدريبية/ }).check();
    await f.getByRole("button", { name: "سجّل مجانًا واحجز مكانك" }).click();

    await expect(page.getByRole("status")).toContainText("تم تسجيلك يا أحمد!");
    await expect(page.getByRole("status")).toContainText("ahmed@example.com");
    await expect(page.getByRole("link", { name: /تقويم Google/ })).toHaveAttribute("href", /calendar\.google\.com.*20261219T180000Z/);
    expect(calls).toHaveLength(1);
    const p = calls[0];
    expect(p).toMatchObject({
      full_name: "أحمد محمود",
      email: "ahmed@example.com", // trimmed + lower-cased before sending
      phone: "+966501234567",
      whatsapp_same: true,
      country: "SA",
      professional_category: "business_owner",
      company_name: "شركة النمو",
      team_size: "6-15",
      job_title: "المدير العام",
      industry: "trading_distribution",
      consent_event: true,
      consent_marketing: true,
      lang: "ar",
      website_url: "",
    });
    expect(p.submission_id).toMatch(/^[0-9a-f-]{36}$/);
    expect(p.attribution).toMatchObject({ source: "instagram", utm_source: "instagram", utm_medium: "social", utm_campaign: "webinar-dec", utm_content: "story" });
    expect(p).not.toHaveProperty("segment"); // segmentation is decided on the server only
  });

  test("sales manager with a separate WhatsApp number", async ({ page }) => {
    const calls = await mockRegister(page, () => ({ status: 201, json: { ok: true, email: false } }));
    await page.goto("/webinar");
    await page.waitForTimeout(2600);
    await fillCommon(page, { name: "Mona Saleh", email: "mona@corp.eg", phone: "01012345678", country: "EG", category: /مدير مبيعات/ });
    const f = page.locator("#register form");
    await f.getByLabel("اسم الشركة").fill("Corp");
    await f.getByLabel("حجم فريق المبيعات").selectOption("16-30");
    await f.getByLabel("المسمى الوظيفي").fill("Sales Manager");
    await f.getByLabel("مجال العمل").selectOption("real_estate");
    await f.getByLabel("رقم الواتساب هو نفس رقم الموبايل").uncheck();
    await f.getByLabel("كود الدولة للواتساب").selectOption("966");
    await f.getByLabel("رقم الواتساب", { exact: true }).fill("551234567");
    await f.getByRole("checkbox", { name: /أوافق على استلام رسائل خاصة بالويبينار/ }).check();
    await f.getByRole("button", { name: "سجّل مجانًا واحجز مكانك" }).click();
    await expect(page.getByRole("status")).toContainText("هنبعتلك رابط الحضور قبل الموعد"); // no email configured → no false promise
    expect(calls[0]).toMatchObject({ phone: "+201012345678", whatsapp_same: false, whatsapp: "+966551234567", professional_category: "sales_manager", consent_marketing: false });
  });

  test("individual (English): company fields are not sent", async ({ page }) => {
    const calls = await mockRegister(page, () => ({ status: 201, json: { ok: true, email: true } }));
    await page.goto("/en/webinar");
    await page.waitForTimeout(2600);
    const f = page.locator("#register form");
    await f.getByLabel("Full name").fill("Omar Khaled");
    await f.getByLabel("Email address").fill("omar@example.com");
    await f.getByLabel("Country of residence").selectOption("AE");
    await f.getByLabel("Mobile number", { exact: true }).fill("501234567");
    await f.getByRole("radio", { name: "Aspiring Sales Professional" }).check();
    await f.getByLabel("Job title").fill("Student");
    await f.getByLabel("Industry").selectOption("not_working");
    await f.getByRole("checkbox", { name: /messages about this webinar/ }).check();
    await f.getByRole("button", { name: "Register free & save your seat" }).click();
    await expect(page.getByRole("status")).toContainText("You're registered, Omar!");
    expect(calls[0]).toMatchObject({ phone: "+971501234567", professional_category: "aspiring", industry: "not_working", company_name: "", team_size: "", lang: "en" });
  });

  test("duplicate registration shows 'already registered'", async ({ page }) => {
    await mockRegister(page, () => ({ status: 200, json: { ok: true, duplicate: true, already_registered: true } }));
    await page.goto("/webinar");
    await page.waitForTimeout(2600);
    await fillCommon(page, { name: "Test Person", email: "t@x.com", phone: "0501234567", country: "SA", category: /أخصائي مبيعات/ });
    const f = page.locator("#register form");
    await f.getByLabel("المسمى الوظيفي").fill("AE");
    await f.getByLabel("مجال العمل").selectOption("technology");
    await f.getByRole("checkbox", { name: /أوافق على استلام رسائل خاصة بالويبينار/ }).check();
    await f.getByRole("button", { name: "سجّل مجانًا واحجز مكانك" }).click();
    await expect(page.getByRole("status")).toContainText("إنت مسجّل بالفعل في الويبينار ده.");
  });

  test("server field errors and closed registration are shown", async ({ page }) => {
    let n = 0;
    await mockRegister(page, () =>
      ++n === 1
        ? { status: 422, json: { ok: false, error: "validation", fields: [{ path: "phone", code: "mobile" }] } }
        : { status: 409, json: { ok: false, error: "closed" } },
    );
    await page.goto("/webinar");
    await page.waitForTimeout(2600);
    await fillCommon(page, { name: "Test Person", email: "t@x.com", phone: "0501234567", country: "SA", category: /فريلانسر/ });
    const f = page.locator("#register form");
    await f.getByLabel("المسمى الوظيفي").fill("Consultant");
    await f.getByLabel("مجال العمل").selectOption("other");
    await f.getByRole("checkbox", { name: /أوافق على استلام رسائل خاصة بالويبينار/ }).check();
    await f.getByRole("button", { name: "سجّل مجانًا واحجز مكانك" }).click();
    await expect(page.getByText("اكتب رقم موبايل صحيح", { exact: false })).toBeVisible();
    await f.getByLabel("رقم الموبايل", { exact: true }).fill("0551234567");
    await f.getByRole("button", { name: "سجّل مجانًا واحجز مكانك" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "التسجيل في الويبينار ده اتقفل" })).toBeVisible();
  });
});

test.describe("security", () => {
  test("admin webinars require sign-in; API rejects cross-origin and invalid input", async ({ page, request }) => {
    await page.goto("/admin/webinars");
    await expect(page).toHaveURL(/\/admin\/login/);
    const cross = await request.post("/api/webinar/register", { data: {}, headers: { origin: "https://evil.example" } });
    expect(cross.status()).toBe(403);
    const bad = await request.post("/api/webinar/register", { data: { email: "<script>@x" } });
    expect(bad.status()).toBe(422);
    expect(await bad.text()).not.toContain("<script>");
    const cron = await request.get("/api/cron/webinar-emails", { headers: { authorization: "Bearer wrong" } });
    expect([401, 503]).toContain(cron.status());
  });
});
