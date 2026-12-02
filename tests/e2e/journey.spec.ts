import { expect, test } from "@playwright/test";
import { ASSISTANT, OWNER, acceptConsent, db, fillBusinessForm, login, uniquePhone } from "./helpers";

test.describe.configure({ mode: "serial" });

const phone = uniquePhone();
const name = `اختبار رحلة ${Date.now()}`;
const email = `journey-${Date.now()}@example.test`;

test("owner configures WhatsApp number in settings", async ({ page }) => {
  await login(page, OWNER);
  await page.goto("/admin/settings");
  await page.getByLabel("WhatsApp number").fill("+966 50 000 0000");
  await page.getByLabel("Instagram").fill("https://www.instagram.com/placeholder-account");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  const { data } = await db().from("site_settings").select("value").eq("key", "whatsapp_number").single();
  expect(data?.value).toBe("966500000000");
});

test("full journey: Instagram link → landing page → application → database → admin follow-up", async ({ page }) => {
  // 1) Arrive from Instagram with UTM parameters
  await page.goto("/links?utm_source=instagram&utm_medium=social&utm_campaign=e2e");
  await acceptConsent(page);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const links = page.locator("[data-link-id]");
  await expect(links).toHaveCount(5);
  const wa = page.getByRole("link", { name: "تواصل على واتساب" });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/966500000000\?text=/);

  // Analytics events are verified from the first-party event store below.
  const startedAt = new Date(Date.now() - 2000).toISOString();

  // 2) Landing page
  await page.locator('[data-link-id="business_growth"]').click();
  await page.waitForURL("**/business-growth");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("مش كل مشكلة في المبيعات");

  // 3) Application form (5 steps)
  await page.locator("#apply").scrollIntoViewIfNeeded();
  await page.waitForTimeout(3200); // human-like fill time (bot timing check is 3s)
  await fillBusinessForm(page, { name, phone, email });
  await expect(page.getByText("الخطوة 5 من 5")).toBeVisible();
  await page.getByLabel(/أوافق على استخدام بياناتي/).check();
  await page.getByRole("button", { name: "إرسال الطلب" }).click();

  // 4) Thank-you page
  await page.waitForURL("**/thank-you?service=business_growth");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("تم استلام طلبك بنجاح.");
  await expect(page.getByText("سيقوم فريقنا بمراجعة البيانات والتواصل معك.")).toBeVisible();

  // 5) Database insertion with attribution and score
  const { data: lead } = await db().from("leads").select("*").eq("phone", phone).single();
  expect(lead).toBeTruthy();
  expect(lead.service_type).toBe("business_growth");
  expect(lead.source).toBe("instagram");
  expect(lead.utm_campaign).toBe("e2e");
  expect(lead.status).toBe("new");
  expect(lead.lead_score).toBeGreaterThanOrEqual(75);
  expect(lead.priority).toBe("high");
  expect(lead.consent_at).toBeTruthy();
  expect(lead.main_challenges).toEqual(["low_conversion", "no_system"]);

  // Analytics: every expected event was recorded, with attribution and without personal data
  await page.waitForTimeout(500);
  const { data: evRows } = await db().from("analytics_events").select("*").gte("created_at", startedAt);
  expect(evRows?.length).toBeGreaterThan(0);
  const dump = JSON.stringify(evRows);
  expect(dump).not.toContain(phone.slice(1));
  expect(dump).not.toContain(email);
  expect(dump).not.toContain("اختبار رحلة");
  expect(evRows!.some((e) => e.event_name === "generate_lead" && e.source === "instagram" && e.utm_campaign === "e2e")).toBe(true);
  const events = evRows!.map((e) => e.event_name);
  for (const e of ["page_view", "service_view", "cta_click", "form_start", "form_step_completed", "generate_lead", "application_submitted"]) {
    expect(events, e).toContain(e);
  }

  // 6) Assistant manages the lead in the admin
  await page.context().clearCookies();
  await login(page, ASSISTANT);
  await page.goto(`/admin/leads?q=${encodeURIComponent(phone)}`);
  await expect(page.getByRole("link", { name })).toBeVisible();
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByRole("link", { name: /WhatsApp/ }).first()).toHaveAttribute("href", new RegExp(`^https://wa.me/${phone.slice(1)}`));

  await page.getByLabel("Status").selectOption("contacted");
  await page.getByLabel("Next follow-up").fill("2030-01-15T10:30");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");

  await page.getByPlaceholder(/Internal note/).fill("اتصلت بالعميل، هيبعت بيانات المبيعات.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("اتصلت بالعميل، هيبعت بيانات المبيعات.")).toBeVisible();
  await expect(page.getByText("Status: New → Contacted")).toBeVisible();

  const { data: after } = await db().from("leads").select("status, next_follow_up, last_contacted_at").eq("id", lead.id).single();
  expect(after?.status).toBe("contacted");
  expect(after?.next_follow_up).toBeTruthy();
  expect(after?.last_contacted_at).toBeTruthy();
  const { data: acts } = await db().from("lead_activities").select("type").eq("lead_id", lead.id);
  expect(acts?.map((a) => a.type).sort()).toEqual(["created", "follow_up_set", "note", "status_change"]);
});

test("duplicate submission is not stored twice", async ({ request }) => {
  const body = {
    service_type: "consultation",
    full_name: "Dup Test",
    phone,
    email: "dup@example.test",
    country: "SA",
    city: "Jeddah",
    role: "owner",
    decision_authority: "self",
    main_challenges: ["pricing"],
    start_timeline: "1m",
    challenge_description: "Pricing question",
    consent: true,
    lang: "en",
    elapsed_ms: 10000,
    attribution: { source: "direct" },
  };
  const id1 = crypto.randomUUID();
  const r1 = await request.post("/api/leads", { data: { ...body, submission_id: id1 } });
  expect(r1.status()).toBe(201);
  // Same submission id (double click / retry)
  const r2 = await request.post("/api/leads", { data: { ...body, submission_id: id1 } });
  expect((await r2.json()).duplicate).toBe(true);
  // Same phone + service within 24h, new submission id
  const r3 = await request.post("/api/leads", { data: { ...body, submission_id: crypto.randomUUID() } });
  expect((await r3.json()).duplicate).toBe(true);
  const { count } = await db().from("leads").select("id", { count: "exact", head: true }).eq("phone", phone).eq("service_type", "consultation");
  expect(count).toBe(1);
});
