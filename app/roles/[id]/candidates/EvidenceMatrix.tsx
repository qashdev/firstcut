"use client";
import type { Row } from "@/lib/client/ranking";
import { RATING_LABELS } from "@/lib/scoring/constants";
import type { Candidate, Criterion } from "@/lib/types";
import { GroupTag } from "@/components/candidate-bits";

// Background strength for ratings 0 to 4.
const CELL = ["bg-paper text-muted", "bg-accent/10 text-ink", "bg-accent/25 text-ink", "bg-accent/55 text-white", "bg-accent text-white"];

type Props = {
  rows: Row[];
  criteria: Criterion[];
  displayName: (c: Candidate) => string;
  onOpen: (candidateId: string, criterionId?: string) => void;
};

export function EvidenceMatrix({ rows, criteria, displayName, onOpen }: Props) {
  return (
    <div>
      <div className="overflow-x-auto rounded-md border border-line bg-surface">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Evidence for each candidate against each criterion, rated 0 to 4</caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="sticky left-0 z-10 min-w-48 bg-surface px-3 py-2 text-left font-semibold">Candidate</th>
              <th scope="col" className="px-2 py-2 text-right font-semibold">Score</th>
              {criteria.map((c) => (
                <th key={c.id} scope="col" className="min-w-24 px-2 py-2 text-left align-bottom text-xs font-semibold">
                  <span className="line-clamp-2">{c.name}</span>
                  <span className="mt-0.5 block font-normal text-muted">
                    {c.type === "must" ? "Must" : "Nice"} · w{c.weight}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-2 text-left font-normal">
                  <button type="button" className="font-medium hover:text-accent" onClick={() => onOpen(row.id)}>
                    <span className="mr-2 font-mono text-xs text-muted">#{row.rank}</span>
                    {displayName(row.candidate)}
                  </button>
                  <div className="mt-0.5">
                    <GroupTag group={row.score.group} />
                  </div>
                </th>
                <td className="px-2 py-2 text-right font-mono font-semibold tabular-nums">{row.score.score}</td>
                {criteria.map((criterion) => {
                  const result = row.results.find((r) => r.criterionId === criterion.id);
                  const rating = result?.rating ?? 0;
                  const label = `${displayName(row.candidate)}, ${criterion.name}: ${RATING_LABELS[rating]}${result?.unverified ? ", unverified" : ""}`;
                  return (
                    <td key={criterion.id} className="p-1">
                      <button
                        type="button"
                        aria-label={label}
                        title={result?.reason}
                        onClick={() => onOpen(row.id, criterion.id)}
                        className={`relative flex h-9 w-full items-center justify-center rounded font-mono text-sm ${CELL[rating]} hover:ring-2 hover:ring-ink/30`}
                      >
                        {rating}
                        {result?.unverified && (
                          <span className="absolute top-0.5 right-1 font-sans text-[10px] font-bold text-warn" aria-hidden="true">
                            ?
                          </span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        0 no evidence · 1 weak · 2 partial · 3 good · 4 strong. <span className="font-bold text-warn">?</span> means the AI
        claimed evidence we could not find in the resume, so the rating was capped. Click any cell to see the proof.
      </p>
    </div>
  );
}
