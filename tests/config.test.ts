import { describe, expect, it } from "vitest";
import { readConfig, DEFAULT_DB, DEFAULT_MODEL } from "@/lib/config";

describe("readConfig", () => {
  it("falls back to sample mode when nothing is set", () => {
    const config = readConfig({});
    expect(config.mode).toBe("sample");
    expect(config.geminiApiKey).toBeNull();
    expect(config.geminiModel).toBe(DEFAULT_MODEL);
    expect(config.mongoDb).toBe(DEFAULT_DB);
  });

  it("treats blank values as missing", () => {
    const config = readConfig({ GEMINI_API_KEY: "   ", MONGODB_URI: "" });
    expect(config.mode).toBe("sample");
  });

  it("is live only when both the AI key and the database are set", () => {
    expect(readConfig({ GEMINI_API_KEY: "k" }).mode).toBe("sample");
    expect(readConfig({ GEMINI_API_KEY: "k", MONGODB_URI: "mongodb+srv://x" }).mode).toBe("live");
  });

  it("lets the model be changed without touching code", () => {
    expect(readConfig({ GEMINI_MODEL: "gemini-3.8-flash" }).geminiModel).toBe("gemini-3.8-flash");
  });
});
