import type { Departure } from "../services/departureService";
import type { DepartureStep } from "../services/teamMapTypes";
import { daysUntil, INITIAL_LEAVING, memberById } from "./leavingData";

const STEPS: DepartureStep[] = ["MARKED", "INTERVIEW_READY", "KNOWLEDGE_ADDED", "COMPLETE"];

const departure = (memberId: string, lastDay: string, step: DepartureStep): Departure => ({
  id: "d-" + memberId,
  memberId,
  displayName: memberById(memberId)?.name ?? memberId,
  lastDay,
  daysLeft: daysUntil(lastDay),
  step,
  createdAt: new Date().toISOString(),
});

/** Kept in memory, so marking and advancing work until the page is reloaded. */
let departures = INITIAL_LEAVING.map((l) => departure(l.id, l.exit, STEPS[l.step] ?? "MARKED"));

export function demoDepartures(): Departure[] {
  return [...departures].sort((a, b) => a.lastDay.localeCompare(b.lastDay));
}

export function demoMarkDeparture(body: string | null): Departure {
  const { memberId, lastDay } = JSON.parse(body ?? "{}") as { memberId: string; lastDay: string };
  const added = departure(memberId, lastDay, "MARKED");
  departures = [...departures, added];
  return added;
}

export function demoRemoveDeparture(id: string): Record<string, never> {
  departures = departures.filter((d) => d.id !== id);
  return {};
}

export function demoUpdateDeparture(id: string, body: string | null): Departure | undefined {
  const { step, lastDay } = JSON.parse(body ?? "{}") as { step?: DepartureStep; lastDay?: string };
  departures = departures.map((d) =>
    d.id === id
      ? {
          ...d,
          step: step ?? d.step,
          lastDay: lastDay ?? d.lastDay,
          daysLeft: daysUntil(lastDay ?? d.lastDay),
        }
      : d,
  );
  return departures.find((d) => d.id === id);
}
