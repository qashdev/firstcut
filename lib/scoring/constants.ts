// Every cut-off used for ranking lives here, so it is easy to find and change.

export const STRONG_MIN_SCORE = 70;
export const SECOND_LOOK_MIN_SCORE = 45;
export const TRANSFERABLE_MIN_SCORE = 35;

// When the AI claims evidence that we cannot find in the resume,
// the rating for that criterion is capped at this value.
export const UNVERIFIED_RATING_CAP = 1;

export const MAX_RATING = 4;

export const GROUP_LABELS = {
  strong: "Strong match",
  second: "Worth a second look",
  unclear: "Not a clear match",
} as const;

export const RATING_LABELS = ["No evidence", "Weak", "Partial", "Good", "Strong"] as const;
