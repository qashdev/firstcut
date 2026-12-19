import "server-only";
import { cookies } from "next/headers";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The current browser's workspace ID (set by proxy.ts), or null if missing or malformed. */
export async function getWorkspaceId(): Promise<string | null> {
  const value = (await cookies()).get("fc_ws")?.value ?? "";
  return UUID.test(value) ? value : null;
}
