import { apiClient } from "./apiClient";
import type { ExternalContact, ExternalContactInput, TeamMap } from "./teamMapTypes";

function base(projectId: string): string {
  return `/api/v1/projects/${encodeURIComponent(projectId)}/offboarding`;
}

/** The map of who knows what together. Failures propagate: an empty map must not hide an error. */
export const teamMapService = {
  async fetchTeamMap(projectId: string): Promise<TeamMap> {
    return await apiClient.fetch<TeamMap>(`${base(projectId)}/team-map`);
  },

  async fetchContacts(projectId: string): Promise<ExternalContact[]> {
    return await apiClient.fetch<ExternalContact[]>(`${base(projectId)}/contacts`);
  },

  async createContact(projectId: string, input: ExternalContactInput): Promise<ExternalContact> {
    return await apiClient.fetch<ExternalContact>(`${base(projectId)}/contacts`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateContact(
    projectId: string,
    id: string,
    input: ExternalContactInput,
  ): Promise<ExternalContact> {
    return await apiClient.fetch<ExternalContact>(
      `${base(projectId)}/contacts/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(input),
      },
    );
  },

  async deleteContact(projectId: string, id: string): Promise<void> {
    await apiClient.fetch<void>(`${base(projectId)}/contacts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
