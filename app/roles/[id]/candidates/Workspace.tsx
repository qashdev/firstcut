"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/client/fetch";
import { blindLabels, buildRows, type Row } from "@/lib/client/ranking";
import { maskText } from "@/lib/blind";
import { GROUP_LABELS } from "@/lib/scoring/constants";
import type { Group } from "@/lib/scoring/score";
import type { Candidate, Criterion, Decision, Role } from "@/lib/types";
import { DeleteRoleButton } from "../../../DeleteRoleButton";
import { Uploader } from "./Uploader";
import { ShortlistList } from "./ShortlistList";
import { EvidenceMatrix } from "./EvidenceMatrix";
import { WeightsPanel } from "./WeightsPanel";
import { SuggestPanel } from "./SuggestPanel";
import { CandidateDrawer, type DrawerFocus } from "./CandidateDrawer";
import { CompareDialog } from "./CompareDialog";
import { AskPanel } from "./AskPanel";
import { SharePanel } from "./SharePanel";
import { downloadCsv } from "./csv";

type Props = { role: Role; initialCandidates: Candidate[]; live: boolean; readOnly: boolean };

const GROUP_ORDER: Group[] = ["strong", "second", "unclear"];
const GROUP_HELP: Record<Group, string> = {
  strong: "Score 70 or more and every must-have shown.",
  second: "Close calls: 45 to 69, one missing must-have, or a strong transferable background.",
  unclear: "Little evidence for what this role needs. Still worth a skim if you're short of people.",
};

