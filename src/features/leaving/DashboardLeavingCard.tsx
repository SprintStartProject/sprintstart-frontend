import { UserMinus } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { PmCard, PmCardHeader, PmCardLink } from "../pm-area/components/PmCard";
import { daysUntil, formatDate, memberById, STEPS } from "./data";
import { useLeaving } from "./store";

/** Compact "who is leaving" list for the PM dashboard: name, date, current step. */
export function DashboardLeavingCard() {
  const active = useLeaving().filter((l) => l.step < STEPS.length - 1);
  return (
    <PmCard tone="warning">
      <PmCardHeader
        icon={UserMinus}
        title="Leaving"
        tone="warning"
        meta={active.length}
        action={<PmCardLink to="/offboarding">Offboarding</PmCardLink>}
      />
      {active.length === 0 ? (
        <p className="text-sm text-app-text-muted">Nobody is leaving.</p>
      ) : (
        <ul className="divide-y divide-app-border">
          {active.map((l) => (
            <li key={l.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-app-text">{memberById(l.id)?.name}</p>
                <p className="text-xs text-app-text-muted">
                  {formatDate(l.exit)} · {daysUntil(l.exit)} days · {STEPS[l.step]}
                </p>
              </div>
              <Badge size="sm" variant="neutral">{l.step + 1}/{STEPS.length}</Badge>
            </li>
          ))}
        </ul>
      )}
    </PmCard>
  );
}
