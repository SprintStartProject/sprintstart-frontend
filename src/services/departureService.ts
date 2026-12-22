import { apiClient } from "./apiClient";
import type { DepartureStep } from "./teamMapTypes";

/** A member marked as leaving a project. */
export interface Departure {
  id: string;
  memberId: string;
  displayName: string;
  /** `yyyy-MM-dd`. */
  lastDay: string;
  /** Days from today to the last day; negative once it has passed. */
  daysLeft: number;
  step: DepartureStep;
  createdAt: string;
}

function base(projectId: string): string {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/offboarding/departures`;
}

/** Who is leaving a project. Failures propagate: an empty list must not hide an error. */
export const departureService = {
  async fetchDepartures(projectId: string): Promise<Departure[]> {
    return await apiClient.fetch<Departure[]>(base(projectId));
  },

  async markLeaving(projectId: string, memberId: string, lastDay: string): Promise<Departure> {
    return await apiClient.fetch<Departure>(base(projectId), {
      method: "POST",
      body: JSON.stringify({ memberId, lastDay }),
    });
  },

  async setLastDay(projectId: string, departureId: string, lastDay: string): Promise<Departure> {
    return await apiClient.fetch<Departure>(
      `${base(projectId)}/${encodeURIComponent(departureId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ lastDay }),
      },
    );
  },

  async remove(projectId: string, departureId: string): Promise<void> {
    await apiClient.fetch<void>(`${base(projectId)}/${encodeURIComponent(departureId)}`, {
      method: "DELETE",
    });
  },

  async setStep(projectId: string, departureId: string, step: DepartureStep): Promise<Departure> {
    return await apiClient.fetch<Departure>(
      `${base(projectId)}/${encodeURIComponent(departureId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ step }),
      },
    );
  },
};
