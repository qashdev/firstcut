import "server-only";
import { NextResponse } from "next/server";
import { AiError } from "./ai/client";
import { hasDatabase } from "./db";
import { getConfig } from "./env";
import { getWorkspaceId } from "./workspace";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export class HttpError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export async function requireWorkspace(): Promise<string> {
  const ws = await getWorkspaceId();
  if (!ws) throw new HttpError("Your session is missing. Refresh the page and try again.", 401);
  return ws;
}

export function requireDatabase() {
  if (!hasDatabase()) throw new HttpError("This copy of FirstCut runs in sample mode (no database set). Add MONGODB_URI to save your own roles.", 503);
}

export function requireLive() {
  requireDatabase();
  if (!getConfig().geminiApiKey) throw new HttpError("Live AI is off because GEMINI_API_KEY is not set. The sample data still works.", 503);
}

/** Turns any thrown error into a JSON response with a message that says what to do next. */
export function handleError(error: unknown) {
  if (error instanceof HttpError) return jsonError(error.message, error.status);
  if (error instanceof AiError) {
    const status = error.kind === "rate_limited" ? 429 : error.kind === "not_configured" ? 503 : 502;
    return jsonError(error.message, status);
  }
  console.error("Unexpected error:", error instanceof Error ? error.message : "unknown");
  return jsonError("Something went wrong on our side. Try again; if it keeps happening, refresh the page.", 500);
}
