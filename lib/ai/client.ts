import "server-only";
import { createHash } from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getConfig } from "../env";
import { getDb, hasDatabase } from "../db";
import { SYSTEM_PROMPT } from "./prompts";
import { toGeminiSchema } from "./gemini-schema";

export class AiError extends Error {
  constructor(message: string, public readonly kind: "not_configured" | "rate_limited" | "invalid" | "failed") {
    super(message);
  }
}

let client: GoogleGenAI | null = null;
function getClient(): GoogleGenAI {
  const { geminiApiKey } = getConfig();
  if (!geminiApiKey) throw new AiError("The AI key is not set, so live analysis is off.", "not_configured");
  if (!client) client = new GoogleGenAI({ apiKey: geminiApiKey });
  return client;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function statusOf(error: unknown): number | undefined {
  if (typeof error === "object" && error && "status" in error && typeof error.status === "number") return error.status;
  return undefined;
}

/** Calls Gemini once, retrying on 429 / 5xx with exponential backoff. */
async function generate(prompt: string, jsonSchema: unknown, temperature: number): Promise<string> {
  const { geminiModel } = getConfig();
  const delays = [2000, 5000, 12000];

  for (let attempt = 0; ; attempt++) {
    try {
      const response = await getClient().models.generateContent({
        model: geminiModel,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
        },
      });
      const text = response.text;
      if (!text) throw new AiError("The AI returned an empty answer.", "invalid");
      return text;
    } catch (error) {
      if (error instanceof AiError) throw error;
      const status = statusOf(error);
      const retryable = status === 429 || (status !== undefined && status >= 500);
      if (retryable && attempt < delays.length) {
        await sleep(delays[attempt]);
        continue;
      }
      if (status === 429) {
        throw new AiError("The AI usage limit has been reached. Wait a minute and press Retry.", "rate_limited");
      }
      if (status === 400 || status === 401 || status === 403 || status === 404) {
        console.error(`Gemini rejected the request (status ${status})`);
        throw new AiError(`The AI service rejected the request (status ${status}). Check GEMINI_API_KEY and GEMINI_MODEL.`, "failed");
      }
      // Log only the status, never the prompt (it may contain resume text).
      console.error(`Gemini call failed (status ${status ?? "unknown"})`);
      throw new AiError("The AI service did not respond. Press Retry in a moment.", "failed");
    }
  }
}

function cacheKey(prompt: string): string {
  const { geminiModel } = getConfig();
  return createHash("sha256").update(`${geminiModel}\n${SYSTEM_PROMPT}\n${prompt}`).digest("hex");
}

/**
 * The one function the app uses to talk to the AI:
 * send a prompt, get back JSON that matches `schema`.
 * - Answers are cached by a hash of the model and prompt, so the same resume
 *   with the same criteria never costs a second call.
 * - If the answer does not match the schema, we retry once and tell the AI what was wrong.
 */
export async function callJson<T extends z.ZodType>(
  prompt: string,
  schema: T,
  options: { temperature?: number; useCache?: boolean } = {},
): Promise<{ data: z.infer<T>; cached: boolean }> {
  const temperature = options.temperature ?? 0.1;
  const useCache = (options.useCache ?? true) && hasDatabase();
  const key = cacheKey(prompt);

  if (useCache) {
    const db = await getDb();
    const hit = await db.collection<{ _id: string; value: unknown }>("aiCache").findOne({ _id: key });
    const parsed = hit ? schema.safeParse(hit.value) : null;
    if (parsed?.success) return { data: parsed.data, cached: true };
  }

  const jsonSchema = toGeminiSchema(z.toJSONSchema(schema, { target: "draft-2020-12" }));

  let currentPrompt = prompt;
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await generate(currentPrompt, jsonSchema, temperature);
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = undefined;
    }
    const result = schema.safeParse(json);
    if (result.success) {
      if (useCache) {
        const db = await getDb();
        await db
          .collection<{ _id: string; value: unknown; createdAt: Date }>("aiCache")
          .updateOne({ _id: key }, { $set: { value: result.data, createdAt: new Date() } }, { upsert: true });
      }
      return { data: result.data, cached: false };
    }
    const problem = json === undefined ? "The reply was not valid JSON." : z.prettifyError(result.error);
    currentPrompt = `${prompt}\n\nYour previous reply did not match the required format:\n${problem.slice(0, 1500)}\nReply again with valid JSON only.`;
  }
  throw new AiError("The AI answer was not in the expected format, even after a retry. Press Retry.", "invalid");
}
