import Link from "next/link";
import { getConfig } from "@/lib/env";
import { sampleReady, sampleRoleInput } from "@/lib/sample";
import { listRoles } from "@/lib/store";
import { getWorkspaceId } from "@/lib/workspace";
import { StartPanel } from "./StartPanel";
import { DeleteRoleButton } from "./DeleteRoleButton";

export const dynamic = "force-dynamic";

const workflow = [
  { step: "Define the role", detail: "The job description becomes criteria you confirm before anyone is scored." },
  { step: "Advertise", detail: "A ready-to-publish post, plus which platforms to use and which to skip." },
  { step: "Read the batch", detail: "Upload up to 30 resumes at a time and watch each one being read." },
  { step: "Pick who to call", detail: "A ranked shortlist where every claim links to the exact line in the resume." },
  { step: "Explain your picks", detail: "Compare people side by side and send the hiring manager a link they can respond on." },
  { step: "Reach out", detail: "Interview questions aimed at each person's gaps, and email drafts you edit and send yourself." },
];

export default async function HomePage() {
  const config = getConfig();
  const ws = await getWorkspaceId();
  const roles = ws ? await listRoles(ws) : [];

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="grid gap-12 lg:grid-cols-[1fr_420px]">
        <section>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">A shortlist you can defend.</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            FirstCut reads a batch of resumes against criteria you confirm, ranks the candidates and shows the exact line
            from each resume behind every claim. The AI reads, the code does the maths, and you decide.
          </p>

          <ol className="mt-10 divide-y divide-line border-y border-line bg-surface">
            {workflow.map((item, index) => (
              <li key={item.step} className="flex gap-5 px-4 py-3.5">
                <span className="w-5 shrink-0 font-mono text-sm text-muted">{index + 1}</span>
                <div>
                  <p className="font-medium">{item.step}</p>
                  <p className="text-sm text-muted">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside className="space-y-8">
          <StartPanel live={config.mode === "live"} sampleReady={sampleReady()} sampleJd={sampleRoleInput.jdText} />

          {roles.length > 0 && (
            <section>
              <h2 className="label">Your roles</h2>
              <ul className="mt-2 divide-y divide-line border-y border-line bg-surface">
                {roles.map((role) => (
                  <li key={role.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <Link
                      href={`/roles/${role.id}/${role.criteriaConfirmed ? "candidates" : "criteria"}`}
                      className="min-w-0 truncate text-sm font-medium hover:text-accent"
                    >
                      {role.title}
                      {role.isSample && <span className="ml-2 text-xs font-normal text-muted">sample</span>}
                    </Link>
                    <DeleteRoleButton roleId={role.id} title={role.title} />
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">Roles and resumes are deleted automatically after 7 days.</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
