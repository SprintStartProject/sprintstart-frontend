import type { DepartureStep } from "../../services/departureService";

/** A departure's steps in the order a manager walks through them, each named in words. */
export const DEPARTURE_STEPS: Record<DepartureStep, string> = {
  MARKED: "Marked as leaving",
  INTERVIEW_READY: "Interview ready",
  KNOWLEDGE_ADDED: "Knowledge added",
  COMPLETE: "Complete",
};
