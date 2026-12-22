import { useState } from "react";
import { UserMinus } from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState";
import type { Departure } from "../../services/departureService";
import type { TeamMapNode } from "../../services/teamMapTypes";
import { useProjectContext } from "../projects";
import { AddLeaverButton } from "./AddLeaverButton";
import { DepartureCard } from "./DepartureCard";
import { MemberInfoModal } from "./MemberInfoModal";
import { RemoveMarkingDialog } from "./RemoveMarkingDialog";
import { useDepartureActions } from "./useDepartureActions";
import { useDepartures } from "./useDepartures";
import { useTeamMap } from "./useTeamMap";

function LoadState({ failed }: { failed: boolean }) {
  return failed ? (
    <p className="text-sm text-app-danger-text" role="alert">
      The departures could not be loaded.
    </p>
  ) : (
    <p className="text-sm text-app-text-muted" role="status">
      Loading departures…
    </p>
  );
}

/** The popup about one leaver; showing them in the map closes it first. */
function LeaverInfo({
  departure,
  nodes,
  onClose,
  onShowInMap,
}: {
  departure: Departure | null;
  nodes: TeamMapNode[];
  onClose: () => void;
  onShowInMap: (id: string) => void;
}) {
  return (
    <MemberInfoModal
      departure={departure}
      node={nodes.find((n) => n.id === departure?.memberId) ?? null}
      onClose={onClose}
      onShowInMap={(id) => {
        onClose();
        onShowInMap(id);
      }}
    />
  );
}

function DepartureList({
  departures,
  nodes,
  busyId,
  onInfo,
  onSetLastDay,
  onRemove,
  onAdvance,
}: {
  departures: Departure[];
  nodes: TeamMapNode[];
  busyId: string | null;
  onInfo: (memberId: string) => void;
  onSetLastDay: (departure: Departure, lastDay: string) => Promise<boolean>;
  onRemove: (departure: Departure) => void;
  onAdvance: (departure: Departure) => void;
}) {
  if (departures.length === 0) {
    return (
      <EmptyState title="Nobody is leaving" size="sm" icon={<UserMinus className="h-5 w-5" />}>
        Use the button in the corner to mark someone as leaving.
      </EmptyState>
    );
  }
  return departures.map((d) => (
    <DepartureCard
      key={d.id}
      departure={d}
      role={nodes.find((n) => n.id === d.memberId)?.role ?? null}
      busy={busyId === d.id}
      onInfo={() => onInfo(d.memberId)}
      onSetLastDay={(lastDay) => onSetLastDay(d, lastDay)}
      onRemove={() => onRemove(d)}
      onAdvance={() => onAdvance(d)}
    />
  ));
}

/** Active departures (history lives in its own tab), each with progress and an info popup. */
export function LeavingPanel({ onShowInMap }: { onShowInMap: (id: string) => void }) {
  const { selectedProjectId } = useProjectContext();
  const projectId = selectedProjectId || "";
  const departureActions = useDepartures(projectId);
  const { departures, mark, remove } = departureActions;
  // Roles and knowledge figures; the list works without them.
  const map = useTeamMap(projectId);
  const [infoId, setInfoId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Departure | null>(null);
  const { busyId, failure, advance, setLastDay } = useDepartureActions(departureActions);

  if (departures.loading || departures.error) {
    return <LoadState failed={Boolean(departures.error)} />;
  }

  const all = departures.data ?? [];
  const active = all.filter((d) => d.step !== "COMPLETE");
  const nodes = map.data?.nodes ?? [];

  return (
    <div className="space-y-4">
      {failure && (
        <p className="text-sm text-app-danger-text" role="alert">
          {failure}
        </p>
      )}
      <DepartureList
        departures={active}
        nodes={nodes}
        busyId={busyId}
        onInfo={setInfoId}
        onSetLastDay={setLastDay}
        onRemove={setRemoving}
        onAdvance={advance}
      />
      {removing && (
        <RemoveMarkingDialog
          departure={removing}
          onRemove={remove}
          onClose={() => setRemoving(null)}
        />
      )}
      <AddLeaverButton
        members={nodes.filter((n) => n.kind === "member" && !all.some((d) => d.memberId === n.id))}
        membersFailed={map.error}
        onMark={mark}
      />
      <LeaverInfo
        departure={all.find((d) => d.memberId === infoId) ?? null}
        nodes={nodes}
        onClose={() => setInfoId(null)}
        onShowInMap={onShowInMap}
      />
    </div>
  );
}
