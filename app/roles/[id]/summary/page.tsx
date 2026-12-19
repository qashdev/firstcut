import { loadRolePage } from "@/lib/role-page";
import { listCandidates } from "@/lib/store";
import { SummaryView } from "@/components/SummaryView";

export default async function SummaryPage({ params }: PageProps<"/roles/[id]/summary">) {
  const { id } = await params;
  const { ws, role } = await loadRolePage(id);
  const candidates = await listCandidates(ws, id);
  return <SummaryView role={role} candidates={candidates} blind={role.share?.blind ?? false} token={null} />;
}
