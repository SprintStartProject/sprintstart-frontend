import { useCallback, useEffect, useRef, useState } from "react";
import { interviewService, type AgentRun } from "../../services/interviewService";

const POLL_MS = 2000;

/**
 * Lets the interview put its questions to the leaver's agent, and follows the run until it is over.
 *
 * @param sessionId The open session the run goes on in.
 * @param onStopped Called once when a run ends, so the answers it proposed can be read.
 */
export function useAgentRun(sessionId: string | undefined, onStopped: () => void) {
  const [run, setRun] = useState<AgentRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stopped = useRef(onStopped);
  useEffect(() => {
    stopped.current = onStopped;
  });

  const start = useCallback(
    async (url: string, token: string) => {
      if (!sessionId) return;
      setError(null);
      try {
        setRun(await interviewService.startAgentRun(sessionId, { url, token: token || undefined }));
      } catch {
        setError("That address could not be used.");
      }
    },
    [sessionId],
  );

  useEffect(() => {
    if (!sessionId || !run?.running) return;
    const timer = setInterval(() => {
      void interviewService.getAgentRun(sessionId).then((next) => {
        setRun(next);
        if (!next.running) stopped.current();
      });
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [sessionId, run?.running]);

  return { run, error, start };
}
