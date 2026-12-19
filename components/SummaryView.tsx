"use client";
import { useState } from "react";
import { maskText } from "@/lib/blind";
import { api } from "@/lib/client/fetch";
import { blindLabels, buildRows } from "@/lib/client/ranking";
import type { Candidate, HmFeedback, Role } from "@/lib/types";
import { EvidenceLabel, GroupTag, RatingPips } from "./candidate-bits";

// Used by the hiring-manager share page (with response buttons) and the
// recruiter's printable summary (without them).
export function SummaryView({
  role,
  candidates,
  blind,
  token,
}: {
  role: Role;
  candidates: Candidate[];
  blind: boolean;
  token: string | null;
}) {
  const [feedback, setFeedback] = useState<Record<string, HmFeedback | null>>(
    Object.fromEntries(candidates.map((c) => [c.id, c.hmFeedback])),
  );
  const rows = buildRows(candidates, role.criteria);
  const picked = rows.filter((r) => r.candidate.decision === "shortlist" || r.candidate.decision === "maybe");
  const shown = picked.length > 0 ? picked : rows.filter((r) => r.score.group === "strong");
  const labels = blindLabels(candidates);
  const nameOf = (c: Candidate) => (blind ? labels[c.id] : c.name);
  const mask = (c: Candidate, text: string) => (blind ? maskText(text, c.name, labels[c.id], c.assessment?.educationInstitutions ?? []) : text);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <p className="label">Shortlist for review</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">{role.title}</h1>
      <p className="mt-2 text-sm text-muted">
        {shown.length} candidate{shown.length === 1 ? "" : "s"}
        {picked.length > 0 ? " picked by the recruiter" : " in the Strong match group"}. Every quote below was checked
        word for word against the candidate&apos;s resume. Scores are calculated from the criteria and weights shown, not by AI.
      </p>

      <div className="no-print mt-3">
        <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>

      <section className="mt-6">
        <h2 className="label">Criteria and weights</h2>
        <p className="mt-1 text-sm">
          {role.criteria.map((c) => `${c.name} (${c.type === "must" ? "must-have" : "nice-to-have"}, weight ${c.weight})`).join(" · ")}
        </p>
      </section>

      {shown.length === 0 && <p className="mt-8 text-sm text-muted">No candidates to show yet.</p>}

      <ol className="mt-6 space-y-6">
        {shown.map((row) => {
          const c = row.candidate;
          const a = c.assessment!;
          const fb = feedback[c.id];
          return (
            <li key={row.id} className="break-inside-avoid rounded-lg border border-line bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">{nameOf(c)}</p>
                  <p className="text-sm text-muted">{mask(c, a.headline)}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <GroupTag group={row.score.group} />
                    {c.decision && <span className="text-xs text-muted">Recruiter: {c.decision}</span>}
                  </div>
                </div>
                <p className="font-mono text-2xl font-semibold">
                  {row.score.score}
                  <span className="text-xs font-normal text-muted"> / 100</span>
                </p>
              </div>
              <p className="mt-3 text-sm">{mask(c, a.oneLineReason)}</p>
              <ul className="mt-3 divide-y divide-line border-y border-line text-sm">
                {role.criteria.map((criterion) => {
                  const r = a.criteria.find((x) => x.criterionId === criterion.id);
                  return (
                    <li key={criterion.id} className="py-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium">{criterion.name}</span>
                        <span className="flex items-center gap-2">
                          <EvidenceLabel result={r} />
                          <RatingPips result={r} />
                        </span>
                      </div>
                      {r?.quotes[0] && <p className="mt-1 font-serif text-ink/80">&ldquo;{mask(c, r.quotes[0])}&rdquo;</p>}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 text-sm">
                <span className="font-medium">Biggest gap:</span> {mask(c, a.biggestGap)}
              </p>
              {token && (
                <FeedbackForm
                  token={token}
                  candidateId={c.id}
                  name={nameOf(c)}
                  current={fb}
                  onSaved={(f) => setFeedback((all) => ({ ...all, [c.id]: f }))}
                />
              )}
              {!token && fb && (
                <p className="mt-3 text-sm text-muted">
                  Hiring manager: {fb.vote === "interview" ? "Interview" : "Not now"}
                  {fb.note && ` · "${fb.note}"`}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-8 text-xs text-muted">Prepared with FirstCut. The AI reads, the code does the maths, and people decide.</p>
    </div>
  );
}

function FeedbackForm({
  token,
  candidateId,
  name,
  current,
  onSaved,
}: {
  token: string;
  candidateId: string;
  name: string;
  current: HmFeedback | null;
  onSaved: (f: HmFeedback) => void;
}) {
  const [note, setNote] = useState(current?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(vote: HmFeedback["vote"]) {
    setBusy(true);
    setError(null);
    try {
      const { hmFeedback } = await api<{ hmFeedback: HmFeedback }>(`/api/share/${token}/feedback`, { body: { candidateId, vote, note } });
      onSaved(hmFeedback);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="no-print mt-4 border-t border-line pt-3">
      <label htmlFor={`note-${candidateId}`} className="text-xs text-muted">
        Your note for the recruiter (optional)
      </label>
      <textarea
        id={`note-${candidateId}`}
        className="input mt-1 h-16"
        value={note}
        maxLength={500}
        onChange={(e) => setNote(e.target.value)}
        placeholder="For example: strong on referrals, ask about compliance experience"
      />
      <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label={`Your response for ${name}`}>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => send("interview")} aria-pressed={current?.vote === "interview"}>
          Interview
        </button>
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => send("not_now")} aria-pressed={current?.vote === "not_now"}>
          Not now
        </button>
        {current && (
          <span className="text-xs text-muted">
            Sent: {current.vote === "interview" ? "Interview" : "Not now"}. You can change it.
          </span>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}
