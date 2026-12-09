import { useState } from "react";
import { MessageCircleQuestion, Send } from "lucide-react";
import { MainContent } from "../components/layout/MainContent";
import { PageHeader } from "../components/layout/PageHeader";
import { Button } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { Textarea } from "../components/ui/Textarea";
import { ChatThread } from "../features/interview/ChatThread";
import { ProgressPanel } from "../features/interview/ProgressPanel";
import { useInterview } from "../features/interview/useInterview";

/** The leaver's exit interview: a chat with the agent that asks about what only they know. */
export function InterviewPage() {
  const { mine, session, draft, activity, busy, loading, error, send, end } = useInterview();
  const [text, setText] = useState("");
  const open = session?.status === "OPEN";

  const submit = () => {
    const value = text;
    setText("");
    void send(value);
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-app-border bg-app-bg/90 backdrop-blur-xl">
        <div className="app-page-frame py-6">
          <PageHeader
            icon={MessageCircleQuestion}
            title="Your exit interview"
            subtitle="Tell us what only you know, so the people who take over do not have to guess."
          />
        </div>
      </header>
      <MainContent className="app-page-frame py-6 lg:py-8">
        {loading && <p className="text-sm text-app-text-muted">Loading…</p>}
        {!loading && !mine && !error && (
          <EmptyState title="No interview for you" size="sm">
            Your project manager has not marked you as leaving.
          </EmptyState>
        )}
        {error && !session && <EmptyState title="Something went wrong" size="sm">{error}</EmptyState>}
        {session && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section className="flex h-[70vh] flex-col rounded-2xl border border-app-border bg-app-surface-muted">
              <ChatThread messages={session.messages} draft={draft} activity={activity} />
              {error && <p role="alert" className="px-4 pb-2 text-sm text-red-500">{error}</p>}
              {open ? (
                <form
                  className="flex items-end gap-2 border-t border-app-border p-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                  }}
                >
                  <Textarea
                    aria-label="Your answer"
                    minRows={2}
                    maxRows={6}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        submit();
                      }
                    }}
                    placeholder="Write your answer"
                  />
                  <Button type="submit" disabled={busy || !text.trim()} icon={<Send className="h-4 w-4" aria-hidden />}>
                    Send
                  </Button>
                </form>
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
        )}
      </MainContent>
    </div>
  );
}
