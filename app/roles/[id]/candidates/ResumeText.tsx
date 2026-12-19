"use client";
import { useEffect, useMemo, useRef } from "react";
import { findQuoteRange } from "@/lib/scoring/normalize";

export type QuoteRef = { key: string; quote: string };

type Segment = { text: string; key: string | null };

/** Splits the resume into plain parts and quoted parts, using positions in the original text. */
function segment(text: string, quotes: QuoteRef[]): Segment[] {
  const ranges = quotes
    .map((q) => {
      const range = findQuoteRange(text, q.quote);
      return range ? { start: range[0], end: range[1], key: q.key } : null;
    })
    .filter((r): r is { start: number; end: number; key: string } => r !== null)
    .sort((a, b) => a.start - b.start);

  const segments: Segment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start < cursor) continue; // skip overlapping quotes
    if (r.start > cursor) segments.push({ text: text.slice(cursor, r.start), key: null });
    segments.push({ text: text.slice(r.start, r.end), key: r.key });
    cursor = r.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), key: null });
  return segments;
}

export function ResumeText({
  text,
  quotes,
  activeKey,
  mask,
}: {
  text: string;
  quotes: QuoteRef[];
  activeKey: string | null;
  mask: (s: string) => string;
}) {
  const segments = useMemo(() => segment(text, quotes), [text, quotes]);
  const activeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeKey]);

  // Text is rendered as plain React text, never as HTML.
  return (
    <div className="font-serif text-[15px] leading-7 whitespace-pre-wrap text-ink">
      {segments.map((s, i) =>
        s.key === null ? (
          <span key={i}>{mask(s.text)}</span>
        ) : (
          <mark
            key={i}
            ref={s.key === activeKey ? activeRef : undefined}
            className={s.key === activeKey ? "quote quote-active" : "quote"}
            data-quote={s.key}
          >
            {mask(s.text)}
          </mark>
        ),
      )}
    </div>
  );
}
