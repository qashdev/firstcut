import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { handleError, HttpError, requireLive, requireWorkspace } from "@/lib/api";
import { proposeCriteria } from "@/lib/pipeline";
import { checkAiLimit, clientIp } from "@/lib/ratelimit";
import { rolesCollection } from "@/lib/store";

export const maxDuration = 60;

const Body = z.object({ jdText: z.string().trim().min(100).max(15000) });

// Create a role: the AI proposes criteria from the job description.
export async function POST(request: Request) {
  try {
    const ws = await requireWorkspace();
    requireLive();
    const body = Body.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new HttpError("Paste a job description of at least 100 characters (max 15,000).", 400);

    const limited = await checkAiLimit(ws, clientIp(request));
    if (limited) throw new HttpError(limited, 429);

    const proposal = await proposeCriteria(body.data.jdText);
    const id = randomUUID();
    await (await rolesCollection()).insertOne({
      _id: id,
      workspaceId: ws,
      title: proposal.title,
      jdText: body.data.jdText,
      criteria: proposal.criteria,
      criteriaConfirmed: false,
      warnings: proposal.warnings,
      jobPost: null,
      share: null,
      isSample: false,
      createdAt: new Date(),
    });
    return NextResponse.json({ id });
  } catch (error) {
    return handleError(error);
  }
}
