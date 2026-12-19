// Checks every quote the AI gave us against the resume text.
// Rule: proof or it doesn't count.
import { UNVERIFIED_RATING_CAP } from "./constants";
import { cleanQuote, normalize } from "./normalize";
import type { CriterionResult, EvidenceStatus, Rating } from "../types";

export type RawCriterionResult = {
  criterionId: string;
  rating: number;
  evidenceStatus: EvidenceStatus;
  reason: string;
  quotes: string[];
};

export function quoteExists(normalizedResume: string, quote: string): boolean {
  const needle = cleanQuote(quote);
  return needle.length >= 3 && normalizedResume.includes(needle);
}

export function verifyCriterion(resumeText: string, raw: RawCriterionResult): CriterionResult {
  const normalizedResume = normalize(resumeText);
  const kept = raw.quotes.filter((q) => quoteExists(normalizedResume, q));
  const dropped = raw.quotes.length - kept.length;

  let rating = Math.max(0, Math.min(4, Math.round(raw.rating))) as Rating;
  let unverified = false;

  // A rating above the cap needs at least one quote we could find.
  if (rating > UNVERIFIED_RATING_CAP && kept.length === 0) {
    rating = UNVERIFIED_RATING_CAP as Rating;
    unverified = true;
  }
  // The AI tried to give proof but none of it was real.
  if (dropped > 0 && kept.length === 0) unverified = true;

  return {
    criterionId: raw.criterionId,
    rating,
    evidenceStatus: raw.evidenceStatus,
    reason: raw.reason,
    quotes: kept,
    unverified,
    droppedQuotes: dropped,
  };
}

/** Makes sure there is exactly one result per criterion, in criteria order. */
export function verifyAll(
  resumeText: string,
  criteriaIds: string[],
  raws: RawCriterionResult[],
): CriterionResult[] {
  return criteriaIds.map((id) => {
    const raw = raws.find((r) => r.criterionId === id);
    if (!raw) {
      return {
        criterionId: id,
        rating: 0,
        evidenceStatus: "not_mentioned",
        reason: "The analysis did not cover this criterion.",
        quotes: [],
        unverified: false,
        droppedQuotes: 0,
      };
    }
    return verifyCriterion(resumeText, raw);
  });
}
