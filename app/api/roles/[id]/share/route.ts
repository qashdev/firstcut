import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { handleError, HttpError, requireDatabase, requireWorkspace } from "@/lib/api";
import { getRole, rolesCollection } from "@/lib/store";

const Body = z.object({ enabled: z.boolean(), blind: z.boolean() });

// Turn the hiring-manager link on or off. The token is long and random, so the
// link cannot be guessed; turning it off makes the old link stop working.
export async function POST(request: Request, ctx: RouteContext<"/api/roles/[id]/share">) {
  try {
    const ws = await requireWorkspace();
    requireDatabase();
    const body = Body.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new HttpError("Invalid request.", 400);

    const { id } = await ctx.params;
    const role = await getRole(ws, id);
    if (!role) throw new HttpError("Role not found.", 404);

    const share = body.data.enabled
      ? { token: role.share?.token ?? randomBytes(24).toString("base64url"), blind: body.data.blind }
      : null;
    await (await rolesCollection()).updateOne({ _id: id, workspaceId: ws }, { $set: { share } });
    return NextResponse.json({ share });
  } catch (error) {
    return handleError(error);
  }
}
