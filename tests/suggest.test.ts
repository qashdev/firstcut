import { describe, expect, it } from "vitest";
import { suggestWeights, weightForGap } from "@/lib/scoring/suggest";
import { toGeminiSchema } from "@/lib/ai/gemini-schema";
import type { Criterion, CriterionResult, Decision } from "@/lib/types";

const criteria: Criterion[] = [
  { id: "c1", name: "FHA lending", description: "", type: "nice", weight: 1 },
  { id: "c2", name: "CRM", description: "", type: "nice", weight: 5 },
];

function person(decision: Decision | null, fha: number, crm: number) {
  const results = [fha, crm].map((rating, i) => ({
    criterionId: `c${i + 1}`,
    rating,
    evidenceStatus: "shown",
    reason: "",
    quotes: [],
    unverified: false,
    droppedQuotes: 0,
  })) as CriterionResult[];
  return { decision, results };
}

describe("suggestWeights", () => {
  it("waits until there are enough decisions", () => {
    expect(suggestWeights(criteria, [person("shortlist", 4, 2), person("pass", 0, 2)]).ready).toBe(false);
  });

  it("suggests raising what separates shortlisted from passed, and lowering what doesn't", () => {
    const result = suggestWeights(criteria, [
      person("shortlist", 4, 2),
      person("shortlist", 3, 3),
      person("pass", 0, 3),
      person("pass", 1, 2),
    ]);
    expect(result.ready).toBe(true);
    if (!result.ready) return;
    const fha = result.suggestions.find((s) => s.criterionId === "c1");
    const crm = result.suggestions.find((s) => s.criterionId === "c2");
    expect(fha?.suggestedWeight).toBe(5); // gap 3
    expect(crm?.suggestedWeight).toBe(2); // gap 0
  });

  it("maps rating gaps to weights", () => {
    expect([2.5, 1.5, 0.7, 0.1, -1].map(weightForGap)).toEqual([5, 4, 3, 2, 1]);
  });
});

describe("toGeminiSchema", () => {
  it("drops keywords Gemini does not support and keeps the rest", () => {
    const out = toGeminiSchema({
      $schema: "x",
      type: "object",
      properties: { name: { type: "string", maxLength: 10, description: "d" } },
      required: ["name"],
    });
    expect(out).toEqual({ type: "object", properties: { name: { type: "string", description: "d" } }, required: ["name"] });
  });
});
