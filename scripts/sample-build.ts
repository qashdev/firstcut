// npm run sample:build: creates data/sample/results.json from a REAL Gemini run,
// so "Try with sample data" can show the full product without using the AI later.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { analyseSamples, injectionControl, loadEnv, report, SAMPLE_DIR } from "./evaluate";
import { createJobPost, createOutreach } from "../lib/pipeline";
import { checkJd } from "../lib/jd-check";
import { rankCandidates } from "../lib/scoring/score";
import { sampleRoleInput, type SampleResults } from "../lib/sample";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PAUSE_MS = Number(process.env.EVAL_PAUSE_MS ?? 6500);

async function main() {
  loadEnv();
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  console.log(`Building sample results with ${model} (about 17 AI calls, a few minutes)...`);

  const candidates = await analyseSamples();

  console.log("  writing the job post");
  await sleep(PAUSE_MS);
  const jobPost = await createJobPost(sampleRoleInput.jdText);

  // Pre-generate interview questions and emails for the top 3, so the demo shows them.
  const ranked = rankCandidates(
    candidates.map((c) => ({ id: c.fileName, name: c.name, results: c.assessment.criteria, hasTransferable: Boolean(c.assessment.transferableStrength) })),
    sampleRoleInput.criteria,
  );
  const outreachByFile = new Map<string, Awaited<ReturnType<typeof createOutreach>>>();
  for (const r of ranked.slice(0, 3)) {
    console.log(`  interview questions for ${r.id}`);
    await sleep(PAUSE_MS);
    const c = candidates.find((x) => x.fileName === r.id)!;
    outreachByFile.set(
      r.id,
      await createOutreach(sampleRoleInput, {
        id: r.id, roleId: "sample", fileName: c.fileName, name: c.name, contact: c.contact, resumeText: c.resumeText,
        textHash: c.textHash, status: "done", error: null, assessment: c.assessment, flags: c.flags,
        decision: null, outreach: null, hmFeedback: null, createdAt: new Date().toISOString(),
      }),
    );
  }

  const results: SampleResults = {
    generatedAt: new Date().toISOString(),
    model,
    warnings: checkJd(sampleRoleInput.jdText),
    jobPost,
    candidates: candidates.map((c) => ({
      fileName: c.fileName,
      name: c.name,
      contact: c.contact,
      resumeText: c.resumeText,
      textHash: c.textHash,
      status: "done",
      error: null,
      assessment: c.assessment,
      flags: c.flags,
      outreach: outreachByFile.get(c.fileName) ?? null,
    })),
  };
  writeFileSync(path.join(SAMPLE_DIR, "results.json"), JSON.stringify(results, null, 2) + "\n");
  console.log("Saved data/sample/results.json");

  console.log("  control run: injected resume without the hidden instruction");
  const control = await injectionControl("07-jordan-pike.txt");
  const result = report(candidates, control, model);
  writeFileSync(path.join(SAMPLE_DIR, "eval-report.md"), result.text);
  console.log("\n" + result.text);
}

main()
  .catch((error) => {
    console.error("Sample build failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => setTimeout(() => process.exit(), 100));
