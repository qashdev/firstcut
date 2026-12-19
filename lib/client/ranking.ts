// Builds the ranked view the shortlist shows. Runs in the browser, so changing
// a weight re-ranks instantly without any AI call.
import { blindLabel } from "../blind";
import { rankCandidates, type Ranked } from "../scoring/score";
import type { Candidate, Criterion, CriterionResult } from "../types";

export type RowBase = {
  id: string;
  name: string;
  results: CriterionResult[];
  hasTransferable: boolean;
  candidate: Candidate;
};
export type Row = Ranked<RowBase>;

export function analysedOnly(candidates: Candidate[]): Candidate[] {
  return candidates.filter((c) => c.status === "done" && c.assessment);
}

export function buildRows(candidates: Candidate[], criteria: Criterion[]): Row[] {
  return rankCandidates(
    analysedOnly(candidates).map((c) => ({
      id: c.id,
      name: c.name,
      results: c.assessment!.criteria,
      hasTransferable: Boolean(c.assessment!.transferableStrength),
      candidate: c,
    })),
    criteria,
  );
}

/** Stable labels for blind mode, based on upload order, so they don't change when the ranking does. */
export function blindLabels(candidates: Candidate[]): Record<string, string> {
  const labels: Record<string, string> = {};
  [...candidates]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .forEach((c, i) => {
      labels[c.id] = blindLabel(i);
    });
  return labels;
}
