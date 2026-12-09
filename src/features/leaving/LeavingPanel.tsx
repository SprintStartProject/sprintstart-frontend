import { useState } from "react";
import { Info, UserMinus } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { PmCard } from "../pm-area/components/PmCard";
import { AddLeaverButton } from "./AddLeaverButton";
import { daysUntil, formatDate, memberById, STEPS } from "./data";
import { MemberInfoModal } from "./MemberInfoModal";
import { StepBar } from "./StepBar";
import { leavingStore, useLeaving } from "./store";

/** Active departures (history lives in its own tab), each with progress and an info popup. */
export function LeavingPanel({ onShowInMap }: { onShowInMap: (id: string) => void }) {
  const all = useLeaving();
  const active = all.filter((l) => l.step < STEPS.length - 1);
  const [infoId, setInfoId] = useState<string | null>(null);
  const info = all.find((l) => l.id === infoId);

  return (
    <div className="space-y-4">
      {active.length === 0 && (
        <EmptyState title="Nobody is leaving" size="sm" icon={<UserMinus className="h-5 w-5" />}>
          Use the button in the corner to mark someone as leaving.
        </EmptyState>
      )}
      {[...active]
        .sort((a, b) => a.exit.localeCompare(b.exit))
        .map((l) => {
          const m = memberById(l.id);
          if (!m) return null;
          const days = daysUntil(l.exit);
          return (
            <PmCard key={l.id} as="article" tone={days <= 30 ? "warning" : "brand"}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-app-text">{m.name}</h3>
                    <button
                      type="button"
                      aria-label={`About ${m.name}`}
                      onClick={() => setInfoId(l.id)}
                      className="rounded-full p-1 text-app-text-muted hover:bg-app-surface-muted hover:text-app-brand-text"
                    >
                      <Info className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                  <p className="text-sm text-app-text-muted">{m.role}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={days <= 30 ? "warning" : "neutral"}>
                    {formatDate(l.exit)} · {days} days
                  </Badge>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-end gap-6">
                <div className="min-w-64 flex-1">
                  <StepBar step={l.step} />
                </div>
                <Button size="sm" variant="secondary" onClick={() => leavingStore.advance(l.id)}>
                  Next step
                </Button>
              </div>
            </PmCard>
          );
        })}
      <AddLeaverButton />
      <MemberInfoModal
        id={infoId}
        exit={info?.exit ?? null}
        onClose={() => setInfoId(null)}
        onShowInMap={(id) => {
          setInfoId(null);
          onShowInMap(id);
        }}
      />
    </div>
  );
}
