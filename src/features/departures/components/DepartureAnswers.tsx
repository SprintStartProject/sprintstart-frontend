import { Badge } from "../../../components/ui/Badge";
import { placeLabel } from "../../interview";
import { useDepartureAnswers } from "../useDepartures";

const CONFIDENCE = { sure: "Sure", "think-so": "Think so", guess: "Guess" } as const;

/** What the leaver confirmed, each answer with the line of code it is about. */
export function DepartureAnswers({ projectId, id }: { projectId: string; id: string }) {
  const { data, loading, error } = useDepartureAnswers(projectId, id, true);

  if (loading) return <p className="text-sm text-app-text-muted">Loading…</p>;
  if (error) return <p className="text-sm text-red-500">The answers could not be loaded.</p>;
  if (!data || data.length === 0) {
    return <p className="text-sm text-app-text-muted">Nothing confirmed yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {data.map((a) => (
        <li key={a.id} className="rounded-xl border border-app-border p-3 text-sm">
          <p className="flex flex-wrap items-center gap-2 text-xs text-app-text-muted">
            {a.link ? (
              <a
                href={a.link}
                target="_blank"
                rel="noopener noreferrer"
                title={a.probeRef ?? undefined}
                className="text-app-brand-text underline-offset-2 hover:underline"
              >
                {a.probeRef && placeLabel(a.probeRef)}
              </a>
            ) : (
              <span title={a.probeRef ?? undefined}>
                {a.probeRef ? placeLabel(a.probeRef) : "General"}
              </span>
            )}
            <Badge size="sm" variant="neutral">
              {CONFIDENCE[a.confidence]}
            </Badge>
          </p>
          <p className="mt-1 font-medium text-app-text">{a.question}</p>
          <p className="mt-1 text-app-text">{a.answer}</p>
        </li>
      ))}
    </ul>
  );
}
