import { UserMinus } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { PmCard, PmCardHeader, PmCardLink } from "../pm-area";
import { useProjectContext } from "../projects";
import { formatDate, formatDaysLeft, STEP_LABELS, STEP_ORDER } from "./format";
import { useDepartures } from "./useDepartures";

/** Compact "who is leaving" list for the PM dashboard: name, date, current step. */
export function DashboardLeavingCard() {
  const { selectedProjectId } = useProjectContext();
  const { departures } = useDepartures(selectedProjectId || "");
  const active = (departures.data ?? []).filter((d) => d.step !== "COMPLETE");

  return (
    <PmCard tone="warning">
      <PmCardHeader
        icon={UserMinus}
        title="Leaving"
        tone="warning"
        meta={departures.data ? active.length : undefined}
        action={<PmCardLink to="/offboarding">Offboarding</PmCardLink>}
      />
      {departures.error ? (
        <p className="text-sm text-app-text-muted">The departures could not be loaded.</p>
      ) : departures.loading ? (
        <p className="text-sm text-app-text-muted">Loading…</p>
      ) : active.length === 0 ? (
        <p className="text-sm text-app-text-muted">Nobody is leaving.</p>
      ) : (
        <ul className="divide-y divide-app-border">
          {active.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-app-text">{d.displayName}</p>
                <p className="text-xs text-app-text-muted">
                  {formatDate(d.lastDay)} · {formatDaysLeft(d.daysLeft)} · {STEP_LABELS[d.step]}
                </p>
              </div>
              <Badge size="sm" variant="neutral">
                {STEP_ORDER.indexOf(d.step) + 1}/{STEP_ORDER.length}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </PmCard>
  );
}
