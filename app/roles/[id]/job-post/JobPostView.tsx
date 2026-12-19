"use client";
import { useState } from "react";
import { api } from "@/lib/client/fetch";
import type { JobPost } from "@/lib/types";
import { CopyButton } from "@/components/CopyButton";
import { ErrorNote } from "@/components/ErrorNote";

// Placeholders like [Add salary range] are shown highlighted so they can't be missed.
function WithPlaceholders({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]\n]{2,60}\])/g);
  return (
    <>
      {parts.map((part, i) =>
        /^\[[^\]]+\]$/.test(part) ? (
          <span key={i} className="rounded bg-warn-soft px-1 font-medium text-warn">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function JobPostView({ roleId, initial, live, jdText }: { roleId: string; initial: JobPost | null; live: boolean; jdText: string }) {
  const [post, setPost] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const { jobPost } = await api<{ jobPost: JobPost }>(`/api/roles/${roleId}/job-post`);
      setPost(jobPost);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!post) {
    return (
      <div className="max-w-2xl">
        <h2 className="text-lg font-semibold">Job post and where to publish it</h2>
        <p className="mt-1 text-sm text-muted">
          FirstCut writes a full post, a short version for WhatsApp or X, and a search-friendly title, using only facts
          from your job description. Missing facts become visible placeholders, never guesses. Then it picks the best
          platforms from a fixed catalogue.
        </p>
        <button type="button" className="btn btn-primary mt-4" onClick={generate} disabled={busy || !live}>
          {busy ? "Writing the post…" : "Create job post"}
        </button>
        {!live && <p className="mt-2 text-xs text-muted">Needs live AI, which is off in this copy.</p>}
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-6">
        {post.missing.length > 0 && (
          <section className="rounded-md border border-warn/30 bg-warn-soft p-4" aria-label="Missing facts">
            <h2 className="text-sm font-semibold text-warn">Fill these in before publishing</h2>
            <p className="mt-1 text-sm">The job description doesn&apos;t say, so FirstCut left placeholders instead of guessing:</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {post.missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <div className="flex items-center justify-between gap-3">
            <h2 className="label">Search-friendly title</h2>
            <CopyButton text={post.title} />
          </div>
          <p className="mt-2 text-lg font-semibold">{post.title}</p>
        </section>

        <section>
          <div className="flex items-center justify-between gap-3">
            <h2 className="label">Full post · LinkedIn or careers page</h2>
            <CopyButton text={post.fullPost} />
          </div>
          <div className="mt-2 rounded-md border border-line bg-surface p-5 text-sm leading-6 whitespace-pre-wrap">
            <WithPlaceholders text={post.fullPost} />
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between gap-3">
            <h2 className="label">Short version · WhatsApp or X</h2>
            <span className="flex items-center gap-3">
              <span className="text-xs text-muted">{post.shortPost.length} / 600 characters</span>
              <CopyButton text={post.shortPost} />
            </span>
          </div>
          <div className="mt-2 rounded-md border border-line bg-surface p-4 text-sm leading-6 whitespace-pre-wrap">
            <WithPlaceholders text={post.shortPost} />
          </div>
        </section>

        <details className="text-sm">
          <summary className="cursor-pointer text-muted">Original job description</summary>
          <pre className="mt-2 font-sans whitespace-pre-wrap text-muted">{jdText}</pre>
        </details>
      </div>

      <aside className="space-y-4">
        <h2 className="label">Where to post it</h2>
        <ol className="space-y-3">
          {post.platforms.map((p, i) => (
            <li key={p.id} className="rounded-md border border-line bg-surface p-3 text-sm">
              <p className="font-semibold">
                <span className="mr-2 font-mono text-muted">{i + 1}</span>
                {p.name}
              </p>
              <p className="mt-1">{p.reason}</p>
              <p className="mt-1 text-xs text-muted">Reaches: {p.audience}</p>
              <p className="mt-2 rounded bg-paper px-2 py-1.5 text-xs">
                <span className="font-semibold">Tip: </span>
                {p.tip}
              </p>
            </li>
          ))}
        </ol>
        {post.skip && (
          <div className="rounded-md border border-line p-3 text-sm">
            <p className="font-semibold">Skip: {post.skip.name}</p>
            <p className="mt-1 text-muted">{post.skip.reason}</p>
          </div>
        )}
        <p className="text-xs text-muted">Platforms are chosen from FirstCut&apos;s own catalogue, so none are invented. FirstCut never posts for you.</p>
        {live && (
          <button type="button" className="btn btn-secondary w-full" onClick={generate} disabled={busy}>
            {busy ? "Writing…" : "Write it again"}
          </button>
        )}
        <ErrorNote message={error} />
      </aside>
    </div>
  );
}
