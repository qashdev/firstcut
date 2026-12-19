// Reads settings from an environment object.
// Kept as a pure function (no process.env inside) so it is easy to test.

export type AppConfig = {
  geminiApiKey: string | null;
  geminiModel: string;
  mongoUri: string | null;
  mongoDb: string;
  // "live" when both the AI key and the database are set,
  // otherwise "sample" (the app runs on saved sample results only).
  mode: "live" | "sample";
};

export const DEFAULT_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_DB = "firstcut";

function clean(value: string | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed === "" ? null : trimmed;
}

export function readConfig(env: Record<string, string | undefined>): AppConfig {
  const geminiApiKey = clean(env.GEMINI_API_KEY);
  const mongoUri = clean(env.MONGODB_URI);

  return {
    geminiApiKey,
    geminiModel: clean(env.GEMINI_MODEL) ?? DEFAULT_MODEL,
    mongoUri,
    mongoDb: clean(env.MONGODB_DB) ?? DEFAULT_DB,
    mode: geminiApiKey && mongoUri ? "live" : "sample",
  };
}