export function Workspace({ role, initialCandidates, live, readOnly }: Props) {
  const [criteria, setCriteria] = useState<Criterion[]>(role.criteria);
  const [candidates, setCandidates] = useState<Candidate[]>(initialCandidates);
  const [blind, setBlind] = useState(false);
  const [view, setView] = useState<"list" | "matrix">("list");
  const [open, setOpen] = useState<DrawerFocus | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const [showAsk, setShowAsk] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [share, setShare] = useState(role.share);

  // Ranks with the weights as they were when the page opened, used to show "up 3".
  const [baseline] = useState(() => new Map(buildRows(initialCandidates, role.criteria).map((r) => [r.id, r.rank])));
  const rows = useMemo(() => buildRows(candidates, criteria), [candidates, criteria]);
  const labels = useMemo(() => blindLabels(candidates), [candidates]);
  const displayName = useCallback((c: Candidate) => (blind ? labels[c.id] : c.name), [blind, labels]);
  // In blind mode, AI-written text and quotes are masked too (names, school names).
  const maskFor = useCallback(
    (c: Candidate, text: string) =>
      blind ? maskText(text, c.name, labels[c.id], c.assessment?.educationInstitutions ?? []) : text,
    [blind, labels],
  );
  const movement = useCallback((row: Row) => {
    const before = baseline.get(row.id);
    return before === undefined ? undefined : before - row.rank;
  }, [baseline]);

  // Save weight changes a moment after the slider stops moving.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSaveState("saving");
    const timer = setTimeout(async () => {
      try {
        await api(`/api/roles/${role.id}/criteria`, { method: "PUT", body: { criteria } });
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [criteria, role.id]);

  function toggleBlind() {
    setBlind((b) => !b);
  }

  async function decide(id: string, decision: Decision | null) {
    const previous = candidates.find((c) => c.id === id)?.decision ?? null;
    setCandidates((list) => list.map((c) => (c.id === id ? { ...c, decision } : c)));
    if (readOnly) return; // the read-only sample keeps decisions on this page only
    try {
      await api(`/api/candidates/${id}`, { method: "PATCH", body: { decision } });
    } catch (e) {
      setCandidates((list) => list.map((c) => (c.id === id ? { ...c, decision: previous } : c)));
      window.alert((e as Error).message);
    }
  }

  const upsertCandidate = useCallback((candidate: Candidate) => {
    setCandidates((list) =>
      list.some((c) => c.id === candidate.id) ? list.map((c) => (c.id === candidate.id ? candidate : c)) : [...list, candidate],
    );
  }, []);

  function toggleCompare(id: string) {
    setCompareIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= 3 ? ids : [...ids, id]));
  }

  const failed = candidates.filter((c) => c.status !== "done");
  const decided = candidates.filter((c) => c.decision === "shortlist").length;
  const hmResponses = candidates.filter((c) => c.hmFeedback).length;
  const openRow = open ? rows.find((r) => r.id === open.candidateId) : undefined;

  return (
    <div className={`mx-auto max-w-7xl px-6 py-6 ${compareIds.length > 0 ? "pb-24" : ""}`}>
      <Uploader
        roleId={role.id}
        disabledReason={
          readOnly
            ? "This copy runs in sample mode without a database, so uploading is off. Everything else works."
            : !live
              ? "Live analysis is off (no AI key set). The sample data still works."
              : null
        }
        startOpen={rows.length === 0}
        failedCandidates={failed}
        onCandidate={upsertCandidate}
      />

      {rows.length > 0 && (
        <>
          <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <span className="font-medium text-ink">{rows.length}</span> analysed ·{" "}
              <span className="font-medium text-ink">{decided}</span> shortlisted
              {hmResponses > 0 && <> · {hmResponses} hiring-manager response{hmResponses === 1 ? "" : "s"}</>}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="View" className="inline-flex rounded-md border border-line bg-surface p-0.5">
                {(["list", "matrix"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => setView(v)}
                    className={`rounded px-2.5 py-1 text-xs font-medium ${view === v ? "bg-ink text-white" : "text-muted hover:text-ink"}`}
                  >
                    {v === "list" ? "Ranked list" : "Evidence matrix"}
                  </button>
                ))}
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium">
                <input type="checkbox" checked={blind} onChange={toggleBlind} className="accent-[var(--color-accent)]" />
                Blind mode
              </label>
              <button type="button" className="btn btn-secondary" onClick={() => setShowAsk(true)}>
                Ask about these candidates
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowShare(true)}>
                Share with hiring manager
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => downloadCsv(role.title, rows, criteria, displayName)}>
                Export CSV
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_300px]">
            <div className="min-w-0">
              {view === "list" ? (
                GROUP_ORDER.map((group) => {
                  const groupRows = rows.filter((r) => r.score.group === group);
                  return (
                    <section key={group} aria-labelledby={`group-${group}`} className="mb-8">
                      <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
                        <h2 id={`group-${group}`} className="font-semibold">
                          {GROUP_LABELS[group]} <span className="font-normal text-muted">({groupRows.length})</span>
                        </h2>
                        <p className="hidden text-xs text-muted sm:block">{GROUP_HELP[group]}</p>
                      </div>
                      {groupRows.length === 0 ? (
                        <p className="py-4 text-sm text-muted">Nobody in this group with the current weights.</p>
                      ) : (
                        <ShortlistList
                          rows={groupRows}
                          criteria={criteria}
                          displayName={displayName}
                          maskFor={maskFor}
                          movement={movement}
                          compareIds={compareIds}
                          onToggleCompare={toggleCompare}
                          onOpen={(id) => setOpen({ candidateId: id })}
                          onDecide={decide}
                        />
                      )}
                    </section>
                  );
                })
              ) : (
                <EvidenceMatrix
                  rows={rows}
                  criteria={criteria}
                  displayName={displayName}
                  onOpen={(candidateId, criterionId) => setOpen({ candidateId, criterionId })}
                />
              )}
            </div>

            <aside className="no-print space-y-6 lg:sticky lg:top-4 lg:self-start">
              <WeightsPanel
                criteria={criteria}
                onChange={setCriteria}
                onReset={() => setCriteria(role.criteria)}
                saveState={readOnly ? "idle" : saveState}
              />
              <SuggestPanel criteria={criteria} candidates={candidates} onApply={setCriteria} />
              {!readOnly && (
                <div className="border-t border-line pt-4">
                  <Link href={`/roles/${role.id}/summary`} className="btn btn-quiet w-full justify-start">
                    Printable summary for the hiring manager
                  </Link>
                  <DeleteRoleButton roleId={role.id} title={role.title} redirectHome />
                </div>
              )}
            </aside>
          </div>
        </>
      )}

      {compareIds.length > 0 && (
        <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-6 py-3">
            <p className="text-sm">
              {compareIds.length} selected{compareIds.length === 1 ? " · select one or two more to compare" : ""}
            </p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-quiet" onClick={() => setCompareIds([])}>
                Clear
              </button>
              <button type="button" className="btn btn-primary" disabled={compareIds.length < 2} onClick={() => setShowCompare(true)}>
                Compare {compareIds.length}
              </button>
            </div>
          </div>
        </div>
      )}

      {openRow && open && (
        <CandidateDrawer
          row={openRow}
          criteria={criteria}
          focus={open}
          blind={blind}
          label={labels[openRow.id]}
          live={live && !readOnly}
          onClose={() => setOpen(null)}
          onDecide={(d) => decide(openRow.id, d)}
          onCandidate={upsertCandidate}
        />
      )}

      {showCompare && (
        <CompareDialog
          rows={rows.filter((r) => compareIds.includes(r.id))}
          criteria={criteria}
          displayName={displayName}
          maskFor={maskFor}
          onClose={() => setShowCompare(false)}
        />
      )}

      {showAsk && (
        <AskPanel
          roleId={role.id}
          live={live && !readOnly}
          candidates={candidates}
          displayName={displayName}
          maskFor={maskFor}
          onClose={() => setShowAsk(false)}
          onOpenQuote={(candidateId, quote) => {
            setShowAsk(false);
            setOpen({ candidateId, quote });
          }}
        />
      )}

      {showShare && (
        <SharePanel roleId={role.id} share={share} readOnly={readOnly} onChange={setShare} onClose={() => setShowShare(false)} candidates={candidates} displayName={displayName} />
      )}
    </div>
  );
}
