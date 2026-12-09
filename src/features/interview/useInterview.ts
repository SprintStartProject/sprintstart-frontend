import { useCallback, useEffect, useRef, useState } from "react";
import {
  interviewService,
  type InterviewSession,
  type MyInterview,
} from "../../services/interviewService";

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

/** Loads the leaver's interview, starts or resumes its session, and streams each reply. */
export function useInterview(): InterviewState {
  const [mine, setMine] = useState<MyInterview | null>(null);
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [draft, setDraft] = useState("");
  const [activity, setActivity] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const found = await interviewService.getMine();
        if (!live) return;
        setMine(found);
        if (found) setSession(found.session ?? (await interviewService.startSession()));
      } catch {
        if (live) setError("The interview could not be loaded.");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
      abort.current?.abort();
    };
  }, []);

  const send = useCallback(
    async (text: string) => {
      if (!session || busy || !text.trim()) return;
      const id = session.id;
      setBusy(true);
      setError(null);
      setDraft("");
      setSession((s) =>
        s
          ? { ...s, messages: [...s.messages, { id: `local-${s.messages.length}`, role: "USER", content: text }] }
          : s,
      );
      abort.current = new AbortController();
      try {
        await interviewService.sendMessage(
          id,
          text,
          {
            onToken: (t) => {
              setActivity(null);
              setDraft((d) => d + t);
            },
            onToolUse: (name) => setActivity(TOOL_LABELS[name] ?? "Working"),
            onError: setError,
          },
          abort.current.signal,
        );
        setSession(await interviewService.getSession(id));
      } catch {
        setError("The reply could not be completed.");
      } finally {
        setDraft("");
        setActivity(null);
        setBusy(false);
      }
    },
    [session, busy],
  );

  const end = useCallback(async () => {
    if (!session) return;
    setSession(await interviewService.endSession(session.id));
  }, [session]);

  return { mine, session, draft, activity, busy, loading, error, send, end };
}
