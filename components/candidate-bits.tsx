"use client";
import { GROUP_LABELS, RATING_LABELS } from "@/lib/scoring/constants";
import type { Group } from "@/lib/scoring/score";
import type { CriterionResult, Decision, HmFeedback } from "@/lib/types";

export function RatingPips({ result }: { result: CriterionResult | undefined }) {
  const rating = result?.rating ?? 0;
  const label = result?.unverified ? `${RATING_LABELS[rating]}, unverified` : RATING_LABELS[rating];
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Rating ${rating} of 4: ${label}`}>
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={`h-2.5 w-2.5 rounded-sm ${n <= rating ? (result?.unverified ? "bg-warn" : "bg-accent") : "bg-line"}`}
        />
      ))}
    </span>
  );
}

export function EvidenceLabel({ result }: { result: CriterionResult | undefined }) {
  if (!result) return <span className="text-xs text-muted">Not assessed</span>;
  if (result.unverified) return <span className="tag bg-warn-soft text-warn">Unverified</span>;
  if (result.evidenceStatus === "not_mentioned") return <span className="tag bg-paper text-muted">Not mentioned in the resume</span>;
  if (result.evidenceStatus === "contradicted") return <span className="tag bg-danger/10 text-danger">Contradicted</span>;
  return <span className="tag bg-accent-soft text-accent">Shown</span>;
}

export function Movement({ value }: { value: number | undefined }) {
  if (!value) return null;
  return (
    <span className={`text-xs font-medium ${value > 0 ? "text-accent" : "text-muted"}`}>
      {value > 0 ? `up ${value}` : `down ${-value}`}
    </span>
  );
}

const GROUP_STYLE: Record<Group, string> = {
  strong: "bg-accent-soft text-accent",
  second: "bg-warn-soft text-warn",
  unclear: "bg-paper text-muted border border-line",
};

export function GroupTag({ group }: { group: Group }) {
  return <span className={`tag ${GROUP_STYLE[group]}`}>{GROUP_LABELS[group]}</span>;
}

const DECISIONS: { value: Decision; label: string }[] = [
  { value: "shortlist", label: "Shortlist" },
  { value: "maybe", label: "Maybe" },
  { value: "pass", label: "Pass" },
];

export function DecisionButtons({
  value,
  onChange,
  name,
}: {
  value: Decision | null;
  onChange: (d: Decision | null) => void;
  name: string;
}) {
  return (
    <div role="group" aria-label={`Your decision for ${name}`} className="inline-flex rounded-md border border-line bg-surface p-0.5">
      {DECISIONS.map((d) => {
        const active = value === d.value;
        const activeStyle =
          d.value === "shortlist" ? "bg-accent text-white" : d.value === "maybe" ? "bg-warn-soft text-warn" : "bg-ink/80 text-white";
        return (
          <button
            key={d.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? null : d.value)}
            className={`rounded px-2 py-1 text-xs font-medium ${active ? activeStyle : "text-muted hover:text-ink"}`}
          >
            {d.label}
          </button>
        );
      })}
    </div>
  );
}

export function HmBadge({ feedback }: { feedback: HmFeedback | null }) {
  if (!feedback) return null;
  return (
    <span
      className={`tag ${feedback.vote === "interview" ? "bg-accent-soft text-accent" : "bg-paper text-muted border border-line"}`}
      title={feedback.note || undefined}
    >
      Hiring manager: {feedback.vote === "interview" ? "Interview" : "Not now"}
      {feedback.note ? " · note" : ""}
    </span>
  );
}
