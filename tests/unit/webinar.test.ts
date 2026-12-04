import { describe, expect, it } from "vitest";
import { segmentFor, offerPrices, readOfferConfig, DEFAULT_OFFERS, formatMoney } from "@/lib/webinar/segment";
import { clientCrossFieldIssues, clientFormSchema, composePhone, isPlausibleMobile, normalizeEmail, registrationSchema } from "@/lib/webinar/validation";
import { formatClock, formatEventDate, googleCalendarUrl, isoToZoned, scheduleLine, zonedToIso } from "@/lib/webinar/time";
import { dueKinds, mayIncludeOffer, shouldRetry } from "@/lib/webinar/email/schedule";
import { buildEmail, escapeHtml, firstName, type EmailContext } from "@/lib/webinar/email/templates";
import { pickFeatured, isRegistrationOpen, PREVIEW_WEBINAR, type PublicWebinar } from "@/lib/webinar/data";
import { unsubscribeToken, verifyUnsubscribeToken, verifyCronSecret, emailConfig } from "@/lib/webinar/email/provider";
import { filterRegistrations, parseEmailList, type RegRow } from "@/lib/admin/webinars";

const START = "2026-12-19T18:00:00.000Z"; // 9 PM Riyadh / 8 PM Cairo
const H = 3600_000;

const base = {
  webinar_id: "6f1c1b5e-3b0e-4f6f-9a59-2d2b0b5a4c11",
  full_name: "  Mazen   Ibrahim ",
  email: " Test.User@Example.COM ",
  phone: "+966 50 123 4567",
  whatsapp_same: true,
  country: "SA",
  professional_category: "sales_professional",
  job_title: "Account Executive",
  industry: "technology",
  consent_event: true,
  consent_marketing: false,
  submission_id: "a3bb189e-8bf9-4888-9912-ace4e6543002",
  lang: "ar",
};

describe("segmentation", () => {
  it("maps every professional category to the specified segment and program", () => {
    expect(segmentFor("business_owner")).toEqual({ segment: "corporate", recommendedProgram: "corporate_annual", priority: "high" });
    expect(segmentFor("sales_manager")).toEqual({ segment: "manager", recommendedProgram: "corporate_or_individual", priority: "medium" });
    for (const c of ["sales_professional", "freelancer", "aspiring"] as const) {
      expect(segmentFor(c)).toMatchObject({ segment: "individual", recommendedProgram: "individual_annual" });
    }
  });

  it("prices: USD primary, SAR for Saudi residents, both programs for managers", () => {
    expect(offerPrices("corporate_annual", "EG", DEFAULT_OFFERS)).toEqual([{ program: "corporate", amount: 1600, currency: "USD" }]);
    expect(offerPrices("corporate_annual", "SA", DEFAULT_OFFERS)).toEqual([{ program: "corporate", amount: 5990, currency: "SAR" }]);
    expect(offerPrices("individual_annual", "AE", DEFAULT_OFFERS)).toEqual([{ program: "individual", amount: 480, currency: "USD" }]);
    expect(offerPrices("individual_annual", "SA", DEFAULT_OFFERS)).toEqual([{ program: "individual", amount: 1800, currency: "SAR" }]);
    expect(offerPrices("corporate_or_individual", "QA", DEFAULT_OFFERS).map((p) => p.program)).toEqual(["corporate", "individual"]);
    expect(formatMoney({ amount: 1600, currency: "USD" }, "en")).toBe("USD 1,600");
    expect(formatMoney({ amount: 5990, currency: "SAR" }, "ar")).toBe("5,990 ريال سعودي");
  });

  it("reads owner-edited offer config with safe fallbacks", () => {
    expect(readOfferConfig({ corporate: { usd: 2000, sar: "x" } })).toEqual({ corporate: { usd: 2000, sar: 5990 }, individual: DEFAULT_OFFERS.individual });
    expect(readOfferConfig(null)).toEqual(DEFAULT_OFFERS);
  });
});

