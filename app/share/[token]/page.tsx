import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSharedRole, listCandidates } from "@/lib/store";
import { SummaryView } from "@/components/SummaryView";
import { maskAssessment } from "@/lib/blind";
import { blindLabels } from "@/lib/client/ranking";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

// Public, read-only page for the hiring manager. Only reachable with the secret token.
export default async function SharePage({ params }: PageProps<"/share/[token]">) {
  const { token } = await params;
  const shared = await getSharedRole(token);
  if (!shared) notFound();
  const all = await listCandidates(shared.workspaceId, shared.role.id);

  const blind = shared.role.share?.blind ?? false;
  const labels = blindLabels(all);

  // Send only what the page needs: no contact details, and no resume text beyond the quotes.
  const candidates = all.map((c) => ({
    ...c,
    contact: { emails: [], phones: [], links: [] },
    resumeText: "",
    fileName: "",
    outreach: null,
    // In blind mode, names and schools are removed here, before anything is sent to the browser.
    name: blind ? "" : c.name,
    assessment: blind && c.assessment ? maskAssessment(c.assessment, c.name, labels[c.id]) : c.assessment,
  }));
  return <SummaryView role={shared.role} candidates={candidates} blind={blind} token={token} />;
}
