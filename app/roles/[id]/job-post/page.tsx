import { loadRolePage } from "@/lib/role-page";
import { JobPostView } from "./JobPostView";

export default async function JobPostPage({ params }: PageProps<"/roles/[id]/job-post">) {
  const { id } = await params;
  const { role, live, readOnly } = await loadRolePage(id);
  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <JobPostView roleId={role.id} initial={role.jobPost} live={live && !readOnly} jdText={role.jdText} />
    </div>
  );
}
