"use client";
import type { Row } from "@/lib/client/ranking";
import type { Candidate, Criterion } from "@/lib/types";
import { Panel } from "@/components/Panel";
import { EvidenceLabel, GroupTag, RatingPips } from "@/components/candidate-bits";

export function CompareDialog({
  rows,
  criteria,
  displayName,
  maskFor,
  onClose,
}: {
  rows: Row[];
  criteria: Criterion[];
  displayName: (c: Candidate) => string;
  maskFor: (c: Candidate, text: string) => string;
  onClose: () => void;
}) {
  return (
    <Panel title={`Comparing ${rows.length} candidates`} onClose={onClose} centered>
      <div className="overflow-x-auto p-5">
        <table className="w-full min-w-[640px] table-fixed border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-48 p-2 text-left align-bottom label">Criterion</th>
              {rows.map((r) => (
                <th key={r.id} className="p-2 text-left align-bottom">
                  <p className="font-semibold">{displayName(r.candidate)}</p>
                  <p className="font-mono text-lg">{r.score.score}<span className="text-xs text-muted"> / 100 · #{r.rank}</span></p>
                  <GroupTag group={r.score.group} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {criteria.map((criterion) => (
              <tr key={criterion.id} className="align-top">
                <th scope="row" className="p-2 text-left font-medium">
                  {criterion.name}
                  <span className="block text-xs font-normal text-muted">{criterion.type === "must" ? "Must-have" : "Nice-to-have"} · weight {criterion.weight}</span>
                </th>
                {rows.map((r) => {
                  const result = r.results.find((x) => x.criterionId === criterion.id);
                  return (
                    <td key={r.id} className="p-2">
                      <div className="flex items-center gap-2">
                        <RatingPips result={result} />
                        <EvidenceLabel result={result} />
                      </div>
                      {result?.quotes[0] && <p className="mt-1.5 font-serif text-xs text-ink/80">&ldquo;{maskFor(r.candidate, result.quotes[0])}&rdquo;</p>}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr className="align-top">
              <th scope="row" className="p-2 text-left font-medium">Biggest gap</th>
              {rows.map((r) => (
                <td key={r.id} className="p-2 text-xs">{maskFor(r.candidate, r.candidate.assessment!.biggestGap)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
