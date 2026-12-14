import { Button } from "../../../components/ui/Button";
import type { InterviewState } from "../useInterview";
import { ChatThread } from "./ChatThread";
import { Composer } from "./Composer";
import { ProgressPanel } from "./ProgressPanel";

/** The chat with the agent beside what it has saved so far, and the way to end it. */
export function InterviewChat({ state }: { state: InterviewState }) {
  const { session, draft, activity, busy, error, send, end } = state;
  if (!session) return null;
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
          <Composer busy={busy} onSend={(text) => void send(text)} />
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
