import { useCallback, useEffect, useRef, useState } from "react";
import { interviewService, type InterviewSession } from "../../services/interviewService";
import { useMyInterview } from "./useMyInterview";

/** What the agent is doing while it has not started writing, in the leaver's words. */
const TOOL_LABELS: Record<string, string> = {
  departure_risk: "Looking at the areas you worked on",
  knowledge_probes: "Finding the lines worth asking about",
  check_records: "Checking what is already written down",
  record_answer: "Saving your answer",
  interview_progress: "Checking what is left",
};

function withUserMessage(session: InterviewSession, text: string): InterviewSession {
  const message = { role: "USER" as const, content: text, createdAt: "" };
  return { ...session, messages: [...session.messages, message] };
}

/** Loads the leaver's interview and streams each reply of the agent. */
export function useInterview() {
  const { mine, session, setSession, loading, error, setError } = useMyInterview();
  const [draft, setDraft] = useState("");
  const [activity, setActivity] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const send = useCallback(
    async (text: string) => {
      if (!session || busy || !text.trim()) return;
      setBusy(true);
      setError(null);
      setDraft("");
      setSession(withUserMessage(session, text));
      abort.current = new AbortController();
      const handlers = {
        onToken: (t: string) => {
          setActivity(null);
          setDraft((d) => d + t);
        },
        onReset: () => setDraft(""),
        onToolUse: (name: string) => setActivity(TOOL_LABELS[name] ?? "Working"),
        onError: setError,
      };
      try {
        await interviewService.sendMessage(session.id, text, handlers, abort.current.signal);
        setSession(await interviewService.getSession(session.id));
      } catch {
        setError("The reply could not be completed.");
      } finally {
        setDraft("");
        setActivity(null);
        setBusy(false);
      }
    },
    [session, busy, setSession, setError],
  );

  const reload = useCallback(async () => {
    if (session) setSession(await interviewService.getSession(session.id));
  }, [session, setSession]);

  const end = useCallback(async () => {
    if (session) setSession(await interviewService.endSession(session.id));
  }, [session, setSession]);

  return { mine, session, draft, activity, busy, loading, error, send, end, reload };
}

export type InterviewState = ReturnType<typeof useInterview>;
