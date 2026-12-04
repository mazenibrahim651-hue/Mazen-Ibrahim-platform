import type { Priority } from "@/lib/validation";
import type { ProfessionalCategory, RecommendedProgram, Segment } from "@/lib/webinar/options";

export type Segmentation = {
  segment: Segment;
  recommendedProgram: RecommendedProgram;
  /** Priority used for the CRM lead (owners first, then managers). */
  priority: Priority;
};

/** Automatic lead segmentation from the professional category. */
export function segmentFor(category: ProfessionalCategory): Segmentation {
  switch (category) {
    case "business_owner":
      return { segment: "corporate", recommendedProgram: "corporate_annual", priority: "high" };
    case "sales_manager":
      // Corporate or individual depends on qualification (budget authority, team size).
      return { segment: "manager", recommendedProgram: "corporate_or_individual", priority: "medium" };
    case "sales_professional":
    case "freelancer":
    case "aspiring":
      return { segment: "individual", recommendedProgram: "individual_annual", priority: "review" };
  }
}

export type OfferConfig = {
  corporate: { usd: number; sar: number };
  individual: { usd: number; sar: number };
};

export const DEFAULT_OFFERS: OfferConfig = {
  corporate: { usd: 1600, sar: 5990 },
  individual: { usd: 480, sar: 1800 },
};

export function readOfferConfig(raw: unknown): OfferConfig {
  const r = (raw || {}) as Partial<Record<keyof OfferConfig, { usd?: unknown; sar?: unknown }>>;
  const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : d);
  return {
    corporate: { usd: num(r.corporate?.usd, DEFAULT_OFFERS.corporate.usd), sar: num(r.corporate?.sar, DEFAULT_OFFERS.corporate.sar) },
    individual: { usd: num(r.individual?.usd, DEFAULT_OFFERS.individual.usd), sar: num(r.individual?.sar, DEFAULT_OFFERS.individual.sar) },
  };
}

export type PriceLine = { program: "corporate" | "individual"; amount: number; currency: "USD" | "SAR" };

/**
 * Prices to show for a recommended program. USD is primary; residents of Saudi Arabia
 * see the Saudi market price. Managers see both programs (qualification decides).
 */
export function offerPrices(program: RecommendedProgram, country: string, cfg: OfferConfig): PriceLine[] {
  const saudi = country === "SA";
  const line = (p: "corporate" | "individual"): PriceLine =>
    saudi ? { program: p, amount: cfg[p].sar, currency: "SAR" } : { program: p, amount: cfg[p].usd, currency: "USD" };
  if (program === "corporate_annual") return [line("corporate")];
  if (program === "individual_annual") return [line("individual")];
  return [line("corporate"), line("individual")];
}

export function formatMoney(p: Pick<PriceLine, "amount" | "currency">, lang: "ar" | "en"): string {
  const n = new Intl.NumberFormat("en-US").format(p.amount);
  if (p.currency === "USD") return lang === "ar" ? `${n} دولار أمريكي` : `USD ${n}`;
  return lang === "ar" ? `${n} ريال سعودي` : `SAR ${n}`;
}
