import { describe, expect, it } from "vitest";
import { maskAssessment } from "../lib/blind";
import type { Assessment } from "../lib/types";

const assessment: Assessment = {
  candidateName: "Dana Whitfield",
  headline: "Dana is a loan officer",
  totalYearsExperience: 8,
  criteria: [
    { criterionId: "c1", rating: 4, evidenceStatus: "shown", reason: "Whitfield closed 90 loans", quotes: ["Dana Whitfield, MLO"], unverified: false, droppedQuotes: 0 },
  ],
  topStrengths: ["Dana builds referrals"],
  biggestGap: "Whitfield has no FHA work",
  transferableStrength: "Studied finance at Lakeview College",
  thingsToClarify: ["Ask Dana about dates"],
  oneLineReason: "Dana Whitfield has strong proof",
  educationInstitutions: ["Lakeview College"],
};

describe("maskAssessment (blind share links)", () => {
  it("leaves no name or school anywhere in the data sent to the hiring manager", () => {
    const sent = JSON.stringify(maskAssessment(assessment, "Dana Whitfield", "Candidate A"));
    expect(sent).not.toMatch(/dana|whitfield|lakeview/i);
    expect(sent).toContain("Candidate A");
  });

  it("keeps the ratings unchanged", () => {
    expect(maskAssessment(assessment, "Dana Whitfield", "Candidate A").criteria[0].rating).toBe(4);
  });
});
