import {
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  Hourglass,
  MessageCircleQuestion,
} from "lucide-react";
import { UserAvatar } from "../../../components/common/UserAvatar";
import { Badge } from "../../../components/ui/Badge";
import type { Departure } from "../../../services/departureService";
import type { KnowledgeStats } from "../knowledgeStats";

const URGENT_DAYS = 7;
const SOON_DAYS = 30;

function DaysChip({ departure }: { departure: Departure }) {
  const { daysLeft, lastDay } = departure;
  const variant =
    daysLeft <= URGENT_DAYS ? "danger" : daysLeft <= SOON_DAYS ? "warning" : "neutral";
  return (
    <Badge variant={variant} title={`Last day ${lastDay}`}>
      <CalendarClock className="mr-1 h-3.5 w-3.5" aria-hidden />
      {daysLeft < 0 ? "Left" : `${daysLeft} d`}
      <span className="sr-only"> until the last day, {lastDay}</span>
    </Badge>
  );
}

function ProgressChip({ stats }: { stats: KnowledgeStats }) {
  if (stats.total === 0) {
    return (
      <Badge variant="neutral">
        <CircleDashed className="mr-1 h-3.5 w-3.5" aria-hidden />
        Not started
      </Badge>
    );
  }
  if (stats.proposed > 0 && stats.open === 0 && stats.answered < stats.total) {
    return (
      <Badge variant="purple">
        <Hourglass className="mr-1 h-3.5 w-3.5" aria-hidden />
        Waiting for the leaver
      </Badge>
    );
  }
  if (stats.answered === stats.total) {
    return (
      <Badge variant="success">
        <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden />
        Done
      </Badge>
    );
  }
  return (
    <Badge variant="brand">
      <MessageCircleQuestion className="mr-1 h-3.5 w-3.5" aria-hidden />
      In progress
    </Badge>
  );
}

/** Who is leaving, how soon, and whether their interview has started. */
export function LeaverHeader({
  departure,
  stats,
}: {
  departure: Departure;
  stats: KnowledgeStats;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <UserAvatar seed={departure.memberId} fallbackName={departure.displayName} size={40} />
        <h2 className="text-base font-semibold text-app-text">{departure.displayName}</h2>
      </div>
      <div className="flex items-center gap-2">
        <ProgressChip stats={stats} />
        <DaysChip departure={departure} />
      </div>
    </div>
  );
}
