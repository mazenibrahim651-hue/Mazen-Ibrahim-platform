/**
 * Internal lead scoring.
 *
 * Scores are prioritisation indicators for the team, NOT predictions of
 * purchase probability. Missing optional information receives a neutral
 * partial score so it never disqualifies a lead on its own.
 */
import type { Priority } from "@/lib/validation";

export type ScoringWeights = {
  authority: number;
  need: number;
  budget: number;
  size: number;
  timeline: number;
};

export const DEFAULT_WEIGHTS: ScoringWeights = { authority: 25, need: 25, budget: 20, size: 15, timeline: 15 };

export type ScoreResult = {
  score: number | null;
  priority: Priority;
  breakdown: Record<string, number>;
};

export function classify(score: number | null): Priority {
  if (score === null) return "review";
  if (score >= 75) return "high";
  if (score >= 50) return "medium";
  return "review";
}

/** Effective priority: a staff override always wins. */
export function effectivePriority(priority: Priority | null, override: Priority | null): Priority {
  return override ?? priority ?? "review";
}

const NEUTRAL = 0.5;
const f = (table: Record<string, number>, v: string | undefined | null, fallback = NEUTRAL) =>
  v && v in table ? table[v] : fallback;

/** Normalise weights so they always sum to 100 (protects against bad config). */
export function normalizeWeights(w: Partial<ScoringWeights> | null | undefined): ScoringWeights {
  const merged = { ...DEFAULT_WEIGHTS, ...(w || {}) };
  const entries = Object.entries(merged).map(([k, v]) => [k, Number.isFinite(v) && v > 0 ? Number(v) : 0]);
  const total = entries.reduce((s, [, v]) => s + (v as number), 0);
  if (total <= 0) return DEFAULT_WEIGHTS;
  return Object.fromEntries(entries.map(([k, v]) => [k, ((v as number) / total) * 100])) as ScoringWeights;
}

export type BusinessScoreInput = {
  service_type: string;
  role?: string;
  decision_authority?: string;
  main_challenges?: string[];
  challenge_description?: string;
  budget_range?: string;
  company_size?: string;
  sales_team_size?: string;
  start_timeline?: string;
};

export function scoreBusinessLead(input: BusinessScoreInput, weights?: Partial<ScoringWeights>): ScoreResult {
  const w = normalizeWeights(weights);

  const decision = f({ self: 1, joins: 0.8, not_sure: 0.4, not_join: 0.3 }, input.decision_authority, 0.4);
  const role = f(
    { owner: 1, ceo: 1, md: 1, commercial_director: 0.8, sales_manager: 0.6, hr_ld: 0.5, other: 0.4 },
    input.role,
    0.4,
  );
  const authority = 0.7 * decision + 0.3 * role;

  const n = input.main_challenges?.length ?? 0;
  const challengesF = n >= 3 ? 1 : n === 2 ? 0.8 : n === 1 ? 0.6 : 0.3;
  const len = (input.challenge_description || "").trim().length;
  const descF = len >= 80 ? 1 : len >= 20 ? 0.7 : 0.4;
  const need = 0.6 * challengesF + 0.4 * descF;

  const isConsult = input.service_type === "consultation";
  const budget = f(
    {
      "50k+": 1,
      "15-50k": 1,
      "5-15k": 0.85,
      "2-5k": isConsult ? 0.9 : 0.6,
      lt2k: isConsult ? 0.7 : 0.3,
      not_sure: NEUTRAL,
    },
    input.budget_range,
  );

  const sizeF = f({ "1-10": 0.3, "11-50": 0.6, "51-200": 0.9, "201-500": 1, "500+": 1 }, input.company_size, 0.4);
  const teamF = f({ "0": 0.2, "1-3": 0.5, "4-10": 0.8, "11-25": 1, "26-50": 1, "50+": 1 }, input.sales_team_size, 0.4);
  const size = 0.7 * sizeF + 0.3 * teamF;

  const timeline = f({ now: 1, "1m": 1, "1-3m": 0.8, "3-6m": 0.5, exploring: 0.25 }, input.start_timeline, 0.4);

  const breakdown = {
    authority: Math.round(authority * w.authority),
    need: Math.round(need * w.need),
    budget: Math.round(budget * w.budget),
    size: Math.round(size * w.size),
    timeline: Math.round(timeline * w.timeline),
  };
  const score = Math.max(0, Math.min(100, Object.values(breakdown).reduce((a, b) => a + b, 0)));
  return { score, priority: classify(score), breakdown };
}

export type RealEstateScoreInput = {
  budget_range?: string;
  start_timeline?: string;
  payment_method?: string;
  investment_purpose?: string;
};

export function scoreRealEstateLead(input: RealEstateScoreInput): ScoreResult {
  const budget = f({ lt5m: 0.4, "5-10m": 0.6, "10-20m": 0.8, "20-40m": 1, "40m+": 1, sar_lt500k: 0.4, "sar_500k-1m": 0.6, "sar_1-2m": 0.8, "sar_2-4m": 1, "sar_4m+": 1, sar_lt1m: 0.5, not_sure: NEUTRAL }, input.budget_range);
  const timeline = f({ "3m": 1, "3-6m": 0.8, "6-12m": 0.5, exploring: 0.25 }, input.start_timeline, 0.4);
  const payment = f({ cash: 1, installments: 0.8, undecided: 0.6 }, input.payment_method);
  const purpose = input.investment_purpose ? (input.investment_purpose === "mixed" ? 0.8 : 1) : NEUTRAL;
  const breakdown = {
    budget: Math.round(budget * 40),
    timeline: Math.round(timeline * 30),
    payment: Math.round(payment * 15),
    purpose: Math.round(purpose * 15),
  };
  const score = Object.values(breakdown).reduce((a, b) => a + b, 0);
  return { score, priority: classify(score), breakdown };
}
