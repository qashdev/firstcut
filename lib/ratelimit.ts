import "server-only";
// Simple fixed-window counters stored in MongoDB. Memory counters would not
// work on Vercel, where each request can land on a different server.
import { getDb } from "./db";

type UsageDoc = { _id: string; count: number; expiresAt: Date };

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

function dailyCap(): number {
  const value = Number(process.env.AI_DAILY_CAP);
  return Number.isFinite(value) && value > 0 ? value : 400;
}

async function hit(key: string, windowMs: number): Promise<number> {
  const db = await getDb();
  const bucket = Math.floor(Date.now() / windowMs);
  const doc = await db.collection<UsageDoc>("usage").findOneAndUpdate(
    { _id: `${key}:${bucket}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 1) * windowMs + MINUTE) } },
    { upsert: true, returnDocument: "after" },
  );
  return doc?.count ?? 1;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}

/** Returns an error message if this AI request should be refused, otherwise null. */
export async function checkAiLimit(workspaceId: string, ip: string): Promise<string | null> {
  const [wsMinute, ipMinute, wsDay, allDay] = await Promise.all([
    hit(`ai:ws:${workspaceId}`, MINUTE),
    hit(`ai:ip:${ip}`, MINUTE),
    hit(`ai:wsday:${workspaceId}`, DAY),
    hit("ai:all", DAY),
  ]);
  if (allDay > dailyCap()) return "The demo's daily AI limit has been reached. The sample data still works; please try live analysis tomorrow.";
  if (wsDay > 120) return "You've reached today's AI limit for this browser. The sample data still works.";
  if (wsMinute > 20 || ipMinute > 30) return "Too many requests in a minute. Wait a moment and press Retry.";
  return null;
}

/** A looser limit for public, non-AI actions such as hiring-manager feedback. */
export async function checkPublicLimit(ip: string): Promise<string | null> {
  const count = await hit(`pub:ip:${ip}`, MINUTE);
  return count > 30 ? "Too many requests. Wait a minute and try again." : null;
}
