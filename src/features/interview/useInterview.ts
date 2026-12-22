import { useCallback, useEffect, useRef, useState } from "react";
import {
  interviewService,
  type InterviewSession,
  type MyInterview,
} from "../../services/interviewService";
import { useMyInterview } from "./useMyInterview";

const TOOL_LABELS: Record<string, string> = {
  departure_risk: "Looking at the areas you worked on",
  knowledge_probes: "Finding the lines worth asking about",
  check_records: "Checking what is already written down",
  record_answer: "Saving your answer",
  interview_progress: "Checking what is left",
};

export interface InterviewState {
  mine: MyInterview | null;
  session: InterviewSession | null;
  /** The reply being written right now. */
  draft: string;
  /** What the agent is doing while it has not started writing yet. */
  activity: string | null;
  busy: boolean;
  loading: boolean;
  error: string | null;
  send: (text: string) => Promise<void>;
  end: () => Promise<void>;
}

/** Shows the user's own message before the server has stored it. */
function withUserMessage(session: InterviewSession | null, content: string) {
  if (!session) return session;
  const id = `local-${session.messages.length}`;
  return { ...session, messages: [...session.messages, { id, role: "USER" as const, content }] };
}

/** Loads the leaver's interview, starts or resumes its session, and streams each reply. */
export function useInterview(): InterviewState {
  const { mine, session, setSession, loading, error, setError } = useMyInterview();
  const [draft, setDraft] = useState("");
  const [activity, setActivity] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const send = useCallback(
    async (text: string) => {
      if (!session || busy || !text.trim()) return;
      const id = session.id;
      setBusy(true);
      setError(null);
      setDraft("");
      setSession((s) => withUserMessage(s, text));
      abort.current = new AbortController();
      const handlers = {
        onToken: (token: string) => {
          setActivity(null);
          setDraft((d) => d + token);
        },
        onToolUse: (name: string) => setActivity(TOOL_LABELS[name] ?? "Working"),
        onError: setError,
      };
      try {
        await interviewService.sendMessage(id, text, handlers, abort.current.signal);
        setSession(await interviewService.getSession(id));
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

  const end = useCallback(async () => {
    if (!session) return;
    setSession(await interviewService.endSession(session.id));
  }, [session, setSession]);

  return { mine, session, draft, activity, busy, loading, error, send, end };
}
