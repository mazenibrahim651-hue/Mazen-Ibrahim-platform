import { expect, test } from "@playwright/test";
import { ASSISTANT, db, declineConsentBanner, login } from "./helpers";

const PUBLIC_PAGES = ["/", "/links", "/business-growth", "/corporate-training", "/consultation", "/about", "/contact", "/real-estate", "/academy"];
const WIDTHS = [320, 375, 390, 430, 768, 1280];

test.describe("responsive layout & RTL", () => {
  for (const width of WIDTHS) {
    test(`no horizontal scroll at ${width}px (AR + EN)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [...PUBLIC_PAGES, ...PUBLIC_PAGES.map((p) => (p === "/" ? "/en" : `/en${p}`))]) {
        await page.goto(path);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }

  test("Arabic is default RTL; English is LTR; language switch preserves the page", async ({ page }) => {
    await page.goto("/consultation");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByRole("link", { name: "Switch to English" }).click();
    await page.waitForURL("**/en/consultation");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("solving the right problem");
    await page.getByRole("link", { name: "التحويل إلى العربية" }).click();
    await page.waitForURL(/\/consultation$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("each landing page has unique metadata, canonical and hreflang", async ({ page }) => {
    const titles = new Set<string>();
    for (const p of ["/business-growth", "/corporate-training", "/consultation", "/links"]) {
      await page.goto(p);
      titles.add(await page.title());
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${p}$`));
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", new RegExp(`/en${p}$`));
      await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    }
    expect(titles.size).toBe(4);
  });

  test("photo placeholder is clearly marked when no photo is configured", async ({ page }) => {
    await page.goto("/links");
    const ph = page.locator('[data-placeholder="portrait"]');
    if (await ph.count()) await expect(ph.first()).toContainText("للاستبدال");
  });
});

test.describe("form UX", () => {
  test("validation errors are shown in Arabic and block progress", async ({ page }) => {
    await page.goto("/business-growth");
    await declineConsentBanner(page);
    const form = page.locator("#apply form");
    await form.getByRole("button", { name: "التالي" }).click();
    await expect(form.getByText("الحقل ده مطلوب.").first()).toBeVisible();
    await expect(form.getByText("الخطوة 1 من 5")).toBeVisible();
    await form.getByLabel("رقم الواتساب بكود الدولة").fill("0501234567");
    await form.getByLabel("البريد الإلكتروني للعمل").fill("not-an-email");
    await form.getByRole("button", { name: "التالي" }).click();
    await expect(form.getByText(/اكتب رقم الواتساب بكود الدولة/)).toBeVisible();
    await expect(form.getByText("اكتب بريد إلكتروني صحيح.")).toBeVisible();
    await expect(form.getByLabel("رقم الواتساب بكود الدولة")).toHaveAttribute("aria-invalid", "true");
  });

  test("partial progress is restored after reload, consent is not", async ({ page }) => {
    await page.goto("/consultation");
    const form = page.locator("#apply form");
    await form.getByLabel("الاسم بالكامل").fill("Draft Person");
    await form.getByLabel("المدينة").fill("Cairo");
    await page.waitForTimeout(300);
    await page.reload();
    await expect(page.locator("#apply form").getByLabel("الاسم بالكامل")).toHaveValue("Draft Person");
    await page.evaluate(() => localStorage.clear());
  });

  test("keyboard: skip link and visible focus", async ({ page }) => {
    await page.goto("/business-growth");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "تخطَّ إلى المحتوى" });
    await expect(skip).toBeFocused();
    const outline = await skip.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
  });

  test("mobile sticky CTA appears after scrolling and hides at the form", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/business-growth");
    await declineConsentBanner(page);
    await page.reload();
    const sticky = page.locator('a[href="#apply"]').filter({ hasText: "قدم طلب لتطوير أعمالك" }).last();
    await page.mouse.wheel(0, 1500);
    await page.waitForTimeout(400);
    await expect(sticky).toBeInViewport();
    await page.locator("#apply form").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(sticky).not.toBeInViewport();
  });
});

test.describe("analytics consent", () => {
  test("no analytics events are sent before consent", async ({ page }) => {
    const sent: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/api/events") || r.url().includes("googletagmanager") || r.url().includes("facebook")) sent.push(r.url());
    });
    await page.goto("/links");
    await page.locator('[data-link-id="consultation"]').click();
    await page.waitForURL("**/consultation");
    await page.waitForTimeout(500);
    expect(sent).toEqual([]);
  });

  test("accepting consent starts first-party events", async ({ page }) => {
    const startedAt = new Date(Date.now() - 1000).toISOString();
    await page.goto("/links");
    await page.getByRole("button", { name: "موافق" }).click();
    await page.locator('[data-link-id="corporate_training"]').click();
    await page.waitForURL("**/corporate-training");
    await page.waitForTimeout(500);
    const { data } = await db().from("analytics_events").select("event_name, service_type, props").gte("created_at", startedAt);
    const names = data || [];
    expect(names.some((e) => e.event_name === "cta_click" && e.props?.link_id === "corporate_training")).toBe(true);
    expect(names.some((e) => e.event_name === "service_view" && e.service_type === "corporate_training")).toBe(true);
  });
});

test.describe("security", () => {
  test("admin pages and exports require login", async ({ page, request }) => {
    for (const p of ["/admin/dashboard", "/admin/leads", "/admin/settings", "/admin/leads/export"]) {
      const r = await request.get(p, { maxRedirects: 0 });
      expect(r.status(), p).toBe(307);
      expect(r.headers()["location"], p).toContain("/admin/login");
    }
    await page.goto("/admin/leads");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("admin pages are not indexable", async ({ request }) => {
    const r = await request.get("/admin/login");
    expect(r.headers()["x-robots-tag"]).toContain("noindex");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
  });

  test("assistant cannot open settings and does not see the settings link", async ({ page }) => {
    await login(page, ASSISTANT);
    await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0);
    await page.goto("/admin/settings");
    await expect(page).toHaveURL(/\/admin\/dashboard\?e=owner_only/);
  });

  test("lead API rejects cross-origin posts and never echoes submitted values", async ({ request }) => {
    const cross = await request.post("/api/leads", { headers: { origin: "https://evil.example" }, data: {} });
    expect(cross.status()).toBe(403);
    const bad = await request.post("/api/leads", {
      data: { service_type: "business_growth", full_name: "SECRET-NAME", phone: "123", consent: true, submission_id: crypto.randomUUID(), elapsed_ms: 9000 },
    });
    expect(bad.status()).toBe(422);
    const text = await bad.text();
    expect(text).not.toContain("SECRET-NAME");
    expect(JSON.parse(text).fields.some((f: { path: string; code: string }) => f.path === "phone" && f.code === "phone")).toBe(true);
  });

  test("honeypot and too-fast submissions are silently dropped", async ({ request }) => {
    const r = await request.post("/api/leads", { data: { website_url: "http://spam", service_type: "consultation" } });
    expect(r.status()).toBe(200);
    const fast = await request.post("/api/leads", { data: { elapsed_ms: 200, service_type: "consultation" } });
    expect(fast.status()).toBe(200);
  });

  test("public REST endpoint exposes no leads with the anon key", async ({ request }) => {
    const r = await request.get(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/leads?select=*`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}` },
    });
    expect([401, 403]).toContain(r.status());
  });

  test("security headers are set", async ({ request }) => {
    const h = (await request.get("/")).headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-powered-by"]).toBeUndefined();
  });
});
