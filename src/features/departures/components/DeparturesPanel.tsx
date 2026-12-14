import { useState } from "react";
import { ChevronDown, UserMinus } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import { EmptyState } from "../../../components/ui/EmptyState";
import type { Departure } from "../../../services/departureService";
import type { MemberMatch } from "../../../services/offboardingTypes";
import { DEPARTURE_STEPS } from "../departureSteps";
import { useDepartures } from "../useDepartures";
import { DepartureAnswers } from "./DepartureAnswers";
import { EditDeparture } from "./EditDeparture";
import { MarkDeparture } from "./MarkDeparture";

type RowProps = {
  projectId: string;
  departure: Departure;
  update: ReturnType<typeof useDepartures>["update"];
};

function Row({ projectId, departure, update }: RowProps) {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-2xl border border-app-border bg-app-surface p-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span>
          <span className="block font-semibold text-app-text">{departure.displayName}</span>
          <span className="block text-xs text-app-text-muted">Last day {departure.lastDay}</span>
        </span>
        <span className="flex items-center gap-2">
          <Badge variant="neutral">{DEPARTURE_STEPS[departure.step]}</Badge>
          <ChevronDown className={`h-4 w-4 ${open ? "rotate-180" : ""}`} aria-hidden />
        </span>
      </button>
      {open && (
        <div className="mt-4 space-y-4">
          <EditDeparture
            departure={departure}
            busy={update.isPending}
            failed={update.isError}
            onSave={(lastDay, step) => update.mutate({ id: departure.id, lastDay, step })}
          />
          <DepartureAnswers projectId={projectId} id={departure.id} />
        </div>
      )}
    </li>
  );
}

/** Who is leaving, how far their interview is, and what they have told us. */
export function DeparturesPanel({
  projectId,
  members,
}: {
  projectId: string;
  members: MemberMatch[];
}) {
  const { list, mark, update } = useDepartures(projectId);
  const taken = new Set((list.data ?? []).map((d) => d.memberId));
  const candidates = members.filter((m) => !taken.has(m.member));

  return (
    <div className="space-y-5">
      <MarkDeparture
        members={candidates}
        busy={mark.isPending}
        onMark={(memberId, lastDay) => mark.mutate({ memberId, lastDay })}
      />
      {mark.isError && (
        <p role="alert" className="text-sm text-red-500">
          They could not be marked as leaving.
        </p>
      )}
      {list.error && <p className="text-sm text-red-500">The departures could not be loaded.</p>}
      {!list.loading && !list.error && (list.data ?? []).length === 0 && (
        <EmptyState title="Nobody is leaving" size="sm" icon={<UserMinus className="h-5 w-5" />}>
          Mark someone to open their interview.
        </EmptyState>
      )}
      <ul className="space-y-3">
        {(list.data ?? []).map((d) => (
          <Row key={d.id} projectId={projectId} departure={d} update={update} />
        ))}
      </ul>
    </div>
  );
}
