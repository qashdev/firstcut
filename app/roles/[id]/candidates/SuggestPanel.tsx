"use client";
import { useMemo } from "react";
import { analysedOnly } from "@/lib/client/ranking";
import { suggestWeights } from "@/lib/scoring/suggest";
import type { Candidate, Criterion } from "@/lib/types";

// "Learns from your decisions": shows weights that match the recruiter's own choices.
export function SuggestPanel({
  criteria,
  candidates,
  onApply,
}: {
  criteria: Criterion[];
  candidates: Candidate[];
  onApply: (criteria: Criterion[]) => void;
}) {
  const result = useMemo(
    () =>
      suggestWeights(
        criteria,
        analysedOnly(candidates).map((c) => ({ decision: c.decision, results: c.assessment!.criteria })),
      ),
    [criteria, candidates],
  );

  function apply(ids: string[]) {
    if (!result.ready) return;
    onApply(
      criteria.map((c) => {
        const s = result.suggestions.find((x) => x.criterionId === c.id);
        return s && ids.includes(c.id) ? { ...c, weight: s.suggestedWeight } : c;
      }),
    );
  }

  return (
    <section aria-labelledby="suggest-heading" className="rounded-md border border-line bg-surface p-3">
      <h2 id="suggest-heading" className="label">Learn from my decisions</h2>
      {!result.ready ? (
        <p className="mt-1.5 text-xs text-muted">{result.reason}</p>
      ) : result.suggestions.length === 0 ? (
        <p className="mt-1.5 text-xs text-muted">
          Your {result.shortlisted} shortlisted and {result.passed} passed candidates match the current weights well. Nothing to change.
        </p>
      ) : (
        <>
          <p className="mt-1.5 text-xs text-muted">
            Based on {result.shortlisted} Shortlist and {result.passed} Pass decisions, your choices suggest different priorities:
          </p>
          <ul className="mt-2 space-y-2">
            {result.suggestions.map((s) => (
              <li key={s.criterionId} className="text-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{s.name}</span>
                  <span className="shrink-0 font-mono text-xs">
                    {s.currentWeight} → <span className="text-accent">{s.suggestedWeight}</span>
                  </span>
                </div>
                <p className="text-xs text-muted">
                  Shortlisted averaged {s.shortlistedAverage}/4, passed averaged {s.passedAverage}/4.
                  {s.suggestedWeight > s.currentWeight ? " It separates your picks more than its weight says." : " It barely separates your picks."}
                </p>
                <button type="button" className="mt-0.5 text-xs font-medium text-accent hover:underline" onClick={() => apply([s.criterionId])}>
                  Apply
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-secondary mt-3 w-full" onClick={() => apply(result.suggestions.map((s) => s.criterionId))}>
            Apply all suggestions
          </button>
        </>
      )}
    </section>
  );
}
