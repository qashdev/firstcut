"use client";
import { useState } from "react";
import { api } from "@/lib/client/fetch";
import type { Candidate, Outreach } from "@/lib/types";
import { CopyButton } from "@/components/CopyButton";
import { ErrorNote } from "@/components/ErrorNote";

type Props = {
  candidate: Candidate;
  live: boolean;
  blind: boolean;
  displayName: string;
  mask: (s: string) => string;
  onCandidate: (c: Candidate) => void;
};

export function OutreachSection({ candidate, live, blind, displayName, mask, onCandidate }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const outreach = candidate.outreach;

  async function prepare() {
    setBusy(true);
    setError(null);
    try {
      const { outreach } = await api<{ outreach: Outreach }>(`/api/candidates/${candidate.id}/outreach`);
      onCandidate({ ...candidate, outreach });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="next-heading" className="border-t border-line pt-5">
      <h3 id="next-heading" className="label">Next steps</h3>
      {!outreach ? (
        <div className="mt-2">
          <p className="text-sm text-muted">Interview questions aimed at {displayName}&apos;s gaps and unverified claims, plus invite and decline drafts.</p>
          <button type="button" className="btn btn-primary mt-3" onClick={prepare} disabled={busy || !live}>
            {busy ? "Preparing…" : "Prepare interview questions and emails"}
          </button>
          {!live && <p className="mt-2 text-xs text-muted">Needs live AI, which is off in this copy.</p>}
          <div className="mt-2">
            <ErrorNote message={error} />
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-5">
          <ol className="space-y-3">
            {outreach.questions.map((q, i) => (
              <li key={i} className="text-sm">
                <p className="font-medium">
                  {i + 1}. {mask(q.question)}
                </p>
                <p className="mt-0.5 text-xs text-muted">Checks: {mask(q.targets)}</p>
                <p className="mt-1 rounded bg-surface px-3 py-2 text-xs text-ink/80">
                  <span className="font-semibold">A good answer: </span>
                  {mask(q.goodAnswer)}
                </p>
              </li>
            ))}
          </ol>
          <EmailDraft title="Invite to interview" draft={outreach.inviteEmail} to={blind ? "" : candidate.contact.emails[0] ?? ""} />
          <EmailDraft title="Kind decline" draft={outreach.declineEmail} to={blind ? "" : candidate.contact.emails[0] ?? ""} />
          <p className="text-xs text-muted">Drafts only. FirstCut never sends email; you review and send it yourself.</p>
        </div>
      )}
    </section>
  );
}

function EmailDraft({ title, draft, to }: { title: string; draft: { subject: string; body: string }; to: string }) {
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const id = title.replace(/\s+/g, "-").toLowerCase();

  return (
    <div className="rounded-md border border-line bg-surface p-3">
      <p className="text-sm font-semibold">{title}</p>
      <label htmlFor={`${id}-subject`} className="mt-2 block text-xs text-muted">Subject</label>
      <input id={`${id}-subject`} className="input mt-1" value={subject} onChange={(e) => setSubject(e.target.value)} />
      <label htmlFor={`${id}-body`} className="mt-2 block text-xs text-muted">Message</label>
      <textarea id={`${id}-body`} className="input mt-1 h-40 resize-y" value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="mt-2 flex flex-wrap gap-2">
        <CopyButton text={`Subject: ${subject}\n\n${body}`} label="Copy email" />
        <a className="btn btn-secondary" href={mailto}>
          Open in email app
        </a>
      </div>
    </div>
  );
}
