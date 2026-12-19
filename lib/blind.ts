// Blind mode: hide who someone is, keep what they did.
import type { Assessment } from "./types";

/** 0 -> "Candidate A", 25 -> "Candidate Z", 26 -> "Candidate AA" */
export function blindLabel(index: number): string {
  let n = index;
  let letters = "";
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `Candidate ${letters}`;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replaces the person's name and school names in a piece of text. */
export function maskText(text: string, name: string, label: string, institutions: string[]): string {
  let out = text;
  for (const school of institutions) {
    if (school.trim().length < 3) continue;
    out = out.replace(new RegExp(escapeRegExp(school.trim()), "gi"), "[institution hidden]");
  }
  const fullName = name.trim();
  if (fullName.length >= 2) {
    out = out.replace(new RegExp(escapeRegExp(fullName), "gi"), label);
    for (const part of fullName.split(/\s+/)) {
      if (part.length < 3) continue;
      out = out.replace(new RegExp(`\\b${escapeRegExp(part)}\\b`, "gi"), "[name]");
    }
  }
  return out;
}

/**
 * Removes the person's name and school names from a whole assessment.
 * Used on the server for blind share links, so the real name never reaches
 * the hiring manager's browser, not even in the page source.
 */
export function maskAssessment(a: Assessment, name: string, label: string): Assessment {
  const mask = (text: string) => {
    const masked = maskText(text, name, label, a.educationInstitutions);
    return a.candidateName ? maskText(masked, a.candidateName, label, []) : masked;
  };
  return {
    ...a,
    candidateName: null,
    educationInstitutions: [],
    headline: mask(a.headline),
    criteria: a.criteria.map((c) => ({ ...c, reason: mask(c.reason), quotes: c.quotes.map(mask) })),
    topStrengths: a.topStrengths.map(mask),
    biggestGap: mask(a.biggestGap),
    transferableStrength: a.transferableStrength && mask(a.transferableStrength),
    thingsToClarify: a.thingsToClarify.map(mask),
    oneLineReason: mask(a.oneLineReason),
  };
}
