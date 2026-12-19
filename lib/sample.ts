// Sample data: a fictional Mortgage Loan Officer role and 12 fictional resumes.
// results.json is written by `npm run sample:build` from a real Gemini run.
import type { Candidate, Criterion, JdWarning, JobPost, Role } from "./types";
import sampleInput from "../data/sample/role.json";
import sampleResults from "../data/sample/results.json";

export type SampleCandidate = Omit<Candidate, "id" | "roleId" | "createdAt" | "decision" | "hmFeedback">;

export type SampleResults = {
  generatedAt: string | null;
  model: string | null;
  warnings: JdWarning[];
  jobPost: JobPost | null;
  candidates: SampleCandidate[];
};

export const SAMPLE_ROLE_ID = "sample";

export const sampleRoleInput = sampleInput as { title: string; jdText: string; criteria: Criterion[] };
export const saved = sampleResults as SampleResults;

export function sampleReady(): boolean {
  return saved.generatedAt !== null && saved.candidates.length > 0;
}

/** The read-only sample used when there is no database (local run without keys). */
export function readOnlySampleRole(): Role {
  return {
    id: SAMPLE_ROLE_ID,
    title: sampleRoleInput.title,
    jdText: sampleRoleInput.jdText,
    criteria: sampleRoleInput.criteria,
    criteriaConfirmed: true,
    warnings: saved.warnings,
    jobPost: saved.jobPost,
    share: null,
    isSample: true,
    createdAt: saved.generatedAt ?? new Date(0).toISOString(),
  };
}

export function readOnlySampleCandidates(): Candidate[] {
  return saved.candidates.map((c, i) => ({
    ...c,
    id: `s${i + 1}`,
    roleId: SAMPLE_ROLE_ID,
    decision: null,
    hmFeedback: null,
    createdAt: new Date(Date.parse(saved.generatedAt ?? "2026-01-01") + i * 1000).toISOString(),
  }));
}
