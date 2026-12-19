import { redirect } from "next/navigation";
import { loadRolePage } from "@/lib/role-page";
import { listCandidates } from "@/lib/store";
import { Workspace } from "./Workspace";

export default async function CandidatesPage({ params }: PageProps<"/roles/[id]/candidates">) {
  const { id } = await params;
  const { ws, role, live, readOnly } = await loadRolePage(id);
  if (!role.criteriaConfirmed) redirect(`/roles/${id}/criteria`);
  const candidates = await listCandidates(ws, id);

  return <Workspace role={role} initialCandidates={candidates} live={live} readOnly={readOnly} />;
}