describe("contact normalisation", () => {
  it("normalises emails for duplicate detection (case, Gmail dots and +tags)", () => {
    expect(normalizeEmail(" Ali@Example.com ")).toBe("ali@example.com");
    expect(normalizeEmail("M.a.Zen+webinar@Gmail.com")).toBe("mazen@gmail.com");
    expect(normalizeEmail("mazen@googlemail.com")).toBe("mazen@gmail.com");
    expect(normalizeEmail("first.last+x@company.com")).toBe("first.last+x@company.com");
  });

  it("composes international numbers from dial code + national number", () => {
    expect(composePhone("966", "0501234567")).toBe("+966501234567");
    expect(composePhone("20", "01012345678")).toBe("+201012345678");
    expect(composePhone("966", "+20 101 234 5678")).toBe("+201012345678"); // typed full number wins
    expect(composePhone("966", "00201012345678")).toBe("+201012345678");
    expect(composePhone("966", "966501234567")).toBe("+966501234567"); // pasted with code, no +
    expect(composePhone("966", "٠٥٠١٢٣٤٥٦٧")).toBe("+966501234567"); // Arabic-Indic digits
    expect(composePhone("", "447911123456")).toBe("+447911123456");
  });

  it("requires mobile (WhatsApp-capable) numbers for known GCC/Egypt codes", () => {
    expect(isPlausibleMobile("+966501234567")).toBe(true);
    expect(isPlausibleMobile("+966112345678")).toBe(false); // Riyadh landline
    expect(isPlausibleMobile("+201012345678")).toBe(true);
    expect(isPlausibleMobile("+20223456789")).toBe(false); // Cairo landline
    expect(isPlausibleMobile("+971501234567")).toBe(true);
    expect(isPlausibleMobile("+97455123456")).toBe(true);
    expect(isPlausibleMobile("+447911123456")).toBe(true); // unknown code: E.164 only
    expect(isPlausibleMobile("+9665")).toBe(false);
  });
});

describe("registration schema (server)", () => {
  it("accepts an individual and normalises fields", () => {
    const r = registrationSchema.safeParse(base);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.full_name).toBe("Mazen   Ibrahim");
    expect(r.data.email).toBe("test.user@example.com");
    expect(r.data.phone).toBe("+966501234567");
    expect(r.data.whatsapp).toBe("+966501234567"); // same as phone
    expect(r.data.company_name).toBe("");
  });

  it("requires company name and team size for owners and managers", () => {
    for (const c of ["business_owner", "sales_manager"]) {
      const r = registrationSchema.safeParse({ ...base, professional_category: c });
      expect(r.success).toBe(false);
      if (r.success) continue;
      const paths = r.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("company_name");
      expect(paths).toContain("team_size");
      expect(registrationSchema.safeParse({ ...base, professional_category: c, company_name: "Acme", team_size: "6-15" }).success).toBe(true);
    }
  });

  it("drops company fields that do not apply (individuals)", () => {
    const r = registrationSchema.safeParse({ ...base, company_name: "Ignored Co", team_size: "1-5" });
    expect(r.success && r.data.company_name === "" && r.data.team_size === "").toBe(true);
  });

  it("requires a valid separate WhatsApp number when not the same", () => {
    expect(registrationSchema.safeParse({ ...base, whatsapp_same: false, whatsapp: "" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, whatsapp_same: false, whatsapp: "+966112345678" }).success).toBe(false);
    const ok = registrationSchema.safeParse({ ...base, whatsapp_same: false, whatsapp: "+20 101 234 5678" });
    expect(ok.success && ok.data.whatsapp === "+201012345678").toBe(true);
  });

  it("requires event consent; marketing consent is optional and separate", () => {
    expect(registrationSchema.safeParse({ ...base, consent_event: false }).success).toBe(false);
    const r = registrationSchema.safeParse({ ...base, consent_marketing: true });
    expect(r.success && r.data.consent_marketing).toBe(true);
  });

  it("accepts beginners with 'Not working yet'", () => {
    expect(registrationSchema.safeParse({ ...base, professional_category: "aspiring", industry: "not_working", job_title: "Student" }).success).toBe(true);
  });

  it("rejects unknown options, bad emails and bad phones", () => {
    expect(registrationSchema.safeParse({ ...base, professional_category: "ceo" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, industry: "space" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, email: "not-an-email" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, phone: "12345" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...base, full_name: "" }).success).toBe(false);
  });
});

