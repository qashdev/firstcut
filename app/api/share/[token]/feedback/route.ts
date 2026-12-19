import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError, HttpError } from "@/lib/api";
import { checkPublicLimit, clientIp } from "@/lib/ratelimit";
import { candidatesCollection, getSharedRole } from "@/lib/store";

const Body = z.object({
  candidateId: z.string().min(1).max(64),
  vote: z.enum(["interview", "not_now"]),
  note: z.string().trim().max(500),
});

// The hiring manager's response from the shared page. Public, but only works
// with a valid share token and only for candidates in that role.
export async function POST(request: Request, ctx: RouteContext<"/api/share/[token]/feedback">) {
  try {
    const { token } = await ctx.params;
    const shared = await getSharedRole(token);
    if (!shared) throw new HttpError("This link is no longer active. Ask the recruiter for a new one.", 404);

    const limited = await checkPublicLimit(clientIp(request));
    if (limited) throw new HttpError(limited, 429);

    const body = Body.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new HttpError("Choose Interview or Not now. Notes can be up to 500 characters.", 400);

    const hmFeedback = { vote: body.data.vote, note: body.data.note, at: new Date().toISOString() };
    const result = await (await candidatesCollection()).updateOne(
      { _id: body.data.candidateId, roleId: shared.role.id, workspaceId: shared.workspaceId },
      { $set: { hmFeedback } },
    );
    if (result.matchedCount === 0) throw new HttpError("Candidate not found.", 404);
    return NextResponse.json({ hmFeedback });
  } catch (error) {
    return handleError(error);
  }
}
