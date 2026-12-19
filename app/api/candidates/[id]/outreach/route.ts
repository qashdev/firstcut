import { NextResponse } from "next/server";
import { handleError, HttpError, requireLive, requireWorkspace } from "@/lib/api";
import { createOutreach } from "@/lib/pipeline";
import { checkAiLimit, clientIp } from "@/lib/ratelimit";
import { candidatesCollection, getCandidate, getRole } from "@/lib/store";

export const maxDuration = 60;

// Interview questions aimed at this person's gaps, plus invite and decline drafts.
export async function POST(request: Request, ctx: RouteContext<"/api/candidates/[id]/outreach">) {
  try {
    const ws = await requireWorkspace();
    requireLive();
    const { id } = await ctx.params;
    const candidate = await getCandidate(ws, id);
    if (!candidate) throw new HttpError("Candidate not found.", 404);
    if (candidate.status !== "done") throw new HttpError("Analyse this resume first.", 409);
    const role = await getRole(ws, candidate.roleId);
    if (!role) throw new HttpError("Role not found.", 404);

    const limited = await checkAiLimit(ws, clientIp(request));
    if (limited) throw new HttpError(limited, 429);

    const outreach = await createOutreach(role, candidate);
    await (await candidatesCollection()).updateOne({ _id: id, workspaceId: ws }, { $set: { outreach } });
    return NextResponse.json({ outreach });
  } catch (error) {
    return handleError(error);
  }
}
