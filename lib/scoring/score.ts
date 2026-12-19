// Pure scoring functions. Used on the server and in the browser (weight sliders),
// so they must not import anything server-only.
import {
  MAX_RATING,
  SECOND_LOOK_MIN_SCORE,
  STRONG_MIN_SCORE,
  TRANSFERABLE_MIN_SCORE,
} from "./constants";
import type { Criterion, CriterionResult } from "../types";

export type Group = "strong" | "second" | "unclear";

export type ScoreLine = {
  criterionId: string;
  name: string;
  weight: number;
  rating: number;
  points: number; // weight * rating / 4
};

export type ScoreResult = {
  score: number; // 0 to 100, rounded
  lines: ScoreLine[];
  totalWeight: number;
  missingMustHaves: string[]; // names of must-haves rated 0
  group: Group;
};

// score = 100 * sum(weight * rating / 4) / sum(weight)
export function scoreCandidate(
  criteria: Criterion[],
  results: CriterionResult[],
  hasTransferableStrength: boolean,
): ScoreResult {
  const lines: ScoreLine[] = criteria.map((c) => {
    const rating = results.find((r) => r.criterionId === c.id)?.rating ?? 0;
    return {
      criterionId: c.id,
      name: c.name,
      weight: c.weight,
      rating,
      points: (c.weight * rating) / MAX_RATING,
    };
  });

  const totalWeight = lines.reduce((sum, l) => sum + l.weight, 0);
  const totalPoints = lines.reduce((sum, l) => sum + l.points, 0);
  const score = totalWeight === 0 ? 0 : Math.round((100 * totalPoints) / totalWeight);

  const missingMustHaves = criteria
    .filter((c) => c.type === "must")
    .filter((c) => (results.find((r) => r.criterionId === c.id)?.rating ?? 0) === 0)
    .map((c) => c.name);

  return {
    score,
    lines,
    totalWeight,
    missingMustHaves,
    group: groupFor(score, missingMustHaves.length, hasTransferableStrength),
  };
}

export function groupFor(score: number, mustHavesAtZero: number, hasTransferable: boolean): Group {
  if (score >= STRONG_MIN_SCORE && mustHavesAtZero === 0) return "strong";
  if (score >= STRONG_MIN_SCORE && mustHavesAtZero === 1) return "second";
  if (score >= SECOND_LOOK_MIN_SCORE && score < STRONG_MIN_SCORE) return "second";
  if (score >= TRANSFERABLE_MIN_SCORE && hasTransferable) return "second";
  return "unclear";
}

export type Ranked<T> = T & { score: ScoreResult; rank: number };

/** Sorts candidates by score (highest first). Ties keep a stable order by name. */
export function rankCandidates<
  T extends { id: string; name: string; results: CriterionResult[]; hasTransferable: boolean },
>(items: T[], criteria: Criterion[]): Ranked<T>[] {
  return items
    .map((item) => ({ ...item, score: scoreCandidate(criteria, item.results, item.hasTransferable) }))
    .sort((a, b) => b.score.score - a.score.score || a.name.localeCompare(b.name))
    .map((item, index) => ({ ...item, rank: index + 1 }));
}
