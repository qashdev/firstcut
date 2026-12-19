"use client";
import { useRef, useState } from "react";
import { api } from "@/lib/client/fetch";
import type { Candidate } from "@/lib/types";

const MAX_FILES = 30;
const MAX_BYTES = 4 * 1024 * 1024;
const CONCURRENCY = 2; // two files at a time keeps us inside the AI's per-minute limit
const ACCEPTED = [".pdf", ".docx", ".txt"];

type Status = "waiting" | "reading" | "analysing" | "done" | "failed";
type Item = { key: string; file: File; status: Status; error: string | null; candidateId: string | null };

const STATUS_TEXT: Record<Status, string> = {
  waiting: "Waiting",
  reading: "Reading",
  analysing: "Analysing",
  done: "Done",
  failed: "Failed",
};

type Props = {
  roleId: string;
  disabledReason: string | null;
  startOpen: boolean;
  failedCandidates: Candidate[];
  onCandidate: (c: Candidate) => void;
};

export function Uploader({ roleId, disabledReason, startOpen, failedCandidates, onCandidate }: Props) {
  const [open, setOpen] = useState(startOpen);
  const [items, setItems] = useState<Item[]>([]);
  const [running, setRunning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function patch(key: string, change: Partial<Item>) {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...change } : i)));
  }

  function addFiles(files: FileList | File[]) {
    const list = Array.from(files);
    const problems: string[] = [];
    const accepted: Item[] = [];
    for (const file of list) {
      const ext = "." + (file.name.toLowerCase().split(".").pop() ?? "");
      if (!ACCEPTED.includes(ext)) problems.push(`${file.name}: only PDF, DOCX and TXT files are supported`);
      else if (file.size > MAX_BYTES) problems.push(`${file.name}: larger than 4 MB`);
      else accepted.push({ key: `${file.name}-${file.size}-${crypto.randomUUID()}`, file, status: "waiting", error: null, candidateId: null });
    }
    const waiting = items.filter((i) => i.status === "waiting").length;
    const room = Math.max(0, MAX_FILES - waiting);
    if (accepted.length > room) problems.push(`Only ${MAX_FILES} files per batch; ${accepted.length - room} were left out. Add them in the next batch.`);
    setItems((current) => [...current, ...accepted.slice(0, room)]);
    setNotice(problems.length ? problems.join(". ") + "." : null);
  }

  // Processes one file: upload and read it, then analyse it. Each step can fail on its own.
  async function processItem(item: Item) {
    let candidateId = item.candidateId;
    try {
      if (!candidateId) {
        patch(item.key, { status: "reading", error: null });
        const form = new FormData();
        form.append("file", item.file);
        const { candidate } = await api<{ candidate: Candidate }>(`/api/roles/${roleId}/candidates`, { form });
        candidateId = candidate.id;
        patch(item.key, { candidateId });
      }
      patch(item.key, { status: "analysing", error: null });
      const { candidate } = await api<{ candidate: Candidate }>(`/api/candidates/${candidateId}/analyse`);
      patch(item.key, { status: "done" });
      onCandidate(candidate);
    } catch (e) {
      patch(item.key, { status: "failed", error: (e as Error).message, candidateId });
    }
  }

  // A tiny queue: CONCURRENCY workers each take the next waiting file until none are left.
  // One failure only marks that file as Failed; the others carry on.
  async function runQueue(batch: Item[]) {
    if (batch.length === 0) return;
    setRunning(true);
    const queue = [...batch];
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        await processItem(item);
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
    setRunning(false);
  }

  function retry(item: Item) {
    patch(item.key, { status: "waiting", error: null });
    runQueue([{ ...item, status: "waiting", error: null }]);
  }

  async function retryStored(candidate: Candidate) {
    setNotice(null);
    try {
      const { candidate: updated } = await api<{ candidate: Candidate }>(`/api/candidates/${candidate.id}/analyse`);
      onCandidate(updated);
    } catch (e) {
      setNotice(`${candidate.fileName}: ${(e as Error).message}`);
    }
  }

  const waitingCount = items.filter((i) => i.status === "waiting").length;
  const doneCount = items.filter((i) => i.status === "done").length;
  const queueKeys = new Set(items.map((i) => i.candidateId));
  const storedProblems = failedCandidates.filter((c) => !queueKeys.has(c.id));

  return (
    <section aria-labelledby="upload-heading" className="no-print rounded-lg border border-line bg-surface">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div>
          <h2 id="upload-heading" className="font-semibold">Upload resumes</h2>
          <p className="text-sm text-muted">PDF, DOCX or TXT · up to 30 per batch · 4 MB each</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? "Hide" : "Add resumes"}
        </button>
      </div>

      {open && (
        <div className="border-t border-line p-4">
          {disabledReason ? (
            <p className="text-sm text-muted">{disabledReason}</p>
          ) : (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  addFiles(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center rounded-md border-2 border-dashed px-4 py-8 text-center ${
                  dragging ? "border-accent bg-accent-soft" : "border-line"
                }`}
              >
                <p className="text-sm">Drag resumes here, or</p>
                <button type="button" className="btn btn-secondary mt-2" onClick={() => inputRef.current?.click()}>
                  Choose files
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt"
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files) addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <p className="mt-3 max-w-md text-xs text-muted">
                  Contact details are removed before the AI reads a resume. Please use fictional resumes in this demo.
                </p>
              </div>

              {notice && <p className="mt-3 rounded bg-warn-soft px-3 py-2 text-sm text-warn">{notice}</p>}

              {items.length > 0 && (
                <>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-sm text-muted" aria-live="polite">
                      {doneCount} of {items.length} done
                    </p>
                    <button type="button" className="btn btn-primary" disabled={running || waitingCount === 0} onClick={() => runQueue(items.filter((i) => i.status === "waiting"))}>
                      {running ? "Analysing…" : waitingCount === 0 ? "All files processed" : `Analyse ${waitingCount} resume${waitingCount === 1 ? "" : "s"}`}
                    </button>
                  </div>
                  <ul className="mt-2 divide-y divide-line rounded-md border border-line">
                    {items.map((item) => (
                      <li key={item.key} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                        <span className="min-w-0 truncate">{item.file.name}</span>
                        <span className="flex items-center gap-2">
                          <StatusTag status={item.status} />
                          {item.status === "failed" && (
                            <button type="button" className="btn btn-secondary px-2 py-0.5 text-xs" onClick={() => retry(item)}>
                              Retry
                            </button>
                          )}
                          {item.status === "waiting" && !running && (
                            <button
                              type="button"
                              className="btn btn-quiet px-2 py-0.5 text-xs"
                              onClick={() => setItems((list) => list.filter((i) => i.key !== item.key))}
                            >
                              Remove
                            </button>
                          )}
                        </span>
                        {item.error && <p className="w-full text-xs text-danger">{item.error}</p>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>
      )}

      {storedProblems.length > 0 && !disabledReason && (
        <div className="border-t border-line px-4 py-3">
          <p className="text-sm font-medium">Needs attention</p>
          <ul className="mt-1 space-y-1">
            {storedProblems.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="truncate">{c.fileName}</span>
                <span className="flex items-center gap-2">
                  <span className="text-xs text-danger">{c.error ?? "Not analysed yet"}</span>
                  <button type="button" className="btn btn-secondary px-2 py-0.5 text-xs" onClick={() => retryStored(c)}>
                    Retry
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function StatusTag({ status }: { status: Status }) {
  const style: Record<Status, string> = {
    waiting: "bg-paper text-muted border border-line",
    reading: "bg-accent-soft text-accent",
    analysing: "bg-accent-soft text-accent",
    done: "bg-accent text-white",
    failed: "bg-danger/10 text-danger",
  };
  return <span className={`tag ${style[status]}`}>{STATUS_TEXT[status]}{status === "reading" || status === "analysing" ? "…" : ""}</span>;
}