describe("client form schema", () => {
  const form = {
    full_name: "Sara Ali",
    email: "sara@example.com",
    phone_dial: "20",
    phone_local: "01012345678",
    whatsapp_same: true,
    wa_dial: "966",
    wa_local: "",
    country: "EG",
    professional_category: "freelancer",
    job_title: "Consultant",
    industry: "professional_services",
    company_name: "",
    team_size: "",
    consent_event: true,
    consent_marketing: false,
  };
  it("validates the split phone inputs and conditional fields", () => {
    expect(clientFormSchema.safeParse(form).success).toBe(true);
    expect(clientFormSchema.safeParse({ ...form, phone_local: "0223456789" }).success).toBe(false);
    expect(clientFormSchema.safeParse({ ...form, whatsapp_same: false }).success).toBe(false);
    expect(clientFormSchema.safeParse({ ...form, whatsapp_same: false, wa_local: "501234567" }).success).toBe(true);
    expect(clientFormSchema.safeParse({ ...form, professional_category: "business_owner" }).success).toBe(false);
    expect(clientFormSchema.safeParse({ ...form, professional_category: "business_owner", company_name: "X", team_size: "none" }).success).toBe(true);
    expect(clientFormSchema.safeParse({ ...form, consent_event: false }).success).toBe(false);
  });

  it("reports cross-field problems even while other fields are still empty", () => {
    const issues = clientCrossFieldIssues({ phone_dial: "966", phone_local: "0112345678", whatsapp_same: false, wa_local: "", professional_category: "sales_manager" });
    expect(issues.map((i) => `${i.path}:${i.message}`)).toEqual(["phone_local:mobile", "wa_local:required", "company_name:required", "team_size:choose"]);
    expect(clientCrossFieldIssues(form)).toEqual([]);
  });
});

describe("time zones", () => {
  it("stores 9 PM Riyadh as 18:00 UTC and shows 8 PM in Egypt", () => {
    expect(zonedToIso("2026-12-19", "21:00", "Asia/Riyadh")).toBe(START);
    expect(isoToZoned(START, "Asia/Riyadh")).toEqual({ date: "2026-12-19", time: "21:00" });
    expect(formatClock(START, "Asia/Riyadh", "en")).toBe("9 PM");
    expect(formatClock(START, "Africa/Cairo", "en")).toBe("8 PM");
    expect(formatClock(START, "Africa/Cairo", "ar")).toBe("8 مساءً");
    expect(formatEventDate(START, "Asia/Riyadh", "en")).toBe("Saturday, December 19, 2026");
    expect(formatEventDate(START, "Asia/Riyadh", "ar")).toBe("السبت 19 ديسمبر 2026");
    expect(scheduleLine(START, "ar")).toBe("9 مساءً بتوقيت السعودية · 8 مساءً بتوقيت مصر");
  });

  it("follows Egypt's summer time automatically", () => {
    const summer = zonedToIso("2027-07-15", "21:00", "Asia/Riyadh")!;
    expect(formatClock(summer, "Africa/Cairo", "en")).toBe("9 PM"); // Egypt is UTC+3 in summer
  });

  it("handles the late-night date rollover", () => {
    expect(zonedToIso("2026-12-20", "01:30", "Asia/Riyadh")).toBe("2026-12-19T22:30:00.000Z");
    expect(formatClock("2026-12-19T22:30:00.000Z", "Asia/Riyadh", "en")).toBe("1:30 AM");
  });

  it("builds a Google Calendar link with UTC times", () => {
    const u = new URL(googleCalendarUrl({ title: "Webinar", startsAt: START, durationMinutes: 90 }));
    expect(u.searchParams.get("dates")).toBe("20261219T180000Z/20261219T193000Z");
  });
});

