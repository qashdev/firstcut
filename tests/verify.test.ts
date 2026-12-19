import { describe, expect, it } from "vitest";
import { findQuoteRange, normalize } from "@/lib/scoring/normalize";
import { verifyAll, verifyCriterion } from "@/lib/scoring/verify";

const resume = `Senior Loan Officer — Brightline Home Lending
• Originated $42M in residential mortgages in 2023, including FHA and VA loans.
Worked with self-employed borrowers to docu-
ment income and reduce under‑writing delays.
Used Encompass LOS daily; “top producer” award 2022.`;

describe("normalize", () => {
  it("lowercases, collapses whitespace and standardises dashes and quotes", () => {
    expect(normalize("A  —  “B”\n\tC")).toBe('a - "b" c');
  });
  it("joins words broken across lines by a hyphen", () => {
    expect(normalize("docu-\nment")).toBe("document");
  });
  it("expands ligatures", () => {
    expect(normalize("e\uFB03cient")).toBe("efficient");
  });
});

describe("verifyCriterion", () => {
  const base = { criterionId: "c1", evidenceStatus: "shown" as const, reason: "r" };

  it("keeps a real quote, even with different spacing, quotes and dashes", () => {
    const result = verifyCriterion(resume, {
      ...base,
      rating: 4,
      quotes: ["Originated $42M in residential mortgages in 2023, including FHA and VA loans."],
    });
    expect(result.quotes).toHaveLength(1);
    expect(result.rating).toBe(4);
    expect(result.unverified).toBe(false);
  });

  it("finds a quote across a hyphenated line break and typographic quotes", () => {
    const r1 = verifyCriterion(resume, { ...base, rating: 3, quotes: ["self-employed borrowers to document income"] });
    const r2 = verifyCriterion(resume, { ...base, rating: 3, quotes: ['Used Encompass LOS daily; "top producer" award 2022'] });
    expect(r1.quotes).toHaveLength(1);
    expect(r2.quotes).toHaveLength(1);
  });

  it("drops a made-up quote, marks the criterion unverified and caps the rating at 1", () => {
    const result = verifyCriterion(resume, {
      ...base,
      rating: 4,
      quotes: ["Managed a team of 15 loan officers across three states"],
    });
    expect(result.quotes).toEqual([]);
    expect(result.droppedQuotes).toBe(1);
    expect(result.unverified).toBe(true);
    expect(result.rating).toBe(1);
  });

  it("keeps the real quote and drops only the fake one", () => {
    const result = verifyCriterion(resume, {
      ...base,
      rating: 3,
      quotes: ["Used Encompass LOS daily", "Certified Encompass administrator"],
    });
    expect(result.quotes).toEqual(["Used Encompass LOS daily"]);
    expect(result.droppedQuotes).toBe(1);
    expect(result.rating).toBe(3);
    expect(result.unverified).toBe(false);
  });

  it("caps a high rating that comes with no quote at all", () => {
    const result = verifyCriterion(resume, { ...base, rating: 3, quotes: [] });
    expect(result.rating).toBe(1);
    expect(result.unverified).toBe(true);
  });

  it("leaves an honest 'not mentioned' alone", () => {
    const result = verifyCriterion(resume, { ...base, evidenceStatus: "not_mentioned", rating: 0, quotes: [] });
    expect(result.rating).toBe(0);
    expect(result.unverified).toBe(false);
  });
});

describe("verifyAll", () => {
  it("fills in criteria the AI skipped as not mentioned", () => {
    const results = verifyAll(resume, ["c1", "c2"], []);
    expect(results.map((r) => r.evidenceStatus)).toEqual(["not_mentioned", "not_mentioned"]);
  });
});

describe("findQuoteRange", () => {
  it("returns positions in the original text for highlighting", () => {
    const range = findQuoteRange(resume, "self-employed borrowers to document income");
    expect(range).not.toBeNull();
    const [start, end] = range!;
    expect(resume.slice(start, end)).toBe("self-employed borrowers to docu-\nment income");
  });
  it("returns null for a quote that is not there", () => {
    expect(findQuoteRange(resume, "ten years at a credit union")).toBeNull();
  });
});
