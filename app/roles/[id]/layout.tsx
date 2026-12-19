import { loadRolePage } from "@/lib/role-page";
import { RoleTabs } from "./RoleTabs";

export const dynamic = "force-dynamic";

export default async function RoleLayout({ children, params }: LayoutProps<"/roles/[id]">) {
  const { id } = await params;
  const { role, readOnly } = await loadRolePage(id);

  return (
    <div>
      <div className="no-print border-b border-line bg-surface">
        <div className="mx-auto max-w-7xl px-6 pt-5">
          <p className="label">Role</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">{role.title}</h1>
          {role.isSample && (
            <p className="mt-1 text-sm text-muted">
              Sample data: fictional people, results saved from a real run.
              {readOnly && " Read-only copy: changes stay in this browser tab."}
            </p>
          )}
          <RoleTabs roleId={role.id} confirmed={role.criteriaConfirmed} />
        </div>
      </div>
      {children}
    </div>
  );
}
