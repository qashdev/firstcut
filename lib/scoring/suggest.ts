// "Learns from your decisions": compares the ratings of people the recruiter
// shortlisted with the people they passed, and suggests weights that match
// what the recruiter actually seems to value. Plain maths, no AI.
import type { Criterion, CriterionResult, Decision } from "../types";

export const MIN_DECISIONS = 4;

export type WeightSuggestion = {
  criterionId: string;
  name: string;
  currentWeight: number;
  suggestedWeight: number;
  shortlistedAverage: number;
  passedAverage: number;
};

export type SuggestionResult =
  | { ready: false; reason: string }
  | { ready: true; suggestions: WeightSuggestion[]; shortlisted: number; passed: number };

function average(values: number[]): number {
  return values.reduce((s, v) => s + v, 0) / values.length;
}

// Bigger gap between the two groups means the criterion matters more to the recruiter.
export function weightForGap(gap: number): number {
  if (gap >= 2) return 5;
  if (gap >= 1.25) return 4;
  if (gap >= 0.5) return 3;
  if (gap >= 0) return 2;
  return 1;
}

export function suggestWeights(
  criteria: Criterion[],
  people: { decision: Decision | null; results: CriterionResult[] }[],
): SuggestionResult {
  const shortlisted = people.filter((p) => p.decision === "shortlist");
  const passed = people.filter((p) => p.decision === "pass");

  if (shortlisted.length < 1 || passed.length < 1 || shortlisted.length + passed.length < MIN_DECISIONS) {
    return {
      ready: false,
      reason: `Mark at least ${MIN_DECISIONS} people as Shortlist or Pass (at least one of each) and FirstCut will suggest weights that match your choices.`,
    };
  }

  const ratingOf = (p: { results: CriterionResult[] }, id: string) =>
    p.results.find((r) => r.criterionId === id)?.rating ?? 0;

  const suggestions = criteria
    .map((c) => {
      const shortlistedAverage = average(shortlisted.map((p) => ratingOf(p, c.id)));
      const passedAverage = average(passed.map((p) => ratingOf(p, c.id)));
      return {
        criterionId: c.id,
        name: c.name,
        currentWeight: c.weight,
        suggestedWeight: weightForGap(shortlistedAverage - passedAverage),
        shortlistedAverage: Math.round(shortlistedAverage * 10) / 10,
        passedAverage: Math.round(passedAverage * 10) / 10,
      };
    })
    // Only show changes of 2 or more, so we don't nag about small differences.
    .filter((s) => Math.abs(s.suggestedWeight - s.currentWeight) >= 2);

  return { ready: true, suggestions, shortlisted: shortlisted.length, passed: passed.length };
}
