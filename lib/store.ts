import "server-only";
// Reading and writing roles and candidates. Every query includes the
// workspace ID, so one visitor can never read another visitor's data.
import type { Collection } from "mongodb";
import { getDb, hasDatabase } from "./db";
import { readOnlySampleCandidates, readOnlySampleRole, SAMPLE_ROLE_ID, sampleReady } from "./sample";
import type { Candidate, Role } from "./types";

export type RoleDoc = Omit<Role, "id" | "createdAt"> & { _id: string; workspaceId: string; createdAt: Date };
export type CandidateDoc = Omit<Candidate, "id" | "createdAt"> & { _id: string; workspaceId: string; createdAt: Date };

export async function rolesCollection(): Promise<Collection<RoleDoc>> {
  return (await getDb()).collection<RoleDoc>("roles");
}

export async function candidatesCollection(): Promise<Collection<CandidateDoc>> {
  return (await getDb()).collection<CandidateDoc>("candidates");
}

export function toRole(doc: RoleDoc): Role {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { _id, workspaceId, createdAt, ...rest } = doc; // workspaceId is never sent to the browser
  return { ...rest, id: _id, createdAt: createdAt.toISOString() };
}

export function toCandidate(doc: CandidateDoc): Candidate {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { _id, workspaceId, createdAt, ...rest } = doc; // workspaceId is never sent to the browser
  return { ...rest, id: _id, createdAt: createdAt.toISOString() };
}

/** True when this role is the read-only sample (no database available). */
export function isReadOnlySample(roleId: string): boolean {
  return !hasDatabase() && roleId === SAMPLE_ROLE_ID;
}

export async function getRole(workspaceId: string, roleId: string): Promise<Role | null> {
  if (isReadOnlySample(roleId)) return sampleReady() ? readOnlySampleRole() : null;
  if (!hasDatabase()) return null;
  const doc = await (await rolesCollection()).findOne({ _id: roleId, workspaceId });
  return doc ? toRole(doc) : null;
}

export async function listRoles(workspaceId: string): Promise<Role[]> {
  if (!hasDatabase()) return [];
  const docs = await (await rolesCollection()).find({ workspaceId }).sort({ createdAt: -1 }).limit(20).toArray();
  return docs.map(toRole);
}

export async function listCandidates(workspaceId: string, roleId: string): Promise<Candidate[]> {
  if (isReadOnlySample(roleId)) return readOnlySampleCandidates();
  if (!hasDatabase()) return [];
  const docs = await (await candidatesCollection()).find({ workspaceId, roleId }).sort({ createdAt: 1 }).toArray();
  return docs.map(toCandidate);
}

export async function getCandidate(workspaceId: string, candidateId: string): Promise<Candidate | null> {
  if (!hasDatabase()) return null;
  const doc = await (await candidatesCollection()).findOne({ _id: candidateId, workspaceId });
  return doc ? toCandidate(doc) : null;
}

export async function countCandidates(workspaceId: string, roleId: string): Promise<number> {
  return (await candidatesCollection()).countDocuments({ workspaceId, roleId });
}

/** Used by the public hiring-manager page: finds a role by its secret share token. */
export async function getSharedRole(token: string): Promise<{ role: Role; workspaceId: string } | null> {
  if (!hasDatabase() || token.length < 20) return null;
  const doc = await (await rolesCollection()).findOne({ "share.token": token });
  return doc ? { role: toRole(doc), workspaceId: doc.workspaceId } : null;
}
