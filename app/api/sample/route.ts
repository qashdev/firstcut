import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { handleError, HttpError, requireWorkspace } from "@/lib/api";
import { hasDatabase } from "@/lib/db";
import { SAMPLE_ROLE_ID, sampleReady, sampleRoleInput, saved } from "@/lib/sample";
import { candidatesCollection, rolesCollection } from "@/lib/store";

// "Try with sample data": loads saved results, so it works even when the AI limit has run out.
export async function POST() {
  try {
    const ws = await requireWorkspace();
    if (!sampleReady()) {
      throw new HttpError("Sample results have not been generated yet. Run `npm run sample:build` once with a Gemini key.", 503);
    }
    // No database: use the read-only copy straight from the JSON file.
    if (!hasDatabase()) return NextResponse.json({ id: SAMPLE_ROLE_ID });

    const roles = await rolesCollection();
    const existing = await roles.findOne({ workspaceId: ws, isSample: true });
    if (existing) return NextResponse.json({ id: existing._id });

    const roleId = randomUUID();
    const now = Date.now();
    await roles.insertOne({
      _id: roleId,
      workspaceId: ws,
      title: sampleRoleInput.title,
      jdText: sampleRoleInput.jdText,
      criteria: sampleRoleInput.criteria,
      criteriaConfirmed: true,
      warnings: saved.warnings,
      jobPost: saved.jobPost,
      share: null,
      isSample: true,
      createdAt: new Date(now),
    });
    await (await candidatesCollection()).insertMany(
      saved.candidates.map((c, i) => ({
        ...c,
        _id: randomUUID(),
        workspaceId: ws,
        roleId,
        decision: null,
        hmFeedback: null,
        createdAt: new Date(now + i),
      })),
    );
    return NextResponse.json({ id: roleId });
  } catch (error) {
    return handleError(error);
  }
}
