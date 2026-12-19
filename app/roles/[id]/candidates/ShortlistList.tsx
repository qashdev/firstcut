"use client";
import type { Row } from "@/lib/client/ranking";
import type { Candidate, Criterion, Decision } from "@/lib/types";
import { DecisionButtons, HmBadge, Movement } from "@/components/candidate-bits";

type Props = {
  rows: Row[];
  criteria: Criterion[];
  displayName: (c: Candidate) => string;
  maskFor: (c: Candidate, text: string) => string;
  movement: (row: Row) => number | undefined;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
  onOpen: (id: string) => void;
  onDecide: (id: string, d: Decision | null) => void;
};

export function ShortlistList({ rows, displayName, maskFor, movement, compareIds, onToggleCompare, onOpen, onDecide }: Props) {
  return (
    <ol className="divide-y divide-line">
      {rows.map((row) => {
        const c = row.candidate;
        const a = c.assessment!;
        const name = displayName(c);
        const passed = c.decision === "pass";
        return (
          <li key={row.id} className={`grid grid-cols-[2.5rem_1fr] gap-3 py-4 sm:grid-cols-[2.5rem_1fr_auto] ${passed ? "opacity-60" : ""}`}>
            <div className="pt-0.5 text-center">
              <span className="block font-mono text-sm text-muted">#{row.rank}</span>
              <Movement value={movement(row)} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <button
                  type="button"
                  onClick={() => onOpen(row.id)}
                  className="text-left font-semibold text-ink underline-offset-2 hover:text-accent hover:underline"
                >
                  {name}
                </button>
                <span className="truncate text-sm text-muted">{maskFor(c, a.headline)}</span>
              </div>
              <p className="mt-1 text-sm">{maskFor(c, a.oneLineReason)}</p>
              <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div>
                  <dt className="sr-only">Top strengths</dt>
                  {a.topStrengths.slice(0, 2).map((s) => (
                    <dd key={s} className="flex gap-2">
                      <span aria-hidden="true" className="text-accent">+</span>
                      <span>{maskFor(c, s)}</span>
                    </dd>
                  ))}
                </div>
                <div>
                  <dt className="sr-only">Biggest gap</dt>
                  <dd className="flex gap-2 text-muted">
                    <span aria-hidden="true">−</span>
                    <span>{maskFor(c, a.biggestGap)}</span>
                  </dd>
                </div>
              </dl>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {c.flags.length > 0 && (
                  <span className="tag bg-warn-soft text-warn" title={c.flags.join(" ")}>
                    Text aimed at AI tools
                  </span>
                )}
                {row.score.missingMustHaves.length > 0 && (
                  <span className="tag bg-paper text-muted border border-line">
                    Missing must-have: {row.score.missingMustHaves.join(", ")}
                  </span>
                )}
                {a.transferableStrength && row.score.group !== "strong" && (
                  <span className="tag bg-accent-soft text-accent" title={a.transferableStrength}>
                    Transferable strength
                  </span>
                )}
                <HmBadge feedback={c.hmFeedback} />
              </div>
            </div>

            <div className="col-start-2 flex flex-row items-center justify-between gap-3 sm:col-start-auto sm:flex-col sm:items-end">
              <div className="text-right">
                <span className="font-mono text-2xl font-semibold tabular-nums">{row.score.score}</span>
                <span className="text-xs text-muted"> / 100</span>
              </div>
              <DecisionButtons value={c.decision} onChange={(d) => onDecide(row.id, d)} name={name} />
              <label className="flex items-center gap-1.5 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={compareIds.includes(row.id)}
                  onChange={() => onToggleCompare(row.id)}
                  disabled={!compareIds.includes(row.id) && compareIds.length >= 3}
                  className="accent-[var(--color-accent)]"
                />
                Compare
              </label>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
