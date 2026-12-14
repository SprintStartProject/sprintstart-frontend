import { Button } from "../../../components/ui/Button";
import type { InterviewState } from "../useInterview";
import { ChatThread } from "./ChatThread";
import { Composer } from "./Composer";
import { ProgressPanel } from "./ProgressPanel";

/** The chat with the agent, what it has saved beside it, and the way to end the interview. */
export function InterviewChat({ state }: { state: InterviewState }) {
  const { session, draft, activity, busy, error, send, end } = state;
  if (!session) return null;
  const open = session.status === "OPEN";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section className="min-w-0 space-y-4">
        <ChatThread messages={session.messages} draft={draft} activity={activity} />
        {error && (
          <p role="alert" className="text-sm text-app-danger-text">
            {error}
          </p>
        )}
        {open ? (
          <Composer busy={busy} onSend={(text) => void send(text)} />
        ) : (
          <p className="rounded-2xl border border-app-border bg-app-surface p-4 text-sm text-app-text-muted">
            The interview has ended. Thank you.
          </p>
        )}
      </section>
      <aside className="space-y-3 lg:sticky lg:top-6">
        <ProgressPanel session={session} />
        {open && (
          <Button variant="secondary" className="w-full" onClick={() => void end()} disabled={busy}>
            End the interview
          </Button>
        )}
      </aside>
    </div>
  );
}
