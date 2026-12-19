"use client";
import { useState } from "react";
import { api } from "@/lib/client/fetch";
import type { Candidate, Role } from "@/lib/types";
import { Panel } from "@/components/Panel";
import { CopyButton } from "@/components/CopyButton";
import { ErrorNote } from "@/components/ErrorNote";

export function SharePanel({
  roleId,
  share,
  readOnly,
  onChange,
  onClose,
  candidates,
  displayName,
}: {
  roleId: string;
  share: Role["share"];
  readOnly: boolean;
  onChange: (share: Role["share"]) => void;
  onClose: () => void;
  candidates: Candidate[];
  displayName: (c: Candidate) => string;
}) {
  const [blind, setBlind] = useState(share?.blind ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // This panel only opens after a click, so window is always available here.
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  async function update(enabled: boolean, blindValue = blind) {
    setBusy(true);
    setError(null);
    try {
      const { share } = await api<{ share: Role["share"] }>(`/api/roles/${roleId}/share`, { body: { enabled, blind: blindValue } });
      onChange(share);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const link = share ? `${origin}/share/${share.token}` : "";
  const shortlisted = candidates.filter((c) => c.decision === "shortlist" || c.decision === "maybe");
  const responses = candidates.filter((c) => c.hmFeedback);

  return (
    <Panel title="Share with the hiring manager" onClose={onClose}>
      <div className="space-y-5 p-5 text-sm">
        <p className="text-muted">
          The hiring manager gets a read-only page with your shortlist and the proof behind each pick. They can mark each
          person <span className="font-medium text-ink">Interview</span> or <span className="font-medium text-ink">Not now</span> and
          leave a note, which shows up on your screen. No account needed.
        </p>
        <p className="text-muted">
          It shows the people you marked Shortlist or Maybe ({shortlisted.length} now). If you haven&apos;t marked anyone, it shows the Strong match group.
        </p>

        {readOnly ? (
          <p className="rounded bg-warn-soft px-3 py-2 text-warn">Sharing needs a database, which this sample-mode copy doesn&apos;t have.</p>
        ) : (
          <>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={blind}
                onChange={(e) => {
                  setBlind(e.target.checked);
                  if (share) update(true, e.target.checked);
                }}
                className="accent-[var(--color-accent)]"
              />
              Hide names and contact details on the shared page (blind)
            </label>

            {share ? (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input className="input font-mono text-xs" readOnly value={link} aria-label="Share link" onFocus={(e) => e.target.select()} />
                  <CopyButton text={link} label="Copy link" />
                </div>
                <div className="flex gap-2">
                  <a className="btn btn-secondary" href={link} target="_blank" rel="noreferrer">
                    Open shared page
                  </a>
                  <button type="button" className="btn btn-danger" onClick={() => update(false)} disabled={busy}>
                    Turn off link
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn-primary" onClick={() => update(true)} disabled={busy}>
                {busy ? "Creating…" : "Create share link"}
              </button>
            )}
          </>
        )}
        <ErrorNote message={error} />

        {responses.length > 0 && (
          <div>
            <h3 className="label">Responses so far</h3>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {responses.map((c) => (
                <li key={c.id} className="py-2">
                  <span className="font-medium">{displayName(c)}</span>:{" "}
                  {c.hmFeedback!.vote === "interview" ? "Interview" : "Not now"}
                  {c.hmFeedback!.note && <p className="text-muted">&ldquo;{c.hmFeedback!.note}&rdquo;</p>}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-muted">Refresh the page to see new responses.</p>
          </div>
        )}
      </div>
    </Panel>
  );
}
