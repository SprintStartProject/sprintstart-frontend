import { CheckCircle2 } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { PmCard } from "../pm-area";
import type { InterviewSession } from "../../services/interviewService";

/** What the interview has recorded so far, beside the chat. */
export function ProgressPanel({ session }: { session: InterviewSession }) {
  const { progress, answers } = session;
  return (
    <PmCard as="div" className="space-y-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Asked", progress.asked],
          ["Saved", progress.answered],
          ["Open", progress.open],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-app-surface-muted px-2 py-3">
            <p className="text-xl font-semibold text-app-text tabular-nums">{value}</p>
            <p className="text-xs text-app-text-muted">{label}</p>
          </div>
        ))}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold text-app-text">Saved for your successors</h3>
        {answers.length === 0 ? (
          <p className="text-sm text-app-text-muted">Nothing yet.</p>
        ) : (
          <ul className="space-y-3">
            {answers.map((a) => (
              <li key={a.id} className="text-sm">
                <p className="flex items-center gap-1.5 text-xs text-app-text-muted">
                  <CheckCircle2 className="h-3.5 w-3.5 text-app-brand-text" aria-hidden />
                  {a.probeRef}
                  <Badge size="sm" variant="neutral">
                    {a.confidence === "CONFIRMED" ? "Confirmed" : "Stated"}
                  </Badge>
                </p>
                <p className="mt-1 text-app-text">{a.answer}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </PmCard>
  );
}
