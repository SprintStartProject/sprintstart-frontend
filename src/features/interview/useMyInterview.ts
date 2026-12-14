import { useEffect, useState } from "react";
import {
  interviewService,
  type InterviewSession,
  type MyInterview,
} from "../../services/interviewService";

/** The session to show: the open one, a fresh one while the interview is still due, else the last. */
async function sessionFor(found: MyInterview): Promise<InterviewSession | null> {
  if (found.session?.status === "OPEN") return found.session;
  if (found.step === "KNOWLEDGE_ADDED" || found.step === "COMPLETE") return found.session;
  return await interviewService.startSession();
}

/** Loads the leaver's own interview and starts or resumes its session. */
export function useMyInterview() {
  const [mine, setMine] = useState<MyInterview | null>(null);
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const found = await interviewService.getMine();
        const started = found ? await sessionFor(found) : null;
        if (!live) return;
        setMine(found);
        setSession(started);
      } catch {
        if (live) setError("The interview could not be loaded.");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  return { mine, session, setSession, loading, error, setError };
}
