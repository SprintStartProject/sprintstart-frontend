import { History } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { EmptyState } from "../../components/ui/EmptyState";
import { PmCard } from "../pm-area/components/PmCard";
import { formatDate, memberById, STEPS } from "./data";
import { useLeaving } from "./store";

/** Departures that went through every step. */
export function HistoryPanel() {
  const done = useLeaving().filter((l) => l.step === STEPS.length - 1);
  if (done.length === 0) {
    return (
      <EmptyState title="No finished offboardings yet" size="sm" icon={<History className="h-5 w-5" />}>
        Completed departures show up here.
      </EmptyState>
    );
  }
  return (
    <PmCard>
      <ul className="divide-y divide-app-border">
        {done.map((l) => {
          const m = memberById(l.id);
          return (
            <li key={l.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="text-sm font-medium text-app-text">{m?.name}</p>
                <p className="text-xs text-app-text-muted">{m?.role}</p>
              </div>
              <Badge variant="success">Left {formatDate(l.exit)}</Badge>
            </li>
          );
        })}
      </ul>
    </PmCard>
  );
}
