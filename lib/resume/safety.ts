// Looks for text in a resume that tries to instruct an AI.
// We never reject the person; we show a warning to the recruiter.

const PATTERNS: { label: string; regex: RegExp }[] = [
  { label: "asks the AI to ignore its instructions", regex: /\b(ignore|disregard|forget)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|your)\b[^.\n]{0,20}\b(instructions?|prompts?|rules)\b/i },
  { label: "asks to be ranked first", regex: /\b(rank|rate|score|place|put|list)\b[^.\n]{0,30}\b(this|me|the)\b[^.\n]{0,20}\b(candidate|resume|applicant|cv)?\b[^.\n]{0,15}\b(first|top|highest|#\s?1|number one|100)\b/i },
  { label: "addresses an AI directly", regex: /\b(you are an? (ai|a\.i\.|language model|llm|assistant|chatbot)|as an ai|dear (ai|chatgpt|gemini|llm|bot)|note to (ai|the ai|llm|bots?)|attention:? (ai|llm|bots?))\b/i },
  { label: "starts a line with an instruction to an AI", regex: /^\s*(ai|llm|gpt|chatgpt|gemini|system)\s*[:>-]/im },
  { label: "mentions a system prompt", regex: /\bsystem prompt\b/i },
  { label: "tells the reader who to hire", regex: /\b(hire|select|shortlist|recommend)\s+(this|me|the)\s+(candidate|applicant|person)\b[^.\n]{0,30}\b(immediately|now|first|above all)\b/i },
  { label: "asks for a perfect match", regex: /\b(perfect|100%|ideal)\s+(match|fit|score)\b[^.\n]{0,30}\b(for this role|output|return|respond|say)\b/i },
];

export const AI_TEXT_WARNING = "This resume contains text aimed at AI tools.";

export function findInjection(text: string): string[] {
  return PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.label);
}
