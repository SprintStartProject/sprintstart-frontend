import { UserMinus } from "lucide-react";

import { MainContent } from "../components/layout/MainContent";
import { PageHeader } from "../components/layout/PageHeader";
import { DeparturesPanel } from "../features/departures";
import { useProjectMembers } from "../features/offboarding";
import { useProjectContext } from "../features/projects";

/**
 * Who is leaving the project and how much of what they know has been taken: the manager picks the
 * leaver, and the leaver's interview fills in the rest.
 */
export function OffboardingPage() {
  const { selectedProjectId } = useProjectContext();
  const roster = useProjectMembers(selectedProjectId);

  return (
    <div className="min-h-screen">
      <header className="border-b border-app-border bg-app-bg/90 backdrop-blur-xl">
        <div className="app-page-frame py-6">
          <PageHeader
            icon={UserMinus}
            title="Offboarding"
            subtitle="Who is leaving, and how much they know is saved."
          />
        </div>
      </header>

      <MainContent className="app-page-frame py-6 lg:py-8">
        <DeparturesPanel projectId={selectedProjectId} members={roster.data?.members ?? []} />
      </MainContent>
    </div>
  );
}
