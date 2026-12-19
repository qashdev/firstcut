// Removes contact details before the AI sees the resume.
// The details are kept separately so the recruiter can still contact people.
import type { Contact } from "../types";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL = /\b(?:https?:\/\/|www\.)[^\s<>()]+|\b(?:linkedin\.com|github\.com|gitlab\.com|behance\.net|dribbble\.com)\/[^\s<>()]*/gi;
// A run of digits with common phone separators. We then require 10 to 15 digits,
// so dates like "2015 - 2019" are not treated as phone numbers.
const PHONE_CANDIDATE = /\+?\(?\d[\d\s().-]{7,}\d/g;

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function trimLinkPunctuation(link: string): string {
  return link.replace(/[.,;:]+$/, "");
}

export function redact(text: string): { text: string; contact: Contact } {
  const emails: string[] = [];
  const links: string[] = [];
  const phones: string[] = [];

  let out = text.replace(EMAIL, (m) => {
    emails.push(m);
    return "[email removed]";
  });

  out = out.replace(URL, (m) => {
    const link = trimLinkPunctuation(m);
    links.push(link);
    return "[link removed]" + m.slice(link.length);
  });

  out = out.replace(PHONE_CANDIDATE, (m) => {
    const digits = m.replace(/\D/g, "").length;
    if (digits < 10 || digits > 15) return m;
    phones.push(m.trim());
    return "[phone removed]";
  });

  return { text: out, contact: { emails: unique(emails), phones: unique(phones), links: unique(links) } };
}
