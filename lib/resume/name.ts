// Finds the person's name in code, for when the AI leaves it blank.
// Resumes almost always start with the name on its own line.

const NOT_A_NAME = /\b(resume|curriculum|vitae|cv|profile|summary|experience|engineer|developer|manager|officer)\b/i;
const WORD = /^\p{Lu}[\p{L}.'’-]*$/u;

export function findName(resumeText: string): string | null {
  const firstLine = resumeText.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  // The name may share its line with contact details: "Dana Whitfield | Austin, TX".
  const candidate = firstLine.split(/[|,•·]|\s[–—-]\s/)[0].trim();
  const words = candidate.split(/\s+/);
  if (words.length < 2 || words.length > 4 || candidate.length > 50) return null;
  if (NOT_A_NAME.test(candidate) || !words.every((w) => WORD.test(w))) return null;
  return tidyName(candidate);
}

/** "AISHA BELLO" -> "Aisha Bello". Names that already use lower case are left alone. */
export function tidyName(name: string): string {
  const trimmed = name.trim();
  if (trimmed !== trimmed.toUpperCase()) return trimmed;
  return trimmed.toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}
