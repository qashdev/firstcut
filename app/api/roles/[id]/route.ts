import { NextResponse } from "next/server";
import { handleError, HttpError, requireDatabase, requireWorkspace } from "@/lib/api";
import { candidatesCollection, rolesCollection } from "@/lib/store";

// "Delete this role and its resumes"
export async function DELETE(_request: Request, ctx: RouteContext<"/api/roles/[id]">) {
  try {
    const ws = await requireWorkspace();
    requireDatabase();
    const { id } = await ctx.params;
    const result = await (await rolesCollection()).deleteOne({ _id: id, workspaceId: ws });
    if (result.deletedCount === 0) throw new HttpError("Role not found.", 404);
    await (await candidatesCollection()).deleteMany({ roleId: id, workspaceId: ws });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
