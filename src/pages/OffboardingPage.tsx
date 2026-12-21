import { useState } from "react";
import { History, Network, UserMinus } from "lucide-react";

import { MainContent } from "../components/layout/MainContent";
import { PageHeader } from "../components/layout/PageHeader";
import { SegmentedTabs, type SegmentedTabOption } from "../components/ui/SegmentedTabs";
import { HistoryPanel } from "../features/leaving/HistoryPanel";
import { LeavingPanel } from "../features/leaving/LeavingPanel";
import { TeamMap } from "../features/leaving/TeamMap";

type View = "leaving" | "history" | "map";

const VIEWS: SegmentedTabOption<View>[] = [
  { value: "leaving", label: "Leaving", icon: <UserMinus className="h-4 w-4" aria-hidden /> },
  { value: "history", label: "History", icon: <History className="h-4 w-4" aria-hidden /> },
  { value: "map", label: "Team map", icon: <Network className="h-4 w-4" aria-hidden /> },
];

/** Who is leaving and how far their offboarding is, finished departures, and the team map. */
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
            subtitle="Who is leaving, and what their knowledge touches."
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
      </MainContent>
    </div>
  );
}
