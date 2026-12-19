"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/fetch";
import { ErrorNote } from "@/components/ErrorNote";

export function StartPanel({ live, sampleReady, sampleJd }: { live: boolean; sampleReady: boolean; sampleJd: string }) {
  const router = useRouter();
  const [jd, setJd] = useState("");
  const [busy, setBusy] = useState<"sample" | "role" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function trySample() {
    setBusy("sample");
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/sample");
      router.push(`/roles/${id}/candidates`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  async function createRole() {
    setBusy("role");
    setError(null);
    try {
      const { id } = await api<{ id: string }>("/api/roles", { body: { jdText: jd } });
      router.push(`/roles/${id}/criteria`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-line bg-surface p-5">
        <h2 className="font-semibold">See it with sample data</h2>
        <p className="mt-1 text-sm text-muted">
          A mortgage loan officer role and 12 fictional resumes, already analysed. Takes a few seconds.
        </p>
        <button type="button" className="btn btn-primary mt-4 w-full" onClick={trySample} disabled={busy !== null || !sampleReady}>
          {busy === "sample" ? "Loading sample…" : "Try with sample data"}
        </button>
        <p className="mt-2 text-xs text-muted">
          {sampleReady
            ? "Sample data: fictional people, results saved from a real run."
            : "Sample results have not been generated yet (run npm run sample:build)."}
        </p>
      </section>

      <section className="rounded-lg border border-line bg-surface p-5">
        <h2 className="font-semibold">New role</h2>
        <label htmlFor="jd" className="mt-1 block text-sm text-muted">
          Paste the job description. FirstCut proposes criteria for you to confirm.
        </label>
        <textarea
          id="jd"
          className="input mt-3 h-40 resize-y font-[inherit]"
          value={jd}
          onChange={(e) => setJd(e.target.value)}
          placeholder="Job title, responsibilities, requirements…"
          disabled={!live}
        />
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn btn-secondary" onClick={() => setJd(sampleJd)} disabled={!live || busy !== null}>
            Load sample role
          </button>
          <button
            type="button"
            className="btn btn-primary flex-1"
            onClick={createRole}
            disabled={!live || busy !== null || jd.trim().length < 100}
          >
            {busy === "role" ? "Reading the description…" : "Propose criteria"}
          </button>
        </div>
        {!live && (
          <p className="mt-2 text-xs text-muted">
            Live analysis is off in this copy (no AI key or database). The sample data still works.
          </p>
        )}
        {live && jd.trim().length > 0 && jd.trim().length < 100 && (
          <p className="mt-2 text-xs text-muted">Add a bit more detail (at least 100 characters).</p>
        )}
      </section>
      <ErrorNote message={error} />
    </div>
  );
}
