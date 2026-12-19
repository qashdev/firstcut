import type { Row } from "@/lib/client/ranking";
import { GROUP_LABELS } from "@/lib/scoring/constants";
import type { Candidate, Criterion } from "@/lib/types";

function cell(value: string | number): string {
  const text = String(value);
  // Quote every cell; also stop spreadsheet formula injection (cells starting with = + - @).
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Builds the CSV in the browser, using the current weights and blind mode. */
export function downloadCsv(title: string, rows: Row[], criteria: Criterion[], displayName: (c: Candidate) => string) {
  const header = ["Rank", "Candidate", "Score", "Group", "Your decision", "Hiring manager", "Reason", "Top strengths", "Biggest gap", ...criteria.map((c) => `${c.name} (0-4)`)];
  const lines = rows.map((r) => {
    const a = r.candidate.assessment!;
    return [
      r.rank,
      displayName(r.candidate),
      r.score.score,
      GROUP_LABELS[r.score.group],
      r.candidate.decision ?? "",
      r.candidate.hmFeedback ? (r.candidate.hmFeedback.vote === "interview" ? "Interview" : "Not now") : "",
      a.oneLineReason,
      a.topStrengths.join("; "),
      a.biggestGap,
      ...criteria.map((c) => r.results.find((x) => x.criterionId === c.id)?.rating ?? 0),
    ];
  });
  const csv = [header, ...lines].map((line) => line.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title.replace(/[^\w\s-]/g, "").trim() || "shortlist"} - shortlist.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
