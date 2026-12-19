import "server-only";
// The analysis steps, in one place. Used by the API routes and the scripts.
import { createHash } from "node:crypto";
import { callJson } from "./ai/client";
import {
  AskSchema,
  AssessmentSchema,
  CriteriaProposalSchema,
  JobPostSchema,
  OutreachSchema,
} from "./ai/schemas";
import { askPrompt, assessmentPrompt, criteriaPrompt, jobPostPrompt, outreachPrompt } from "./ai/prompts";
import { redact } from "./resume/redact";
import { findName, tidyName } from "./resume/name";
import { AI_TEXT_WARNING, findInjection, removeInjection } from "./resume/safety";
import { normalize } from "./scoring/normalize";
import { quoteExists, verifyAll } from "./scoring/verify";
import { checkJd } from "./jd-check";
import { getPlatform } from "./platforms";
import type { Assessment, Candidate, Contact, Criterion, JdWarning, JobPost, Outreach, Role } from "./types";

export const TINY_TEXT_WARNING = "This PDF contains text in a tiny font that a person would not see.";

export function hashText(text: string): string {
  return createHash("sha256").update(normalize(text)).digest("hex");
}

/** Steps 2 and 3: safety check and redaction. All code, no AI. */
export function prepareResume(rawText: string, tinyText: boolean): {
  resumeText: string;
  contact: Contact;
  flags: string[];
  textHash: string;
} {
  const flags: string[] = [];
  const injection = findInjection(rawText);
  if (injection.length > 0) flags.push(`${AI_TEXT_WARNING} It ${injection.join("; ")}.`);
  if (tinyText) flags.push(TINY_TEXT_WARNING);

  const { text, contact } = redact(rawText);
  return { resumeText: text, contact, flags, textHash: hashText(rawText) };
}

/** Steps 4 to 6: one AI call, validation (inside callJson), then quote checking. */
export async function assessResume(
  role: Pick<Role, "title" | "criteria">,
  resumeText: string,
): Promise<{ assessment: Assessment; cached: boolean }> {
  // Text aimed at AI tools is cut out before the AI reads the resume.
  const { data, cached } = await callJson(
    assessmentPrompt(role.title, role.criteria, removeInjection(resumeText)),
    AssessmentSchema,
  );

  const criteria = verifyAll(
    resumeText,
    role.criteria.map((c) => c.id),
    data.criteria,
  );

  return {
    cached,
    assessment: {
      candidateName: data.candidateName?.trim() ? tidyName(data.candidateName) : findName(resumeText),
      headline: data.headline,
      totalYearsExperience: data.totalYearsExperience,
      criteria,
      topStrengths: data.topStrengths,
      biggestGap: data.biggestGap,
      transferableStrength: data.transferableStrength?.trim() || null,
      thingsToClarify: data.thingsToClarify,
      oneLineReason: data.oneLineReason,
      educationInstitutions: data.educationInstitutions,
    },
  };
}

export async function proposeCriteria(jdText: string): Promise<{
  title: string;
  criteria: Criterion[];
  warnings: JdWarning[];
}> {
  const { data } = await callJson(criteriaPrompt(jdText), CriteriaProposalSchema, { temperature: 0.2 });

  // Code-based warnings first (always reliable), then any extra ones from the AI.
  const warnings = checkJd(jdText);
  for (const w of data.warnings) {
    // Skip it if we already warn about the same words, for example "young" and "young, energetic team".
    const phrase = w.phrase.toLowerCase();
    const known = warnings.some((e) => phrase.includes(e.phrase.toLowerCase()) || e.phrase.toLowerCase().includes(phrase));
    if (!known) warnings.push(w);
  }

  return {
    title: data.title,
    criteria: data.criteria.map((c, i) => ({ ...c, id: `c${i + 1}` })),
    warnings,
  };
}

export async function createJobPost(jdText: string): Promise<JobPost> {
  const { data } = await callJson(jobPostPrompt(jdText), JobPostSchema, { temperature: 0.4 });

  // Keep only platforms that exist in our catalogue.
  const platforms = data.platforms
    .map((p) => {
      const platform = getPlatform(p.id);
      return platform ? { id: platform.id, name: platform.name, reason: p.reason, audience: p.audience, tip: p.tip } : null;
    })
    .filter((p): p is NonNullable<typeof p> => p !== null)
    .filter((p, i, all) => all.findIndex((x) => x.id === p.id) === i);

  const skipPlatform = getPlatform(data.skip.id);
  const skip =
    skipPlatform && !platforms.some((p) => p.id === skipPlatform.id)
      ? { id: skipPlatform.id, name: skipPlatform.name, reason: data.skip.reason }
      : null;

  return {
    title: data.title,
    fullPost: data.fullPost,
    shortPost: data.shortPost,
    missing: data.missing,
    platforms,
    skip,
    createdAt: new Date().toISOString(),
  };
}

export function summariseAssessment(criteria: Criterion[], assessment: Assessment): string {
  const lines = criteria.map((c) => {
    const r = assessment.criteria.find((x) => x.criterionId === c.id);
    if (!r) return `- ${c.name}: not assessed`;
    const status = r.unverified ? "UNVERIFIED" : r.evidenceStatus;
    const quotes = r.quotes.length ? ` Quotes: ${r.quotes.map((q) => `"${q}"`).join(" ")}` : "";
    return `- ${c.name} (${c.type}): rating ${r.rating}/4, ${status}. ${r.reason}${quotes}`;
  });
  return [
    `Headline: ${assessment.headline}`,
    ...lines,
    `Biggest gap: ${assessment.biggestGap}`,
    `Things to clarify: ${assessment.thingsToClarify.join("; ") || "none"}`,
  ].join("\n");
}

export async function createOutreach(role: Pick<Role, "title" | "criteria">, candidate: Candidate): Promise<Outreach> {
  if (!candidate.assessment) throw new Error("This candidate has not been analysed yet.");
  const { data } = await callJson(
    outreachPrompt({
      roleTitle: role.title,
      candidateName: candidate.name,
      criteria: role.criteria,
      assessmentSummary: summariseAssessment(role.criteria, candidate.assessment),
    }),
    OutreachSchema,
    { temperature: 0.4 },
  );
  return data;
}

export type AskAnswer = {
  answer: string;
  citations: { candidateId: string; quote: string }[];
  droppedCitations: number;
};

/** Answers a question using only the stored resume text. Every quote is checked in code. */
export async function askCandidates(
  role: Pick<Role, "title">,
  candidates: Candidate[],
  question: string,
): Promise<AskAnswer> {
  const refs = candidates.map((c, i) => ({ ref: `C${i + 1}`, candidate: c }));
  const { data } = await callJson(
    askPrompt(
      question,
      role.title,
      refs.map((r) => ({ ref: r.ref, text: removeInjection(r.candidate.resumeText) })),
    ),
    AskSchema,
    { temperature: 0.1, useCache: false },
  );

  const citations: AskAnswer["citations"] = [];
  let dropped = 0;
  for (const c of data.citations) {
    const match = refs.find((r) => r.ref.toLowerCase() === c.candidateRef.trim().toLowerCase());
    if (match && quoteExists(normalize(match.candidate.resumeText), c.quote)) {
      citations.push({ candidateId: match.candidate.id, quote: c.quote });
    } else {
      dropped++;
    }
  }

  // Replace "C3" style references with the candidate id marker the browser turns into names.
  let answer = data.answer;
  for (const r of refs) {
    answer = answer.replace(new RegExp(`\\b${r.ref}\\b`, "g"), `{{${r.candidate.id}}}`);
  }
  return { answer, citations, droppedCitations: dropped };
}
