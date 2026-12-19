import "server-only";
import { notFound } from "next/navigation";
import { getConfig } from "./env";
import { getRole, isReadOnlySample } from "./store";
import { getWorkspaceId } from "./workspace";

/** Loads the role for a page, or shows the 404 page if it isn't in this workspace. */
export async function loadRolePage(id: string) {
  const ws = await getWorkspaceId();
  const role = ws ? await getRole(ws, id) : null;
  if (!ws || !role) notFound();
  return { ws, role, live: getConfig().mode === "live", readOnly: isReadOnlySample(id) };
}
