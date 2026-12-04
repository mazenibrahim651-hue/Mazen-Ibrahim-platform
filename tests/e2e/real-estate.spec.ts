import { expect, test } from "@playwright/test";
import { OWNER, db, declineConsentBanner, login, uniquePhone } from "./helpers";

test("real estate: Saudi-market investor applies; options follow the market; CRM shows segment and market", async ({ page }) => {
  const phone = uniquePhone();
  await page.goto("/real-estate");
  await declineConsentBanner(page);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "بنخدم كل مشتري ومستثمر، أيًا كانت جنسيته." })).toBeVisible();

  const form = page.locator("#apply form");
  await page.waitForTimeout(3200); // bot timing check is 3s
  await form.getByLabel("الاسم بالكامل", { exact: true }).fill("مستثمر اختبار");
  await form.getByLabel("رقم الواتساب بكود الدولة", { exact: true }).fill(phone);
  await form.getByLabel("دولة الإقامة", { exact: true }).selectOption("SA");
  await form.getByLabel("أقرب وصف ليك", { exact: true }).selectOption("investor");
  await form.getByRole("button", { name: "التالي" }).click();

  // Egypt market → only Egyptian locations and EGP budgets
  await form.getByLabel("السوق العقاري المستهدف", { exact: true }).selectOption("egypt");
  const loc = form.getByLabel("المنطقة المفضلة", { exact: true });
  await expect(loc.locator('option[value="riyadh"]')).toHaveCount(0);
  await loc.selectOption("new_cairo");
  // Switch to Saudi → Egyptian choice is cleared, Saudi options appear
  await form.getByLabel("السوق العقاري المستهدف", { exact: true }).selectOption("saudi");
  await expect(loc).toHaveValue("");
  await expect(loc.locator('option[value="new_cairo"]')).toHaveCount(0);
  await loc.selectOption("riyadh");
  const budget = form.getByLabel("الميزانية", { exact: true });
  await expect(budget.locator("option:not([value=''])")).toHaveText([
    "أقل من ٥٠٠ ألف ريال",
    "من ٥٠٠ ألف لأقل من ١ مليون ريال",
    "من ١ مليون لأقل من ٢ مليون ريال",
    "من ٢ إلى ٤ مليون ريال",
    "أكثر من ٤ مليون ريال",
    "الميزانية لسه مش محددة",
  ]);
  await form.getByLabel("الميزانية", { exact: true }).selectOption("sar_2-4m");
  await form.getByLabel("هدف الشراء", { exact: true }).selectOption("rental");
  await form.getByLabel("كاش", { exact: true }).check();
  await form.getByLabel("توقيت الشراء", { exact: true }).selectOption("3m");
  await form.getByRole("button", { name: "التالي" }).click();
  await page.getByLabel(/أوافق على استخدام بياناتي/).check();
  await page.getByRole("button", { name: "إرسال الطلب" }).click();
  await page.waitForURL("**/thank-you?service=real_estate");

  const { data: lead } = await db().from("leads").select("*").eq("phone", phone).single();
  expect(lead.service_type).toBe("real_estate");
  expect(lead.budget_range).toBe("sar_2-4m");
  expect(lead.metadata.real_estate).toMatchObject({ buyer_segment: "investor", target_market: "saudi", preferred_location: "riyadh" });
  expect(lead.lead_score).toBe(100);

  await login(page, OWNER);
  await page.goto(`/admin/leads/${lead.id}`);
  await expect(page.getByText("Real estate investor")).toBeVisible();
  await expect(page.getByText("Saudi Arabia · Riyadh")).toBeVisible();
  await expect(page.getByText("SAR 2 million to 4 million")).toBeVisible();

  await db().from("leads").delete().eq("id", lead.id);
});
