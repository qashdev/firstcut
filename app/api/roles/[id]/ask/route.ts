import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError, HttpError, requireLive, requireWorkspace } from "@/lib/api";
import { askCandidates } from "@/lib/pipeline";
import { checkAiLimit, clientIp } from "@/lib/ratelimit";
import { getRole, listCandidates } from "@/lib/store";

export const maxDuration = 60;
const Body = z.object({ question: z.string().trim().min(5).max(300) });

// "Ask about these candidates": answers only from the stored resumes, with checked quotes.
export async function POST(request: Request, ctx: RouteContext<"/api/roles/[id]/ask">) {
  try {
    const ws = await requireWorkspace();
    requireLive();
    const body = Body.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new HttpError("Ask a question between 5 and 300 characters.", 400);

    const { id } = await ctx.params;
    const role = await getRole(ws, id);
    if (!role) throw new HttpError("Role not found.", 404);
    const candidates = (await listCandidates(ws, id)).filter((c) => c.status === "done").slice(0, 40);
    if (candidates.length === 0) throw new HttpError("Analyse some resumes first.", 409);

    const limited = await checkAiLimit(ws, clientIp(request));
    if (limited) throw new HttpError(limited, 429);

    return NextResponse.json(await askCandidates(role, candidates, body.data.question));
  } catch (error) {
    return handleError(error);
  }
}
