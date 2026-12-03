import { describe, expect, it } from "vitest";
import { classify, effectivePriority, normalizeWeights, scoreBusinessLead, scoreRealEstateLead } from "@/lib/scoring";

describe("lead scoring", () => {
  it("scores a strong, complete business lead as high priority", () => {
    const r = scoreBusinessLead({
      service_type: "business_growth",
      role: "owner",
      decision_authority: "self",
      main_challenges: ["low_conversion", "no_system", "weak_management"],
      challenge_description: "x".repeat(120),
      budget_range: "15-50k",
      company_size: "51-200",
      sales_team_size: "11-25",
      start_timeline: "now",
    });
    expect(r.score).toBeGreaterThanOrEqual(75);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.priority).toBe("high");
    expect(Object.keys(r.breakdown).sort()).toEqual(["authority", "budget", "need", "size", "timeline"]);
  });

  it("never exceeds 100 and each component respects its cap", () => {
    const r = scoreBusinessLead({
      service_type: "business_growth", role: "ceo", decision_authority: "self",
      main_challenges: Array(12).fill("other"), challenge_description: "x".repeat(500),
      budget_range: "50k+", company_size: "500+", sales_team_size: "50+", start_timeline: "now",
    });
    expect(r.score).toBe(100);
    expect(r.breakdown.authority).toBeLessThanOrEqual(25);
    expect(r.breakdown.budget).toBeLessThanOrEqual(20);
  });

  it("missing optional info does not disqualify (neutral partial credit)", () => {
    const withBudget = scoreBusinessLead({ service_type: "business_growth", role: "owner", decision_authority: "self", main_challenges: ["pricing"], challenge_description: "x".repeat(90), budget_range: "5-15k", company_size: "11-50", sales_team_size: "1-3", start_timeline: "1m" });
    const noBudget = scoreBusinessLead({ service_type: "business_growth", role: "owner", decision_authority: "self", main_challenges: ["pricing"], challenge_description: "x".repeat(90), company_size: "11-50", sales_team_size: "1-3", start_timeline: "1m" });
    expect(noBudget.breakdown.budget).toBeGreaterThan(0);
    expect(noBudget.score).toBeGreaterThanOrEqual(50);
    expect(withBudget.score! - noBudget.score!).toBeLessThanOrEqual(8);
  });

  it("weak lead is 'needs review', not rejected", () => {
    const r = scoreBusinessLead({ service_type: "business_growth", role: "other", decision_authority: "not_join", main_challenges: ["other"], challenge_description: "help", budget_range: "lt2k", company_size: "1-10", sales_team_size: "0", start_timeline: "exploring" });
    expect(r.score).toBeLessThan(50);
    expect(r.priority).toBe("review");
  });

  it("classifies boundaries exactly", () => {
    expect(classify(75)).toBe("high");
    expect(classify(74)).toBe("medium");
    expect(classify(50)).toBe("medium");
    expect(classify(49)).toBe("review");
    expect(classify(null)).toBe("review");
  });

  it("staff override wins over computed priority", () => {
    expect(effectivePriority("review", "high")).toBe("high");
    expect(effectivePriority("high", null)).toBe("high");
    expect(effectivePriority(null, null)).toBe("review");
  });

  it("normalises configurable weights to 100", () => {
    const w = normalizeWeights({ authority: 50, need: 50, budget: 0, size: 0, timeline: 0 });
    expect(w.authority + w.need + w.budget + w.size + w.timeline).toBeCloseTo(100);
    expect(normalizeWeights({ authority: -5, need: Number.NaN, budget: 0, size: 0, timeline: 0 })).toBeDefined();
    const z = normalizeWeights({ authority: 0, need: 0, budget: 0, size: 0, timeline: 0 });
    expect(z.authority).toBe(25);
  });

  it("scores real estate leads within 0–100", () => {
    const r = scoreRealEstateLead({ budget_range: "20-40m", start_timeline: "3m", payment_method: "cash", investment_purpose: "rental" });
    expect(r.score).toBe(100);
    const low = scoreRealEstateLead({ budget_range: "lt5m", start_timeline: "exploring", payment_method: "undecided", investment_purpose: "mixed" });
    expect(low.score).toBeLessThan(50);
    // Saudi riyal bands score in order, mirroring the Egyptian pound bands
    const sar = ["sar_lt500k", "sar_500k-1m", "sar_1-2m", "sar_2-4m", "sar_4m+"].map(
      (b) => scoreRealEstateLead({ budget_range: b, start_timeline: "3m", payment_method: "cash", investment_purpose: "rental" }).breakdown.budget,
    );
    expect(sar).toEqual([16, 24, 32, 40, 40]);
    expect(scoreRealEstateLead({ budget_range: "sar_lt500k", start_timeline: "3m", payment_method: "cash", investment_purpose: "rental" }).breakdown.budget)
      .toBe(scoreRealEstateLead({ budget_range: "lt5m", start_timeline: "3m", payment_method: "cash", investment_purpose: "rental" }).breakdown.budget);
  });
});
