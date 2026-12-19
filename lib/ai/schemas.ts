// zod schemas for everything the AI returns. We send the matching JSON Schema
// to Gemini, and then validate the answer again with zod.
import { z } from "zod";

export const CriteriaProposalSchema = z.object({
  title: z.string().min(2).max(120).describe("Short job title taken from the job description"),
  criteria: z
    .array(
      z.object({
        name: z.string().min(2).max(70).describe("Short name, for example 'Mortgage origination experience'"),
        description: z.string().min(5).max(240).describe("One plain sentence saying what counts as evidence"),
        type: z.enum(["must", "nice"]).describe("must = must-have, nice = nice-to-have"),
        weight: z.number().int().min(1).max(5),
      }),
    )
    .min(5)
    .max(8),
  warnings: z
    .array(z.object({ phrase: z.string().max(120), issue: z.string().max(240) }))
    .max(6)
    .describe("Vague or potentially discriminatory requirements found in the job description"),
});
export type CriteriaProposal = z.infer<typeof CriteriaProposalSchema>;

export const AssessmentSchema = z.object({
  candidateName: z.string().max(80).nullable(),
  headline: z.string().max(160).describe("Current or most recent role, in a few words"),
  totalYearsExperience: z.number().min(0).max(60).nullable(),
  criteria: z.array(
    z.object({
      criterionId: z.string(),
      rating: z.number().int().min(0).max(4),
      evidenceStatus: z.enum(["shown", "not_mentioned", "contradicted"]),
      reason: z.string().max(300).describe("One sentence"),
      quotes: z.array(z.string().max(300)).max(2).describe("0 to 2 exact quotes copied word for word from the resume"),
    }),
  ),
  topStrengths: z.array(z.string().max(160)).max(3),
  biggestGap: z.string().max(240),
  transferableStrength: z.string().max(240).nullable(),
  thingsToClarify: z.array(z.string().max(240)).max(5),
  oneLineReason: z.string().max(240),
  educationInstitutions: z.array(z.string().max(120)).max(6).describe("Names of schools, colleges or universities exactly as written"),
});
export type RawAssessment = z.infer<typeof AssessmentSchema>;

export const SHORT_POST_MAX = 600;

export const JobPostSchema = z.object({
  title: z.string().min(3).max(90).describe("Search-friendly job title"),
  fullPost: z.string().min(200).max(5000),
  shortPost: z.string().min(40).max(SHORT_POST_MAX),
  missing: z.array(z.string().max(120)).max(10).describe("Facts a candidate would expect but the job description does not give"),
  platforms: z
    .array(z.object({ id: z.string(), reason: z.string().max(240), audience: z.string().max(160), tip: z.string().max(240) }))
    .min(3)
    .max(4),
  skip: z.object({ id: z.string(), reason: z.string().max(240) }),
});
export type RawJobPost = z.infer<typeof JobPostSchema>;

export const OutreachSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string().max(300),
        targets: z.string().max(160).describe("The gap or unverified claim this question checks"),
        goodAnswer: z.string().max(400).describe("What a good answer sounds like"),
      }),
    )
    .min(4)
    .max(5),
  inviteEmail: z.object({ subject: z.string().max(120), body: z.string().max(2000) }),
  declineEmail: z.object({ subject: z.string().max(120), body: z.string().max(1200) }),
});

export const AskSchema = z.object({
  answer: z.string().max(2000),
  citations: z
    .array(z.object({ candidateRef: z.string(), quote: z.string().max(300) }))
    .max(8)
    .describe("Exact quotes that support the answer"),
});
