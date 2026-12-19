import { describe, expect, it } from "vitest";
import { groupFor, rankCandidates, scoreCandidate } from "@/lib/scoring/score";
import type { Criterion, CriterionResult } from "@/lib/types";

const criteria: Criterion[] = [
  { id: "c1", name: "Licence", description: "", type: "must", weight: 5 },
  { id: "c2", name: "Sales", description: "", type: "must", weight: 3 },
  { id: "c3", name: "CRM", description: "", type: "nice", weight: 2 },
];

function results(ratings: number[]): CriterionResult[] {
  return ratings.map((rating, i) => ({
    criterionId: `c${i + 1}`,
    rating: rating as CriterionResult["rating"],
    evidenceStatus: "shown",
    reason: "",
    quotes: [],
    unverified: false,
    droppedQuotes: 0,
  }));
}

describe("scoreCandidate", () => {
  it("applies score = 100 * sum(weight * rating / 4) / sum(weight)", () => {
    // (5*4/4 + 3*2/4 + 2*0/4) / 10 = (5 + 1.5 + 0) / 10 = 65
    const result = scoreCandidate(criteria, results([4, 2, 0]), false);
    expect(result.score).toBe(65);
    expect(result.totalWeight).toBe(10);
    expect(result.lines.map((l) => l.points)).toEqual([5, 1.5, 0]);
  });

  it("gives 100 for all strong and 0 for no evidence", () => {
    expect(scoreCandidate(criteria, results([4, 4, 4]), false).score).toBe(100);
    expect(scoreCandidate(criteria, results([0, 0, 0]), false).score).toBe(0);
  });

  it("treats a missing result as rating 0", () => {
    expect(scoreCandidate(criteria, [], false).score).toBe(0);
  });

  it("lists must-haves rated 0", () => {
    const result = scoreCandidate(criteria, results([4, 0, 4]), false);
    expect(result.missingMustHaves).toEqual(["Sales"]);
  });
});

describe("groupFor", () => {
  it("puts 70+ with no missing must-haves in Strong match", () => {
    expect(groupFor(70, 0, false)).toBe("strong");
  });
  it("moves 70+ with exactly one missing must-have to Worth a second look", () => {
    expect(groupFor(85, 1, false)).toBe("second");
  });
  it("does not rescue 70+ with two missing must-haves", () => {
    expect(groupFor(85, 2, false)).toBe("unclear");
  });
  it("puts 45 to 69 in Worth a second look", () => {
    expect(groupFor(45, 0, false)).toBe("second");
    expect(groupFor(69, 3, false)).toBe("second");
  });
  it("rescues 35+ with a transferable strength", () => {
    expect(groupFor(35, 2, true)).toBe("second");
    expect(groupFor(34, 0, true)).toBe("unclear");
    expect(groupFor(40, 0, false)).toBe("unclear");
  });
});

describe("rankCandidates", () => {
  it("re-ranks when weights change, with no AI involved", () => {
    const people = [
      { id: "a", name: "A", hasTransferable: false, results: results([4, 0, 0]) },
      { id: "b", name: "B", hasTransferable: false, results: results([0, 4, 4]) },
    ];
    expect(rankCandidates(people, criteria)[0].id).toBe("a");
    const salesFirst = criteria.map((c) => (c.id === "c1" ? { ...c, weight: 1 } : c));
    expect(rankCandidates(people, salesFirst)[0].id).toBe("b");
  });
});
