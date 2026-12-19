import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError, HttpError, requireWorkspace } from "@/lib/api";
import { hasDatabase } from "@/lib/db";
import { candidatesCollection } from "@/lib/store";

const Body = z.object({ decision: z.enum(["shortlist", "maybe", "pass"]).nullable() });

// The recruiter's decision. Stored in its own field, so it never overwrites the AI's view.
export async function PATCH(request: Request, ctx: RouteContext<"/api/candidates/[id]">) {
  try {
    const ws = await requireWorkspace();
    const body = Body.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new HttpError("Unknown decision.", 400);
    if (!hasDatabase()) return NextResponse.json({ ok: true, savedInBrowserOnly: true });

    const { id } = await ctx.params;
    const result = await (await candidatesCollection()).updateOne(
      { _id: id, workspaceId: ws },
      { $set: { decision: body.data.decision } },
    );
    if (result.matchedCount === 0) throw new HttpError("Candidate not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
