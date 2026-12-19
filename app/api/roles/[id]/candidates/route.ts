import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { handleError, HttpError, requireDatabase, requireWorkspace } from "@/lib/api";
import { ExtractError, extractText, MAX_FILE_BYTES } from "@/lib/resume/extract";
import { prepareResume } from "@/lib/pipeline";
import { candidatesCollection, countCandidates, getRole, toCandidate, type CandidateDoc } from "@/lib/store";

export const maxDuration = 30;
const MAX_CANDIDATES_PER_ROLE = 120;

// Upload ONE resume: read the text, check it, remove contact details and store it.
// The AI analysis is a separate request (/api/candidates/[id]/analyse), so the
// browser can show "Reading" and "Analysing" as real, separate steps.
export async function POST(request: Request, ctx: RouteContext<"/api/roles/[id]/candidates">) {
  try {
    const ws = await requireWorkspace();
    requireDatabase();
    const { id: roleId } = await ctx.params;

    const role = await getRole(ws, roleId);
    if (!role) throw new HttpError("Role not found.", 404);
    if (!role.criteriaConfirmed) throw new HttpError("Confirm the criteria before uploading resumes.", 409);
    if ((await countCandidates(ws, roleId)) >= MAX_CANDIDATES_PER_ROLE) {
      throw new HttpError(`This role already has ${MAX_CANDIDATES_PER_ROLE} resumes, the maximum. Create a new role for more.`, 409);
    }

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new HttpError("No file was received. Try again.", 400);
    if (file.size > MAX_FILE_BYTES) throw new HttpError("This file is larger than 4 MB. Upload a smaller version.", 413);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const fileName = file.name.slice(0, 200);
    const extracted = await extractText(fileName, bytes);
    const prepared = prepareResume(extracted.text, extracted.tinyText);

    const candidates = await candidatesCollection();
    const duplicate = await candidates.findOne({ workspaceId: ws, roleId, textHash: prepared.textHash });
    if (duplicate) throw new HttpError(`Duplicate: this resume has the same text as "${duplicate.fileName}".`, 409);

    const doc: CandidateDoc = {
      _id: randomUUID(),
      workspaceId: ws,
      roleId,
      fileName,
      name: fileName.replace(/\.[^.]+$/, ""),
      contact: prepared.contact,
      resumeText: prepared.resumeText,
      textHash: prepared.textHash,
      status: "extracted",
      error: null,
      assessment: null,
      flags: prepared.flags,
      decision: null,
      outreach: null,
      hmFeedback: null,
      createdAt: new Date(),
    };
    await candidates.insertOne(doc);
    return NextResponse.json({ candidate: toCandidate(doc) });
  } catch (error) {
    if (error instanceof ExtractError) return NextResponse.json({ error: error.message }, { status: 422 });
    return handleError(error);
  }
}
