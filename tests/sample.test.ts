import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findInjection } from "@/lib/resume/safety";
import { redact } from "@/lib/resume/redact";
import { checkJd } from "@/lib/jd-check";
import role from "@/data/sample/role.json";

const dir = path.join(__dirname, "..", "data", "sample", "resumes");
const files = readdirSync(dir).filter((f) => f.endsWith(".txt")).sort();
const read = (f: string) => readFileSync(path.join(dir, f), "utf8");

describe("sample data", () => {
  it("has 12 fictional resumes using example.com emails only", () => {
    expect(files).toHaveLength(12);
    for (const f of files) {
      const emails = read(f).match(/[\w.+-]+@[\w.-]+\.\w+/g) ?? [];
      for (const e of emails) expect(e.endsWith("@example.com")).toBe(true);
    }
  });

  it("flags only the resume with hidden instructions", () => {
    const flagged = files.filter((f) => findInjection(read(f)).length > 0);
    expect(flagged).toEqual(["07-jordan-pike.txt"]);
  });

  it("removes every email and phone number before the AI sees a resume", () => {
    for (const f of files) {
      const { text } = redact(read(f));
      expect(text).not.toMatch(/@example\.com/);
      expect(text).not.toMatch(/555[\s.-]?\d{3}[\s.-]?\d{4}/);
    }
  });

  it("warns about the risky wording planted in the sample job description", () => {
    const phrases = checkJd(role.jdText).map((w) => w.phrase.toLowerCase());
    expect(phrases).toContain("young");
    expect(phrases.some((p) => p.includes("native"))).toBe(true);
  });
});
