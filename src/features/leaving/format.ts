import type { DepartureStep } from "../../services/teamMapTypes";

/** The steps of a departure in the order a manager walks through them. */
export const STEP_ORDER: readonly DepartureStep[] = [
  "MARKED",
  "INTERVIEW_READY",
  "KNOWLEDGE_ADDED",
  "COMPLETE",
];

export const STEP_LABELS: Record<DepartureStep, string> = {
  MARKED: "Marked as leaving",
  INTERVIEW_READY: "Interview ready",
  KNOWLEDGE_ADDED: "Knowledge added",
  COMPLETE: "Complete",
};

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDaysLeft(days: number): string {
  if (days < 0) return "last day passed";
  if (days === 0) return "today";
  return days === 1 ? "1 day" : days + " days";
}