describe("email schedule", () => {
  const at = (offsetH: number) => new Date(new Date(START).getTime() + offsetH * H);
  const reg = (offsetH: number) => new Date(new Date(START).getTime() + offsetH * H).toISOString();
  const k = (now: number, opts: Partial<Parameters<typeof dueKinds>[0]> = {}) =>
    dueKinds({ now: at(now), startsAt: START, durationMinutes: 90, hasMeetingUrl: true, followupEnabled: true, registeredAt: reg(-72), ...opts });

  it("confirmation is due until the webinar ends", () => {
    expect(k(-100)).toContain("confirmation");
    expect(k(1)).toContain("confirmation");
    expect(k(1.6)).not.toContain("confirmation");
  });

  it("24h reminder: T-24h..T-1h, only for earlier registrants, only with a meeting URL", () => {
    expect(k(-25)).not.toContain("reminder_24h");
    expect(k(-23.9)).toContain("reminder_24h");
    expect(k(-0.9)).not.toContain("reminder_24h");
    expect(k(-20, { registeredAt: reg(-22) })).not.toContain("reminder_24h");
    expect(k(-20, { hasMeetingUrl: false })).not.toContain("reminder_24h");
  });

  it("1h reminder: T-1h..T+30min, only with a meeting URL", () => {
    expect(k(-1.1)).not.toContain("reminder_1h");
    expect(k(-0.5)).toContain("reminder_1h");
    expect(k(0.4)).toContain("reminder_1h");
    expect(k(0.6)).not.toContain("reminder_1h");
    expect(k(-0.5, { hasMeetingUrl: false })).not.toContain("reminder_1h");
    expect(k(-0.5, { registeredAt: reg(-0.6) })).not.toContain("reminder_1h");
  });

  it("follow-up only when enabled, from end+1h for 7 days", () => {
    expect(k(2)).not.toContain("follow_up"); // end is +1.5h; due from +2.5h
    expect(k(3)).toContain("follow_up");
    expect(k(3, { followupEnabled: false })).not.toContain("follow_up");
    expect(k(24 * 7 + 1)).not.toContain("follow_up");
  });

  it("offers require marketing consent AND the owner switch", () => {
    expect(mayIncludeOffer({ consentMarketing: true, offersEnabled: true })).toBe(true);
    expect(mayIncludeOffer({ consentMarketing: false, offersEnabled: true })).toBe(false);
    expect(mayIncludeOffer({ consentMarketing: true, offersEnabled: false })).toBe(false);
  });

  it("retries failed sends with backoff, never re-sends sent emails", () => {
    const now = new Date();
    const old = new Date(now.getTime() - 20 * 60_000).toISOString();
    const fresh = new Date(now.getTime() - 60_000).toISOString();
    expect(shouldRetry({ status: "sent", attempts: 1, updated_at: old }, now)).toBe(false);
    expect(shouldRetry({ status: "failed", attempts: 1, updated_at: old }, now)).toBe(true);
    expect(shouldRetry({ status: "failed", attempts: 1, updated_at: fresh }, now)).toBe(false);
    expect(shouldRetry({ status: "failed", attempts: 3, updated_at: old }, now)).toBe(false);
    expect(shouldRetry({ status: "sending", attempts: 1, updated_at: old }, now)).toBe(true);
  });
});

describe("email templates", () => {
  const ctx = (over: Partial<EmailContext> = {}): EmailContext => ({
    lang: "ar",
    fullName: "أحمد محمد",
    webinar: { title: "ليه المبيعات بتقل؟", startsAt: START, timezone: "Asia/Riyadh", durationMinutes: 90 },
    meetingUrl: null,
    calendarUrl: "https://calendar.google.com/x",
    offer: null,
    unsubscribeUrl: null,
    ...over,
  });

  it("personalises with the first name and never invents a meeting link", () => {
    const e = buildEmail("confirmation", ctx());
    expect(e.subject).toContain("تم تسجيلك");
    expect(e.text).toContain("أهلًا أحمد،");
    expect(e.text).toContain("هنبعتلك رابط الحضور");
    expect(e.html).not.toMatch(/zoom|meet\.google/i);
    expect(e.html).toContain('dir="rtl"');
    expect(e.text).toContain("9 مساءً بتوقيت السعودية · 8 مساءً بتوقيت مصر");
  });

  it("includes the configured meeting link", () => {
    const e = buildEmail("reminder_1h", ctx({ lang: "en", fullName: "Sara Ali", meetingUrl: "https://zoom.us/j/123" }));
    expect(e.subject).toBe("Starting in 1 hour: ليه المبيعات بتقل؟");
    expect(e.html).toContain("https://zoom.us/j/123");
    expect(e.text).toContain("Hi Sara,");
  });

  it("follow-up without consent contains no price or offer", () => {
    const e = buildEmail("follow_up", ctx());
    expect(e.text).not.toMatch(/ريال|دولار|USD|SAR|1,600|480/);
  });

  it("follow-up with consent shows the right currency and an unsubscribe link", () => {
    const e = buildEmail(
      "follow_up",
      ctx({
        offer: { program: "corporate_annual", prices: offerPrices("corporate_annual", "SA", DEFAULT_OFFERS), programUrl: "https://x/ct", corporateUrl: "https://x/ct", individualUrl: "https://x/a" },
        unsubscribeUrl: "https://x/unsub",
      }),
    );
    expect(e.text).toContain("5,990 ريال سعودي");
    expect(e.html).toContain("https://x/unsub");
  });

  it("escapes user-provided text", () => {
    expect(escapeHtml(`<script>"x"</script>`)).toBe("&lt;script&gt;&quot;x&quot;&lt;/script&gt;");
    const e = buildEmail("confirmation", ctx({ fullName: "<img src=x onerror=alert(1)>" }));
    expect(e.html).not.toContain("<img src=x");
    expect(firstName("  ")).toBe("");
  });
});

