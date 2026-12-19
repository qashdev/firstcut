// npm run eval: runs the 12 sample resumes through the real AI and reports
// honestly whether the results match what a recruiter would expect.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { analyseSamples, injectionControl, loadEnv, report, SAMPLE_DIR } from "./evaluate";

async function main() {
  loadEnv();
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  console.log(`Running eval with ${model}...`);
  const candidates = await analyseSamples();
  console.log("  control run: injected resume without the hidden instruction");
  const control = await injectionControl("07-jordan-pike.txt");
  const result = report(candidates, control, model);
  writeFileSync(path.join(SAMPLE_DIR, "eval-report.md"), result.text);
  console.log("\n" + result.text);
  console.log(`Saved to data/sample/eval-report.md`);
}

main()
  .catch((error) => {
    console.error("Eval failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => setTimeout(() => process.exit(), 100));
