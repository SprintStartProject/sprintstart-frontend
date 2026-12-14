import { UserMinus } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState";
import type { MemberMatch } from "../../../services/offboardingTypes";
import { useDepartures } from "../useDepartures";
import { LeaverCard } from "./LeaverCard";
import { LeaverPicker } from "./LeaverPicker";

/** Who is leaving and, for each of them, how much of what they know has been taken. */
export function DeparturesPanel({
  projectId,
  members,
}: {
  projectId: string;
  members: MemberMatch[];
}) {
  const { list, mark } = useDepartures(projectId);
  const departures = list.data ?? [];
  const taken = new Set(departures.map((d) => d.memberId));
  const candidates = members.filter((m) => !taken.has(m.member));

  return (
    <div className="space-y-6">
      <LeaverPicker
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
      {!list.loading && !list.error && departures.length === 0 && (
        <EmptyState title="Nobody is leaving" size="sm" icon={<UserMinus className="h-5 w-5" />}>
          Pick a face above.
        </EmptyState>
      )}
      <ul className="grid gap-4 xl:grid-cols-2">
        {departures.map((d) => (
          <LeaverCard key={d.id} projectId={projectId} departure={d} />
        ))}
      </ul>
    </div>
  );
}
