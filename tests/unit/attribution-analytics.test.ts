import { describe, expect, it } from "vitest";
import { classifySource } from "@/lib/attribution";
import { EVENTS, sanitizeProps } from "@/lib/analytics";
import { csvCell, safeSearch } from "@/lib/admin/leads";
import { rateLimit } from "@/lib/rate-limit";
import { whatsappLink } from "@/lib/whatsapp";
import { basePath, localePath } from "@/lib/i18n";

describe("traffic source classification", () => {
  it.each([
    [{ utmSource: "instagram" }, "instagram"],
    [{ utmSource: "ig" }, "instagram"],
    [{ utmSource: "tiktok" }, "tiktok"],
    [{ utmSource: "linkedin" }, "linkedin"],
    [{ utmSource: "youtube" }, "youtube"],
    [{ utmSource: "whatsapp" }, "whatsapp"],
    [{ utmSource: "google" }, "google"],
    [{ utmSource: "newsletter" }, "referral"],
    [{ referrer: "https://l.instagram.com/?u=x" }, "instagram"],
    [{ referrer: "https://www.google.com/" }, "google"],
    [{ referrer: "https://some-blog.com/post" }, "referral"],
    [{ referrer: "https://mysite.com/a", ownHost: "mysite.com" }, "direct"],
    [{ userAgent: "Mozilla/5.0 (iPhone) Instagram 300.0" }, "instagram"],
    [{ userAgent: "Mozilla/5.0 musical_ly_2023" }, "tiktok"],
    [{}, "direct"],
  ])("%j → %s", (input, expected) => {
    expect(classifySource(input)).toBe(expected);
  });
});

describe("analytics privacy", () => {
  it("tracks exactly the specified event names", () => {
    expect([...EVENTS].sort()).toEqual(
      ["application_submitted", "cta_click", "form_start", "form_step_completed", "generate_lead", "page_view", "service_view", "whatsapp_click"].sort(),
    );
  });
  it("drops non-allow-listed keys and anything that looks like PII", () => {
    const out = sanitizeProps({
      service_type: "business_growth",
      full_name: "Secret Person",
      email: "a@b.com",
      phone: "+966501234567",
      cta: "contact me at a@b.com",
      link_id: "+966 50 123 4567",
      step: 2,
    });
    expect(out).toEqual({ service_type: "business_growth", step: 2 });
  });
});

describe("admin helpers", () => {
  it("neutralises CSV formula injection", () => {
    expect(csvCell("=HYPERLINK(\"x\")")).toBe("\"'=HYPERLINK(\"\"x\"\")\"");
    expect(csvCell("+1")).toBe("\"'+1\"");
    expect(csvCell("normal")).toBe("\"normal\"");
    expect(csvCell(null)).toBe("\"\"");
  });
  it("strips PostgREST filter syntax from search", () => {
    expect(safeSearch("a,b),or(id.eq.1")).not.toMatch(/[,()]/);
  });
});

describe("misc", () => {
  it("rate limiter blocks after the limit within a window", () => {
    const key = `t:${Math.random()}`;
    const now = 1_000_000;
    expect(rateLimit(key, 2, 1000, now)).toBe(true);
    expect(rateLimit(key, 2, 1000, now)).toBe(true);
    expect(rateLimit(key, 2, 1000, now)).toBe(false);
    expect(rateLimit(key, 2, 1000, now + 1001)).toBe(true);
  });
  it("builds WhatsApp links only for valid numbers", () => {
    expect(whatsappLink("", "hi")).toBeNull();
    expect(whatsappLink("123")).toBeNull();
    expect(whatsappLink("+966 50 123 4567", "مرحبا")).toBe("https://wa.me/966501234567?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7");
  });
  it("maps locale paths", () => {
    expect(localePath("/links", "en")).toBe("/en/links");
    expect(localePath("/", "en")).toBe("/en");
    expect(localePath("/links", "ar")).toBe("/links");
    expect(basePath("/en/links")).toBe("/links");
    expect(basePath("/en")).toBe("/");
  });
});
