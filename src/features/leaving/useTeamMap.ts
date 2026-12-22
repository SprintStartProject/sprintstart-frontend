import { useQueryFetch } from "../../hooks/useQueryFetch";
import { queryKeys } from "../../services/queryKeys";
import { teamMapService } from "../../services/teamMapService";

/** The selected project's team map. */
export function useTeamMap(projectId: string) {
  return useQueryFetch(
    queryKeys.offboarding.teamMap(projectId),
    () => teamMapService.fetchTeamMap(projectId),
    { enabled: projectId !== "" },
  );
}
