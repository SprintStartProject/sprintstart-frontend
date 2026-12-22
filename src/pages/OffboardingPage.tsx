import { useState } from "react";
import {
  History,
  ListOrdered,
  MessageCircleQuestion,
  Network,
  Ruler,
  Save,
  UserMinus,
  Users,
} from "lucide-react";

import { MainContent } from "../components/layout/MainContent";
import { PageHeader } from "../components/layout/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { SegmentedTabs, type SegmentedTabOption } from "../components/ui/SegmentedTabs";
import { HistoryPanel } from "../features/leaving/HistoryPanel";
import { LeavingPanel } from "../features/leaving/LeavingPanel";
import { TeamMap } from "../features/leaving/TeamMap";
import {
  DepartureForm,
  IdentitiesPanel,
  InterviewPanel,
  MetricsWalkthrough,
  RiskResults,
  SaveMapBar,
  SavedMapsPanel,
  useProjectMembers,
  useRiskMap,
} from "../features/offboarding";
import { useProjectContext } from "../features/projects";
import type { RiskQuery } from "../services/offboardingTypes";

type View =
  "leaving" | "history" | "map" | "ranking" | "interview" | "metrics" | "saved" | "identities";

const icon = (Icon: typeof History) => <Icon className="h-4 w-4" aria-hidden />;

const VIEWS: SegmentedTabOption<View>[] = [
  { value: "leaving", label: "Leaving", icon: icon(UserMinus) },
  { value: "history", label: "History", icon: icon(History) },
  { value: "map", label: "Team map", icon: icon(Network) },
  { value: "ranking", label: "Ranking", icon: icon(ListOrdered) },
  { value: "interview", label: "Interview", icon: icon(MessageCircleQuestion) },
  { value: "metrics", label: "Metrics", icon: icon(Ruler) },
  { value: "saved", label: "Saved maps", icon: icon(Save) },
  { value: "identities", label: "Identities", icon: icon(Users) },
];

/**
 * The views on the files a departure puts at risk. They share the ranking that was asked for, and
 * stay mounted while another tab is shown so that it is not lost.
 *
 * The ranking comes from the project's recorded history. It is about files, never about how well a
 * person works.
 */
function RiskViews({ view }: { view: View }) {
  const { selectedProjectId } = useProjectContext();
  const [query, setQuery] = useState<RiskQuery | null>(null);
  const { data: map, loading, error } = useRiskMap(selectedProjectId, query);
  const roster = useProjectMembers(selectedProjectId);
  const team = {
    members: roster.data?.members ?? [],
    loading: roster.loading,
    failed: roster.error,
  };

  return (
    <>
      <div hidden={view !== "ranking"} className="space-y-6">
        <DepartureForm team={team} busy={loading} onSubmit={setQuery} />
        {error && (
          <EmptyState title="The ranking could not be computed" size="sm">
            The history could not be read. Try again in a moment.
          </EmptyState>
        )}
        {map && query && (
          <>
            <SaveMapBar projectId={selectedProjectId} query={query} />
            <RiskResults map={map} />
          </>
        )}
      </div>
      <div hidden={view !== "interview"}>
        <InterviewPanel projectId={selectedProjectId} query={query} />
      </div>
      {view === "metrics" && <MetricsWalkthrough map={map} />}
      {view === "saved" && <SavedMapsPanel projectId={selectedProjectId} />}
      {view === "identities" && <IdentitiesPanel projectId={selectedProjectId} />}
    </>
  );
}

/**
 * Who is leaving and how far their offboarding is, finished departures and the team map; and what
 * the project loses when people leave: the files at risk, the interview about them, saved rankings
 * and the names in the history.
 */
export function OffboardingPage() {
  const [view, setView] = useState<View>("leaving");
  const [focusId, setFocusId] = useState<string | null>(null);

  return (
    <div className="min-h-screen">
      <header className="border-b border-app-border bg-app-bg/90 backdrop-blur-xl">
        <div className="app-page-frame py-6">
          <PageHeader
            icon={UserMinus}
            title="Offboarding"
            subtitle="Who is leaving, and which files lose the people who know them."
          />
        </div>
      </header>

      <MainContent className="app-page-frame space-y-6 py-6 lg:py-8">
        <SegmentedTabs
          value={view}
          options={VIEWS}
          onChange={setView}
          layoutId="offboarding-view-pill"
          ariaLabel="Offboarding views"
        />
        {view === "leaving" && (
          <LeavingPanel
            onShowInMap={(id) => {
              setFocusId(id);
              setView("map");
            }}
          />
        )}
        {view === "history" && <HistoryPanel />}
        {view === "map" && <TeamMap focusId={focusId} onFocus={setFocusId} />}
        <RiskViews view={view} />
      </MainContent>
    </div>
  );
}
