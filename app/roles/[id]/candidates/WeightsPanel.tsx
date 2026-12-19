"use client";
import type { Criterion } from "@/lib/types";

type Props = {
  criteria: Criterion[];
  onChange: (criteria: Criterion[]) => void;
  onReset: () => void;
  saveState: "idle" | "saving" | "saved" | "error";
};

const SAVE_TEXT = { idle: "", saving: "Saving…", saved: "Saved", error: "Could not save. Changes apply on this page only." };

export function WeightsPanel({ criteria, onChange, onReset, saveState }: Props) {
  return (
    <section aria-labelledby="weights-heading">
      <div className="flex items-baseline justify-between">
        <h2 id="weights-heading" className="label">Priorities</h2>
        <button type="button" className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline" onClick={onReset}>
          Reset
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">Move a weight and the list re-ranks instantly. No AI call.</p>
      <ul className="mt-3 space-y-3">
        {criteria.map((c) => (
          <li key={c.id}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <label htmlFor={`w-${c.id}`} className="min-w-0 truncate" title={c.description}>
                {c.name}
              </label>
              <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                {c.type === "must" ? "must · " : ""}
                {c.weight}
              </span>
            </div>
            <input
              id={`w-${c.id}`}
              type="range"
              min={1}
              max={5}
              step={1}
              value={c.weight}
              onChange={(e) => onChange(criteria.map((x) => (x.id === c.id ? { ...x, weight: Number(e.target.value) } : x)))}
              className="mt-1 w-full accent-[var(--color-accent)]"
            />
          </li>
        ))}
      </ul>
      <p className="mt-2 h-4 text-xs text-muted" aria-live="polite">
        {SAVE_TEXT[saveState]}
      </p>
    </section>
  );
}
