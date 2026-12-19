"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { maskText } from "@/lib/blind";
import type { Row } from "@/lib/client/ranking";
import { MAX_RATING, RATING_LABELS } from "@/lib/scoring/constants";
import type { Candidate, Criterion, Decision } from "@/lib/types";
import { Panel } from "@/components/Panel";
import { DecisionButtons, EvidenceLabel, GroupTag, HmBadge, RatingPips } from "@/components/candidate-bits";
import { ResumeText, type QuoteRef } from "./ResumeText";
import { OutreachSection } from "./OutreachSection";

export type DrawerFocus = { candidateId: string; criterionId?: string; quote?: string };

type Props = {
  row: Row;
  criteria: Criterion[];
  focus: DrawerFocus;
  blind: boolean;
  label: string;
  live: boolean;
  onClose: () => void;
  onDecide: (d: Decision | null) => void;
  onCandidate: (c: Candidate) => void;
};

export function CandidateDrawer({ row, criteria, focus, blind, label, live, onClose, onDecide, onCandidate }: Props) {
  const c = row.candidate;
  const a = c.assessment!;
  const name = blind ? label : c.name;

  const mask = useCallback(
    (text: string) => (blind ? maskText(text, c.name, label, a.educationInstitutions) : text),
    [blind, c.name, label, a.educationInstitutions],
  );

  // Every verified quote gets a key like "c2-0" so the list and the resume can point at each other.
  const quotes = useMemo<QuoteRef[]>(() => {
    const list = a.criteria.flatMap((r) => r.quotes.map((quote, i) => ({ key: `${r.criterionId}-${i}`, quote })));
    if (focus.quote) list.push({ key: "asked", quote: focus.quote });
    return list;
  }, [a.criteria, focus.quote]);

  const initialKey = focus.quote
    ? "asked"
    : focus.criterionId && a.criteria.find((r) => r.criterionId === focus.criterionId)?.quotes.length
      ? `${focus.criterionId}-0`
      : null;
  const [activeKey, setActiveKey] = useState<string | null>(initialKey);
  const criterionRefs = useRef<Record<string, HTMLLIElement | null>>({});

  useEffect(() => {
    if (focus.criterionId) criterionRefs.current[focus.criterionId]?.scrollIntoView({ block: "start" });
  }, [focus.criterionId]);

  return (
    <Panel title={`${name}: ${row.score.score} / 100`} onClose={onClose} wide>
      <div className="lg:flex lg:h-full lg:flex-col">
      <div className="border-b border-line bg-surface px-5 py-4 lg:shrink-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-lg font-semibold">{name}</p>
            <p className="text-sm text-muted">
              {mask(a.headline)}
              {a.totalYearsExperience !== null && ` · about ${a.totalYearsExperience} years' experience`}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <GroupTag group={row.score.group} />
              <span className="text-xs text-muted">Rank #{row.rank}</span>
              <HmBadge feedback={c.hmFeedback} />
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="font-mono text-3xl font-semibold tabular-nums">
              {row.score.score}
              <span className="text-sm font-normal text-muted"> / 100</span>
            </span>
            <DecisionButtons value={c.decision} onChange={onDecide} name={name} />
          </div>
        </div>
        <p className="mt-3 text-sm">{mask(a.oneLineReason)}</p>
        {c.hmFeedback?.note && (
          <p className="mt-2 rounded bg-paper px-3 py-2 text-sm">
            <span className="font-medium">Hiring manager&apos;s note:</span> {c.hmFeedback.note}
          </p>
        )}
      </div>

      <div className="grid lg:min-h-0 lg:flex-1 lg:grid-cols-2">
        {/* Left: the reasoning */}
        <div className="space-y-6 px-5 py-5 lg:overflow-auto">
          {c.flags.length > 0 && (
            <div className="rounded-md border border-warn/30 bg-warn-soft p-3 text-sm text-warn" role="note">
              {c.flags.map((f) => (
                <p key={f}>{f}</p>
              ))}
              <p className="mt-1 text-xs text-ink/70">The AI was told to ignore it, and the score comes only from evidence we could check. The person is not rejected.</p>
            </div>
          )}

          <section aria-labelledby="evidence-heading">
            <h3 id="evidence-heading" className="label">Evidence per criterion</h3>
            <p className="mt-1 text-xs text-muted">Click a quote to see it in the resume. Every quote below was found word for word by our code.</p>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {criteria.map((criterion) => {
                const r = a.criteria.find((x) => x.criterionId === criterion.id);
                const focused = focus.criterionId === criterion.id;
                return (
                  <li
                    key={criterion.id}
                    ref={(el) => {
                      criterionRefs.current[criterion.id] = el;
                    }}
                    className={`py-3 ${focused ? "bg-accent-soft/40 -mx-2 px-2" : ""}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-medium">
                        {criterion.name}
                        {criterion.type === "must" && <span className="ml-2 text-xs font-normal text-muted">must-have</span>}
                      </p>
                      <span className="flex items-center gap-2">
                        <EvidenceLabel result={r} />
                        <RatingPips result={r} />
                      </span>
                    </div>
                    {r && <p className="mt-1 text-sm text-ink/80">{mask(r.reason)}</p>}
                    {r?.unverified && (
                      <p className="mt-1 text-xs text-warn">
                        The AI claimed evidence here that we could not find in the resume
                        {r.droppedQuotes > 0 ? ` (${r.droppedQuotes} quote${r.droppedQuotes === 1 ? "" : "s"} removed)` : ""}, so the rating was capped at 1.
                      </p>
                    )}
                    {r && !r.unverified && r.droppedQuotes > 0 && (
                      <p className="mt-1 text-xs text-muted">{r.droppedQuotes} quote could not be found and was removed.</p>
                    )}
                    {r?.quotes.map((quote, i) => {
                      const key = `${criterion.id}-${i}`;
                      const active = activeKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setActiveKey(key)}
                          aria-pressed={active}
                          className={`mt-2 block w-full rounded border-l-2 px-3 py-1.5 text-left font-serif text-sm ${
                            active ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-accent/50"
                          }`}
                        >
                          &ldquo;{mask(quote)}&rdquo;
                        </button>
                      );
                    })}
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="calc-heading">
            <h3 id="calc-heading" className="label">How the score is calculated</h3>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-1 font-medium">Criterion</th>
                  <th className="py-1 text-right font-medium">Weight</th>
                  <th className="py-1 text-right font-medium">Rating</th>
                  <th className="py-1 text-right font-medium">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono text-xs">
                {row.score.lines.map((l) => (
                  <tr key={l.criterionId}>
                    <td className="py-1 font-sans">{l.name}</td>
                    <td className="py-1 text-right">{l.weight}</td>
                    <td className="py-1 text-right">{l.rating}/4</td>
                    <td className="py-1 text-right">{l.points.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 font-mono text-xs text-muted">
              100 × {row.score.lines.reduce((s, l) => s + l.points, 0).toFixed(2)} ÷ {row.score.totalWeight} (total weight) ={" "}
              <span className="font-semibold text-ink">{row.score.score}</span>
            </p>
            <p className="mt-1 text-xs text-muted">
              Points = weight × rating ÷ {MAX_RATING}. Ratings: {RATING_LABELS.map((l, i) => `${i} ${l.toLowerCase()}`).join(", ")}.
              The AI rates evidence; it never gives the overall score.
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="label">Strengths</h3>
              <ul className="mt-1 space-y-1 text-sm">
                {a.topStrengths.map((s) => (
                  <li key={s}>{mask(s)}</li>
                ))}
              </ul>
              {a.transferableStrength && (
                <>
                  <h3 className="label mt-3">Transferable strength</h3>
                  <p className="mt-1 text-sm">{mask(a.transferableStrength)}</p>
                </>
              )}
            </div>
            <div>
              <h3 className="label">Biggest gap</h3>
              <p className="mt-1 text-sm">{mask(a.biggestGap)}</p>
              {a.thingsToClarify.length > 0 && (
                <>
                  <h3 className="label mt-3">Things to clarify</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-sm">
                    {a.thingsToClarify.map((t) => (
                      <li key={t}>{mask(t)}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </section>

          <OutreachSection candidate={c} live={live} blind={blind} displayName={name} mask={mask} onCandidate={onCandidate} />
        </div>

        {/* Right: the resume itself, with the selected quote highlighted */}
        <div className="border-t border-line bg-surface lg:overflow-auto lg:border-t-0 lg:border-l">
          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface/95 px-5 py-2 text-xs text-muted backdrop-blur">
            <span>Resume text · {c.fileName && !blind ? c.fileName : "file name hidden"}</span>
            {!blind && (c.contact.emails.length > 0 || c.contact.phones.length > 0) && (
              <span className="truncate">
                {[...c.contact.emails, ...c.contact.phones].join(" · ")}
              </span>
            )}
            {blind && <span>Contact details hidden in blind mode</span>}
          </div>
          <div className="px-6 py-5">
            <ResumeText text={c.resumeText} quotes={quotes} activeKey={activeKey} mask={mask} />
          </div>
        </div>
      </div>
      </div>
    </Panel>
  );
}
