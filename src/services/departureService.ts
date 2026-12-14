import { apiClient } from "./apiClient";

export type DepartureStep = "MARKED" | "INTERVIEW_READY" | "KNOWLEDGE_ADDED" | "COMPLETE";

export interface Departure {
  id: string;
  memberId: string;
  displayName: string;
  lastDay: string;
  /** Whole days from today to the last day by the server's clock; negative once it has passed. */
  daysLeft: number;
  step: DepartureStep;
  createdAt: string;
}

export type Confidence = "sure" | "think-so" | "guess";

/** Whether a line is open, answered by the leaver's agent and not yet confirmed, or confirmed. */
export type LineState = "OPEN" | "PROPOSED" | "CONFIRMED";

/**
 * One piece of knowledge wanted from a leaver: a line of code, answered or still open, or something
 * they told that is not about a line (no place).
 */
export interface KnowledgeLine {
  place: string | null;
  link: string | null;
  excerpt: string | null;
  confidence: Confidence | null;
  question: string | null;
  answer: string | null;
  state: LineState;
}

export interface DepartureKnowledge {
  lines: KnowledgeLine[];
}

function base(projectId: string): string {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/offboarding/departures`;
}

/** Who is leaving a project and how much of what they know has been taken. */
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

  knowledge(projectId: string, id: string): Promise<DepartureKnowledge> {
    return apiClient.fetch<DepartureKnowledge>(
      `${base(projectId)}/${encodeURIComponent(id)}/knowledge`,
    );
  },
};
