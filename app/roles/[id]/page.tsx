import { redirect } from "next/navigation";
import { loadRolePage } from "@/lib/role-page";

export default async function RoleIndex({ params }: PageProps<"/roles/[id]">) {
  const { id } = await params;
  const { role } = await loadRolePage(id);
  redirect(`/roles/${id}/${role.criteriaConfirmed ? "candidates" : "criteria"}`);
}
