import { NextResponse } from "next/server";
import { z } from "zod";
import { handleError, HttpError, requireWorkspace } from "@/lib/api";
import { countCandidates, getRole, isReadOnlySample, rolesCollection } from "@/lib/store";

const Body = z.object({
  criteria: z
    .array(
      z.object({
        id: z.string().regex(/^c\d{1,3}$/),
        name: z.string().trim().min(2).max(70),
        description: z.string().trim().max(240),
        type: z.enum(["must", "nice"]),
        weight: z.number().int().min(1).max(5),
      }),
    )
    .min(1)
    .max(10),
  confirm: z.boolean().optional(),
});

// Save edited criteria. Also used by the weight sliders on the shortlist.
export async function PUT(request: Request, ctx: RouteContext<"/api/roles/[id]/criteria">) {
  try {
    const ws = await requireWorkspace();
    const { id } = await ctx.params;
    const body = Body.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new HttpError("Each criterion needs a name (2 to 70 characters), a type and a weight from 1 to 5.", 400);

    // The read-only sample keeps changes in the browser only.
    if (isReadOnlySample(id)) return NextResponse.json({ ok: true, savedInBrowserOnly: true });

    const role = await getRole(ws, id);
    if (!role) throw new HttpError("Role not found.", 404);

    const ids = new Set(body.data.criteria.map((c) => c.id));
    if (ids.size !== body.data.criteria.length) throw new HttpError("Two criteria have the same id. Refresh the page.", 400);

    // Once resumes have been analysed against the criteria, only weights and
    // must/nice can change. Changing what is measured would need a new analysis.
    if ((await countCandidates(ws, id)) > 0) {
      const sameSet =
        role.criteria.length === body.data.criteria.length &&
        role.criteria.every((c) => body.data.criteria.some((n) => n.id === c.id && n.name === c.name));
      if (!sameSet) {
        throw new HttpError("Resumes were already analysed against these criteria, so you can change weights and must-have/nice-to-have, but not add, remove or rename criteria. Create a new role to change them.", 409);
      }
    }

    await (await rolesCollection()).updateOne(
      { _id: id, workspaceId: ws },
      { $set: { criteria: body.data.criteria, criteriaConfirmed: role.criteriaConfirmed || body.data.confirm === true } },
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleError(error);
  }
}
