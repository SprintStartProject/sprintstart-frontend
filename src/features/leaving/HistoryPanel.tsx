import { History } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { PmCard } from "../pm-area";
import { useProjectContext } from "../projects";
import { formatDate } from "./format";
import { useDepartures } from "./useDepartures";

/** Departures that went through every step. */
export function HistoryPanel() {
  const { selectedProjectId } = useProjectContext();
  const { departures } = useDepartures(selectedProjectId || "");

  if (departures.loading) {
    return (
      <p className="text-sm text-app-text-muted" role="status">
        Loading departures…
      </p>
    );
  }
  if (departures.error) {
    return (
      <p className="text-sm text-app-danger-text" role="alert">
        The departures could not be loaded.
      </p>
    );
  }
  const done = (departures.data ?? []).filter((d) => d.step === "COMPLETE");
  if (done.length === 0) {
    return (
      <EmptyState
        title="No finished offboardings yet"
        size="sm"
        icon={<History className="h-5 w-5" />}
      >
        Completed departures show up here.
      </EmptyState>
    );
  }
  return (
    <PmCard>
      <ul className="divide-y divide-app-border">
        {done.map((d) => (
          <li
            key={d.id}
            className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
          >
            <p className="text-sm font-medium text-app-text">{d.displayName}</p>
            <Badge variant="success">Last day {formatDate(d.lastDay)}</Badge>
          </li>
        ))}
      </ul>
    </PmCard>
  );
}
