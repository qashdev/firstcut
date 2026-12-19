// Code-based check for job description wording that can discriminate.
// The AI also flags vague requirements; this list never depends on the AI.
import type { JdWarning } from "./types";

const RULES: { regex: RegExp; issue: string }[] = [
  { regex: /\b(young|youthful|recent graduates? only|digital natives?)\b/i, issue: "Suggests an age preference. Describe the skills you need instead." },
  { regex: /\b(age|aged)\s*(between|under|below|above|over|limit|:)?\s*\d{2}/i, issue: "Age limits are discriminatory in most places. Remove it." },
  { regex: /\b\d{2}\s*(-|to)\s*\d{2}\s*years?\s*old\b/i, issue: "Age ranges are discriminatory in most places. Remove it." },
  { regex: /\b(male|female|men only|women only|gentleman|lady|salesman|salesmen|chairman)\b/i, issue: "Gendered wording. Use neutral terms such as 'salesperson'." },
  { regex: /\b(married|unmarried|marital status|single (men|women|candidates?))\b/i, issue: "Marital status must not be a requirement." },
  { regex: /\bnative (english )?speakers?\b/i, issue: "'Native speaker' can exclude people by origin. Ask for the level of fluency you need." },
  { regex: /\b(religion|caste|christian|hindu|muslim)\b/i, issue: "Religion or caste must not be a requirement." },
  { regex: /\b(nationality|citizens? only)\b/i, issue: "Check this is a legal work-authorisation need, not a nationality preference." },
  { regex: /\b(photo|photograph|date of birth|dob)\b/i, issue: "Asking for a photo or date of birth invites bias. Remove it." },
  { regex: /\b(rockstar|ninja|guru|work hard,? play hard)\b/i, issue: "Vague, buzzword-heavy wording. Say what the person will actually do." },
];

export function checkJd(jdText: string): JdWarning[] {
  const warnings: JdWarning[] = [];
  for (const rule of RULES) {
    const match = jdText.match(rule.regex);
    if (match) warnings.push({ phrase: match[0], issue: rule.issue });
  }
  return warnings;
}
