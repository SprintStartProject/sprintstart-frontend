import { CheckCircle2 } from "lucide-react";
import { Badge } from "../../../components/ui/Badge";
import type { InterviewAnswer, InterviewSession } from "../../../services/interviewService";
import { placeLabel } from "../sourceLinks";

const CONFIDENCE: Record<InterviewAnswer["confidence"], string> = {
  sure: "Sure",
  "think-so": "Think so",
  guess: "Guess",
};

function Place({ answer }: { answer: InterviewAnswer }) {
  if (!answer.probeRef) return <span>General</span>;
  const label = placeLabel(answer.probeRef);
  if (!answer.link) return <span title={answer.probeRef}>{label}</span>;
  return (
    <a
      href={answer.link}
      target="_blank"
      rel="noopener noreferrer"
      title={answer.probeRef}
      className="text-app-brand-text underline-offset-2 hover:underline"
    >
      {label}
    </a>
  );
}

function linesCount({ answered, probes }: InterviewSession["progress"]): string {
  if (probes === 0) return "No lines yet";
  return `${answered} of ${probes} ${probes === 1 ? "line" : "lines"}`;
}

/** How far the interview is, and what it has saved so far. */
export function ProgressPanel({ session }: { session: InterviewSession }) {
  const { progress } = session;
  const answers = session.answers.filter((a) => a.status === "CONFIRMED");
  const share = progress.probes === 0 ? 0 : Math.round((progress.answered / progress.probes) * 100);

  return (
    <section className="space-y-4 rounded-2xl border border-app-border bg-app-surface p-4">
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-app-text">Saved</h2>
          <p className="text-xs text-app-text-muted tabular-nums">{linesCount(progress)}</p>
        </div>
        <div
          role="progressbar"
          aria-label="Lines answered"
          aria-valuemin={0}
          aria-valuemax={progress.probes}
          aria-valuenow={progress.answered}
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-app-surface-muted"
        >
          <div className="h-full rounded-full bg-app-brand" style={{ width: `${share}%` }} />
        </div>
      </div>
      {answers.length === 0 ? (
        <p className="text-sm text-app-text-muted">Nothing saved yet.</p>
      ) : (
        <ul className="space-y-3">
          {answers.map((a) => (
            <li key={a.id} className="text-sm">
              <p className="flex items-center gap-1.5 text-xs text-app-text-muted">
                <CheckCircle2 className="h-3.5 w-3.5 text-app-brand-text" aria-hidden />
                <Place answer={a} />
                <Badge size="sm" variant="neutral">
                  {CONFIDENCE[a.confidence]}
                </Badge>
              </p>
              <p className="mt-1 text-app-text">{a.answer}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
