// Text normalisation used to check quotes and to find them for highlighting.
// No server-only code here: the browser uses it too.

const LIGATURES: Record<string, string> = {
  "\uFB00": "ff",
  "\uFB01": "fi",
  "\uFB02": "fl",
  "\uFB03": "ffi",
  "\uFB04": "ffl",
};

const SINGLE_QUOTES = /[\u2018\u2019\u201A\u201B\u2032\u0060\u00B4]/;
const DOUBLE_QUOTES = /[\u201C\u201D\u201E\u201F\u2033]/;
const DASHES = /[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/;
const BULLETS = /[\u2022\u25AA\u25CF\u25E6\u2023\u2043]/;

function isLetter(ch: string | undefined): boolean {
  return ch !== undefined && /\p{L}/u.test(ch);
}

/**
 * Normalises text and remembers, for every output character, which input
 * character it came from. `map[i]` is the index in the original text of the
 * i-th normalised character.
 */
export function normalizeWithMap(text: string): { normalized: string; map: number[] } {
  let out = "";
  const map: number[] = [];
  let lastWasSpace = true; // trims leading whitespace

  for (let i = 0; i < text.length; i++) {
    let ch = text[i];

    // Join words broken by a hyphen at the end of a line: "under-\nwriting" -> "underwriting".
    if ((ch === "-" || DASHES.test(ch)) && isLetter(text[i - 1])) {
      let j = i + 1;
      let sawNewline = false;
      while (j < text.length && /\s/.test(text[j])) {
        if (text[j] === "\n") sawNewline = true;
        j++;
      }
      if (sawNewline && isLetter(text[j]) && text[j] === text[j].toLowerCase()) {
        i = j - 1;
        continue;
      }
    }

    if (LIGATURES[ch]) {
      for (const part of LIGATURES[ch]) {
        out += part;
        map.push(i);
      }
      lastWasSpace = false;
      continue;
    }

    if (/\s/.test(ch) || BULLETS.test(ch)) {
      if (!lastWasSpace) {
        out += " ";
        map.push(i);
        lastWasSpace = true;
      }
      continue;
    }

    if (SINGLE_QUOTES.test(ch)) ch = "'";
    else if (DOUBLE_QUOTES.test(ch)) ch = '"';
    else if (DASHES.test(ch)) ch = "-";

    out += ch.toLowerCase();
    map.push(i);
    lastWasSpace = false;
  }

  // Trim one trailing space.
  if (out.endsWith(" ")) {
    out = out.slice(0, -1);
    map.pop();
  }
  return { normalized: out, map };
}

export function normalize(text: string): string {
  return normalizeWithMap(text).normalized;
}

// Quotes often come back wrapped in quote marks or with an ellipsis or a full stop.
export function cleanQuote(quote: string): string {
  return normalize(quote)
    .replace(/^["'\s.…]+/, "")
    .replace(/["'\s.,;:…]+$/, "");
}

/** Returns [start, end) in the ORIGINAL text, or null if the quote is not there. */
export function findQuoteRange(text: string, quote: string): [number, number] | null {
  const needle = cleanQuote(quote);
  if (needle.length < 3) return null;
  const { normalized, map } = normalizeWithMap(text);
  const at = normalized.indexOf(needle);
  if (at === -1) return null;
  return [map[at], map[at + needle.length - 1] + 1];
}
