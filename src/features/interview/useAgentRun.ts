import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../../services/apiClient";
import { interviewService, type AgentRun } from "../../services/interviewService";

const RECONNECT_MS = 2000;
const RECONNECT_MAX_MS = 30000;
const REFUSED = "Your agent's run could not be followed.";

/** The server said no, and asking again will not change that: a missing session, no right to it. */
function refused(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500;
}

/**
 * Follows the run's events until the run is over. When the connection drops, it asks once for the state and, while
 * the run still goes, follows again after a wait that doubles up to half a minute. When the server refuses, it
 * stops and reports the run as over.
 */
async function followUntilOver(
  sessionId: string,
  apply: (run: AgentRun) => void,
  signal: AbortSignal,
) {
  let over = false;
  const watch = (next: AgentRun) => {
    over = !next.running;
    apply(next);
  };
  let wait = RECONNECT_MS;
  while (!over && !signal.aborted) {
    try {
      await interviewService.followAgentRun(sessionId, watch, signal);
      wait = RECONNECT_MS;
    } catch (error) {
      if (refused(error)) return watch({ running: false, failure: REFUSED });
    }
    if (over || signal.aborted) return;
    try {
      watch(await interviewService.getAgentRun(sessionId));
    } catch (error) {
      if (refused(error)) return watch({ running: false, failure: REFUSED });
    }
    if (over) return;
    await new Promise((resolve) => setTimeout(resolve, wait));
    wait = Math.min(wait * 2, RECONNECT_MAX_MS);
  }
}

/**
 * Lets the interview put its questions to the leaver's agent, and follows the run until it is over.
 *
 * @param sessionId The open session the run goes on in.
 * @param onStopped Called once when a run ends, so the answers it proposed can be read.
 * @param onProgress Called on every poll while the run goes on, so the leaver sees the conversation as it happens.
 */
export function useAgentRun(
  sessionId: string | undefined,
  onStopped: () => void,
  onProgress: () => void = () => undefined,
) {
  const [run, setRun] = useState<AgentRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const stopped = useRef(onStopped);
  const progress = useRef(onProgress);
  useEffect(() => {
    stopped.current = onStopped;
    progress.current = onProgress;
  });

  useEffect(() => {
    if (!sessionId) return;
    let open = true;
    // A run may have been started before this page was opened; when it cannot be read, no run is shown.
    void interviewService.getAgentRun(sessionId).then(
      (found) => open && setRun((current) => current ?? found),
      () => undefined,
    );
    return () => {
      open = false;
    };
  }, [sessionId]);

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
    const abort = new AbortController();
    const apply = (next: AgentRun) => {
      setRun(next);
      if (next.running) progress.current();
      else stopped.current();
    };
    void followUntilOver(sessionId, apply, abort.signal);
    return () => abort.abort();
  }, [sessionId, run?.running]);

  return { run, error, start };
}
