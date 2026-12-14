import { CheckCircle2 } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import type { InterviewAnswer, InterviewSession } from "../../../services/interviewService";

const CONFIDENCE: Record<InterviewAnswer["confidence"], string> = {
  sure: "Sure",
  "think-so": "Think so",
  guess: "Guess",
};

/** What the interview has saved so far, beside the chat. */
export function ProgressPanel({ session }: { session: InterviewSession }) {
  const { progress, answers } = session;
  return (
    <div className="space-y-4 rounded-2xl border border-app-border bg-app-surface p-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Asked about", progress.probes],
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
                  {a.link ? (
                    <a
                      href={a.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {a.probeRef}
                    </a>
                  ) : (
                    (a.probeRef ?? "General")
                  )}
                  <Badge size="sm" variant="neutral">
                    {CONFIDENCE[a.confidence]}
                  </Badge>
                </p>
                <p className="mt-1 text-app-text">{a.answer}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
