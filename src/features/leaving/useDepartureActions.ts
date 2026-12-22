import { useState } from "react";
import type { Departure } from "../../services/departureService";
import type { DepartureStep } from "../../services/teamMapTypes";
import { STEP_ORDER } from "./format";

interface Changes {
  setStep: (id: string, step: DepartureStep) => Promise<void>;
  setLastDay: (id: string, lastDay: string) => Promise<void>;
}

/** Runs one change to a departure at a time and keeps the message of the one that failed. */
export function useDepartureActions({ setStep, setLastDay }: Changes) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const change = async (id: string, action: () => Promise<void>, message: string) => {
    setBusyId(id);
    setFailure(null);
    try {
      await action();
      return true;
    } catch {
      setFailure(message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const advance = (departure: Departure) => {
    const next = STEP_ORDER[STEP_ORDER.indexOf(departure.step) + 1];
    if (!next) return;
    void change(departure.id, () => setStep(departure.id, next), "The step could not be changed.");
  };

  return {
    busyId,
    failure,
    advance,
    setLastDay: (departure: Departure, lastDay: string) =>
      change(
        departure.id,
        () => setLastDay(departure.id, lastDay),
        "The last day could not be changed.",
      ),
  };
}
