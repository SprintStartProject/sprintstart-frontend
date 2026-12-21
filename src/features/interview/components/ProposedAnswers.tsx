import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Textarea } from "../../../components/ui/Textarea";
import type { InterviewAnswer } from "../../../services/interviewService";
import { placeLabel } from "../sourceLinks";

type Props = {
  answers: InterviewAnswer[];
  busy: boolean;
  error: string | null;
  onConfirm: (id: string, reworded?: string) => void;
  onReject: (id: string) => void;
};

function Proposal({
  answer,
  busy,
  onConfirm,
  onReject,
}: Omit<Props, "answers" | "error"> & { answer: InterviewAnswer }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(answer.answer);

  return (
    <li className="space-y-2 rounded-xl border border-app-purple-border bg-app-purple-bg p-3 text-sm">
      <p className="text-xs text-app-purple-text">
        {answer.probeRef ? placeLabel(answer.probeRef) : "General"}
      </p>
      {editing ? (
        <Textarea
          aria-label="Your wording"
          value={text}
          onChange={(e) => setText(e.target.value)}
          minRows={2}
        />
      ) : (
        <p className="text-app-text">{answer.answer}</p>
      )}
      <div className="flex gap-2">
        <Button
          size="sm"
          disabled={busy || text.trim() === ""}
          icon={<Check className="h-4 w-4" aria-hidden />}
          onClick={() => onConfirm(answer.id, editing && text !== answer.answer ? text : undefined)}
        >
          Confirm
        </Button>
        {!editing && (
          <Button
            size="sm"
            variant="secondary"
            iconOnly
            aria-label="Reword"
            onClick={() => setEditing(true)}
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
        )}
        <Button
          size="sm"
          variant="secondary"
          disabled={busy}
          iconOnly
          aria-label="Reject"
          onClick={() => onReject(answer.id)}
        >
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </li>
  );
}

/** What the leaver's agent answered, waiting for the leaver to confirm, reword or reject each. */
export function ProposedAnswers({ answers, busy, error, onConfirm, onReject }: Props) {
  if (answers.length === 0) return null;
  return (
    <section className="space-y-3 rounded-2xl border border-app-border bg-app-surface p-4">
      <h2 className="text-sm font-semibold text-app-text">Your agent answered</h2>
      <ul className="space-y-2">
        {answers.map((a) => (
          <Proposal key={a.id} answer={a} busy={busy} onConfirm={onConfirm} onReject={onReject} />
        ))}
      </ul>
      {error && (
        <p role="alert" className="text-sm text-app-danger-text">
          {error}
        </p>
      )}
    </section>
  );
}
