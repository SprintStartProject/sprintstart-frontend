import { Button } from "../../../components/ui/Button";
import { useAgentRun } from "../useAgentRun";
import { useAnswerReview } from "../useAnswerReview";
import type { InterviewState } from "../useInterview";
import { ChatThread } from "./ChatThread";
import { Composer } from "./Composer";
import { AgentPanel } from "./AgentPanel";
import { ProgressPanel } from "./ProgressPanel";
import { ProposedAnswers } from "./ProposedAnswers";

const AGENT_ANSWERING =
  "Your agent is answering the questions. You can write again when it is done.";

/** The chat with the agent, what it has saved beside it, and the way to end the interview. */
export function InterviewChat({ state }: { state: InterviewState }) {
  const { session, draft, activity, busy, error, send, end, reload } = state;
  const agent = useAgentRun(
    session?.id,
    () => void reload(),
    () => void reload(),
  );
  const review = useAnswerReview(() => void reload());
  if (!session) return null;
  const open = session.status === "OPEN";
  const proposed = session.answers.filter((a) => a.status === "PROPOSED");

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
          <Composer
            busy={busy}
            paused={agent.run?.running ? AGENT_ANSWERING : undefined}
            onSend={(text) => void send(text)}
          />
        ) : (
          <p className="rounded-2xl border border-app-border bg-app-surface p-4 text-sm text-app-text-muted">
            The interview has ended. Thank you.
          </p>
        )}
      </section>
      <aside
        aria-label="Your agent and what is saved"
        className="space-y-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto lg:pb-20"
      >
        {open && (
          <AgentPanel
            run={agent.run}
            error={agent.error}
            onStart={(u, t) => void agent.start(u, t)}
          />
        )}
        <ProposedAnswers
          answers={proposed}
          busy={review.busy}
          error={review.error}
          onConfirm={(id, text) => void review.confirm(id, text)}
          onReject={(id) => void review.reject(id)}
        />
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
