// Shared types used by the server, the browser and the scripts.

export type CriterionType = "must" | "nice";

export type Criterion = {
  id: string;
  name: string;
  description: string;
  type: CriterionType;
  weight: number; // 1 to 5
};

export type Rating = 0 | 1 | 2 | 3 | 4;
export type EvidenceStatus = "shown" | "not_mentioned" | "contradicted";

// One criterion after our code has checked the quotes.
export type CriterionResult = {
  criterionId: string;
  rating: Rating;
  evidenceStatus: EvidenceStatus;
  reason: string;
  quotes: string[]; // only quotes that were found in the resume
  unverified: boolean; // true when the AI claimed evidence we could not find
  droppedQuotes: number; // how many AI quotes were removed
};

export type Assessment = {
  candidateName: string | null;
  headline: string;
  totalYearsExperience: number | null;
  criteria: CriterionResult[];
  topStrengths: string[];
  biggestGap: string;
  transferableStrength: string | null;
  thingsToClarify: string[];
  oneLineReason: string;
  educationInstitutions: string[]; // used only to hide them in blind mode
};

export type Decision = "shortlist" | "maybe" | "pass";

export type Contact = {
  emails: string[];
  phones: string[];
  links: string[];
};

export type Outreach = {
  questions: { question: string; targets: string; goodAnswer: string }[];
  inviteEmail: { subject: string; body: string };
  declineEmail: { subject: string; body: string };
};

export type HmFeedback = {
  vote: "interview" | "not_now";
  note: string;
  at: string; // ISO date
};

export type CandidateStatus = "extracted" | "done" | "failed";

export type Candidate = {
  id: string;
  roleId: string;
  fileName: string;
  name: string;
  contact: Contact;
  resumeText: string; // contact details already removed
  textHash: string;
  status: CandidateStatus;
  error: string | null;
  assessment: Assessment | null;
  flags: string[]; // e.g. text aimed at AI tools
  decision: Decision | null;
  outreach: Outreach | null;
  hmFeedback: HmFeedback | null;
  createdAt: string;
};

export type PlatformPick = {
  id: string;
  name: string;
  reason: string;
  audience: string;
  tip: string;
};

export type JobPost = {
  title: string;
  fullPost: string;
  shortPost: string;
  missing: string[];
  platforms: PlatformPick[];
  skip: { id: string; name: string; reason: string } | null;
  createdAt: string;
};

export type JdWarning = { phrase: string; issue: string };

export type Role = {
  id: string;
  title: string;
  jdText: string;
  criteria: Criterion[];
  criteriaConfirmed: boolean;
  warnings: JdWarning[];
  jobPost: JobPost | null;
  share: { token: string; blind: boolean } | null;
  isSample: boolean;
  createdAt: string;
};
