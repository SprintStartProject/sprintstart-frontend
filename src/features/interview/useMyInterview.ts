import { useEffect, useState } from "react";
import {
  interviewService,
  type InterviewSession,
  type MyInterview,
} from "../../services/interviewService";

/** Loads the leaver's interview and starts or resumes its session. */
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
    };
  }, []);

  return { mine, session, setSession, loading, error, setError };
}
