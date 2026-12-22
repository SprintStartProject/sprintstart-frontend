import { MessageCircleQuestion } from "lucide-react";
import { MainContent } from "../components/layout/MainContent";
import { PageHeader } from "../components/layout/PageHeader";
import { EmptyState } from "../components/ui/EmptyState";
import { InterviewSessionView } from "../features/interview/InterviewSessionView";
import { useInterview, type InterviewState } from "../features/interview/useInterview";

function InterviewContent({ interview }: { interview: InterviewState }) {
  const { mine, session, loading, error } = interview;
  if (session) return <InterviewSessionView session={session} interview={interview} />;
  if (loading) return <p className="text-sm text-app-text-muted">Loading…</p>;
  if (error) {
    return (
      <EmptyState title="Something went wrong" size="sm">
        {error}
      </EmptyState>
    );
  }
  if (mine) return null;
  return (
    <EmptyState title="No interview for you" size="sm">
      Your project manager has not marked you as leaving.
    </EmptyState>
  );
}

/** The leaver's exit interview: a chat with the agent that asks about what only they know. */
export function InterviewPage() {
  const interview = useInterview();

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
        <InterviewContent interview={interview} />
      </MainContent>
    </div>
  );
}
