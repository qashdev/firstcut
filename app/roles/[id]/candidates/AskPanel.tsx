"use client";
import { useState } from "react";
import { api } from "@/lib/client/fetch";
import type { Candidate } from "@/lib/types";
import { Panel } from "@/components/Panel";
import { ErrorNote } from "@/components/ErrorNote";

type Answer = { answer: string; citations: { candidateId: string; quote: string }[]; droppedCitations: number };

const EXAMPLES = [
  "Who has worked with self-employed borrowers?",
  "Who has VA loan experience, and how much?",
  "Which candidates have managed referral partners?",
];

export function AskPanel({
  roleId,
  live,
  candidates,
  displayName,
  maskFor,
  onClose,
  onOpenQuote,
}: {
  roleId: string;
  live: boolean;
  candidates: Candidate[];
  displayName: (c: Candidate) => string;
  maskFor: (c: Candidate, text: string) => string;
  onClose: () => void;
  onOpenQuote: (candidateId: string, quote: string) => void;
}) {
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);

  const nameOf = (id: string) => {
    const c = candidates.find((x) => x.id === id);
    return c ? displayName(c) : "a candidate";
  };

  const maskQuote = (id: string, text: string) => {
    const c = candidates.find((x) => x.id === id);
    return c ? maskFor(c, text) : text;
  };

  async function ask(q: string) {
    setBusy(true);
    setError(null);
    setAnswer(null);
    try {
      setAnswer(await api<Answer>(`/api/roles/${roleId}/ask`, { body: { question: q } }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // The server marks candidates as {{id}}; show their name (or blind label) instead.
  const answerText = answer?.answer.replace(/\{\{([\w-]+)\}\}/g, (_m, id: string) => nameOf(id));

  return (
    <Panel title="Ask about these candidates" onClose={onClose}>
      <div className="space-y-4 p-5">
        <p className="text-sm text-muted">
          Answers come only from the resumes in this role. Every quote is checked against the resume before it is shown.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim().length >= 5) ask(question.trim());
          }}
          className="flex gap-2"
        >
          <label htmlFor="ask" className="sr-only">Your question</label>
          <input
            id="ask"
            className="input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Who has worked with self-employed borrowers?"
            maxLength={300}
            disabled={!live}
          />
          <button type="submit" className="btn btn-primary" disabled={!live || busy || question.trim().length < 5}>
            {busy ? "Reading…" : "Ask"}
          </button>
        </form>
        {!live && <p className="text-xs text-muted">Needs live AI, which is off in this copy.</p>}
        {live && !answer && !busy && (
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button key={ex} type="button" className="btn btn-secondary text-xs" onClick={() => { setQuestion(ex); ask(ex); }}>
                {ex}
              </button>
            ))}
          </div>
        )}
        <ErrorNote message={error} />
        {answer && (
          <div className="space-y-3">
            <p className="text-sm whitespace-pre-wrap">{answerText}</p>
            {answer.citations.length > 0 && (
              <div>
                <h3 className="label">Proof</h3>
                <ul className="mt-2 space-y-2">
                  {answer.citations.map((c, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        className="block w-full rounded border-l-2 border-accent bg-surface px-3 py-2 text-left text-sm hover:bg-accent-soft"
                        onClick={() => onOpenQuote(c.candidateId, c.quote)}
                      >
                        <span className="font-medium">{nameOf(c.candidateId)}</span>
                        <span className="mt-0.5 block font-serif text-ink/80">&ldquo;{maskQuote(c.candidateId, c.quote)}&rdquo;</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {answer.droppedCitations > 0 && (
              <p className="text-xs text-warn">
                {answer.droppedCitations} quote{answer.droppedCitations === 1 ? "" : "s"} from the AI could not be found in the resumes and {answer.droppedCitations === 1 ? "was" : "were"} removed.
              </p>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
