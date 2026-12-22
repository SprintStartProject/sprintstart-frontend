import { SegmentedTabs } from "../../components/ui/SegmentedTabs";
import type { TeamMap as TeamMapData } from "../../services/teamMapTypes";
import { PmCard } from "../pm-area";
import { useProjectContext } from "../projects";
import { ExternalContactsPanel } from "./ExternalContactsPanel";
import { MapCanvas } from "./teamMap/MapCanvas";
import { MemberAside } from "./teamMap/MemberAside";
import { useTeamMapScene } from "./teamMap/useTeamMapScene";
import { useTeamMap } from "./useTeamMap";

interface Selection {
  focusId: string | null;
  onFocus: (id: string) => void;
}

function Notice({ text, role }: { text: string; role?: "status" | "alert" }) {
  const tone = role === "alert" ? "text-app-danger-text" : "text-app-text-muted";
  return (
    <PmCard>
      <p className={`text-sm ${tone}`} role={role}>
        {text}
      </p>
    </PmCard>
  );
}

/** Relationship map of the team, centred on the selected person; a member with no selection starts on the next leaver. */
export function TeamMap({ focusId, onFocus }: Selection) {
  const { selectedProjectId } = useProjectContext();
  const map = useTeamMap(selectedProjectId || "");

  if (map.loading) return <Notice text="Loading team map…" role="status" />;
  if (map.error || !map.data) {
    return <Notice text="The team map could not be loaded." role="alert" />;
  }
  if (map.data.nodes.length === 0) return <Notice text="This project has no members yet." />;
  return (
    <TeamMapView
      projectId={selectedProjectId}
      data={map.data}
      focusId={focusId}
      onFocus={onFocus}
    />
  );
}

function TeamMapView({
  projectId,
  data,
  focusId,
  onFocus,
}: Selection & { projectId: string; data: TeamMapData }) {
  const scene = useTeamMapScene(data, focusId);
  const members = scene.present.nodes.filter((n) => n.kind === "member");

  return (
    <PmCard>
      {scene.view.hasContacts && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <SegmentedTabs
            value={scene.filter}
            onChange={scene.setFilter}
            layoutId="team-map-filter"
            ariaLabel="Team map filter"
            options={[
              { value: "all", label: "All" },
              { value: "external", label: "External" },
            ]}
          />
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <MapCanvas scene={scene} onSelect={onFocus} />
        <MemberAside scene={scene} onSelect={onFocus} />
      </div>
      <ExternalContactsPanel
        projectId={projectId}
        members={members.map((n) => ({ id: n.id, name: n.name }))}
      />
    </PmCard>
  );
}
