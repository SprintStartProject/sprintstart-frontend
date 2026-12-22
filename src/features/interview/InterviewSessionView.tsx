import { Button } from "../../components/ui/Button";
import type { InterviewSession } from "../../services/interviewService";
import { AnswerForm } from "./AnswerForm";
import { ChatThread } from "./ChatThread";
import { ProgressPanel } from "./ProgressPanel";
import type { InterviewState } from "./useInterview";

/** The chat on the left, progress on the right. */
export function InterviewSessionView({
  session,
  interview,
}: {
  session: InterviewSession;
  interview: InterviewState;
}) {
  const { draft, activity, busy, error, send, end } = interview;
  const open = session.status === "OPEN";
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="flex h-[70vh] flex-col rounded-2xl border border-app-border bg-app-surface-muted">
        <ChatThread messages={session.messages} draft={draft} activity={activity} />
        {error && (
          <p role="alert" className="px-4 pb-2 text-sm text-red-500">
            {error}
          </p>
        )}
        {open ? (
          <AnswerForm busy={busy} onSend={(text) => void send(text)} />
        ) : (
          <p className="border-t border-app-border p-4 text-sm text-app-text-muted">
            The interview has ended. Thank you.
          </p>
        )}
      </section>
      <aside className="space-y-3">
        <ProgressPanel session={session} />
        {open && (
          <Button variant="secondary" onClick={() => void end()} disabled={busy}>
            End the interview
          </Button>
        )}
      </aside>
    </div>
  );
}
