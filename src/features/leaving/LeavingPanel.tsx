import { useState } from "react";
import { Info, Pencil, UserMinus } from "lucide-react";
import { AlertDialog } from "../../components/ui/AlertDialog";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Input } from "../../components/ui/Input";
import type { Departure } from "../../services/departureService";
import { PmCard } from "../pm-area/components/PmCard";
import { useProjectContext } from "../projects/useProjectContext";
import { AddLeaverButton } from "./AddLeaverButton";
import { formatDate, formatDaysLeft, STEP_ORDER } from "./format";
import { MemberInfoModal } from "./MemberInfoModal";
import { StepBar } from "./StepBar";
import { useDepartures } from "./useDepartures";
import { useTeamMap } from "./useTeamMap";

/** Active departures (history lives in its own tab), each with progress and an info popup. */
export function LeavingPanel({ onShowInMap }: { onShowInMap: (id: string) => void }) {
  const { selectedProjectId } = useProjectContext();
  const projectId = selectedProjectId || "";
  const { departures, mark, setStep, setLastDay, remove } = useDepartures(projectId);
  // Roles and knowledge figures; the list works without them.
  const map = useTeamMap(projectId);
  const [infoId, setInfoId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; lastDay: string } | null>(null);
  const [removing, setRemoving] = useState<Departure | null>(null);
  const [removeFailure, setRemoveFailure] = useState<string | undefined>(undefined);

  if (departures.loading) {
    return <p className="text-sm text-app-text-muted" role="status">Loading departures…</p>;
  }
  if (departures.error) {
    return <p className="text-sm text-app-danger-text" role="alert">The departures could not be loaded.</p>;
  }

  const all = departures.data ?? [];
  const active = all.filter((d) => d.step !== "COMPLETE");
  const nodes = map.data?.nodes ?? [];
  const nodeOf = (memberId: string) => nodes.find((n) => n.id === memberId);
  const info = all.find((d) => d.memberId === infoId) ?? null;

  const advance = async (departure: Departure) => {
    const next = STEP_ORDER[STEP_ORDER.indexOf(departure.step) + 1];
    if (!next) return;
    await change(departure.id, () => setStep(departure.id, next), "The step could not be changed.");
  };

  const change = async (id: string, action: () => Promise<void>, message: string) => {
    setBusyId(id);
    setFailure(null);
    try {
      await action();
      setEditing(null);
    } catch {
      setFailure(message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmRemove = async () => {
    if (!removing) return;
    setBusyId(removing.id);
    setRemoveFailure(undefined);
    try {
      await remove(removing.id);
      setRemoving(null);
    } catch (error) {
      setRemoveFailure(error instanceof Error ? error.message : "The marking could not be removed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {failure && (
        <p className="text-sm text-app-danger-text" role="alert">{failure}</p>
      )}
      {active.length === 0 && (
        <EmptyState title="Nobody is leaving" size="sm" icon={<UserMinus className="h-5 w-5" />}>
          Use the button in the corner to mark someone as leaving.
        </EmptyState>
      )}
      {active.map((d) => {
        const soon = d.daysLeft <= 30;
        return (
          <PmCard key={d.id} as="article" tone={soon ? "warning" : "brand"}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-app-text">{d.displayName}</h3>
                  <button
                    type="button"
                    aria-label={`About ${d.displayName}`}
                    onClick={() => setInfoId(d.memberId)}
                    className="rounded-full p-1 text-app-text-muted hover:bg-app-surface-muted hover:text-app-brand-text"
                  >
                    <Info className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                <p className="text-sm text-app-text-muted">{nodeOf(d.memberId)?.role}</p>
              </div>
              {editing?.id === d.id ? (
                <form
                  className="flex items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void change(d.id, () => setLastDay(d.id, editing.lastDay), "The last day could not be changed.");
                  }}
                >
                  <Input
                    autoFocus
                    required
                    type="date"
                    aria-label={`Last day of ${d.displayName}`}
                    value={editing.lastDay}
                    onChange={(e) => setEditing({ id: d.id, lastDay: e.target.value })}
                  />
                  <Button type="submit" size="sm" disabled={busyId === d.id || editing.lastDay === ""}>
                    Save
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </form>
              ) : (
                <div className="flex items-center gap-1">
                  <Badge variant={soon ? "warning" : "neutral"}>
                    {formatDate(d.lastDay)} · {formatDaysLeft(d.daysLeft)}
                  </Badge>
                  <button
                    type="button"
                    aria-label={`Change the last day of ${d.displayName}`}
                    onClick={() => setEditing({ id: d.id, lastDay: d.lastDay })}
                    className="rounded-full p-1 text-app-text-muted hover:bg-app-surface-muted hover:text-app-brand-text"
                  >
                    <Pencil className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-end gap-6">
              <div className="min-w-64 flex-1">
                <StepBar step={d.step} />
              </div>
              <Button
                size="sm"
                variant="dangerGhost"
                disabled={busyId === d.id}
                onClick={() => {
                  setRemoveFailure(undefined);
                  setRemoving(d);
                }}
              >
                Remove marking
              </Button>
              <Button size="sm" variant="secondary" disabled={busyId === d.id} onClick={() => void advance(d)}>
                Next step
              </Button>
            </div>
          </PmCard>
        );
      })}
      <AlertDialog
        isOpen={removing !== null}
        title="Remove marking?"
        description={`${removing?.displayName ?? ""} will no longer be listed as leaving. This is only possible before the interview has been started.`}
        confirmLabel="Remove"
        variant="danger"
        isLoading={removing !== null && busyId === removing.id}
        errorMessage={removeFailure}
        onClose={() => setRemoving(null)}
        onConfirm={() => void confirmRemove()}
      />
      <AddLeaverButton
        members={nodes.filter((n) => n.kind === "member" && !all.some((d) => d.memberId === n.id))}
        membersFailed={map.error}
        onMark={mark}
      />
      <MemberInfoModal
        departure={info}
        node={info ? (nodeOf(info.memberId) ?? null) : null}
        onClose={() => setInfoId(null)}
        onShowInMap={(id) => {
          setInfoId(null);
          onShowInMap(id);
        }}
      />
    </div>
  );
}