describe("featured webinar selection", () => {
  const w = (o: Partial<PublicWebinar>): PublicWebinar => ({ ...PREVIEW_WEBINAR, ...o });
  const now = new Date("2026-12-10T00:00:00Z").getTime();
  it("prefers the next open webinar, then upcoming closed, then the latest past one", () => {
    const past = w({ id: "p", starts_at: "2026-11-01T18:00:00Z" });
    const open = w({ id: "o", starts_at: "2026-12-19T18:00:00Z" });
    const laterOpen = w({ id: "l", starts_at: "2027-01-19T18:00:00Z" });
    const closed = w({ id: "c", starts_at: "2026-12-12T18:00:00Z", registration_status: "closed" });
    expect(pickFeatured([past, laterOpen, open, closed], now)?.id).toBe("o");
    expect(pickFeatured([past, closed], now)?.id).toBe("c");
    expect(pickFeatured([past], now)?.id).toBe("p");
    expect(pickFeatured([], now)).toBeNull();
  });
  it("closes registration when the webinar ends or is closed", () => {
    expect(isRegistrationOpen(PREVIEW_WEBINAR, new Date("2026-12-19T19:00:00Z").getTime())).toBe(true);
    expect(isRegistrationOpen(PREVIEW_WEBINAR, new Date("2026-12-19T19:31:00Z").getTime())).toBe(false);
    expect(isRegistrationOpen({ ...PREVIEW_WEBINAR, registration_status: "closed" }, now)).toBe(false);
  });
});

describe("secrets and links", () => {
  it("signs and verifies unsubscribe tokens; rejects tampering", () => {
    process.env.EMAIL_LINK_SECRET = "unit-test-secret";
    const id = "6f1c1b5e-3b0e-4f6f-9a59-2d2b0b5a4c11";
    const t = unsubscribeToken(id)!;
    expect(verifyUnsubscribeToken(id, t)).toBe(true);
    expect(verifyUnsubscribeToken("6f1c1b5e-3b0e-4f6f-9a59-2d2b0b5a4c12", t)).toBe(false);
    expect(verifyUnsubscribeToken(id, t.replace(/.$/, t.endsWith("a") ? "b" : "a"))).toBe(false);
  });
  it("cron endpoint secret must match exactly", () => {
    delete process.env.CRON_SECRET;
    expect(verifyCronSecret("Bearer x")).toBe(false);
    process.env.CRON_SECRET = "s3cret";
    expect(verifyCronSecret("Bearer s3cret")).toBe(true);
    expect(verifyCronSecret("Bearer s3cre")).toBe(false);
    expect(verifyCronSecret(null)).toBe(false);
  });
  it("reports missing email configuration instead of pretending", () => {
    delete process.env.RESEND_API_KEY;
    process.env.EMAIL_FROM = "Mazen <webinar@example.com>";
    const c = emailConfig();
    expect(c.configured).toBe(false);
    expect(c.missing).toEqual(["RESEND_API_KEY"]);
    expect(c.senderDomain).toBe("example.com");
  });
});

describe("admin helpers", () => {
  it("parses pasted attendee emails (Zoom report) and normalises them", () => {
    expect(parseEmailList("A@x.com, b.c+zoom@gmail.com\nnot-an-email; a@x.com")).toEqual(["a@x.com", "bc@gmail.com"]);
  });
  it("filters registrations", () => {
    const r = (o: Partial<RegRow>): RegRow =>
      ({ id: "1", full_name: "Ali", email: "ali@x.com", phone: "+966501234567", whatsapp: "+966501234567", company_name: null, job_title: "AE", professional_category: "freelancer", country: "SA", industry: "retail", source: "instagram", attendance_status: "unknown", consent_marketing: false, ...o }) as RegRow;
    const rows = [r({ id: "1" }), r({ id: "2", full_name: "Mona", country: "EG", consent_marketing: true, source: null })];
    expect(filterRegistrations(rows, { country: "EG" }, new Map()).map((x) => x.id)).toEqual(["2"]);
    expect(filterRegistrations(rows, { marketing: "yes" }, new Map()).map((x) => x.id)).toEqual(["2"]);
    expect(filterRegistrations(rows, { source: "direct" }, new Map()).map((x) => x.id)).toEqual(["2"]);
    expect(filterRegistrations(rows, { q: "1234567" }, new Map()).length).toBe(2);
    expect(filterRegistrations(rows, { email: "none" }, new Map()).length).toBe(2);
  });
});
