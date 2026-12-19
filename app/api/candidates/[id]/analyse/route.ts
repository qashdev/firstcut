import { NextResponse } from "next/server";
import { AiError } from "@/lib/ai/client";
import { handleError, HttpError, requireLive, requireWorkspace } from "@/lib/api";
import { assessResume } from "@/lib/pipeline";
import { checkAiLimit, clientIp } from "@/lib/ratelimit";
import { candidatesCollection, getCandidate, getRole } from "@/lib/store";

export const maxDuration = 60;

// One AI call for one resume, then quote checking (inside assessResume).
export async function POST(request: Request, ctx: RouteContext<"/api/candidates/[id]/analyse">) {
  try {
    const ws = await requireWorkspace();
    requireLive();
    const { id } = await ctx.params;
    const candidate = await getCandidate(ws, id);
    if (!candidate) throw new HttpError("Candidate not found.", 404);
    const role = await getRole(ws, candidate.roleId);
    if (!role) throw new HttpError("Role not found.", 404);

    const limited = await checkAiLimit(ws, clientIp(request));
    if (limited) throw new HttpError(limited, 429);

    const collection = await candidatesCollection();
    try {
      const { assessment } = await assessResume(role, candidate.resumeText);
      const name = assessment.candidateName ?? candidate.name;
      await collection.updateOne(
        { _id: id, workspaceId: ws },
        { $set: { assessment, name, status: "done", error: null } },
      );
      return NextResponse.json({ candidate: { ...candidate, assessment, name, status: "done", error: null } });
    } catch (error) {
      const message = error instanceof AiError ? error.message : "The analysis failed. Press Retry.";
      await collection.updateOne({ _id: id, workspaceId: ws }, { $set: { status: "failed", error: message } });
      throw error;
    }
  } catch (error) {
    return handleError(error);
  }
}
