import { apiClient } from "./apiClient";

export type DepartureStep = "MARKED" | "INTERVIEW_READY" | "KNOWLEDGE_ADDED" | "COMPLETE";

export interface Departure {
  id: string;
  memberId: string;
  displayName: string;
  lastDay: string;
  step: DepartureStep;
  createdAt: string;
}

/** What a leaver confirmed in their interview, with the line it is about when there was one. */
export interface DepartureAnswer {
  id: string;
  probeRef: string | null;
  question: string;
  answer: string;
  confidence: "sure" | "think-so" | "guess";
  link: string | null;
  recordedAt: string;
}

function base(projectId: string): string {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/offboarding/departures`;
}

/** Who is leaving a project and what they have told us. */
export const departureService = {
  list(projectId: string): Promise<Departure[]> {
    return apiClient.fetch<Departure[]>(base(projectId));
  },

  /** Marks a member as leaving; their interview becomes available to them. */
  mark(projectId: string, memberId: string, lastDay: string): Promise<Departure> {
    return apiClient.fetch<Departure>(base(projectId), {
      method: "POST",
      body: JSON.stringify({ memberId, lastDay }),
    });
  },

  /** Moves a departure to another step or another last day; what is left out stays as it is. */
  update(
    projectId: string,
    id: string,
    change: { lastDay?: string; step?: DepartureStep },
  ): Promise<Departure> {
    return apiClient.fetch<Departure>(`${base(projectId)}/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(change),
    });
  },

  answers(projectId: string, id: string): Promise<DepartureAnswer[]> {
    return apiClient.fetch<DepartureAnswer[]>(
      `${base(projectId)}/${encodeURIComponent(id)}/answers`,
    );
  },
};
