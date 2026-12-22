import { Info } from "lucide-react";
import { Button } from "../../components/ui/Button";
import type { Departure } from "../../services/departureService";
import { PmCard } from "../pm-area";
import { LastDayControl } from "./LastDayControl";
import { StepBar } from "./StepBar";

export function DepartureCard({
  departure,
  role,
  busy,
  onInfo,
  onSetLastDay,
  onRemove,
  onAdvance,
}: {
  departure: Departure;
  role: string | null;
  busy: boolean;
  onInfo: () => void;
  onSetLastDay: (lastDay: string) => Promise<boolean>;
  onRemove: () => void;
  onAdvance: () => void;
}) {
  return (
    <PmCard as="article" tone={departure.daysLeft <= 30 ? "warning" : "brand"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-app-text">{departure.displayName}</h3>
            <button
              type="button"
              aria-label={`About ${departure.displayName}`}
              onClick={onInfo}
              className="rounded-full p-1 text-app-text-muted hover:bg-app-surface-muted hover:text-app-brand-text"
            >
              <Info className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <p className="text-sm text-app-text-muted">{role}</p>
        </div>
        <LastDayControl departure={departure} busy={busy} onChange={onSetLastDay} />
      </div>
      <div className="mt-5 flex flex-wrap items-end gap-6">
        <div className="min-w-64 flex-1">
          <StepBar step={departure.step} />
        </div>
        <Button size="sm" variant="dangerGhost" disabled={busy} onClick={onRemove}>
          Remove marking
        </Button>
        <Button size="sm" variant="secondary" disabled={busy} onClick={onAdvance}>
          Next step
        </Button>
      </div>
    </PmCard>
  );
}
