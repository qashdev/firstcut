import { loadRolePage } from "@/lib/role-page";
import { listCandidates } from "@/lib/store";
import { CriteriaEditor } from "./CriteriaEditor";

export default async function CriteriaPage({ params }: PageProps<"/roles/[id]/criteria">) {
  const { id } = await params;
  const { ws, role, readOnly } = await loadRolePage(id);
  const analysed = (await listCandidates(ws, id)).length;

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <CriteriaEditor
        roleId={role.id}
        initialCriteria={role.criteria}
        confirmed={role.criteriaConfirmed}
        warnings={role.warnings}
        locked={analysed > 0 || readOnly}
        lockedReason={
          readOnly
            ? "This is the read-only sample."
            : `${analysed} resume${analysed === 1 ? " has" : "s have"} been analysed against these criteria, so you can change weights and must-have / nice-to-have here or on the shortlist, but not add, remove or rename criteria.`
        }
        jdText={role.jdText}
      />
    </div>
  );
}
