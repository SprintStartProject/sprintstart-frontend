import { useCallback, useState } from "react";
import { interviewService } from "../../services/interviewService";

/** The leaver's decisions on what their agent answered: confirm (perhaps reworded) or reject. */
export function useAnswerReview(onDecided: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decide = useCallback(
    async (call: () => Promise<unknown>) => {
      setBusy(true);
      setError(null);
      try {
        await call();
        onDecided();
      } catch {
        setError("That could not be saved.");
      } finally {
        setBusy(false);
      }
    },
    [onDecided],
  );

  return {
    busy,
    error,
    confirm: (id: string, reworded?: string) =>
      decide(() => interviewService.confirmAnswer(id, reworded)),
    reject: (id: string) => decide(() => interviewService.rejectAnswer(id)),
  };
}
