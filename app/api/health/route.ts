import { NextResponse } from "next/server";
import { getConfig } from "@/lib/env";
import { getDb, hasDatabase } from "@/lib/db";

// Tells you whether the deployment is wired up correctly.
// It only reports yes/no answers and the model name, never a secret.
export async function GET() {
  const config = getConfig();

  let database: "connected" | "not configured" | "unreachable" = "not configured";
  if (hasDatabase()) {
    try {
      const db = await getDb();
      await db.command({ ping: 1 });
      database = "connected";
    } catch {
      database = "unreachable";
    }
  }

  return NextResponse.json({
    ok: true,
    mode: config.mode,
    aiKey: config.geminiApiKey ? "set" : "missing",
    model: config.geminiModel,
    database,
  });
}
