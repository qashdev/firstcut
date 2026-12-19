"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/fetch";
import { ErrorNote } from "@/components/ErrorNote";
import type { Criterion, JdWarning } from "@/lib/types";

type Props = {
  roleId: string;
  initialCriteria: Criterion[];
  confirmed: boolean;
  warnings: JdWarning[];
  locked: boolean;
  lockedReason: string;
  jdText: string;
};

export function CriteriaEditor({ roleId, initialCriteria, confirmed, warnings, locked, lockedReason, jdText }: Props) {
  const router = useRouter();
  const [criteria, setCriteria] = useState(initialCriteria);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showJd, setShowJd] = useState(false);

  function update(id: string, change: Partial<Criterion>) {
    setCriteria((list) => list.map((c) => (c.id === id ? { ...c, ...change } : c)));
  }

  function addCriterion() {
    const next = Math.max(0, ...criteria.map((c) => Number(c.id.slice(1)))) + 1;
    setCriteria((list) => [...list, { id: `c${next}`, name: "", description: "", type: "nice", weight: 3 }]);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api(`/api/roles/${roleId}/criteria`, { method: "PUT", body: { criteria, confirm: true } });
      router.push(`/roles/${roleId}/candidates`);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  const invalid = criteria.length === 0 || criteria.some((c) => c.name.trim().length < 2);
  const mustCount = criteria.filter((c) => c.type === "must").length;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">What matters for this role?</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            FirstCut proposed these criteria from the job description. Edit them until they match what you would defend
            to the hiring manager. Resumes are only scored after you confirm.
          </p>
        </div>
        <button type="button" className="btn btn-quiet text-xs" onClick={() => setShowJd((v) => !v)} aria-expanded={showJd}>
          {showJd ? "Hide job description" : "Show job description"}
        </button>
      </div>

      {showJd && (
        <pre className="mt-4 max-h-72 overflow-auto rounded-md border border-line bg-surface p-4 font-sans text-sm whitespace-pre-wrap text-muted">
          {jdText}
        </pre>
      )}

      {warnings.length > 0 && (
        <section aria-label="Wording to review" className="mt-6 rounded-md border border-warn/30 bg-warn-soft p-4">
          <h3 className="text-sm font-semibold text-warn">Review this wording in the job description</h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {warnings.map((w) => (
              <li key={w.phrase}>
                <span className="font-medium">&ldquo;{w.phrase}&rdquo;</span> <span className="text-ink/80">{w.issue}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink/70">These phrases are never used to score people. The job post leaves them out.</p>
        </section>
      )}

      {locked && <p className="mt-6 rounded-md border border-line bg-surface px-3 py-2 text-sm text-muted">{lockedReason}</p>}

      <div className="relative mt-6 overflow-x-auto rounded-md border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-line text-left">
              <th className="label px-3 py-2 font-semibold">Criterion</th>
              <th className="label w-40 px-3 py-2 font-semibold">Type</th>
              <th className="label w-44 px-3 py-2 font-semibold">Weight</th>
              <th className="w-10 px-2 py-2"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {criteria.map((c, i) => (
              <tr key={c.id} className="align-top">
                <td className="px-3 py-3">
                  <label className="sr-only" htmlFor={`name-${c.id}`}>Criterion {i + 1} name</label>
                  <input
                    id={`name-${c.id}`}
                    className="input font-medium"
                    value={c.name}
                    onChange={(e) => update(c.id, { name: e.target.value })}
                    placeholder="For example: FHA loan experience"
                    maxLength={70}
                    disabled={locked}
                  />
                  <label className="sr-only" htmlFor={`desc-${c.id}`}>What counts as evidence</label>
                  <input
                    id={`desc-${c.id}`}
                    className="input mt-1.5 text-muted"
                    value={c.description}
                    onChange={(e) => update(c.id, { description: e.target.value })}
                    placeholder="What counts as evidence?"
                    maxLength={240}
                    disabled={locked}
                  />
                </td>
                <td className="px-3 py-3">
                  <div role="radiogroup" aria-label={`Type for ${c.name || "criterion"}`} className="inline-flex rounded-md border border-line p-0.5">
                    {(["must", "nice"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={c.type === type}
                        onClick={() => update(c.id, { type })}
                        className={`rounded px-2 py-1 text-xs font-medium ${c.type === type ? "bg-accent text-white" : "text-muted hover:text-ink"}`}
                      >
                        {type === "must" ? "Must-have" : "Nice-to-have"}
                      </button>
                    ))}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={c.weight}
                      onChange={(e) => update(c.id, { weight: Number(e.target.value) })}
                      aria-label={`Weight for ${c.name || "criterion"}`}
                      className="w-24 accent-[var(--color-accent)]"
                    />
                    <span className="w-4 text-right font-mono tabular-nums">{c.weight}</span>
                  </div>
                </td>
                <td className="px-2 py-3">
                  {!locked && (
                    <button
                      type="button"
                      className="btn btn-quiet px-2"
                      onClick={() => setCriteria((list) => list.filter((x) => x.id !== c.id))}
                      aria-label={`Remove ${c.name || "criterion"}`}
                    >
                      ×
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {!locked && criteria.length < 10 && (
            <button type="button" className="btn btn-secondary" onClick={addCriterion}>
              Add criterion
            </button>
          )}
          <span className="text-sm text-muted">
            {criteria.length} criteria, {mustCount} must-have{mustCount === 1 ? "" : "s"}
          </span>
        </div>
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving || invalid}>
          {saving ? "Saving…" : confirmed ? "Save criteria" : "Confirm criteria"}
        </button>
      </div>
      {invalid && criteria.length > 0 && <p className="mt-2 text-right text-xs text-muted">Every criterion needs a name.</p>}
      <div className="mt-3">
        <ErrorNote message={error} />
      </div>
    </div>
  );
}
