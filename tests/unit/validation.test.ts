import { describe, expect, it } from "vitest";
import { leadSubmissionSchema, normalizePhone, PHONE_RE } from "@/lib/validation";

const envelope = {
  consent: true,
  submission_id: "5f1d3c1e-8a3b-4c3e-9f2a-1b2c3d4e5f60",
  lang: "ar",
  attribution: { source: "instagram", utm_source: "ig" },
};

const business = {
  service_type: "business_growth",
  full_name: "  Test Owner ",
  phone: "00966 50 123 4567",
  email: "Owner@Example.COM ",
  country: "SA",
  city: "Riyadh",
  company_name: "Acme",
  company_website: "acme.com",
  industry: "manufacturing",
  years_in_business: "5-10",
  company_size: "51-200",
  sales_team_size: "4-10",
  role: "owner",
  decision_authority: "self",
  main_challenges: ["low_conversion", "no_system"],
  start_timeline: "1m",
  challenge_description: "Deals stall after the proposal stage.",
  ...envelope,
};

describe("phone normalisation", () => {
  it("converts 00 prefix, spaces, dashes and Arabic-Indic digits", () => {
    expect(normalizePhone("00966 50-123-4567")).toBe("+966501234567");
    expect(normalizePhone("+٢٠١٠٠١٢٣٤٥٦٧")).toBe("+201001234567");
    expect(normalizePhone(" (+971) 50 123 4567 ")).toBe("+971501234567");
  });
  it("accepts valid E.164 and rejects local formats", () => {
    expect(PHONE_RE.test("+966501234567")).toBe(true);
    expect(PHONE_RE.test("0501234567")).toBe(false);
    expect(PHONE_RE.test("+12")).toBe(false);
    expect(PHONE_RE.test("+0123456789")).toBe(false);
  });
});

describe("lead submission schema", () => {
  it("accepts a valid business lead and normalises fields", () => {
    const r = leadSubmissionSchema.safeParse(business);
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data.phone).toBe("+966501234567");
    expect("email" in r.data && r.data.email).toBe("owner@example.com");
    expect(r.data.full_name).toBe("Test Owner");
    expect("company_website" in r.data && r.data.company_website).toBe("https://acme.com");
  });

  it("rejects invalid email and phone with error codes, not values", () => {
    const r = leadSubmissionSchema.safeParse({ ...business, email: "nope", phone: "12345" });
    expect(r.success).toBe(false);
    if (r.success) return;
    const byPath = Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
    expect(byPath.email).toBe("email");
    expect(byPath.phone).toBe("phone");
  });

  it("requires consent", () => {
    const r = leadSubmissionSchema.safeParse({ ...business, consent: false });
    expect(r.success).toBe(false);
  });

  it("requires company fields for business growth but not for consultations", () => {
    const noCompany = { ...business, company_name: "", industry: "", years_in_business: "", company_size: "", sales_team_size: "" };
    expect(leadSubmissionSchema.safeParse(noCompany).success).toBe(false);
    expect(leadSubmissionSchema.safeParse({ ...noCompany, service_type: "consultation" }).success).toBe(true);
  });

  it("requires at least one challenge", () => {
    expect(leadSubmissionSchema.safeParse({ ...business, main_challenges: [] }).success).toBe(false);
  });

  it("rejects unknown option values (no free-form injection into enums)", () => {
    expect(leadSubmissionSchema.safeParse({ ...business, role: "admin" }).success).toBe(false);
    expect(leadSubmissionSchema.safeParse({ ...business, main_challenges: ["<script>"] }).success).toBe(false);
  });

  it("rejects unknown service types", () => {
    expect(leadSubmissionSchema.safeParse({ ...business, service_type: "hacking" }).success).toBe(false);
  });

  it("strips control characters and enforces length limits", () => {
    const r = leadSubmissionSchema.safeParse({ ...business, full_name: "A\u0000B\u0007C" });
    expect(r.success && r.data.full_name).toBe("ABC");
    expect(leadSubmissionSchema.safeParse({ ...business, challenge_description: "x".repeat(2001) }).success).toBe(false);
  });

  it("rejects a filled honeypot", () => {
    expect(leadSubmissionSchema.safeParse({ ...business, website_url: "http://spam" }).success).toBe(false);
  });

  it("validates real estate leads", () => {
    const re = {
      service_type: "real_estate",
      full_name: "Expat Buyer",
      phone: "+971501234567",
      country: "AE",
      buyer_segment: "egyptian_abroad",
      target_market: "egypt",
      investment_purpose: "rental",
      preferred_location: "new_cairo",
      budget_range: "10-20m",
      payment_method: "installments",
      start_timeline: "3-6m",
      ...envelope,
    };
    expect(leadSubmissionSchema.safeParse(re).success).toBe(true);
    expect(leadSubmissionSchema.safeParse({ ...re, budget_range: "1b" }).success).toBe(false);
    // Saudi market buyer with a SAR budget
    expect(
      leadSubmissionSchema.safeParse({ ...re, country: "SA", buyer_segment: "home_buyer", target_market: "saudi", preferred_location: "riyadh", budget_range: "sar_1-2m" }).success,
    ).toBe(true);
    for (const b of ["sar_lt500k", "sar_500k-1m", "sar_1-2m", "sar_2-4m", "sar_4m+", "not_sure"]) {
      expect(leadSubmissionSchema.safeParse({ ...re, target_market: "saudi", preferred_location: "jeddah", budget_range: b }).success, b).toBe(true);
    }
    expect(leadSubmissionSchema.safeParse({ ...re, budget_range: "sar_lt1m" }).success).toBe(false); // retired option
    expect(leadSubmissionSchema.safeParse({ ...re, buyer_segment: undefined }).success).toBe(false);
    expect(leadSubmissionSchema.safeParse({ ...re, target_market: "mars" }).success).toBe(false);
  });

  it("validates academy interest with optional email", () => {
    const ac = { service_type: "academy", full_name: "Learner", phone: "+201001234567", country: "EG", interests: ["scripts"], ...envelope };
    expect(leadSubmissionSchema.safeParse(ac).success).toBe(true);
    expect(leadSubmissionSchema.safeParse({ ...ac, email: "bad" }).success).toBe(false);
  });
});
