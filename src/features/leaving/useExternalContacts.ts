import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useQueryFetch } from "../../hooks/useQueryFetch";
import { queryKeys } from "../../services/queryKeys";
import { teamMapService } from "../../services/teamMapService";
import type { ExternalContactInput } from "../../services/teamMapTypes";

/** The project's external contacts, and adding, changing and removing them; the team map is refreshed after each. */
export function useExternalContacts(projectId: string) {
  const queryClient = useQueryClient();
  const contacts = useQueryFetch(
    queryKeys.offboarding.contacts(projectId),
    () => teamMapService.fetchContacts(projectId),
    { enabled: projectId !== "" },
  );

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.offboarding.contacts(projectId) }),
      queryClient.invalidateQueries({ queryKey: queryKeys.offboarding.teamMap(projectId) }),
    ]);
  }, [projectId, queryClient]);

  const create = useCallback(
    async (input: ExternalContactInput) => {
      await teamMapService.createContact(projectId, input);
      await refresh();
    },
    [projectId, refresh],
  );
  const update = useCallback(
    async (id: string, input: ExternalContactInput) => {
      await teamMapService.updateContact(projectId, id, input);
      await refresh();
    },
    [projectId, refresh],
  );
  const remove = useCallback(
    async (id: string) => {
      await teamMapService.deleteContact(projectId, id);
      await refresh();
    },
    [projectId, refresh],
  );

  return { contacts, create, update, remove };
}
