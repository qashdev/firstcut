import { NextResponse } from "next/server";
import { handleError, HttpError, requireLive, requireWorkspace } from "@/lib/api";
import { createJobPost } from "@/lib/pipeline";
import { checkAiLimit, clientIp } from "@/lib/ratelimit";
import { getRole, rolesCollection } from "@/lib/store";

export const maxDuration = 60;

export async function POST(request: Request, ctx: RouteContext<"/api/roles/[id]/job-post">) {
  try {
    const ws = await requireWorkspace();
    requireLive();
    const { id } = await ctx.params;
    const role = await getRole(ws, id);
    if (!role) throw new HttpError("Role not found.", 404);

    const limited = await checkAiLimit(ws, clientIp(request));
    if (limited) throw new HttpError(limited, 429);

    const jobPost = await createJobPost(role.jdText);
    await (await rolesCollection()).updateOne({ _id: id, workspaceId: ws }, { $set: { jobPost } });
    return NextResponse.json({ jobPost });
  } catch (error) {
    return handleError(error);
  }
}
